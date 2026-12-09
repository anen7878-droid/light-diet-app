import { Plus, Trash2, Utensils } from 'lucide-react';
import { MEAL_META } from '../../data/presetFoods';
import type { DayTotals } from '../../store/useAppStore';
import { useAppStore } from '../../store/useAppStore';
import type { DayLog, MealKey } from '../../types/diet';

interface MealsGridProps {
  log?: DayLog;
  totals: DayTotals;
  onAddMeal: (mealKey: MealKey) => void;
}

const MACRO_TARGETS = [
  { key: 'carbs' as const, label: '碳水', target: 180, dot: 'bg-sky-400', bar: 'bg-sky-400' },
  { key: 'fat' as const, label: '脂肪', target: 50, dot: 'bg-rose-400', bar: 'bg-rose-400' },
  { key: 'protein' as const, label: '蛋白質', target: 90, dot: 'bg-amber-400', bar: 'bg-amber-400' },
  { key: 'fiber' as const, label: '膳食纖維', target: 25, dot: 'bg-teal-400', bar: 'bg-teal-400' },
];

export function MealsGrid({ log, totals, onAddMeal }: MealsGridProps) {
  const removeFoodFromMeal = useAppStore((s) => s.removeFoodFromMeal);
  const showToast = useAppStore((s) => s.showToast);

  return (
    <section className="card-soft p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-xl bg-orange-50 text-orange-500 flex items-center justify-center">
            <Utensils className="w-4 h-4" />
          </span>
          <h2 className="text-base font-bold text-gray-800">飲食紀錄</h2>
        </div>
        <div className="text-right">
          <span className="text-xs text-gray-400">總計</span>
          <span className="text-lg font-extrabold text-gray-900 ml-1">{totals.kcal}</span>
          <span className="text-xs text-gray-400"> 大卡</span>
        </div>
      </div>

      {/* 四大營養素進度條 */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-2.5 bg-gray-50/80 rounded-2xl p-3">
        {MACRO_TARGETS.map((m) => {
          const val = totals[m.key];
          const pct = Math.min(100, Math.round((val / m.target) * 100));
          return (
            <div key={m.key}>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="flex items-center gap-1 text-gray-600">
                  <span className={`w-2 h-2 rounded-full ${m.dot}`} />
                  {m.label}
                </span>
                <span className="text-gray-500 font-medium">
                  {val}g / {m.target}g
                </span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full ${m.bar} rounded-full transition-all duration-300`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* 四餐卡片 2x2 */}
      <div className="grid grid-cols-2 gap-3">
        {MEAL_META.map((m) => {
          const items = log?.meals[m.key] || [];
          const mealKcal = Math.round(items.reduce((acc, x) => acc + (Number(x.kcal) || 0), 0));
          return (
            <div key={m.key} className="meal-card p-3.5 flex flex-col justify-between min-h-[126px]">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-gray-800 flex items-center gap-1">
                    <span>{m.icon}</span>
                    <span>{m.name}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddMeal(m.key)}
                    aria-label={`新增${m.name}`}
                    className="w-7 h-7 rounded-full bg-white text-orange-500 shadow-sm flex items-center justify-center hover:bg-orange-500 hover:text-white transition"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {items.length === 0 ? (
                  <p className="text-[11px] text-orange-800/50 mt-2">尚未記錄餐點</p>
                ) : (
                  <ul className="mt-2 space-y-1">
                    {items.map((item, idx) => (
                      <li
                        key={`${item.name}-${idx}`}
                        className="flex items-center justify-between gap-1 text-[11px] bg-white/75 rounded-lg px-2 py-1 text-gray-700"
                      >
                        <span className="truncate">{item.name}</span>
                        <button
                          type="button"
                          onClick={() => {
                            removeFoodFromMeal(m.key, idx);
                            showToast(`已移除「${item.name}」`);
                          }}
                          aria-label={`刪除${item.name}`}
                          className="text-gray-400 hover:text-rose-500 shrink-0 p-0.5"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="mt-2 pt-1.5 border-t border-orange-200/50 flex items-center justify-between text-[11px]">
                <span className="text-orange-900/60">{items.length} 項</span>
                <span className="font-bold text-orange-600">{mealKcal} kcal</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
