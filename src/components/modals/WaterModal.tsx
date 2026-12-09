import { useAppStore } from '../../store/useAppStore';
import { ModalSheet } from '../layout/ModalSheet';

interface WaterModalProps {
  open: boolean;
  onClose: () => void;
}

export function WaterModal({ open, onClose }: WaterModalProps) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const waterMl = useAppStore((s) => s.dailyLogs[selectedDate]?.waterMl || 0);
  const dailyWaterGoal = useAppStore((s) => s.profile.dailyWaterGoal);
  const addWater = useAppStore((s) => s.addWater);
  const clearWater = useAppStore((s) => s.clearWater);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <ModalSheet open={open} title="喝水紀錄" onClose={onClose}>
      <div className="text-center py-2">
        <div className="text-4xl font-extrabold text-cyan-600">
          {waterMl} <span className="text-base font-normal text-gray-400">ml</span>
        </div>
        <p className="text-xs text-gray-400 mt-1">每日目標 {dailyWaterGoal} ml</p>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {[150, 250, 500].map((ml) => (
          <button
            key={ml}
            type="button"
            onClick={() => {
              addWater(ml);
              showToast(`💧 已加入 ${ml} ml`);
            }}
            className="py-3 rounded-2xl bg-cyan-50 text-cyan-700 font-bold text-sm hover:bg-cyan-100 transition"
          >
            +{ml} ml
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            addWater(-250);
            showToast('已減少 250 ml');
          }}
          className="flex-1 py-2.5 rounded-full bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200 transition"
        >
          減去 250 ml
        </button>
        <button
          type="button"
          onClick={() => {
            clearWater();
            showToast('已歸零今日飲水');
          }}
          className="flex-1 py-2.5 rounded-full bg-rose-50 text-rose-600 text-xs font-semibold hover:bg-rose-100 transition"
        >
          歸零今日飲水
        </button>
      </div>
    </ModalSheet>
  );
}
