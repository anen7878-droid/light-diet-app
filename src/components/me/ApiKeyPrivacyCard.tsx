import { Eye, EyeOff, KeyRound, ShieldCheck, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_TEXT_MODEL,
  fetchAvailableGeminiModels,
  GEMINI_TEXT_MODELS,
  getAiModelConfig,
  getSavedApiKey,
  maskApiKey,
  saveAiModelConfig,
  saveApiKey,
  testGeminiConnection,
  type TextModelOption,
} from '../../services/foodVisionApi';
import { useAppStore } from '../../store/useAppStore';

export function ApiKeyPrivacyCard() {
  const showToast = useAppStore((s) => s.showToast);

  const [savedKey, setSavedKey] = useState<string>(() => getSavedApiKey());
  const [draftKey, setDraftKey] = useState('');
  const [reveal, setReveal] = useState(false);
  const [model, setModel] = useState(() => getAiModelConfig().model);
  const [modelOptions, setModelOptions] = useState<TextModelOption[]>(GEMINI_TEXT_MODELS);
  const [isDynamicModels, setIsDynamicModels] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const syncModels = useCallback(async (apiKey: string) => {
    const key = apiKey.trim();
    if (!key) {
      setModelOptions(GEMINI_TEXT_MODELS);
      setIsDynamicModels(false);
      return;
    }
    setLoadingModels(true);
    const { models, isDynamic } = await fetchAvailableGeminiModels(key);
    setModelOptions(models);
    setIsDynamicModels(isDynamic);
    setModel((prev) => {
      if (models.some((m) => m.value === prev)) return prev;
      if (models.some((m) => m.value === DEFAULT_TEXT_MODEL)) return DEFAULT_TEXT_MODEL;
      return models[0]?.value || DEFAULT_TEXT_MODEL;
    });
    setLoadingModels(false);
  }, []);

  useEffect(() => {
    if (savedKey) {
      void syncModels(savedKey);
    }
  }, [savedKey, syncModels]);

  const handleTest = async () => {
    const keyToTest = draftKey.trim() || savedKey;
    setTesting(true);
    setTestResult(null);
    const [result] = await Promise.all([
      testGeminiConnection(keyToTest, model),
      syncModels(keyToTest),
    ]);
    setTestResult(result);
    setTesting(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftKey.trim();
    if (trimmed) {
      saveApiKey(trimmed);
      setSavedKey(trimmed);
      setDraftKey('');
      setReveal(false);
    }
    saveAiModelConfig({ model });
    showToast(trimmed ? '🔒 已安全儲存您的專屬 AI 金鑰與模型' : '已更新 AI 模型偏好設定');
  };

  const handleClear = () => {
    saveApiKey('');
    setSavedKey('');
    setDraftKey('');
    setModelOptions(GEMINI_TEXT_MODELS);
    setIsDynamicModels(false);
    setModel((prev) =>
      GEMINI_TEXT_MODELS.some((m) => m.value === prev) ? prev : DEFAULT_TEXT_MODEL
    );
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
            <h3 className="text-sm font-bold text-gray-800">AI 金鑰與模型設定（隱私模式）</h3>
            <p className="text-[11px] text-gray-400">
              金鑰僅存於手機本機，絕不寫入程式碼或備份檔
            </p>
          </div>
        </div>
        {savedKey ? (
          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full shrink-0">
            <ShieldCheck className="w-3 h-3" />
            已啟用
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-gray-500 bg-gray-100 px-2 py-0.5 rounded-full shrink-0">
            未設定金鑰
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
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-semibold text-gray-500">辨識與食譜模型</label>
            <span className="text-[10px] text-gray-400">
              {loadingModels
                ? '讀取可用模型中…'
                : isDynamicModels
                  ? `已同步 ${modelOptions.length} 支可用模型`
                  : '預設精選清單'}
            </span>
          </div>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-700"
          >
            {modelOptions.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex gap-2">
          <button
            type="submit"
            className="btn-cyan flex-1 min-h-[44px] py-2.5 rounded-full text-base font-bold shadow-sm"
          >
            {savedKey ? '儲存金鑰與模型設定' : '安全儲存設定'}
          </button>
          <button
            type="button"
            onClick={handleTest}
            disabled={testing}
            className="min-h-[44px] px-5 rounded-full text-base font-bold border border-cyan-400 text-cyan-600 bg-white disabled:opacity-60"
          >
            {testing ? '測試中…' : '測試 API'}
          </button>
        </div>

        {testResult && (
          <p
            className={`text-sm font-semibold break-words ${testResult.ok ? 'text-emerald-600' : 'text-rose-500'}`}
          >
            {testResult.ok ? '✅ ' : '❌ '}
            {testResult.message}
          </p>
        )}
      </form>
    </section>
  );
}
