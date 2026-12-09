import { ChevronDown, List } from 'lucide-react';
import { useState } from 'react';
import { computeDayTotalsFromLog, getCurrentWeekDays, useAppStore } from '../../store/useAppStore';
import type { FoodItem, MealKey } from '../../types/diet';
import { CalorieCard } from './CalorieCard';
import { FastingCard } from './FastingCard';
import { MealsGrid } from './MealsGrid';
import { WaterCard } from './WaterCard';
import { WeekStrip } from './WeekStrip';
import { WorkoutCard } from './WorkoutCard';

interface HomeTabProps {
  onOpenDailySummary: () => void;
  onOpenCalorieInfo: () => void;
  onOpenWaterModal: () => void;
  onOpenFoodModal: (mealKey: MealKey) => void;
  onEditFood: (mealKey: MealKey, index: number, food: FoodItem) => void;
  onOpenWorkoutModal: () => void;
}

export function HomeTab({
  onOpenDailySummary,
  onOpenCalorieInfo,
  onOpenWaterModal,
  onOpenFoodModal,
  onEditFood,
  onOpenWorkoutModal,
}: HomeTabProps) {
  const selectedDate = useAppStore((s) => s.selectedDate);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const profile = useAppStore((s) => s.profile);
  const [calendarExpanded, setCalendarExpanded] = useState(false);

  const weekDays = getCurrentWeekDays(selectedDate);
  const currentDay = weekDays.find((d) => d.date === selectedDate) || weekDays[0];
  const log = dailyLogs[selectedDate];
  const totals = computeDayTotalsFromLog(log);

  return (
    <main className="px-4 pt-5 space-y-4">
      <header className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setCalendarExpanded((v) => !v)}
          aria-expanded={calendarExpanded}
          className="text-left group focus:outline-none"
        >
          <div className="flex items-center gap-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-gray-900">{currentDay.label}</h1>
            <ChevronDown
              className={`w-4 h-4 text-gray-400 group-hover:text-gray-600 transition-transform duration-300 ${
                calendarExpanded ? 'rotate-180' : ''
              }`}
            />
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{currentDay.fullSub}</p>
        </button>
        <button
          type="button"
          onClick={onOpenDailySummary}
          className="w-10 h-10 rounded-full bg-white/90 shadow-sm flex items-center justify-center text-gray-700 hover:bg-white transition"
          aria-label="今日紀錄總覽"
        >
          <List className="w-5 h-5" />
        </button>
      </header>

      <WeekStrip
        days={weekDays}
        expanded={calendarExpanded}
        onToggleExpand={() => setCalendarExpanded((v) => !v)}
      />

      <CalorieCard
        totals={totals}
        dailyKcalGoal={profile.dailyKcalGoal}
        onOpenInfo={onOpenCalorieInfo}
      />

      <section className="grid grid-cols-2 gap-3">
        <FastingCard />
        <WaterCard
          waterMl={totals.waterMl}
          dailyWaterGoal={profile.dailyWaterGoal}
          onOpenModal={onOpenWaterModal}
        />
      </section>

      <MealsGrid log={log} totals={totals} onAddMeal={onOpenFoodModal} onEditFood={onEditFood} />

      <WorkoutCard
        workouts={log?.workouts || []}
        totals={totals}
        onOpenWorkout={onOpenWorkoutModal}
      />
    </main>
  );
}
