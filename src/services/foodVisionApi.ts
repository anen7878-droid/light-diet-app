import type { AiModelConfig, CameraAnalysisResult, PlanMealKey, Recipe } from '../types/diet';

const API_KEY_STORAGE = 'light_diet_gemini_key_v1';
const AI_CONFIG_STORAGE = 'light_diet_ai_config_v1';

export interface TextModelOption {
  value: string;
  label: string;
}

export const DEFAULT_TEXT_MODEL = 'gemini-3.5-flash-lite';

export const GEMINI_TEXT_MODELS: TextModelOption[] = [
  { value: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite（預設推薦，極速輕量）' },
  { value: 'gemini-flash-lite-latest', label: 'gemini-flash-lite-latest（穩定備援，輕量快速）' },
  { value: 'gemini-3.5-flash', label: 'gemini-3.5-flash（標準高精度）' },
];

const DEPRECATED_TEXT_MODELS = new Set([
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-pro',
  'gemini-3.5-pro',
  'gemini-3.6-flash',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
]);

export function getSavedApiKey(): string {
  try {
    return localStorage.getItem(API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function saveApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      localStorage.setItem(API_KEY_STORAGE, trimmed);
    } else {
      localStorage.removeItem(API_KEY_STORAGE);
    }
  } catch {
    // ignore storage error
  }
}

export function getAiModelConfig(): AiModelConfig {
  try {
    const raw = localStorage.getItem(AI_CONFIG_STORAGE);
    if (!raw) {
      return { model: DEFAULT_TEXT_MODEL };
    }
    const parsed = JSON.parse(raw) as Partial<AiModelConfig>;
    const savedModel = parsed.model?.trim();
    if (!savedModel || DEPRECATED_TEXT_MODELS.has(savedModel)) {
      return { model: DEFAULT_TEXT_MODEL };
    }
    return { model: savedModel };
  } catch {
    return { model: DEFAULT_TEXT_MODEL };
  }
}

export function saveAiModelConfig(config: AiModelConfig): void {
  try {
    localStorage.setItem(AI_CONFIG_STORAGE, JSON.stringify(config));
  } catch {
    // ignore storage error
  }
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 6) return '••••••';
  return `••••••••${trimmed.slice(-4)}`;
}

