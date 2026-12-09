import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  GEMINI_IMAGE_MODELS,
  GEMINI_TEXT_MODELS,
  getAiModelConfig,
  getSavedApiKey,
  maskApiKey,
  saveAiModelConfig,
  saveApiKey,
} from '../../services/foodVisionApi';
import { useAppStore } from '../../store/useAppStore';

export function ApiKeyPrivacyCard() {
  const showToast = useAppStore((s) => s.showToast);

  const [savedKey, setSavedKey] = useState<string>(() => getSavedApiKey());
  const [draftKey, setDraftKey] = useState('');
  const [reveal, setReveal] = useState(false);
  const [model, setModel] = useState(() => getAiModelConfig().model);
  const [imageModel, setImageModel] = useState(() => getAiModelConfig().imageModel);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftKey.trim();
    if (trimmed) {
      saveApiKey(trimmed);
      setSavedKey(trimmed);
      setDraftKey('');
      setReveal(false);
    }
    saveAiModelConfig({ model, imageModel });
    showToast(trimmed ? '🔒 已安全儲存您的專屬 AI 金鑰與模型' : '已更新 AI 模型偏好設定');
  };

  const handleClear = () => {
    saveApiKey('');
    setSavedKey('');
    setDraftKey('');
    showToast('已清除本機儲存的 AI 金鑰');
  };

  return (
    <section className="card-soft p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-indigo-50 text-indigo-500 flex items-center justify-center shrink-0">
            <KeyRound className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-gray-800">AI 拍照辨識與生圖設定（隱私模式）</h3>
            <p className="text-[11px] text-gray-400">
              金鑰僅存於手機本機，絕不寫入程式碼或備份檔
            </p>
          </div>
        </div>
        {savedKey ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
            <ShieldCheck className="w-3 h-3" />
            已隱藏設定
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
            示範模式
          </span>
        )}
      </div>

      {savedKey && (
        <div className="flex items-center justify-between bg-gray-50 rounded-xl px-3 py-2 text-xs">
          <span className="text-gray-600 font-mono">目前金鑰：{maskApiKey(savedKey)}</span>
          <button
            type="button"
            onClick={handleClear}
            className="text-rose-500 hover:text-rose-600 inline-flex items-center gap-1 font-semibold"
          >
            <Trash2 className="w-3.5 h-3.5" />
            清除
          </button>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-2.5">
        <div className="relative">
          <input
            type={reveal ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder={savedKey ? '輸入新金鑰以覆蓋原設定...' : '貼上您的 Gemini API 金鑰 (AIzaSy...)...'}
            className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-cyan-400"
          />
          <button
            type="button"
            onClick={() => setReveal((v) => !v)}
            aria-label={reveal ? '隱藏金鑰' : '顯示金鑰'}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
          >
            {reveal ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-gray-500">辨識與食譜模型</label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-700"
          >
            {GEMINI_TEXT_MODELS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-semibold text-gray-500">菜色按需生圖模型</label>
          <select
            value={imageModel}
            onChange={(e) => setImageModel(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-700"
          >
            {GEMINI_IMAGE_MODELS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="btn-cyan w-full py-2.5 rounded-full text-xs font-bold shadow-sm"
        >
          {savedKey ? '儲存金鑰與模型設定' : '安全儲存設定'}
        </button>
      </form>
    </section>
  );
}
