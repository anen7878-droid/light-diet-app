import { Camera, KeyRound, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { SAMPLE_CAMERA_RESULTS } from '../../data/recipes';
import {
  analyzeFoodPhoto,
  compressImageDual,
  GEMINI_TEXT_MODELS,
  getAiModelConfig,
  getSavedApiKey,
  maskApiKey,
  saveAiModelConfig,
  saveApiKey,
} from '../../services/foodVisionApi';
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
  const [thumbSrc, setThumbSrc] = useState<string>('');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<CameraAnalysisResult | null>(null);
  const [editedName, setEditedName] = useState('');
  const [multiplier, setMultiplier] = useState<number>(1);
  const [mealKey, setMealKey] = useState<MealKey>('lunch');

  // 快速設定金鑰區
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [savedKey, setSavedKey] = useState(() => getSavedApiKey());
  const [draftKey, setDraftKey] = useState('');
  const [model, setModel] = useState(() => getAiModelConfig().model);

  const resetState = () => {
    setPreviewSrc('');
    setThumbSrc('');
    setScanning(false);
    setResult(null);
    setEditedName('');
    setMultiplier(1);
    setMealKey('lunch');
    setShowKeyPanel(false);
    setSavedKey(getSavedApiKey());
    setModel(getAiModelConfig().model);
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
      const { base64, mimeType, previewDataUrl, thumbDataUrl } = await compressImageDual(file);
      setPreviewSrc(previewDataUrl);
      setThumbSrc(thumbDataUrl);
      const analyzed = await analyzeFoodPhoto(base64, mimeType);
      setResult(analyzed);
      setEditedName(analyzed.name);
      setMealKey(analyzed.meal || 'lunch');
      setMultiplier(1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '讀取照片失敗，請改選其他圖片或點選範例照片');
    } finally {
      setScanning(false);
    }
  };

  const handleSampleClick = (key: 'breakfast' | 'lunch' | 'dinner') => {
    const sample = SAMPLE_CAMERA_RESULTS[key];
    setPreviewSrc(sample.img);
    setThumbSrc(sample.img);
    setResult(null);
    setScanning(true);
    setTimeout(() => {
      setScanning(false);
      setResult(sample);
      setEditedName(sample.name);
      setMealKey(sample.meal || 'lunch');
      setMultiplier(1);
    }, 550);
  };

  const handleConfirm = () => {
    if (!result) return;
    const finalName = editedName.trim() || result.name;
    addFoodToMeal(mealKey, {
      name: `${finalName}${multiplier !== 1 ? ` (${multiplier}份)` : ''}`,
      kcal: Math.round(result.kcal * multiplier),
      carbs: +(result.carbs * multiplier).toFixed(1),
      protein: +(result.protein * multiplier).toFixed(1),
      fat: +(result.fat * multiplier).toFixed(1),
      fiber: +(result.fiber * multiplier).toFixed(1),
      photo: thumbSrc || previewSrc || undefined,
    });
    showToast('📷 已將識別餐點與照片加入飲食紀錄');
    handleClose();
  };

  const handleQuickSaveKey = (e: React.FormEvent) => {
    e.preventDefault();
    if (draftKey.trim()) {
      saveApiKey(draftKey.trim());
      setSavedKey(draftKey.trim());
      setDraftKey('');
    }
    const prevCfg = getAiModelConfig();
    saveAiModelConfig({ ...prevCfg, model });
    setShowKeyPanel(false);
    showToast('🔒 已更新 AI 金鑰與辨識模型設定');
  };

  return (
    <ModalSheet open={open} title="AI 拍照識別食物" onClose={handleClose}>
      {/* 金鑰狀態列 */}
      <div className="flex items-center justify-between bg-gray-50 rounded-2xl px-3.5 py-2 text-xs">
        <div className="flex items-center gap-1.5 text-gray-600">
          <KeyRound className="w-3.5 h-3.5 text-indigo-500" />
          <span>{savedKey ? `已設定金鑰 (${maskApiKey(savedKey)})` : '未設定金鑰（請先填入才能辨識）'}</span>
        </div>
        <button
          type="button"
          onClick={() => setShowKeyPanel((v) => !v)}
          className="text-cyan-600 font-semibold hover:underline"
        >
          {showKeyPanel ? '收合' : '設定金鑰'}
        </button>
      </div>

      {showKeyPanel && (
        <form onSubmit={handleQuickSaveKey} className="bg-indigo-50/60 border border-indigo-100 rounded-2xl p-3 space-y-2.5">
          <div>
            <label className="text-[11px] font-semibold text-gray-600">Gemini API Key（僅存於手機本機）</label>
            <input
              type="password"
              autoComplete="off"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder={savedKey ? '留空表示保留原金鑰，或輸入新金鑰...' : '貼上您的 AIzaSy... 金鑰'}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white border border-gray-200"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-gray-600">辨識模型</label>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-white border border-gray-200"
            >
              {GEMINI_TEXT_MODELS.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            {savedKey && (
              <button
                type="button"
                onClick={() => {
                  saveApiKey('');
                  setSavedKey('');
                  setDraftKey('');
                  showToast('已清除本機金鑰');
                }}
                className="px-3 py-2 rounded-full bg-white text-rose-500 text-xs font-semibold border border-rose-100"
              >
                清除金鑰
              </button>
            )}
            <button type="submit" className="flex-1 btn-cyan py-2 rounded-full text-xs font-bold">
              儲存設定
            </button>
          </div>
        </form>
      )}

      {/* 預覽區 */}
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
            <div className="flex-1 min-w-0">
              <span className="inline-block text-[10px] font-bold text-cyan-700 bg-cyan-100 px-2 py-0.5 rounded-full">
                AI 辨識完成 · 信心度{' '}
                {Math.round(result.confidence * 100)}%
              </span>
              <input
                type="text"
                value={editedName}
                onChange={(e) => setEditedName(e.target.value)}
                aria-label="餐點名稱"
                className="mt-1.5 w-full px-2.5 py-1.5 rounded-xl bg-white border border-cyan-200 font-bold text-gray-900 focus:outline-none focus:border-cyan-400"
              />
              {result.notes && <p className="text-[11px] text-gray-500 mt-1">{result.notes}</p>}
            </div>
            <div className="text-right shrink-0 pt-5">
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
