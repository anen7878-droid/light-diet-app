import { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { ModalSheet } from '../layout/ModalSheet';

interface WeightModalProps {
  open: boolean;
  onClose: () => void;
}

export function WeightModal({ open, onClose }: WeightModalProps) {
  const currentWeightKg = useAppStore((s) => s.profile.currentWeightKg);
  const selectedDate = useAppStore((s) => s.selectedDate);
  const logWeight = useAppStore((s) => s.logWeight);
  const showToast = useAppStore((s) => s.showToast);

  const [kg, setKg] = useState(currentWeightKg.toFixed(1));
  const [date, setDate] = useState(selectedDate);

  useEffect(() => {
    if (open) {
      setKg(currentWeightKg.toFixed(1));
      setDate(selectedDate);
    }
  }, [open, currentWeightKg, selectedDate]);

  return (
    <ModalSheet open={open} title="記錄當前體重" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const num = Number(kg);
          if (!num || !date) return;
          logWeight(date, num);
          showToast(`已記錄體重 ${num.toFixed(1)} kg`);
          onClose();
        }}
      >
        <div>
          <label className="text-xs font-semibold text-gray-600">體重 (kg)</label>
          <input
            type="number"
            step="0.1"
            min={25}
            max={250}
            required
            value={kg}
            onChange={(e) => setKg(e.target.value)}
            className="mt-1 w-full px-4 py-3 rounded-2xl bg-gray-50 border border-gray-200 font-bold text-center focus:outline-none focus:border-cyan-400"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600">紀錄日期</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full px-4 py-2.5 rounded-2xl bg-gray-50 border border-gray-200"
          />
        </div>
        <button type="submit" className="btn-cyan w-full py-3.5 rounded-full text-sm font-bold shadow-sm">
          儲存體重紀錄
        </button>
      </form>
    </ModalSheet>
  );
}
