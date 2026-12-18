interface WorkersAiBinding {
  run(model: string, inputs: Record<string, unknown>): Promise<unknown>;
}

interface Env {
  ASSETS: Fetcher;
  AI?: WorkersAiBinding;
  GEMINI_API_KEY?: string;
}

function getApiKey(request: Request, env: Env): string {
  return request.headers.get('X-Gemini-Api-Key')?.trim() || env.GEMINI_API_KEY?.trim() || '';
}

function stripJsonFence(text: string): string {
  return text
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
}

function describeGeminiError(status: number): string {
  if (status === 400) return '金鑰無效或請求格式錯誤（400）';
  if (status === 401) return '金鑰驗證失敗（401）';
  if (status === 403) return '金鑰權限不足或所在地區不支援（403）';
  if (status === 404) return '所選模型不存在或無法使用（404）';
  if (status === 429) return '額度已超限，請稍後再試（429）';
  if (status === 504) return 'Gemini 服務回應逾時，請稍後再試（504）';
  if (status >= 500) return `Gemini 服務暫時異常（${status}）`;
  return `Gemini 回應錯誤（${status}）`;
}

function geminiErrorResponse(status: number): Response {
  return Response.json(
    { error: describeGeminiError(status), status },
    { status: status >= 400 && status < 600 ? status : 502 }
  );
}

const DEFAULT_TEXT_MODEL = 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = ['gemini-3.5-flash-lite', 'gemini-flash-lite-latest', 'gemini-3.5-flash'];
const GEMINI_TIMEOUT_MS = 15000;
const LIST_MODELS_TIMEOUT_MS = 10000;
const EXCLUDED_MODEL_KEYWORDS = [
  'tts',
  'live',
  'transcribe',
  'embedding',
  'image',
  'nano-banana',
  'omni',
  'robotics',
  'genie',
  'aqa',
];

interface GeminiResponsePart {
  text?: string;
  thought?: boolean;
}

interface GeminiResponseData {
  candidates?: Array<{
    finishReason?: string;
    content?: { parts?: GeminiResponsePart[] };
  }>;
  promptFeedback?: {
    blockReason?: string;
  };
}

function buildPayloadForModel(
  payload: Record<string, unknown>,
  model: string,
  includeThinking: boolean
): Record<string, unknown> {
  const existingGenConfig =
    payload.generationConfig && typeof payload.generationConfig === 'object'
      ? (payload.generationConfig as Record<string, unknown>)
      : {};

  if (includeThinking) {
    const thinkingLevel = model.toLowerCase().includes('lite') ? 'minimal' : 'low';
    return {
      ...payload,
      generationConfig: {
        ...existingGenConfig,
        thinkingConfig: { thinkingLevel },
      },
    };
  }

  const { thinkingConfig: _removed, ...restGenConfig } = existingGenConfig;
  if (Object.keys(restGenConfig).length > 0) {
    return { ...payload, generationConfig: restGenConfig };
  }
  const { generationConfig: _unused, ...restPayload } = payload;
  return restPayload;
}

function extractGeminiText(
  data: GeminiResponseData
): { ok: true; text: string } | { ok: false; error: string } {
  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const text = parts
    .filter(
      (part) => part && part.thought !== true && typeof part.text === 'string' && part.text.length > 0
    )
    .map((part) => part.text as string)
    .join('')
    .trim();

  if (text) {
    return { ok: true, text };
  }

  const finishReason = candidate?.finishReason || 'UNKNOWN';
  const blockReason = data?.promptFeedback?.blockReason || '';
  console.error('[Gemini] 空回應', { finishReason, blockReason });
  const reasonDetail = blockReason
    ? `blockReason=${blockReason}`
    : `finishReason=${finishReason}`;
  return {
    ok: false,
    error: `AI 未回傳有效內容（${reasonDetail}），請稍後再試`,
  };
}

