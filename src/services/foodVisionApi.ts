import type { CameraAnalysisResult } from '../types/diet';

const API_KEY_STORAGE = 'light_diet_gemini_key_v1';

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

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (!trimmed) return '';
  if (trimmed.length <= 6) return '••••••';
  return `••••••••${trimmed.slice(-4)}`;
}

/**
 * 將 iPhone 高解析度照片透過 Canvas 縮放至最長邊 1024px、JPEG 品質 0.8
 * 回傳純 base64 字串與可預覽的 dataUrl
 */
export function compressImageTo1024(file: File): Promise<{
  base64: string;
  mimeType: string;
  previewDataUrl: string;
}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('讀取圖片失敗'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('圖片格式無法解析'));
      img.onload = () => {
        const MAX_SIDE = 1024;
        let { width, height } = img;
        if (width > MAX_SIDE || height > MAX_SIDE) {
          if (width >= height) {
            height = Math.round((height * MAX_SIDE) / width);
            width = MAX_SIDE;
          } else {
            width = Math.round((width * MAX_SIDE) / height);
            height = MAX_SIDE;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('瀏覽器不支援圖片壓縮'));
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const mimeType = 'image/jpeg';
        const previewDataUrl = canvas.toDataURL(mimeType, 0.8);
        const base64 = previewDataUrl.split(',')[1] || '';
        resolve({ base64, mimeType, previewDataUrl });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function getDemoFallbackResult(): CameraAnalysisResult {
  return {
    name: '自拍輕食餐點（示範估算）',
    kcal: 420,
    carbs: 38,
    protein: 28,
    fat: 16,
    fiber: 6,
    confidence: 0.88,
    notes: '目前為示範估算模式；可至「我的」頁填入個人 AI 金鑰啟用真實辨識',
    meal: 'lunch',
    isDemo: true,
  };
}

/**
 * 呼叫 Cloudflare Pages Function (/api/analyze-food) 進行食物辨識
 * 若未設定金鑰或處於本地純前端環境，則自動切回示範辨識模式
 */
export async function analyzeFoodPhoto(
  imageBase64: string,
  mimeType = 'image/jpeg'
): Promise<CameraAnalysisResult> {
  const userKey = getSavedApiKey();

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
      body: JSON.stringify({ imageBase64, mimeType }),
    });

    if (!res.ok) {
      return getDemoFallbackResult();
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
