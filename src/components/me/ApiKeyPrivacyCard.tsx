import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { getSavedApiKey, maskApiKey, saveApiKey } from '../../services/foodVisionApi';
import { useAppStore } from '../../store/useAppStore';

export function ApiKeyPrivacyCard() {
  const showToast = useAppStore((s) => s.showToast);

  const [savedKey, setSavedKey] = useState<string>(() => getSavedApiKey());
  const [draftKey, setDraftKey] = useState('');
  const [reveal, setReveal] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftKey.trim();
    if (!trimmed) {
      showToast('請先輸入有效的 Gemini API 金鑰');
      return;
    }
    saveApiKey(trimmed);
    setSavedKey(trimmed);
    setDraftKey('');
    setReveal(false);
    showToast('🔒 已安全儲存您的專屬 AI 金鑰');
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
            <h3 className="text-sm font-bold text-gray-800">AI 拍照辨識金鑰（隱私模式）</h3>
            <p className="text-[11px] text-gray-400">
              僅存於您手機本機，絕不寫入程式碼或備份檔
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

      <form onSubmit={handleSave} className="space-y-2">
        <div className="relative">
          <input
            type={reveal ? 'text' : 'password'}
            autoComplete="off"
            spellCheck={false}
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            placeholder={savedKey ? '輸入新金鑰以覆蓋原設定...' : '貼上您的 Gemini API 金鑰...'}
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
        <button
          type="submit"
          className="btn-cyan w-full py-2.5 rounded-full text-xs font-bold shadow-sm"
        >
          {savedKey ? '更新隱藏金鑰' : '安全儲存金鑰'}
        </button>
      </form>
    </section>
  );
}
