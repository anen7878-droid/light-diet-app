import type { AiModelConfig, CameraAnalysisResult, PlanMealKey, Recipe } from '../types/diet';

const API_KEY_STORAGE = 'light_diet_gemini_key_v1';
const AI_CONFIG_STORAGE = 'light_diet_ai_config_v1';

export const GEMINI_TEXT_MODELS = [
  { value: 'gemini-2.5-flash', label: 'gemini-2.5-flash（預設推薦，穩定快速）' },
  { value: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite（輕量快速）' },
  { value: 'gemini-3.5-flash', label: 'gemini-3.5-flash（標準均衡）' },
  { value: 'gemini-3.5-pro', label: 'gemini-3.5-pro（高精度）' },
];

export const GEMINI_IMAGE_MODELS = [
  { value: 'free-pollinations', label: '免費 AI 生圖（免綁定付費即可用）' },
  { value: 'gemini-3.1-flash-lite-image', label: 'gemini-3.1-flash-lite-image（需 Gemini 付費層級）' },
  { value: 'gemini-3.1-flash-image', label: 'gemini-3.1-flash-image（需 Gemini 付費層級）' },
  { value: 'gemini-nano-banana-3', label: 'gemini-nano-banana-3（需 Gemini 付費層級）' },
];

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
      return { model: 'gemini-2.5-flash', imageModel: 'free-pollinations' };
    }
    const parsed = JSON.parse(raw) as Partial<AiModelConfig>;
    return {
      model: parsed.model || 'gemini-2.5-flash',
      imageModel: parsed.imageModel || 'free-pollinations',
    };
  } catch {
    return { model: 'gemini-2.5-flash', imageModel: 'free-pollinations' };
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

function getDemoFallbackResult(reason?: string): CameraAnalysisResult {
  return {
    name: '自拍輕食餐點（示範估算）',
    kcal: 420,
    carbs: 38,
    protein: 28,
    fat: 16,
    fiber: 6,
    confidence: 0.88,
    notes: reason || '目前為示範估算模式；填入個人 Gemini API 金鑰即可啟用真實辨識',
    meal: 'lunch',
    isDemo: true,
  };
}

/**
 * 呼叫後端 /api/analyze-food 進行食物辨識
 */
export async function analyzeFoodPhoto(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<CameraAnalysisResult> {
  const userKey = getSavedApiKey();
  const { model } = getAiModelConfig();

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (userKey) {
      headers['X-Gemini-Api-Key'] = userKey;
    }

    const res = await fetch('/api/analyze-food', {
      method: 'POST',
      headers,
      body: JSON.stringify({ imageBase64, mimeType, model }),
    });

    if (!res.ok) {
      return getDemoFallbackResult(
        userKey ? 'AI 辨識服務暫時無法回應，已先提供示範估算（可手動微調數值）' : undefined
      );
    }

    const data = (await res.json()) as Partial<CameraAnalysisResult>;
    if (!data || !data.name) {
      return getDemoFallbackResult();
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
      isDemo: false,
    };
  } catch {
    return getDemoFallbackResult();
  }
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
  const userKey = getSavedApiKey();
  if (!userKey) {
    throw new Error('請先於「我的」分頁設定您的 Gemini API 金鑰');
  }
  const { model } = getAiModelConfig();

  const res = await fetch('/api/generate-recipes', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Gemini-Api-Key': userKey,
    },
    body: JSON.stringify({ ...params, model }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || 'AI 生成食譜失敗，請確認金鑰與模型設定');
  }

  const data = (await res.json()) as { recipes?: Recipe[] };
  if (!Array.isArray(data.recipes) || data.recipes.length === 0) {
    throw new Error('AI 未回傳有效食譜資料');
  }
  return data.recipes.map((r, idx) => ({
    ...r,
    id: `ai_${Date.now()}_${idx}`,
    isAiGenerated: true,
  }));
}

/**
 * 選中菜色後按需生成餐點照片（支援免費 AI 生圖與 Gemini Image API）
 */
export async function generateDishPhoto(dishTitle: string): Promise<string> {
  const { imageModel } = getAiModelConfig();

  if (imageModel === 'free-pollinations') {
    const prompt = encodeURIComponent(
      `Overhead appetizing clean Taiwanese healthy light diet dish ${dishTitle}, minimalist white ceramic plate, bright soft natural daylight, food photography, no text, no watermark`
    );
    const seed = Math.floor(Math.random() * 100000);
    const url = `https://image.pollinations.ai/prompt/${prompt}?width=512&height=512&nologo=true&seed=${seed}`;
    // 嘗試透過 canvas 壓縮成 dataUrl 以便離線顯示；若跨域限制則直接回傳圖片網址
    const compressed = await compressDataUrl(url, 480, 0.78);
    return compressed;
  }

  const userKey = getSavedApiKey();
  if (!userKey) {
    throw new Error('使用 Gemini 生圖模型需先填入 API 金鑰，或切回「免費 AI 生圖」');
  }

  const res = await fetch('/api/generate-dish-image', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Gemini-Api-Key': userKey,
    },
    body: JSON.stringify({ dishTitle, imageModel }),
  });

  if (!res.ok) {
    throw new Error('Gemini 生圖失敗（免費方案額度可能為 0），建議至「我的」切回「免費 AI 生圖」');
  }

  const data = (await res.json()) as { mimeType?: string; imageBase64?: string };
  if (!data.imageBase64) {
    throw new Error('生圖服務未回傳圖片資料');
  }
  const rawDataUrl = `data:${data.mimeType || 'image/png'};base64,${data.imageBase64}`;
  return compressDataUrl(rawDataUrl, 480, 0.78);
}
