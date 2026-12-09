import type { DayTotals } from '../../store/useAppStore';

interface CalorieCardProps {
  totals: DayTotals;
  dailyKcalGoal: number;
  onOpenInfo: () => void;
}

export function CalorieCard({ totals, dailyKcalGoal, onOpenInfo }: CalorieCardProps) {
  const recommended = dailyKcalGoal + totals.burnKcal;
  const remaining = recommended - totals.kcal;
  const isOver = remaining < 0;
  const pct = recommended > 0 ? Math.min(100, Math.round((totals.kcal / recommended) * 100)) : 0;

  return (
    <section className="card-soft p-5 relative overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-orange-500 text-base leading-none">🔥</span>
            <span className="text-sm font-semibold text-gray-700">
              {isOver ? '已超出預算' : '還可攝入'}
            </span>
            <button
              type="button"
              onClick={onOpenInfo}
              className="w-4 h-4 rounded-full bg-orange-400 text-white text-[10px] font-bold inline-flex items-center justify-center hover:bg-orange-500"
              aria-label="熱量計算說明"
            >
              ?
            </button>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span
              className={`text-4xl font-extrabold tracking-tight ${
                isOver ? 'text-rose-500' : 'text-gray-900'
              }`}
            >
              {Math.abs(remaining)}
            </span>
            <span className="text-sm font-medium text-gray-500">kcal</span>
          </div>
          <div className="mt-3 flex items-center gap-5">
            <div>
              <div className="text-sm font-bold text-gray-700">
                <span>{totals.kcal}</span>{' '}
                <span className="text-xs font-normal text-gray-400">kcal</span>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">攝入</div>
            </div>
            <div className="h-6 w-px bg-gray-100" />
            <div>
              <div className="text-sm font-bold text-gray-700">
                <span>{totals.burnKcal}</span>{' '}
                <span className="text-xs font-normal text-gray-400">kcal</span>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">消耗</div>
            </div>
          </div>
        </div>
        <div className="w-32 shrink-0 flex flex-col items-end">
          <img
            src="/images/hero_salmon.jpg"
            alt="輕食餐點示意圖"
            className="w-32 h-24 object-cover rounded-2xl shadow-sm border border-gray-100"
          />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-2.5">
        <span className="text-xs font-bold text-cyan-600 bg-cyan-50 px-2.5 py-0.5 rounded-full shrink-0">
          {pct}%
        </span>
        <div className="flex-1 h-2.5 bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: isOver
                ? 'linear-gradient(90deg, #fb7185, #f43f5e)'
                : 'linear-gradient(90deg, #32dce3, #17c3cc)',
            }}
          />
        </div>
        <span className="text-[11px] text-gray-400 shrink-0">目標 {recommended}</span>
      </div>
    </section>
  );
}
