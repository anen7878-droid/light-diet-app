import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { FASTING_MODES, MEAL_META } from '../data/presetFoods';
import type {
  BackupPayload,
  DayLog,
  FastingState,
  FoodItem,
  MealKey,
  PlanMealKey,
  Recipe,
  TabKey,
  UserProfile,
  WeekDayInfo,
  WeightEntry,
  WorkoutEntry,
} from '../types/diet';

const WEEKDAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

export function formatDateISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function getCurrentWeekDays(anchorDateISO?: string): WeekDayInfo[] {
  const base = anchorDateISO ? new Date(`${anchorDateISO}T12:00:00`) : new Date();
  const dayOfWeek = base.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday);

  const days: WeekDayInfo[] = [];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    const iso = formatDateISO(cur);
    const wd = WEEKDAY_NAMES[cur.getDay()];
    const mm = String(cur.getMonth() + 1).padStart(2, '0');
    const dd = String(cur.getDate()).padStart(2, '0');
    days.push({
      date: iso,
      weekday: wd,
      dayNum: String(cur.getDate()),
      label: `${mm}月${dd}日`,
      fullSub: `${cur.getFullYear()}年 星期${wd}`,
    });
  }
  return days;
}

export function createEmptyDayLog(): DayLog {
  return {
    waterMl: 0,
    meals: { breakfast: [], lunch: [], dinner: [], snack: [] },
    workouts: [],
  };
}

export interface DayTotals {
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
  burnKcal: number;
  workoutMins: number;
  waterMl: number;
}

export function computeDayTotalsFromLog(log?: DayLog): DayTotals {
  if (!log) {
    return {
      kcal: 0,
      carbs: 0,
      protein: 0,
      fat: 0,
      fiber: 0,
      burnKcal: 0,
      workoutMins: 0,
      waterMl: 0,
    };
  }
  let kcal = 0;
  let carbs = 0;
  let protein = 0;
  let fat = 0;
  let fiber = 0;
  MEAL_META.forEach((m) => {
    (log.meals[m.key] || []).forEach((item) => {
      kcal += Number(item.kcal) || 0;
      carbs += Number(item.carbs) || 0;
      protein += Number(item.protein) || 0;
      fat += Number(item.fat) || 0;
      fiber += Number(item.fiber) || 0;
    });
  });

  let burnKcal = 0;
  let workoutMins = 0;
  (log.workouts || []).forEach((w) => {
    burnKcal += Number(w.kcal) || 0;
    workoutMins += Number(w.mins) || 0;
  });

  return {
    kcal: Math.round(kcal),
    carbs: +carbs.toFixed(1),
    protein: +protein.toFixed(1),
    fat: +fat.toFixed(1),
    fiber: +fiber.toFixed(1),
    burnKcal: Math.round(burnKcal),
    workoutMins,
    waterMl: log.waterMl || 0,
  };
}

export function computeBMIInfo(heightCm: number, weightKg: number) {
  const hM = (heightCm || 165) / 100;
  const bmi = +(weightKg / (hM * hM)).toFixed(1);
  let status = '正常';
  let colorClass = 'bg-emerald-50 text-emerald-600';
  let dotClass = 'bg-emerald-500';
  if (bmi < 18.5) {
    status = '偏瘦';
    colorClass = 'bg-blue-50 text-blue-600';
    dotClass = 'bg-blue-500';
  } else if (bmi >= 24 && bmi < 28) {
    status = '偏胖';
    colorClass = 'bg-amber-50 text-amber-600';
    dotClass = 'bg-amber-500';
  } else if (bmi >= 28) {
    status = '肥胖';
    colorClass = 'bg-rose-50 text-rose-600';
    dotClass = 'bg-rose-500';
  }
  return { bmi, status, colorClass, dotClass };
}

function createDefaultData() {
  const today = getTodayISO();
  return {
    activeTab: 'home' as TabKey,
    selectedDate: today,
    profile: {
      nickname: '輕食生活家',
      gender: '女' as const,
      age: 28,
      heightCm: 165,
      startWeightKg: 62.0,
      currentWeightKg: 60.8,
      targetWeightKg: 56.0,
      targetDays: 60,
      dailyKcalGoal: 1600,
      dailyWaterGoal: 2000,
    },
    fasting: {
      modeIndex: 0,
      running: false,
      remainingSec: 16 * 3600,
    },
    dailyLogs: {} as Record<string, DayLog>,
    recipePlan: {
      breakfast: [] as string[],
      lunch: [] as string[],
      dinner: [] as string[],
    },
    customRecipes: [] as Recipe[],
    generatedRecipePhotos: {} as Record<string, string>,
    weightHistory: [
      { date: '2026-11-25', kg: 62.0 },
      { date: '2026-12-01', kg: 61.4 },
      { date: '2026-12-05', kg: 61.1 },
      { date: today, kg: 60.8 },
    ] as WeightEntry[],
  };
}

