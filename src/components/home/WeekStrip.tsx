import { ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatDateISO, getTodayISO, useAppStore } from '../../store/useAppStore';
import type { WeekDayInfo } from '../../types/diet';

interface WeekStripProps {
  days: WeekDayInfo[];
  expanded: boolean;
  onToggleExpand: () => void;
}

interface CalendarCell {
  date: string;
  dayNum: number;
  inCurrentMonth: boolean;
}

const WEEKDAY_HEADERS = ['一', '二', '三', '四', '五', '六', '日'];

function parseISODate(iso: string): { year: number; month: number } {
  const [y, m] = iso.split('-').map(Number);
  if (!y || !m) {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  }
  return { year: y, month: m - 1 };
}

function buildMonthGrid(year: number, month: number): CalendarCell[] {
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  // 週一為 0，週日為 6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const totalDays = lastDay.getDate();
  const totalCells = Math.ceil((startOffset + totalDays) / 7) * 7;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cur = new Date(year, month, 1 - startOffset + i);
    cells.push({
      date: formatDateISO(cur),
      dayNum: cur.getDate(),
      inCurrentMonth: cur.getMonth() === month && cur.getFullYear() === year,
    });
  }
  return cells;
}

export function WeekStrip({ days, expanded, onToggleExpand }: WeekStripProps) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const setSelectedDate = useAppStore((s) => s.setSelectedDate);

  const todayISO = getTodayISO();
  const initialYM = parseISODate(selectedDate);
  const [viewYear, setViewYear] = useState(initialYM.year);
  const [viewMonth, setViewMonth] = useState(initialYM.month);

  useEffect(() => {
    const { year, month } = parseISODate(selectedDate);
    setViewYear(year);
    setViewMonth(month);
  }, [selectedDate]);

  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const hasDayData = (dateISO: string): boolean => {
    const log = dailyLogs[dateISO];
    if (!log) return false;
    return (
      log.waterMl > 0 ||
      log.workouts.length > 0 ||
      Object.values(log.meals).some((arr) => arr.length > 0)
    );
  };

  const handlePrevMonth = () => {
    const d = new Date(viewYear, viewMonth - 1, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleNextMonth = () => {
    const d = new Date(viewYear, viewMonth + 1, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  };

  const handleGoToday = () => {
    const { year, month } = parseISODate(todayISO);
    setViewYear(year);
    setViewMonth(month);
    setSelectedDate(todayISO);
  };

  const handleSelectDate = (dateISO: string) => {
    setSelectedDate(dateISO);
  };

  return (
    <section aria-label="選擇日期" className="pt-1">
      {/* 單週模式：收合時顯示 7 日週曆 */}
      {!expanded && (
        <div className="grid grid-cols-7 gap-1 text-center">
          {days.map((d) => {
            const active = d.date === selectedDate;
            const isToday = d.date === todayISO;
            const hasData = hasDayData(d.date);

            return (
              <button
                key={d.date}
                type="button"
                onClick={() => handleSelectDate(d.date)}
                className={`flex flex-col items-center py-2 rounded-2xl transition ${
                  active
                    ? 'bg-gray-900 text-white shadow-sm'
                    : isToday
                      ? 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-400'
                      : 'text-gray-600 hover:bg-white/70'
                }`}
              >
                <span
                  className={`text-[11px] ${
                    active ? 'text-gray-300' : isToday ? 'text-cyan-600 font-medium' : 'text-gray-400'
                  }`}
                >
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
      )}

      {/* 完整月曆模式：平滑展開動畫 */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
        }`}
      >
        <div className="overflow-hidden">
          <div className="card-soft p-3.5 space-y-2.5">
            {/* 月份導覽與回到今天 */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handlePrevMonth}
                  aria-label="上個月"
                  className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-600 flex items-center justify-center transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-bold text-gray-800 px-1.5 min-w-[92px] text-center">
                  {viewYear}年 {viewMonth + 1}月
                </span>
                <button
                  type="button"
                  onClick={handleNextMonth}
                  aria-label="下個月"
                  className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 text-gray-600 flex items-center justify-center transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleGoToday}
                className="text-xs font-semibold text-cyan-700 bg-cyan-50 hover:bg-cyan-100 px-3 py-1.5 rounded-full transition"
              >
                回到今天
              </button>
            </div>

            {/* 星期標題列 */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {WEEKDAY_HEADERS.map((w) => (
                <span key={w} className="text-[11px] font-medium text-gray-400 py-0.5">
                  {w}
                </span>
              ))}
            </div>

            {/* 月曆日期格 */}
            <div className="grid grid-cols-7 gap-1 text-center">
              {monthCells.map((cell) => {
                const active = cell.date === selectedDate;
                const isToday = cell.date === todayISO;
                const hasData = hasDayData(cell.date);

                return (
                  <button
                    key={cell.date}
                    type="button"
                    onClick={() => handleSelectDate(cell.date)}
                    className={`flex flex-col items-center justify-center py-1.5 rounded-xl transition ${
                      active
                        ? 'bg-gray-900 text-white shadow-sm'
                        : isToday
                          ? 'bg-cyan-50 text-cyan-700 ring-1 ring-cyan-400'
                          : cell.inCurrentMonth
                            ? 'text-gray-700 hover:bg-gray-100/80'
                            : 'text-gray-300 hover:bg-gray-50'
                    }`}
                  >
                    <span className="text-xs font-bold leading-5">{cell.dayNum}</span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                        hasData
                          ? active
                            ? 'bg-cyan-400'
                            : cell.inCurrentMonth
                              ? 'bg-cyan-500'
                              : 'bg-cyan-300'
                          : 'bg-transparent'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* 置中展開／收合切換按鈕 */}
      <div className="flex justify-center mt-1.5">
        <button
          type="button"
          onClick={onToggleExpand}
          aria-expanded={expanded}
          aria-label={expanded ? '收合為單週模式' : '展開完整月曆'}
          className="inline-flex items-center gap-1 px-4 py-1 rounded-full bg-white/80 hover:bg-white text-gray-400 hover:text-gray-600 shadow-xs border border-gray-100 transition"
        >
          <ChevronDown
            className={`w-4 h-4 transition-transform duration-300 ${expanded ? 'rotate-180' : ''}`}
          />
        </button>
      </div>
    </section>
  );
}
