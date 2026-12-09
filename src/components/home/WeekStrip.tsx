import { useAppStore } from '../../store/useAppStore';
import type { WeekDayInfo } from '../../types/diet';

interface WeekStripProps {
  days: WeekDayInfo[];
}

export function WeekStrip({ days }: WeekStripProps) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);

  return (
    <section aria-label="選擇日期" className="pt-1">
      <div className="grid grid-cols-7 gap-1 text-center">
        {days.map((d) => {
          const active = d.date === selectedDate;
          const log = dailyLogs[d.date];
          const hasData =
            !!log &&
            (log.waterMl > 0 ||
              log.workouts.length > 0 ||
              Object.values(log.meals).some((arr) => arr.length > 0));

          return (
            <button
              key={d.date}
              type="button"
              onClick={() => setSelectedDate(d.date)}
              className={`flex flex-col items-center py-2 rounded-2xl transition ${
                active ? 'bg-gray-900 text-white shadow-sm' : 'text-gray-600 hover:bg-white/70'
              }`}
            >
              <span className={`text-[11px] ${active ? 'text-gray-300' : 'text-gray-400'}`}>
                {d.weekday}
              </span>
              <span className="text-sm font-bold mt-0.5">{d.dayNum}</span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-1 ${
                  hasData ? (active ? 'bg-cyan-400' : 'bg-cyan-500') : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>
    </section>
  );
}
