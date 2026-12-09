// Cloudflare Pages Function: POST /api/generate-dish-image
// 供換菜色前 5 次同步生成餐點照片使用（支援使用者自帶 X-Gemini-Api-Key 或後台 GEMINI_API_KEY）

interface Env {
  GEMINI_API_KEY?: string;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  const { request, env } = context;
  const apiKey = request.headers.get('X-Gemini-Api-Key')?.trim() || env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return Response.json({ error: '尚未提供 Gemini API Key' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { dishTitle?: string; imageModel?: string };
    if (!body.dishTitle) {
      return Response.json({ error: '缺少菜色名稱' }, { status: 400 });
    }
    const model = body.imageModel || 'gemini-3.1-flash-lite-image';
    const prompt = `Overhead appetizing clean food photography of "${body.dishTitle}", Taiwanese healthy light diet dish on a minimalist white ceramic plate, bright soft natural daylight, clean composition, no text, no watermark.`;

    const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['IMAGE'] }
      })
    });

    if (!res.ok) {
      return Response.json({ error: '生圖服務失敗', status: res.status }, { status: 502 });
    }

    const data = (await res.json()) as any;
    const parts = data?.candidates?.[0]?.content?.parts || [];
    for (const p of parts) {
      const inline = p.inlineData || p.inline_data;
      if (inline?.data) {
        return Response.json({
          mimeType: inline.mimeType || inline.mime_type || 'image/png',
          imageBase64: inline.data
        });
      }
    }
    return Response.json({ error: '未回傳圖片資料' }, { status: 502 });
  } catch (err) {
    return Response.json({ error: '生圖發生錯誤' }, { status: 500 });
  }
};
