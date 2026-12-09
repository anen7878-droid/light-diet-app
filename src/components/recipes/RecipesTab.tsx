import { CalendarCheck, Clock, Plus } from 'lucide-react';
import { useState } from 'react';
import { RECIPES } from '../../data/recipes';
import { useAppStore } from '../../store/useAppStore';
import type { PlanMealKey, Recipe } from '../../types/diet';
import { ModalSheet } from '../layout/ModalSheet';

const PLAN_TABS: { key: PlanMealKey; label: string }[] = [
  { key: 'breakfast', label: '☀️ 早餐' },
  { key: 'lunch', label: '🌤️ 午餐' },
  { key: 'dinner', label: '🌙 晚餐' },
];

const FILTERS: { key: 'all' | PlanMealKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'breakfast', label: '早餐' },
  { key: 'lunch', label: '午餐' },
  { key: 'dinner', label: '晚餐' },
];

export function RecipesTab() {
  const recipePlan = useAppStore((s) => s.recipePlan);
  const toggleRecipeInPlan = useAppStore((s) => s.toggleRecipeInPlan);
  const addFoodToMeal = useAppStore((s) => s.addFoodToMeal);
  const showToast = useAppStore((s) => s.showToast);

  const [activePlanMeal, setActivePlanMeal] = useState<PlanMealKey>('breakfast');
  const [filter, setFilter] = useState<'all' | PlanMealKey>('all');
  const [detailRecipe, setDetailRecipe] = useState<Recipe | null>(null);

  const totalPlanCount =
    recipePlan.breakfast.length + recipePlan.lunch.length + recipePlan.dinner.length;

  const currentPlanRecipes = (recipePlan[activePlanMeal] || [])
    .map((id) => RECIPES.find((r) => r.id === id))
    .filter((r): r is Recipe => Boolean(r));

  const visibleRecipes = filter === 'all' ? RECIPES : RECIPES.filter((r) => r.meal === filter);

  const handleLogRecipe = (r: Recipe) => {
    addFoodToMeal(r.meal, {
      name: r.title,
      kcal: r.kcal,
      carbs: r.carbs,
      protein: r.protein,
      fat: r.fat,
      fiber: r.fiber,
    });
    showToast(`已記錄「${r.title}」至當日飲食`);
  };

  return (
    <main className="px-4 pt-5 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">飲食計畫</h1>
        <span className="inline-flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-full text-xs font-semibold text-gray-700 shadow-sm">
          <CalendarCheck className="w-3.5 h-3.5 text-cyan-500" />
          我的計畫 ({totalPlanCount})
        </span>
      </header>

      {/* 計畫切換卡片 */}
      <section className="card-soft overflow-hidden">
        <div className="grid grid-cols-3 bg-gray-50/90 p-1.5 gap-1">
          {PLAN_TABS.map((t) => {
            const active = activePlanMeal === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActivePlanMeal(t.key)}
                className={`py-2 rounded-2xl text-sm transition ${
                  active ? 'font-bold bg-white text-gray-900 shadow-sm' : 'font-medium text-gray-500'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="p-4">
          {currentPlanRecipes.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm font-medium text-gray-500">尚未加入此餐別的飲食計畫</p>
              <p className="text-xs text-gray-400 mt-1">可從下方輕食食譜點選「加入計畫」</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {currentPlanRecipes.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 bg-gray-50 rounded-2xl p-2.5"
                >
                  <img
                    src={r.img}
                    alt={r.title}
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-gray-800 truncate">{r.title}</h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {r.kcal} kcal · 蛋白 {r.protein}g
                    </p>
                  </div>
                  <div className="flex flex-col gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleLogRecipe(r)}
                      className="px-2.5 py-1 rounded-full bg-cyan-500 text-white text-[11px] font-semibold"
                    >
                      記錄
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        toggleRecipeInPlan(activePlanMeal, r.id);
                        showToast(`已從計畫移除「${r.title}」`);
                      }}
                      className="px-2.5 py-1 rounded-full bg-gray-200 text-gray-600 text-[11px] font-medium"
                    >
                      移除
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 熱門輕食食譜與篩選 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-gray-900">熱門輕食食譜</h2>
          <div className="flex gap-1.5">
            {FILTERS.map((f) => {
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`px-2.5 py-1 rounded-full text-xs transition ${
                    active ? 'font-semibold bg-cyan-500 text-white' : 'font-medium bg-white text-gray-600'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          {visibleRecipes.map((r) => {
            const inPlan = (recipePlan[r.meal] || []).includes(r.id);
            return (
              <article key={r.id} className="card-soft p-3.5 flex gap-3.5">
                <button
                  type="button"
                  onClick={() => setDetailRecipe(r)}
                  className="w-24 h-24 rounded-2xl overflow-hidden shrink-0"
                >
                  <img src={r.img} alt={r.title} className="w-full h-full object-cover" />
                </button>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {r.tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700"
                        >
                          {tag}
                        </span>
                      ))}
                      <span className="text-[10px] text-gray-400 inline-flex items-center gap-0.5 ml-auto">
                        <Clock className="w-3 h-3" />
                        {r.time}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setDetailRecipe(r)}
                      className="text-left text-sm font-bold text-gray-900 mt-1 line-clamp-1 hover:text-cyan-600"
                    >
                      {r.title}
                    </button>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {r.kcal} kcal · 碳{r.carbs}g 蛋{r.protein}g 脂{r.fat}g
                    </p>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => {
                        const added = toggleRecipeInPlan(r.meal, r.id);
                        showToast(added ? `已將「${r.title}」加入計畫` : `已從計畫移除「${r.title}」`);
                      }}
                      className={`flex-1 py-1.5 rounded-full text-xs font-semibold transition ${
                        inPlan
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {inPlan ? '✓ 已在計畫' : '加入計畫'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleLogRecipe(r)}
                      className="px-3 py-1.5 rounded-full btn-cyan text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      記今日
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <ModalSheet
        open={Boolean(detailRecipe)}
        title={detailRecipe?.title || '食譜詳情'}
        onClose={() => setDetailRecipe(null)}
      >
        {detailRecipe && (
          <div className="space-y-3">
            <img
              src={detailRecipe.img}
              alt={detailRecipe.title}
              className="w-full h-44 object-cover rounded-2xl"
            />
            <div className="grid grid-cols-4 gap-2 text-center bg-gray-50 rounded-2xl p-2.5 text-xs">
              <div>
                <div className="font-bold text-orange-500">{detailRecipe.kcal}</div>
                <div className="text-[11px] text-gray-400">kcal</div>
              </div>
              <div>
                <div className="font-bold text-sky-500">{detailRecipe.carbs}g</div>
                <div className="text-[11px] text-gray-400">碳水</div>
              </div>
              <div>
                <div className="font-bold text-amber-500">{detailRecipe.protein}g</div>
                <div className="text-[11px] text-gray-400">蛋白質</div>
              </div>
              <div>
                <div className="font-bold text-rose-500">{detailRecipe.fat}g</div>
                <div className="text-[11px] text-gray-400">脂肪</div>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-bold text-gray-700 mb-1.5">料理步驟</h4>
              <ol className="space-y-1.5 text-xs text-gray-600 list-decimal list-inside">
                {detailRecipe.steps.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
            <button
              type="button"
              onClick={() => {
                handleLogRecipe(detailRecipe);
                setDetailRecipe(null);
              }}
              className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm"
            >
              直接記錄至當日飲食
            </button>
          </div>
        )}
      </ModalSheet>
    </main>
  );
}
