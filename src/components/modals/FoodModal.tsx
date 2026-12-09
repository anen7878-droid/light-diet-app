import { useState } from 'react';
import { MEAL_META, PRESET_FOODS } from '../../data/presetFoods';
import { useAppStore } from '../../store/useAppStore';
import type { MealKey } from '../../types/diet';
import { ModalSheet } from '../layout/ModalSheet';

interface FoodModalProps {
  open: boolean;
  mealKey: MealKey;
  onClose: () => void;
}

export function FoodModal({ open, mealKey, onClose }: FoodModalProps) {
  const addFoodToMeal = useAppStore((s) => s.addFoodToMeal);
  const showToast = useAppStore((s) => s.showToast);

  const [mode, setMode] = useState<'preset' | 'custom'>('preset');
  const [query, setQuery] = useState('');
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('');
  const [carbs, setCarbs] = useState('25');
  const [protein, setProtein] = useState('20');
  const [fat, setFat] = useState('10');
  const [fiber, setFiber] = useState('4');

  const mealLabel = MEAL_META.find((m) => m.key === mealKey)?.name || '飲食';
  const filtered = PRESET_FOODS.filter((f) =>
    f.name.toLowerCase().includes(query.trim().toLowerCase())
  );

  const handleClose = () => {
    setQuery('');
    setMode('preset');
    onClose();
  };

  return (
    <ModalSheet open={open} title={`記錄${mealLabel}`} onClose={handleClose}>
      <div className="flex gap-2 bg-gray-100 p-1 rounded-2xl">
        <button
          type="button"
          onClick={() => setMode('preset')}
          className={`flex-1 py-1.5 rounded-xl text-xs transition ${
            mode === 'preset' ? 'font-bold bg-white text-gray-900 shadow-sm' : 'font-medium text-gray-500'
          }`}
        >
          常見食物庫
        </button>
        <button
          type="button"
          onClick={() => setMode('custom')}
          className={`flex-1 py-1.5 rounded-xl text-xs transition ${
            mode === 'custom' ? 'font-bold bg-white text-gray-900 shadow-sm' : 'font-medium text-gray-500'
          }`}
        >
          自訂輸入
        </button>
      </div>

      {mode === 'preset' ? (
        <div className="space-y-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜尋食物，例如：地瓜、雞胸肉、拿鐵..."
            className="w-full px-4 py-2.5 rounded-2xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-cyan-400"
          />
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {filtered.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-6">
                找不到相符食物，可切換至「自訂輸入」新增
              </p>
            ) : (
              filtered.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center justify-between bg-gray-50 hover:bg-cyan-50/60 rounded-2xl px-3.5 py-2.5 transition"
                >
                  <div>
                    <div className="text-sm font-bold text-gray-800">{f.name}</div>
                    <div className="text-[11px] text-gray-500 mt-0.5">
                      {f.kcal} kcal · 碳{f.carbs}g 蛋{f.protein}g 脂{f.fat}g
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addFoodToMeal(mealKey, {
                        name: f.name,
                        kcal: f.kcal,
                        carbs: f.carbs,
                        protein: f.protein,
                        fat: f.fat,
                        fiber: f.fiber,
                      });
                      showToast(`已加入「${f.name}」`);
                      handleClose();
                    }}
                    className="px-3 py-1.5 rounded-full bg-cyan-500 text-white text-xs font-bold hover:bg-cyan-600 shrink-0"
                  >
                    + 加入
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            const kcalVal = Number(kcal) || 0;
            if (!trimmed || kcalVal <= 0) return;
            addFoodToMeal(mealKey, {
              name: trimmed,
              kcal: Math.round(kcalVal),
              carbs: Number(carbs) || 0,
              protein: Number(protein) || 0,
              fat: Number(fat) || 0,
              fiber: Number(fiber) || 0,
            });
            showToast(`已新增「${trimmed}」`);
            setName('');
            setKcal('');
            handleClose();
          }}
        >
          <div>
            <label className="text-xs font-semibold text-gray-600">食物名稱</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：舒肥雞胸沙拉"
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-cyan-400"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-600">熱量 (kcal)</label>
              <input
                type="number"
                min={1}
                max={5000}
                required
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
                placeholder="320"
                className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">碳水 (g)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={carbs}
                onChange={(e) => setCarbs(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">蛋白質 (g)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={protein}
                onChange={(e) => setProtein(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">脂肪 (g)</label>
              <input
                type="number"
                min={0}
                step="0.1"
                value={fat}
                onChange={(e) => setFat(e.target.value)}
                className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">膳食纖維 (g)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={fiber}
              onChange={(e) => setFiber(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
          <button type="submit" className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm">
            加入紀錄
          </button>
        </form>
      )}
    </ModalSheet>
  );
}