// 共用呼叫：自動帶入 thinkingConfig、15 秒逾時、400 thinking 防呆重試；503/429/404 或逾時則依序改打備援模型
async function callGemini(
  apiKey: string,
  model: string,
  payload: Record<string, unknown>
): Promise<Response> {
  const send = (m: string, includeThinking: boolean) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
        body: JSON.stringify(buildPayloadForModel(payload, m, includeThinking)),
        signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      }
    );

  const attemptModel = async (m: string): Promise<Response | null> => {
    try {
      let res = await send(m, true);
      if (res.status === 400) {
        const errText = await res.clone().text().catch(() => '');
        if (/thinking/i.test(errText)) {
          res = await send(m, false);
        }
      }
      return res;
    } catch (err) {
      console.error('[Gemini] 請求逾時或網路異常', {
        model: m,
        message: err instanceof Error ? err.message : String(err),
      });
      return null;
    }
  };

  let res = await attemptModel(model);
  if (res && (res.status === 503 || res.status === 429)) {
    await new Promise((r) => setTimeout(r, 1500));
    res = await attemptModel(model);
  }
  if (!res || res.status === 503 || res.status === 429 || res.status === 404) {
    for (const fb of FALLBACK_MODELS) {
      if (fb === model) continue;
      const r2 = await attemptModel(fb);
      if (r2?.ok) return r2;
      if (r2) {
        res = r2;
        if (r2.status === 401 || r2.status === 403) break;
      }
    }
  }
  if (!res) {
    return Response.json(
      { error: describeGeminiError(504), status: 504 },
      { status: 504 }
    );
  }
  return res;
}

