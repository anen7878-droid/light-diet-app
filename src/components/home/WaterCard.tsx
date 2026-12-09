import { ChevronRight, CupSoda, Droplet } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';

interface WaterCardProps {
  waterMl: number;
  dailyWaterGoal: number;
  onOpenModal: () => void;
}

export function WaterCard({ waterMl, dailyWaterGoal, onOpenModal }: WaterCardProps) {
  const addWater = useAppStore((s) => s.addWater);
  const showToast = useAppStore((s) => s.showToast);

  const waveHeight = Math.min(88, Math.max(18, Math.round((waterMl / Math.max(1, dailyWaterGoal)) * 88)));

  return (
    <div className="water-card p-4 flex flex-col justify-between min-h-[176px]">
      <div className="water-wave-fill" style={{ height: `${waveHeight}%` }} />
      <div className="relative z-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <CupSoda className="w-4 h-4 text-cyan-500" />
            <span className="text-sm font-bold text-gray-800">喝水</span>
          </div>
          <button
            type="button"
            onClick={onOpenModal}
            className="text-gray-400 hover:text-gray-600 p-0.5"
            aria-label="詳細喝水紀錄"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-3 flex items-baseline gap-1">
          <span className="text-2xl font-extrabold text-gray-900">{waterMl}</span>
          <span className="text-xs text-gray-500">ml</span>
        </div>
        <p className="text-[11px] text-gray-500 mt-0.5">目標 {dailyWaterGoal} ml</p>
      </div>

      <div className="relative z-10 mt-3 flex justify-end">
        <button
          type="button"
          onClick={() => {
            addWater(250);
            showToast('💧 已記錄喝水 +250 ml');
          }}
          className="bg-white/95 text-cyan-600 text-xs font-bold px-3 py-1.5 rounded-full shadow-sm hover:bg-white flex items-center gap-1 transition"
        >
          <Droplet className="w-3.5 h-3.5" />
          <span>+250ml</span>
        </button>
      </div>
    </div>
  );
}