function resizeImageElement(img: HTMLImageElement, maxSide: number, quality = 0.8): string {
  let { width, height } = img;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('瀏覽器不支援圖片壓縮');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * 雙尺寸壓縮：960px（供 AI 辨識用）與 360px（供存檔顯示用）
 */
export function compressImageDual(file: File): Promise<{
  base64: string;
  mimeType: string;
  previewDataUrl: string;
  thumbDataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式無法解析'));
      img.onload = () => {
        try {
          const previewDataUrl = resizeImageElement(img, 960, 0.8);
          const thumbDataUrl = resizeImageElement(img, 360, 0.76);
          const base64 = previewDataUrl.split(',')[1] || '';
          resolve({ base64, mimeType: 'image/jpeg', previewDataUrl, thumbDataUrl });
        } catch (err) {
          reject(err);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function compressDataUrl(dataUrl: string, maxSide = 480, quality = 0.78): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        resolve(resizeImageElement(img, maxSide, quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit,
  timeoutMs: number,
  timeoutMessage: string
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(timeoutMessage);
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

async function safeParseJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

async function readApiError(res: Response, fallback: string): Promise<string> {
  const err = await safeParseJson<{ error?: string }>(res);
  return err?.error || `${fallback}（${res.status}）`;
}

/**
 * 向後端 /api/models 取得可用文字模型清單；未填金鑰或失敗時退回精選保底清單
 */
export async function fetchAvailableGeminiModels(
  apiKey: string
): Promise<{ models: TextModelOption[]; isDynamic: boolean }> {
  const key = apiKey.trim();
  if (!key) {
    return { models: GEMINI_TEXT_MODELS, isDynamic: false };
  }
  try {
    const res = await fetchWithTimeout(
      '/api/models',
      {
        method: 'GET',
        headers: { 'X-Gemini-Api-Key': key },
      },
      10000,
      '讀取模型清單逾時，已切換為預設清單'
    );
    if (!res.ok) {
      return { models: GEMINI_TEXT_MODELS, isDynamic: false };
    }
    const data = await safeParseJson<{ models?: TextModelOption[] }>(res);
    if (!data || !Array.isArray(data.models) || data.models.length === 0) {
      return { models: GEMINI_TEXT_MODELS, isDynamic: false };
    }
    return { models: data.models, isDynamic: true };
  } catch {
    return { models: GEMINI_TEXT_MODELS, isDynamic: false };
  }
}

/**
 * 以目前填寫的金鑰與模型測試 Gemini 連線（不需先存檔）
 */
export async function testGeminiConnection(
  apiKey: string,
  model: string
): Promise<{ ok: boolean; message: string }> {
  const key = apiKey.trim();
  if (!key) return { ok: false, message: '請先輸入或儲存 Gemini API 金鑰' };
  try {
    const res = await fetchWithTimeout(
      '/api/test-gemini',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Gemini-Api-Key': key },
        body: JSON.stringify({ model }),
      },
      20000,
      '測試連線逾時（超過 20 秒），請稍後再試'
    );
    if (!res.ok) return { ok: false, message: await readApiError(res, '測試失敗') };
    return { ok: true, message: `連線成功（模型：${model}）` };
  } catch (err) {
    return {
      ok: false,
      message:
        err instanceof Error && err.message.includes('逾時')
          ? err.message
          : '網路連線失敗，請檢查網路後再試',
    };
  }
}

/**
 * 呼叫後端 /api/analyze-food 進行食物辨識
 */
export async function analyzeFoodPhoto(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<CameraAnalysisResult> {
  const userKey = getSavedApiKey().trim();
  if (!userKey) {
    throw new Error('請先至「我的」填入 Gemini API 金鑰');
  }
  const { model } = getAiModelConfig();

  const res = await fetchWithTimeout(
    '/api/analyze-food',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Gemini-Api-Key': userKey },
      body: JSON.stringify({ imageBase64, mimeType, model }),
    },
    45000,
    'AI 食物辨識逾時（超過 45 秒），請稍後再試'
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, 'AI 辨識失敗'));
  }

  const data = await safeParseJson<Partial<CameraAnalysisResult>>(res);
  if (!data || !data.name) {
    throw new Error('AI 未回傳有效辨識結果');
  }

  return {
    name: String(data.name),
    kcal: Math.round(Number(data.kcal) || 0),
    carbs: Number(data.carbs) || 0,
    protein: Number(data.protein) || 0,
    fat: Number(data.fat) || 0,
    fiber: Number(data.fiber) || 0,
    confidence: Number(data.confidence) || 0.85,
    notes: data.notes ? String(data.notes) : '',
    meal: 'lunch',
  };
}
export interface GenerateRecipesParams {
  meal: PlanMealKey | 'all';
  style: string;
  maxKcal: number;
  ingredients?: string;
  excludeTitles: string[];
  count: number;
}

/**
 * 呼叫後端 /api/generate-recipes 生成不重複的 5～8 字質感菜名輕食食譜
 */
export async function generateAiRecipes(params: GenerateRecipesParams): Promise<Recipe[]> {
  const userKey = getSavedApiKey().trim();
  if (!userKey) {
    throw new Error('請先至「我的」填入 Gemini API 金鑰');
  }
  const { model } = getAiModelConfig();

  const res = await fetchWithTimeout(
    '/api/generate-recipes',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Gemini-Api-Key': userKey,
      },
      body: JSON.stringify({ ...params, model }),
    },
    45000,
    'AI 食譜生成逾時（超過 45 秒），請稍後再試'
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, 'AI 生成食譜失敗'));
  }

  const data = await safeParseJson<{ recipes?: Recipe[] }>(res);
  if (!data || !Array.isArray(data.recipes) || data.recipes.length === 0) {
    throw new Error('AI 未回傳有效食譜資料');
  }
  return data.recipes.map((r, idx) => ({
    ...r,
    id: `ai_${Date.now()}_${idx}`,
    isAiGenerated: true,
  }));
}

/**
 * 選中菜色後按需生成餐點照片（固定使用 Cloudflare 免費內建 AI，免金鑰）
 */
export async function generateDishPhoto(dishTitle: string): Promise<string> {
  const res = await fetchWithTimeout(
    '/api/generate-dish-image',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dishTitle }),
    },
    45000,
    '菜色生圖逾時（超過 45 秒），請稍後再試'
  );

  if (!res.ok) {
    throw new Error(await readApiError(res, 'Cloudflare 免費生圖暫時無法回應，請稍後再試'));
  }

  const data = await safeParseJson<{ mimeType?: string; imageBase64?: string }>(res);
  if (!data?.imageBase64) {
    throw new Error('生圖服務未回傳圖片資料');
  }
  const rawDataUrl = `data:${data.mimeType || 'image/jpeg'};base64,${data.imageBase64}`;
  return compressDataUrl(rawDataUrl, 480, 0.78);
}
