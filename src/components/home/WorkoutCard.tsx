import { Activity, Dumbbell, Trash2 } from 'lucide-react';
import type { DayTotals } from '../../store/useAppStore';
import { useAppStore } from '../../store/useAppStore';
import type { WorkoutEntry } from '../../types/diet';

interface WorkoutCardProps {
  workouts: WorkoutEntry[];
  totals: DayTotals;
  onOpenWorkout: () => void;
}

export function WorkoutCard({ workouts, totals, onOpenWorkout }: WorkoutCardProps) {
  const removeWorkout = useAppStore((s) => s.removeWorkout);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <section className="card-soft p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-emerald-50 text-emerald-500 flex items-center justify-center">
            <Activity className="w-4 h-4" />
          </span>
          <h2 className="text-base font-bold text-gray-800">運動紀錄</h2>
        </div>
        <span className="text-[11px] text-gray-400">自動計入當日熱量消耗</span>
      </div>

      <div className="workout-box p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white shadow-sm flex items-center justify-center text-emerald-500">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-extrabold text-gray-900">{totals.workoutMins}</span>
                <span className="text-xs font-medium text-gray-600">分鐘</span>
              </div>
              <div className="text-xs text-gray-500 mt-0.5 flex items-center gap-3">
                <span>
                  消耗 <strong className="text-gray-700">{totals.burnKcal}</strong> kcal
                </span>
                <span>
                  次數 <strong className="text-gray-700">x{workouts.length}</strong>
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenWorkout}
            className="bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold px-3.5 py-2 rounded-full shadow-sm transition shrink-0"
          >
            去記錄 &gt;
          </button>
        </div>

        {workouts.length > 0 && (
          <div className="mt-3 space-y-1.5">
            {workouts.map((w, idx) => (
              <div
                key={`${w.name}-${idx}`}
                className="flex items-center justify-between bg-white/85 rounded-xl px-3 py-2 text-xs"
              >
                <span className="font-semibold text-gray-700">
                  {w.icon} {w.name} · {w.mins} 分鐘
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-emerald-600">-{w.kcal} kcal</span>
                  <button
                    type="button"
                    onClick={() => {
                      removeWorkout(idx);
                      showToast(`已刪除「${w.name}」`);
                    }}
                    aria-label={`刪除${w.name}`}
                    className="text-gray-400 hover:text-rose-500 p-0.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
