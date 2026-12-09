import type { MealKey, PresetFood } from '../types/diet';

export const MEAL_META: { key: MealKey; name: string; icon: string }[] = [
  { key: 'breakfast', name: '早餐', icon: '🌅' },
  { key: 'lunch', name: '午餐', icon: '☀️' },
  { key: 'dinner', name: '晚餐', icon: '🌙' },
  { key: 'snack', name: '加餐', icon: '✨' },
];

export const FASTING_MODES: { label: string; hours: number }[] = [
  { label: '16:8模式', hours: 16 },
  { label: '14:10模式', hours: 14 },
  { label: '18:6模式', hours: 18 },
];

export const PRESET_FOODS: PresetFood[] = [
  { id: 'f1', name: '水煮蛋 (1顆)', kcal: 72, carbs: 0.6, protein: 6.3, fat: 4.8, fiber: 0 },
  { id: 'f2', name: '無糖豆漿 (300ml)', kcal: 105, carbs: 4.5, protein: 10.5, fat: 4.8, fiber: 1.5 },
  { id: 'f3', name: '舒肥雞胸肉 (100g)', kcal: 145, carbs: 1.0, protein: 28.0, fat: 3.0, fiber: 0 },
  { id: 'f4', name: '烤地瓜 (150g)', kcal: 185, carbs: 42.0, protein: 2.5, fat: 0.4, fiber: 4.5 },
  { id: 'f5', name: '糙米飯 (半碗 100g)', kcal: 120, carbs: 25.0, protein: 2.6, fat: 0.9, fiber: 1.8 },
  { id: 'f6', name: '燙青菜 (無肉燥)', kcal: 45, carbs: 6.0, protein: 2.5, fat: 1.0, fiber: 3.5 },
  { id: 'f7', name: '冰拿鐵無糖 (中杯)', kcal: 135, carbs: 10.5, protein: 7.0, fat: 7.2, fiber: 0 },
  { id: 'f8', name: '嫩煎鮭魚排 (120g)', kcal: 245, carbs: 0, protein: 25.0, fat: 16.0, fiber: 0 },
  { id: 'f9', name: '希臘優格杯 (150g)', kcal: 130, carbs: 8.0, protein: 12.0, fat: 5.0, fiber: 0.5 },
  { id: 'f10', name: '蘋果 (1顆中型)', kcal: 95, carbs: 25.0, protein: 0.5, fat: 0.3, fiber: 4.4 },
  { id: 'f11', name: '酪梨水波蛋吐司', kcal: 360, carbs: 32.0, protein: 14.0, fat: 19.0, fiber: 7.2 },
  { id: 'f12', name: '茶葉蛋 (1顆)', kcal: 78, carbs: 1.0, protein: 6.5, fat: 5.2, fiber: 0 },
];
