// Cloudflare Pages Function: POST /api/analyze-food
// 支援兩種模式：
// 1. 使用者在 App 內自行輸入 Gemini API Key（透過 X-Gemini-Api-Key header 傳入）
// 2. 或在 Cloudflare Pages 後台設定環境變數 GEMINI_API_KEY 作為預設金鑰

interface Env {
  GEMINI_API_KEY?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;

  const userKey = request.headers.get('X-Gemini-Api-Key')?.trim();
  const apiKey = userKey || env.GEMINI_API_KEY?.trim();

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
    const model = body.model || 'gemini-3.5-flash-lite';
    const prompt = [
      '請辨識這張照片中的食物，以繁體中文回覆估算的單份營養成分。',
      '請只回傳純 JSON，不要加任何 markdown 標記，格式如下：',
      '{"name":"食物名稱","kcal":數字,"carbs":數字,"protein":數字,"fat":數字,"fiber":數字,"confidence":0到1小數,"notes":"簡短份量說明"}'
    ].join('\n');

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const geminiRes = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: mimeType, data: body.imageBase64 } }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json'
        }
      })
    });

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return Response.json({ error: 'AI 辨識服務異常', detail: errText }, { status: 502 });
    }

    const data = (await geminiRes.json()) as any;
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    const parsed = JSON.parse(rawText);

    return Response.json({
      name: String(parsed.name || '輕食餐點'),
      kcal: Math.round(Number(parsed.kcal) || 0),
      carbs: Number(parsed.carbs) || 0,
      protein: Number(parsed.protein) || 0,
      fat: Number(parsed.fat) || 0,
      fiber: Number(parsed.fiber) || 0,
      confidence: Number(parsed.confidence) || 0.85,
      notes: String(parsed.notes || '')
    });
  } catch (err) {
    return Response.json({ error: '解析照片失敗' }, { status: 500 });
  }
};
