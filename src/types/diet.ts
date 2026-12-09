export type TabKey = 'home' | 'recipes' | 'body' | 'me';

export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snack';

export type PlanMealKey = 'breakfast' | 'lunch' | 'dinner';

export interface FoodItem {
  name: string;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
  photo?: string;
}

export interface PresetFood extends FoodItem {
  id: string;
}

export interface WorkoutEntry {
  name: string;
  icon: string;
  mins: number;
  kcal: number;
}

export interface WorkoutType {
  id: string;
  name: string;
  icon: string;
  kcalPerMin: number;
}

export interface DayLog {
  waterMl: number;
  meals: Record<MealKey, FoodItem[]>;
  workouts: WorkoutEntry[];
}

export interface UserProfile {
  nickname: string;
  gender: '女' | '男';
  age: number;
  heightCm: number;
  startWeightKg: number;
  currentWeightKg: number;
  targetWeightKg: number;
  targetDays: number;
  dailyKcalGoal: number;
  dailyWaterGoal: number;
}

export interface FastingState {
  modeIndex: number;
  running: boolean;
  remainingSec: number;
}

export interface WeightEntry {
  date: string;
  kg: number;
}

export interface Recipe {
  id: string;
  meal: PlanMealKey;
  title: string;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
  time: string;
  tags: string[];
  img?: string;
  steps: string[];
  isCustom?: boolean;
  isAiGenerated?: boolean;
}

export interface WeekDayInfo {
  date: string;
  weekday: string;
  dayNum: string;
  label: string;
  fullSub: string;
}

export interface CameraAnalysisResult {
  name: string;
  kcal: number;
  carbs: number;
  protein: number;
  fat: number;
  fiber: number;
  confidence: number;
  notes?: string;
  meal?: MealKey;
  isDemo?: boolean;
}

export interface AiModelConfig {
  model: string;
  imageModel: string;
}

export interface BackupPayload {
  version: number;
  exportedAt: string;
  profile: UserProfile;
  fasting: FastingState;
  dailyLogs: Record<string, DayLog>;
  recipePlan: Record<PlanMealKey, string[]>;
  weightHistory: WeightEntry[];
  customRecipes?: Recipe[];
  generatedRecipePhotos?: Record<string, string>;
}