interface AppStore {
  activeTab: TabKey;
  selectedDate: string;
  profile: UserProfile;
  fasting: FastingState;
  dailyLogs: Record<string, DayLog>;
  recipePlan: Record<PlanMealKey, string[]>;
  customRecipes: Recipe[];
  generatedRecipePhotos: Record<string, string>;
  weightHistory: WeightEntry[];
  toastMessage: string | null;

  showToast: (msg: string) => void;
  setActiveTab: (tab: TabKey) => void;
  setSelectedDate: (date: string) => void;

  // Fasting
  toggleFasting: () => void;
  cycleFastingMode: () => void;
  tickFasting: () => void;

  // Water
  addWater: (ml: number) => void;
  clearWater: () => void;

  // Meals
  addFoodToMeal: (mealKey: MealKey, food: FoodItem) => void;
  updateFoodInMeal: (
    fromMealKey: MealKey,
    index: number,
    toMealKey: MealKey,
    updated: FoodItem
  ) => void;
  removeFoodFromMeal: (mealKey: MealKey, index: number) => void;

  // Workouts
  addWorkout: (entry: WorkoutEntry) => void;
  removeWorkout: (index: number) => void;

  // Recipes
  toggleRecipeInPlan: (meal: PlanMealKey, recipeId: string) => boolean;
  addCustomRecipes: (recipes: Recipe[]) => void;
  removeCustomRecipe: (recipeId: string) => void;
  setRecipePhoto: (recipeId: string, photoDataUrl: string) => void;

  // Profile & Weight
  updateProfile: (partial: Partial<UserProfile>) => void;
  logWeight: (date: string, kg: number) => void;

  // Backup / Demo / Reset
  exportBackup: () => BackupPayload;
  importBackup: (payload: BackupPayload) => boolean;
  loadDemoData: () => void;
  resetAllData: () => void;
}

