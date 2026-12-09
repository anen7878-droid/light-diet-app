import { Camera, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { SAMPLE_CAMERA_RESULTS } from '../../data/recipes';
import { analyzeFoodPhoto, compressImageTo1024 } from '../../services/foodVisionApi';
import { useAppStore } from '../../store/useAppStore';
import type { CameraAnalysisResult, MealKey } from '../../types/diet';
import { ModalSheet } from '../layout/ModalSheet';

interface CameraAnalyzeModalProps {
  open: boolean;
  onClose: () => void;
}

const MULTIPLIERS = [0.5, 1, 1.5];

export function CameraAnalyzeModal({ open, onClose }: CameraAnalyzeModalProps) {
  const addFoodToMeal = useAppStore((s) => s.addFoodToMeal);
  const showToast = useAppStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [previewSrc, setPreviewSrc] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<CameraAnalysisResult | null>(null);
  const [multiplier, setMultiplier] = useState<number>(1);
  const [mealKey, setMealKey] = useState<MealKey>('lunch');

  const resetState = () => {
    setPreviewSrc('');
    setScanning(false);
    setResult(null);
    setMultiplier(1);
    setMealKey('lunch');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = async (file?: File) => {
    if (!file) return;
    setScanning(true);
    setResult(null);
    try {
      const { base64, mimeType, previewDataUrl } = await compressImageTo1024(file);
      setPreviewSrc(previewDataUrl);
      const analyzed = await analyzeFoodPhoto(base64, mimeType);
      setResult(analyzed);
      setMealKey(analyzed.meal || 'lunch');
      setMultiplier(1);
    } catch {
      showToast('讀取照片失敗，請改選其他圖片或點選範例照片');
    } finally {
      setScanning(false);
    }
  };

  const handleSampleClick = (key: 'breakfast' | 'lunch' | 'dinner') => {
    const sample = SAMPLE_CAMERA_RESULTS[key];
    setPreviewSrc(sample.img);
    setResult(null);
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setResult(sample);
      setMealKey(sample.meal || 'lunch');
      setMultiplier(1);
    }, 650);
  };

  const handleConfirm = () => {
    if (!result) return;
    addFoodToMeal(mealKey, {
      name: `${result.name}${multiplier !== 1 ? ` (${multiplier}份)` : ''}`,
      kcal: Math.round(result.kcal * multiplier),
      carbs: +(result.carbs * multiplier).toFixed(1),
      protein: +(result.protein * multiplier).toFixed(1),
      fat: +(result.fat * multiplier).toFixed(1),
      fiber: +(result.fiber * multiplier).toFixed(1),
    });
    showToast('📷 已將識別餐點加入飲食紀錄');
    handleClose();
  };

  return (
    <ModalSheet open={open} title="AI 拍照識別食物" onClose={handleClose}>
      <div className="relative rounded-2xl overflow-hidden bg-slate-100 h-52 flex items-center justify-center border border-dashed border-gray-300">
        {!previewSrc ? (
          <div className="text-center px-4">
            <div className="w-12 h-12 rounded-full bg-cyan-50 text-cyan-500 flex items-center justify-center mx-auto mb-2">
              <Camera className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-gray-700">上傳餐點照片或點選下方範例測試</p>
            <label
              htmlFor="camera-file-input"
              className="mt-2.5 inline-flex items-center gap-1.5 bg-cyan-500 text-white text-xs font-semibold px-4 py-2 rounded-full cursor-pointer hover:bg-cyan-600"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>選擇照片 / 拍照</span>
            </label>
          </div>
        ) : (
          <img src={previewSrc} alt="待識別餐點照片" className="w-full h-full object-cover" />
        )}

        {/* 不加 capture="environment"，讓 iPhone 彈出原生選單自由選擇「拍照」或「照片圖庫」 */}
        <input
          ref={fileInputRef}
          id="camera-file-input"
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => handleFileChange(e.target.files?.[0])}
        />

        {scanning && (
          <div className="absolute inset-0 bg-slate-900/35 flex items-center justify-center">
            <div className="scan-line" />
            <span className="bg-slate-900/80 text-white text-xs font-semibold px-3.5 py-1.5 rounded-full">
              正在壓縮並辨識食物與份量...
            </span>
          </div>
        )}
      </div>

      {previewSrc && !scanning && (
        <div className="flex justify-end">
          <label
            htmlFor="camera-file-input"
            className="text-xs font-semibold text-cyan-600 hover:underline cursor-pointer"
          >
            重新選擇照片
          </label>
        </div>
      )}

      {/* 快速測試照片按鈕 */}
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-gray-500">或點選範例照片立即體驗：</p>
        <div className="grid grid-cols-3 gap-2">
          {(['breakfast', 'lunch', 'dinner'] as const).map((k) => {
            const sample = SAMPLE_CAMERA_RESULTS[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => handleSampleClick(k)}
                className="p-1.5 rounded-xl border border-gray-200 hover:border-cyan-400 text-center transition"
              >
                <img
                  src={sample.img}
                  alt={sample.shortLabel}
                  className="w-full h-14 object-cover rounded-lg"
                />
                <span className="block text-[11px] font-medium text-gray-700 mt-1 truncate">
                  {sample.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 辨識結果區 */}
      {result && !scanning && (
        <div className="space-y-3 bg-cyan-50/60 border border-cyan-100 rounded-2xl p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-block text-[10px] font-bold text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded-full">
                {result.isDemo ? '示範模式' : 'AI 辨識完成'} · 信心度{' '}
                {Math.round(result.confidence * 100)}%
              </span>
              <h4 className="text-base font-bold text-gray-900 mt-1">{result.name}</h4>
              {result.notes && <p className="text-[11px] text-gray-500 mt-0.5">{result.notes}</p>}
            </div>
            <div className="text-right shrink-0">
              <span className="text-xl font-extrabold text-orange-500">
                {Math.round(result.kcal * multiplier)}
              </span>
              <span className="text-xs text-gray-500"> kcal</span>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] bg-white rounded-xl p-2 text-gray-600">
            <div>
              <div className="font-bold text-sky-500">{(result.carbs * multiplier).toFixed(1)}g</div>
              <div>碳水</div>
            </div>
            <div>
              <div className="font-bold text-amber-500">{(result.protein * multiplier).toFixed(1)}g</div>
              <div>蛋白質</div>
            </div>
            <div>
              <div className="font-bold text-rose-500">{(result.fat * multiplier).toFixed(1)}g</div>
              <div>脂肪</div>
            </div>
            <div>
              <div className="font-bold text-teal-500">{(result.fiber * multiplier).toFixed(1)}g</div>
              <div>纖維</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-gray-600">份量調整</span>
            <div className="flex gap-1.5">
              {MULTIPLIERS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMultiplier(m)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                    multiplier === m
                      ? 'bg-cyan-500 text-white'
                      : 'bg-white text-gray-600 border border-gray-200'
                  }`}
                >
                  {m}份
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-gray-600">記錄至餐別</span>
            <select
              value={mealKey}
              onChange={(e) => setMealKey(e.target.value as MealKey)}
              className="bg-white border border-gray-200 rounded-xl px-3 py-1.5 font-semibold text-gray-700 focus:outline-none"
            >
              <option value="breakfast">早餐</option>
              <option value="lunch">午餐</option>
              <option value="dinner">晚餐</option>
              <option value="snack">加餐</option>
            </select>
          </div>

          <button
            type="button"
            onClick={handleConfirm}
            className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm"
          >
            確認加入飲食紀錄
          </button>
        </div>
      )}
    </ModalSheet>
  );
}
