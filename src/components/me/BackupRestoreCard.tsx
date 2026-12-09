import { Download, Upload } from 'lucide-react';
import { useRef } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { BackupPayload } from '../../types/diet';

export function BackupRestoreCard() {
  const exportBackup = useAppStore((s) => s.exportBackup);
  const importBackup = useAppStore((s) => s.importBackup);
  const showToast = useAppStore((s) => s.showToast);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleExport = () => {
    const payload = exportBackup();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `light-diet-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('已匯出 JSON 備份檔（不含私密金鑰）');
  };

  const handleImportFile = async (file?: File) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      const ok = importBackup(parsed);
      if (ok) {
        showToast('✅ 已成功還原備份資料！');
      } else {
        showToast('備份檔格式不正確，無法還原');
      }
    } catch {
      showToast('讀取備份檔失敗，請確認為有效 JSON 檔案');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <section className="card-soft p-4 space-y-2.5">
      <div>
        <h3 className="text-sm font-bold text-gray-800">資料備份與還原</h3>
        <p className="text-[11px] text-gray-400 mt-0.5">
          定期匯出 JSON 檔案保存於 iPhone「檔案」，可防止瀏覽器長期未開啟清除資料（備份檔不包含 AI 金鑰）。
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleExport}
          className="py-2.5 px-3 rounded-2xl bg-cyan-50 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition inline-flex items-center justify-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          匯出 JSON 備份
        </button>
        <label className="py-2.5 px-3 rounded-2xl bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 transition inline-flex items-center justify-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          匯入還原
          <input
            ref={inputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleImportFile(e.target.files?.[0])}
          />
        </label>
      </div>
    </section>
  );
}