let toastTimer: ReturnType<typeof setTimeout> | null = null;

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      ...createDefaultData(),
      toastMessage: null,

      showToast: (msg) => {
        if (toastTimer) clearTimeout(toastTimer);
        set({ toastMessage: msg });
        toastTimer = setTimeout(() => {
          set({ toastMessage: null });
        }, 2400);
      },

      setActiveTab: (tab) => set({ activeTab: tab }),
      setSelectedDate: (date) => set({ selectedDate: date }),

      toggleFasting: () =>
        set((state) => ({
          fasting: { ...state.fasting, running: !state.fasting.running },
        })),

      cycleFastingMode: () =>
        set((state) => {
          const nextIdx = (state.fasting.modeIndex + 1) % FASTING_MODES.length;
          return {
            fasting: {
              modeIndex: nextIdx,
              running: false,
              remainingSec: FASTING_MODES[nextIdx].hours * 3600,
            },
          };
        }),

      tickFasting: () =>
        set((state) => {
          if (!state.fasting.running) return state;
          if (state.fasting.remainingSec > 0) {
            return {
              fasting: {
                ...state.fasting,
                remainingSec: state.fasting.remainingSec - 1,
              },
            };
          }
          return {
            fasting: { ...state.fasting, running: false },
          };
        }),

      addWater: (ml) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date] || createEmptyDayLog();
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                waterMl: Math.max(0, (prev.waterMl || 0) + ml),
              },
            },
          };
        }),

      clearWater: () =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date] || createEmptyDayLog();
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: { ...prev, waterMl: 0 },
            },
          };
        }),

      addFoodToMeal: (mealKey, food) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date] || createEmptyDayLog();
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                meals: {
                  ...prev.meals,
                  [mealKey]: [...prev.meals[mealKey], food],
                },
              },
            },
          };
        }),

      updateFoodInMeal: (fromMealKey, index, toMealKey, updated) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date];
          if (!prev) return state;
          const nextMeals = { ...prev.meals };
          if (fromMealKey === toMealKey) {
            nextMeals[fromMealKey] = prev.meals[fromMealKey].map((item, i) =>
              i === index ? updated : item
            );
          } else {
            nextMeals[fromMealKey] = prev.meals[fromMealKey].filter((_, i) => i !== index);
            nextMeals[toMealKey] = [...prev.meals[toMealKey], updated];
          }
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                meals: nextMeals,
              },
            },
          };
        }),

      removeFoodFromMeal: (mealKey, index) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date];
          if (!prev) return state;
          const nextItems = prev.meals[mealKey].filter((_, i) => i !== index);
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                meals: {
                  ...prev.meals,
                  [mealKey]: nextItems,
                },
              },
            },
          };
        }),

      addWorkout: (entry) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date] || createEmptyDayLog();
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                workouts: [...prev.workouts, entry],
              },
            },
          };
        }),

      removeWorkout: (index) =>
        set((state) => {
          const date = state.selectedDate;
          const prev = state.dailyLogs[date];
          if (!prev) return state;
          return {
            dailyLogs: {
              ...state.dailyLogs,
              [date]: {
                ...prev,
                workouts: prev.workouts.filter((_, i) => i !== index),
              },
            },
          };
        }),

      toggleRecipeInPlan: (meal, recipeId) => {
        const list = get().recipePlan[meal] || [];
        const exists = list.includes(recipeId);
        const nextList = exists ? list.filter((id) => id !== recipeId) : [...list, recipeId];
        set((state) => ({
          recipePlan: {
            ...state.recipePlan,
            [meal]: nextList,
          },
        }));
        return !exists;
      },

      addCustomRecipes: (recipes) =>
        set((state) => ({
          customRecipes: [...recipes, ...state.customRecipes],
        })),

      removeCustomRecipe: (recipeId) =>
        set((state) => ({
          customRecipes: state.customRecipes.filter((r) => r.id !== recipeId),
          recipePlan: {
            breakfast: state.recipePlan.breakfast.filter((id) => id !== recipeId),
            lunch: state.recipePlan.lunch.filter((id) => id !== recipeId),
            dinner: state.recipePlan.dinner.filter((id) => id !== recipeId),
          },
        })),

      setRecipePhoto: (recipeId, photoDataUrl) =>
        set((state) => ({
          generatedRecipePhotos: {
            ...state.generatedRecipePhotos,
            [recipeId]: photoDataUrl,
          },
        })),

      updateProfile: (partial) =>
        set((state) => ({
          profile: { ...state.profile, ...partial },
        })),

      logWeight: (date, kg) =>
        set((state) => {
          const existing = state.weightHistory.find((x) => x.date === date);
          const nextHistory = existing
            ? state.weightHistory.map((x) => (x.date === date ? { date, kg } : x))
            : [...state.weightHistory, { date, kg }];
          nextHistory.sort((a, b) => a.date.localeCompare(b.date));
          const latestKg = nextHistory[nextHistory.length - 1].kg;
          return {
            weightHistory: nextHistory,
            profile: { ...state.profile, currentWeightKg: latestKg },
          };
        }),

      exportBackup: () => {
        const s = get();
        return {
          version: 2,
          exportedAt: new Date().toISOString(),
          profile: s.profile,
          fasting: s.fasting,
          dailyLogs: s.dailyLogs,
          recipePlan: s.recipePlan,
          weightHistory: s.weightHistory,
          customRecipes: s.customRecipes,
          generatedRecipePhotos: s.generatedRecipePhotos,
        };
      },

      importBackup: (payload) => {
        if (!payload || typeof payload !== 'object' || !payload.profile || !payload.dailyLogs) {
          return false;
        }
        const defaults = createDefaultData();
        set({
          profile: { ...defaults.profile, ...payload.profile },
          fasting: payload.fasting
            ? { ...defaults.fasting, ...payload.fasting, running: false }
            : defaults.fasting,
          dailyLogs: payload.dailyLogs || {},
          recipePlan: payload.recipePlan
            ? {
                breakfast: payload.recipePlan.breakfast || [],
                lunch: payload.recipePlan.lunch || [],
                dinner: payload.recipePlan.dinner || [],
              }
            : defaults.recipePlan,
          customRecipes: Array.isArray(payload.customRecipes) ? payload.customRecipes : [],
          generatedRecipePhotos:
            payload.generatedRecipePhotos && typeof payload.generatedRecipePhotos === 'object'
              ? payload.generatedRecipePhotos
              : {},
          weightHistory:
            Array.isArray(payload.weightHistory) && payload.weightHistory.length > 0
              ? payload.weightHistory
              : defaults.weightHistory,
        });
        return true;
      },

      loadDemoData: () => {
        const week = getCurrentWeekDays(get().selectedDate);
        const d0 = week[0]?.date || getTodayISO();
        const d1 = week[1]?.date || getTodayISO();
        const d2 = week[2]?.date || getTodayISO();
        set((state) => ({
          dailyLogs: {
            ...state.dailyLogs,
            [d0]: {
              waterMl: 1750,
              meals: {
                breakfast: [
                  { name: '水煮蛋 (1顆)', kcal: 72, carbs: 0.6, protein: 6.3, fat: 4.8, fiber: 0 },
                  { name: '無糖豆漿 (300ml)', kcal: 105, carbs: 4.5, protein: 10.5, fat: 4.8, fiber: 1.5 },
                ],
                lunch: [
                  {
                    name: '舒肥雞胸藜麥碗',
                    kcal: 460,
                    carbs: 44,
                    protein: 38,
                    fat: 12,
                    fiber: 9,
                    photo: '/images/recipe_lunch.jpg',
                  },
                ],
                dinner: [
                  {
                    name: '檸檬蒜香鮮蝦蘆筍',
                    kcal: 310,
                    carbs: 14,
                    protein: 32,
                    fat: 13,
                    fiber: 5,
                    photo: '/images/recipe_dinner.jpg',
                  },
                ],
                snack: [
                  { name: '蘋果 (1顆中型)', kcal: 95, carbs: 25, protein: 0.5, fat: 0.3, fiber: 4.4 },
                ],
              },
              workouts: [{ name: '超慢跑', icon: '🏃', mins: 30, kcal: 210 }],
            },
            [d1]: {
              waterMl: 2000,
              meals: {
                breakfast: [
                  {
                    name: '酪梨水波蛋吐司',
                    kcal: 360,
                    carbs: 34,
                    protein: 14,
                    fat: 18,
                    fiber: 8,
                    photo: '/images/recipe_breakfast.jpg',
                  },
                ],
                lunch: [
                  { name: '舒肥雞胸肉 (100g)', kcal: 145, carbs: 1, protein: 28, fat: 3, fiber: 0 },
                  { name: '烤地瓜 (150g)', kcal: 185, carbs: 42, protein: 2.5, fat: 0.4, fiber: 4.5 },
                ],
                dinner: [
                  {
                    name: '迷迭香炙燒鮭魚',
                    kcal: 495,
                    carbs: 32,
                    protein: 31,
                    fat: 26,
                    fiber: 6,
                    photo: '/images/hero_salmon.jpg',
                  },
                ],
                snack: [],
              },
              workouts: [{ name: '肌力訓練', icon: '🏋️', mins: 40, kcal: 260 }],
            },
            [d2]: {
              waterMl: 1000,
              meals: {
                breakfast: [
                  {
                    name: '酪梨水波蛋吐司',
                    kcal: 360,
                    carbs: 34,
                    protein: 14,
                    fat: 18,
                    fiber: 8,
                    photo: '/images/recipe_breakfast.jpg',
                  },
                ],
                lunch: [
                  {
                    name: '舒肥雞胸藜麥碗',
                    kcal: 460,
                    carbs: 44,
                    protein: 38,
                    fat: 12,
                    fiber: 9,
                    photo: '/images/recipe_lunch.jpg',
                  },
                ],
                dinner: [],
                snack: [
                  { name: '冰拿鐵無糖 (中杯)', kcal: 135, carbs: 10.5, protein: 7, fat: 7.2, fiber: 0 },
                ],
              },
              workouts: [{ name: '快走', icon: '🚶', mins: 25, kcal: 113 }],
            },
          },
          recipePlan: { breakfast: ['r1'], lunch: ['r2'], dinner: ['r3'] },
        }));
      },

      resetAllData: () => {
        set({
          ...createDefaultData(),
          toastMessage: null,
        });
      },
    }),
    {
      name: 'light_diet_pwa_v1',
      partialize: (state) => ({
        activeTab: state.activeTab,
        selectedDate: state.selectedDate,
        profile: state.profile,
        fasting: state.fasting,
        dailyLogs: state.dailyLogs,
        recipePlan: state.recipePlan,
        customRecipes: state.customRecipes,
        generatedRecipePhotos: state.generatedRecipePhotos,
        weightHistory: state.weightHistory,
      }),
    }
  )
);
