import { AlarmClock, ChevronRight } from 'lucide-react';
import { FASTING_MODES } from '../../data/presetFoods';
import { useAppStore } from '../../store/useAppStore';

export function FastingCard() {
  const fasting = useAppStore((s) => s.fasting);
  const toggleFasting = useAppStore((s) => s.toggleFasting);
  const cycleFastingMode = useAppStore((s) => s.cycleFastingMode);
  const showToast = useAppStore((s) => s.showToast);

  const mode = FASTING_MODES[fasting.modeIndex] || FASTING_MODES[0];
  const hh = String(Math.floor(fasting.remainingSec / 3600)).padStart(2, '0');
  const mm = String(Math.floor((fasting.remainingSec % 3600) / 60)).padStart(2, '0');
  const ss = String(fasting.remainingSec % 60).padStart(2, '0');

  return (
    <div className="fasting-card p-4 flex flex-col justify-between min-h-[176px]">
      <div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <AlarmClock className="w-4 h-4 text-cyan-500" />
            <span className="text-sm font-bold text-gray-800">輕斷食</span>
          </div>
          <button
            type="button"
            onClick={() => {
              const nextIdx = (fasting.modeIndex + 1) % FASTING_MODES.length;
              cycleFastingMode();
              showToast(`已切換至 ${FASTING_MODES[nextIdx].label}`);
            }}
            className="text-gray-400 hover:text-gray-600 p-0.5"
            aria-label="切換輕斷食模式"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[11px] text-gray-500 mt-2">
          {fasting.running ? '斷食進行中' : '禁餐剩餘時間'}
        </p>
        <div className="mt-2 flex items-center justify-between gap-1 text-center font-mono">
          <span className="flex-1 bg-gray-100/90 text-gray-800 text-lg font-bold py-1.5 rounded-xl">
            {hh}
          </span>
          <span className="text-gray-400 font-bold">:</span>
          <span className="flex-1 bg-gray-100/90 text-gray-800 text-lg font-bold py-1.5 rounded-xl">
            {mm}
          </span>
          <span className="text-gray-400 font-bold">:</span>
          <span className="flex-1 bg-gray-100/90 text-gray-800 text-lg font-bold py-1.5 rounded-xl">
            {ss}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-gray-600">{mode.label}</span>
        <button
          type="button"
          onClick={() => {
            const nextRunning = !fasting.running;
            toggleFasting();
            showToast(nextRunning ? '輕斷食計時已開始！' : '輕斷食計時已暫停');
          }}
          className={`text-xs font-semibold px-3.5 py-1.5 rounded-full shadow-sm transition ${
            fasting.running ? 'bg-rose-500 text-white' : 'btn-cyan'
          }`}
        >
          {fasting.running ? '暫停' : '打卡'}
        </button>
      </div>
    </div>
  );
}
