import { useState } from 'react';
import { WORKOUT_TYPES } from '../../data/workoutTypes';
import { useAppStore } from '../../store/useAppStore';
import { ModalSheet } from '../layout/ModalSheet';

interface WorkoutModalProps {
  open: boolean;
  onClose: () => void;
}

export function WorkoutModal({ open, onClose }: WorkoutModalProps) {
  const addWorkout = useAppStore((s) => s.addWorkout);
  const showToast = useAppStore((s) => s.showToast);

  const [selectedId, setSelectedId] = useState(WORKOUT_TYPES[0].id);
  const [mins, setMins] = useState(30);

  const currentType = WORKOUT_TYPES.find((w) => w.id === selectedId) || WORKOUT_TYPES[0];
  const estKcal = Math.round(mins * currentType.kcalPerMin);

  return (
    <ModalSheet open={open} title="記錄運動鍛鍊" onClose={onClose}>
      <div className="grid grid-cols-3 gap-2">
        {WORKOUT_TYPES.map((w) => {
          const active = w.id === selectedId;
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => setSelectedId(w.id)}
              className={`p-3 rounded-2xl border text-center transition ${
                active
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold'
                  : 'border-gray-200 bg-white text-gray-600'
              }`}
            >
              <div className="text-xl">{w.icon}</div>
              <div className="text-xs mt-1">{w.name}</div>
            </button>
          );
        })}
      </div>

      <div className="bg-gray-50 rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-gray-600">運動時長</span>
          <span className="text-base font-extrabold text-emerald-600">{mins} 分鐘</span>
        </div>
        <input
          type="range"
          min={5}
          max={120}
          step={5}
          value={mins}
          onChange={(e) => setMins(Number(e.target.value))}
          className="w-full accent-emerald-500"
        />
        <div className="flex items-center justify-between text-xs text-gray-500 pt-1">
          <span>預估消耗熱量</span>
          <span className="text-lg font-extrabold text-gray-900">{estKcal} kcal</span>
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          addWorkout({
            name: currentType.name,
            icon: currentType.icon,
            mins,
            kcal: estKcal,
          });
          showToast(`🏃 已記錄 ${currentType.name} ${mins} 分鐘 (-${estKcal} kcal)`);
          onClose();
        }}
        className="w-full py-3.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-bold shadow-sm transition"
      >
        加入運動紀錄
      </button>
    </ModalSheet>
  );
}