async function handleListModels(request: Request, env: Env): Promise<Response> {
  const apiKey = getApiKey(request, env);
  if (!apiKey) {
    return Response.json({ error: '尚未提供 Gemini API 金鑰', status: 401 }, { status: 401 });
  }
  try {
    const res = await fetch(
      'https://generativelanguage.googleapis.com/v1beta/models?pageSize=200',
      {
        method: 'GET',
        headers: { 'x-goog-api-key': apiKey },
        signal: AbortSignal.timeout(LIST_MODELS_TIMEOUT_MS),
      }
    );
    if (!res.ok) return geminiErrorResponse(res.status);

    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };

    const models = (data.models || [])
      .filter((m) => {
        const id = (m.name || '').replace(/^models\//, '').toLowerCase();
        if (!id.startsWith('gemini-')) return false;
        const methods = m.supportedGenerationMethods || [];
        if (!methods.includes('generateContent')) return false;
        return !EXCLUDED_MODEL_KEYWORDS.some((kw) => id.includes(kw));
      })
      .map((m) => {
        const value = (m.name || '').replace(/^models\//, '');
        const display = m.displayName?.trim();
        const label =
          display && display.toLowerCase() !== value.toLowerCase()
            ? `${value}（${display}）`
            : value;
        return { value, label };
      });

    return Response.json({ models });
  } catch {
    return Response.json({ error: '無法取得可用模型清單', status: 502 }, { status: 502 });
  }
}

async function handleTestGemini(request: Request, env: Env): Promise<Response> {
  const apiKey = getApiKey(request, env);
  if (!apiKey) {
    return Response.json({ error: '尚未提供 Gemini API 金鑰', status: 401 }, { status: 401 });
  }
  try {
    const body = (await request.json().catch(() => ({}))) as { model?: string };
    const model = body.model || DEFAULT_TEXT_MODEL;
    const res = await callGemini(apiKey, model, {
      contents: [{ parts: [{ text: 'ping' }] }],
      generationConfig: { maxOutputTokens: 8 },
    });
    if (!res.ok) return geminiErrorResponse(res.status);
    return Response.json({ ok: true, model });
  } catch {
    return Response.json({ error: '無法連線至 Gemini 服務', status: 502 }, { status: 502 });
  }
}

async function handleAnalyzeFood(request: Request, env: Env): Promise<Response> {
  const apiKey = getApiKey(request, env);
  if (!apiKey) {
    return Response.json(
      { error: '尚未提供 Gemini API Key', fallback: true },
      { status: 401 }
    );
  }

  try {
    const body = (await request.json()) as {
      imageBase64?: string;
      mimeType?: string;
      model?: string;
    };
    if (!body.imageBase64) {
      return Response.json({ error: '缺少圖片資料' }, { status: 400 });
    }

    const mimeType = body.mimeType || 'image/jpeg';
    const model = body.model || DEFAULT_TEXT_MODEL;
    const prompt = [
      '請辨識這張照片中的食物，以繁體中文回覆估算的單份營養成分。',
      '請只回傳純 JSON，不要加任何 markdown 標記，格式如下：',
      '{"name":"食物名稱","kcal":數字,"carbs":數字,"protein":數字,"fat":數字,"fiber":數字,"confidence":0到1小數,"notes":"簡短份量說明"}',
    ].join('\n');

    const geminiRes = await callGemini(apiKey, model, {
      contents: [
        {
          parts: [
            { text: prompt },
            { inline_data: { mime_type: mimeType, data: body.imageBase64 } },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });

    if (!geminiRes.ok) {
      return geminiErrorResponse(geminiRes.status);
    }

    const data = (await geminiRes.json()) as GeminiResponseData;
    const extracted = extractGeminiText(data);
    if (!extracted.ok) {
      return Response.json({ error: extracted.error }, { status: 502 });
    }
    const parsed = JSON.parse(stripJsonFence(extracted.text)) as Record<string, unknown>;

    return Response.json({
      name: String(parsed.name || '輕食餐點'),
      kcal: Math.round(Number(parsed.kcal) || 0),
      carbs: Number(parsed.carbs) || 0,
      protein: Number(parsed.protein) || 0,
      fat: Number(parsed.fat) || 0,
      fiber: Number(parsed.fiber) || 0,
      confidence: Number(parsed.confidence) || 0.85,
      notes: String(parsed.notes || ''),
    });
  } catch {
    return Response.json({ error: '解析照片失敗' }, { status: 500 });
  }
}

async function handleGenerateRecipes(request: Request, env: Env): Promise<Response> {
  const apiKey = getApiKey(request, env);
  if (!apiKey) {
    return Response.json({ error: '尚未提供 Gemini API Key' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      meal?: string;
      style?: string;
      maxKcal?: number;
      ingredients?: string;
      excludeTitles?: string[];
      count?: number;
      model?: string;
    };

    const count = Math.min(4, Math.max(1, Number(body.count) || 1));
    const mealText =
      body.meal === 'breakfast'
        ? '早餐'
        : body.meal === 'lunch'
        ? '午餐'
        : body.meal === 'dinner'
        ? '晚餐'
        : '早午晚餐皆可';
    const excludeList = (body.excludeTitles || []).slice(0, 40).join('、');
    const model = body.model || DEFAULT_TEXT_MODEL;

    const prompt = [
      `請以台灣日常與外食友善的角度，設計 ${count} 道健康輕食食譜（繁體中文）。`,
      `條件：餐別「${mealText}」、風格「${body.style || '高蛋白減脂'}」、單份熱量 ${body.maxKcal || 480} kcal 以下。`,
      body.ingredients ? `特別需求或手邊食材：${body.ingredients}。` : '',
      excludeList ? `絕對不可與以下既有菜名重複或過度雷同：${excludeList}。` : '',
      '每道菜名必須精簡有質感、控制在 5～8 個中文字（例如：鹽麴鮭魚五穀碗、青檸蒸魚花椰米）。',
      '請只回傳純 JSON 物件，不要加 markdown 標記，格式如下：',
      '{"recipes":[{"meal":"breakfast|lunch|dinner","title":"5到8字菜名","kcal":數字,"carbs":數字,"protein":數字,"fat":數字,"fiber":數字,"time":"15 分鐘","tags":["標籤1","標籤2"],"steps":["步驟1","步驟2","步驟3"]}]}',
    ]
      .filter(Boolean)
      .join('\n');

    const geminiRes = await callGemini(apiKey, model, {
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' },
    });

    if (!geminiRes.ok) {
      return geminiErrorResponse(geminiRes.status);
    }

    const data = (await geminiRes.json()) as GeminiResponseData;
    const extracted = extractGeminiText(data);
    if (!extracted.ok) {
      return Response.json({ error: extracted.error }, { status: 502 });
    }
    const parsed = JSON.parse(stripJsonFence(extracted.text)) as {
      recipes?: Array<Record<string, unknown>>;
    };
    const recipes = (parsed.recipes || []).map((r) => {
      const m = String(r.meal || 'lunch');
      const validMeal = m === 'breakfast' || m === 'lunch' || m === 'dinner' ? m : 'lunch';
      return {
        meal: validMeal,
        title: String(r.title || '輕食風味餐碗').slice(0, 12),
        kcal: Math.round(Number(r.kcal) || 380),
        carbs: Number(r.carbs) || 30,
        protein: Number(r.protein) || 28,
        fat: Number(r.fat) || 12,
        fiber: Number(r.fiber) || 6,
        time: String(r.time || '15 分鐘'),
        tags: Array.isArray(r.tags) ? r.tags.slice(0, 3).map(String) : ['AI 推薦'],
        steps: Array.isArray(r.steps) ? r.steps.map(String) : ['將食材簡單烹調並擺盤享用。'],
      };
    });

    return Response.json({ recipes });
  } catch {
    return Response.json({ error: '解析 AI 食譜結果失敗' }, { status: 500 });
  }
}

async function translateDishToEnglishPrompt(dishTitle: string, ai: WorkersAiBinding): Promise<string> {
  const fallback = `Overhead appetizing clean food photography of "${dishTitle}", Taiwanese healthy light diet dish plated neatly on a minimalist white ceramic plate, bright soft natural daylight, fresh ingredients, shallow depth of field, no text, no watermark`;
  try {
    const res = (await ai.run('@cf/meta/llama-3.1-8b-instruct-fast', {
      messages: [
        {
          role: 'system',
          content:
            'You translate Taiwanese healthy light-diet dish names into a concise English food photography prompt (under 30 words). Describe the main ingredients and clean minimalist plating on a white ceramic plate in soft daylight. Output ONLY the English prompt, no quotes or explanations.',
        },
        {
          role: 'user',
          content: `Dish name: ${dishTitle}`,
        },
      ],
      max_tokens: 70,
    })) as { response?: string };
    const text = typeof res?.response === 'string' ? res.response.trim() : '';
    if (text.length >= 10) {
      return `Overhead appetizing food photography of ${text}, minimalist white ceramic plate, bright soft natural daylight, editorial culinary photo, no text, no watermark`;
    }
  } catch {
    // 翻譯失敗時直接使用預設英文攝影提示詞
  }
  return fallback;
}

async function handleGenerateDishImage(request: Request, env: Env): Promise<Response> {
  try {
    const body = (await request.json()) as { dishTitle?: string };
    if (!body.dishTitle) {
      return Response.json({ error: '缺少菜色名稱' }, { status: 400 });
    }
    if (!env.AI) {
      return Response.json({ error: '尚未啟用 Cloudflare 內建 AI 綁定' }, { status: 500 });
    }

    const prompt = await translateDishToEnglishPrompt(body.dishTitle, env.AI);
    const aiRes = (await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {
      prompt,
      steps: 4,
    })) as { image?: string };

    if (!aiRes?.image) {
      return Response.json({ error: 'Cloudflare AI 未回傳圖片資料' }, { status: 502 });
    }
    return Response.json({
      mimeType: 'image/jpeg',
      imageBase64: aiRes.image,
    });
  } catch (err) {
    return Response.json(
      { error: '生圖發生錯誤', detail: err instanceof Error ? err.message : '' },
      { status: 500 }
    );
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/api/models') {
      return handleListModels(request, env);
    }
    if (request.method === 'POST') {
      if (url.pathname === '/api/analyze-food') {
        return handleAnalyzeFood(request, env);
      }
      if (url.pathname === '/api/test-gemini') {
        return handleTestGemini(request, env);
      }
      if (url.pathname === '/api/generate-recipes') {
        return handleGenerateRecipes(request, env);
      }
      if (url.pathname === '/api/generate-dish-image') {
        return handleGenerateDishImage(request, env);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
