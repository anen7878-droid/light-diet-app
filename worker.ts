interface Env {
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
}

async function handleAnalyzeFood(request: Request, env: Env): Promise<Response> {
  const userApiKey = request.headers.get('X-Gemini-Api-Key')?.trim();
  const apiKey = userApiKey || env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return Response.json(
      { error: '尚未設定 AI 辨識金鑰', fallback: true },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { imageBase64?: string; mimeType?: string };
    if (!body.imageBase64) {
      return Response.json({ error: '缺少圖片資料' }, { status: 400 });
    }

    const mimeType = body.mimeType || 'image/jpeg';
    const prompt = [
      '請辨識這張照片中的食物，以繁體中文回覆估算的單份營養成分。',
      '請只回傳純 JSON，不要加任何 markdown 標記，格式如下：',
      '{"name":"食物名稱","kcal":數字,"carbs":數字,"protein":數字,"fat":數字,"fiber":數字,"confidence":0到1小數,"notes":"簡短份量說明"}',
    ].join('\n');

    const apiUrl =
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';
    const geminiRes = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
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
      }),
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return Response.json({ error: 'AI 辨識服務異常', detail: errText }, { status: 502 });
    }

    const data = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText) as Record<string, unknown>;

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

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/analyze-food' && request.method === 'POST') {
      return handleAnalyzeFood(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
