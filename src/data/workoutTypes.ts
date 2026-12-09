import type { WorkoutType } from '../types/diet';

export const WORKOUT_TYPES: WorkoutType[] = [
  { id: 'w1', name: '超慢跑', icon: '🏃', kcalPerMin: 7.0 },
  { id: 'w2', name: '快走', icon: '🚶', kcalPerMin: 4.5 },
  { id: 'w3', name: '瑜珈伸展', icon: '🧘', kcalPerMin: 3.5 },
  { id: 'w4', name: '肌力訓練', icon: '🏋️', kcalPerMin: 6.5 },
  { id: 'w5', name: '室內單車', icon: '🚴', kcalPerMin: 8.0 },
  { id: 'w6', name: 'HIIT燃脂', icon: '🔥', kcalPerMin: 10.0 },
];
