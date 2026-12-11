import {
  CalendarCheck,
  Camera,
  Clock,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { RECIPES } from '../../data/recipes';
import {
  compressImageDual,
  generateAiRecipes,
  generateDishPhoto,
  getSavedApiKey,
} from '../../services/foodVisionApi';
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

const AI_STYLES = ['高蛋白減脂', '低碳水', '超商外食', '10 分鐘快煮', '清爽蔬食'];

const BATCH_SIZE = 4;

export function RecipesTab() {
  const recipePlan = useAppStore((s) => s.recipePlan);
  const customRecipes = useAppStore((s) => s.customRecipes);
  const generatedRecipePhotos = useAppStore((s) => s.generatedRecipePhotos);
  const toggleRecipeInPlan = useAppStore((s) => s.toggleRecipeInPlan);
  const addCustomRecipes = useAppStore((s) => s.addCustomRecipes);
  const removeCustomRecipe = useAppStore((s) => s.removeCustomRecipe);
  const setRecipePhoto = useAppStore((s) => s.setRecipePhoto);
  const addFoodToMeal = useAppStore((s) => s.addFoodToMeal);
  const showToast = useAppStore((s) => s.showToast);

  const [activePlanMeal, setActivePlanMeal] = useState<PlanMealKey>('breakfast');
  const [filter, setFilter] = useState<'all' | PlanMealKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [batchOffset, setBatchOffset] = useState(0);
  const [aiRefreshing, setAiRefreshing] = useState(false);

  // 詳情 & 按需生圖
  const [detailRecipe, setDetailRecipe] = useState<Recipe | null>(null);
  const [generatingImg, setGeneratingImg] = useState(false);

  // AI 客製彈窗
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiMeal, setAiMeal] = useState<'all' | PlanMealKey>('lunch');
  const [aiStyle, setAiStyle] = useState(AI_STYLES[0]);
  const [aiMaxKcal, setAiMaxKcal] = useState('450');
  const [aiIngredients, setAiIngredients] = useState('');
  const [aiGenerating, setAiGenerating] = useState(false);

  // 私房自訂彈窗
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cMeal, setCMeal] = useState<PlanMealKey>('lunch');
  const [cKcal, setCKcal] = useState('380');
  const [cCarbs, setCCarbs] = useState('32');
  const [cProtein, setCProtein] = useState('30');
  const [cFat, setCFat] = useState('12');
  const [cFiber, setCFiber] = useState('6');
  const [cTime, setCTime] = useState('15 分鐘');
  const [cTags, setCTags] = useState('私房輕食, 高蛋白');
  const [cSteps, setCSteps] = useState('');
  const [cPhoto, setCPhoto] = useState<string | undefined>(undefined);

  const allRecipes = useMemo(() => [...customRecipes, ...RECIPES], [customRecipes]);

  const getRecipePhoto = (r: Recipe): string | undefined => {
    return generatedRecipePhotos[r.id] || (r.isCustom ? r.img : undefined);
  };

  const totalPlanCount =
    recipePlan.breakfast.length + recipePlan.lunch.length + recipePlan.dinner.length;

  const currentPlanRecipes = (recipePlan[activePlanMeal] || [])
    .map((id) => allRecipes.find((r) => r.id === id))
    .filter((r): r is Recipe => Boolean(r));

  const filteredPool = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allRecipes.filter((r) => {
      if (filter !== 'all' && r.meal !== filter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)) ||
        r.steps.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [allRecipes, filter, searchQuery]);

  // 每次精簡顯示 4 道（不重複輪換）
  const displayedRecipes = useMemo(() => {
    if (filteredPool.length <= BATCH_SIZE) return filteredPool;
    const start = batchOffset % filteredPool.length;
    const result: Recipe[] = [];
    for (let i = 0; i < BATCH_SIZE; i++) {
      result.push(filteredPool[(start + i) % filteredPool.length]);
    }
    return result;
  }, [filteredPool, batchOffset]);

  const handleShuffleBatch = async () => {
    // 若使用者有設定 API Key 且已輪完內建清單，或按換一批時先順暢切換不重複 4 道
    const nextOffset = batchOffset + BATCH_SIZE;
    if (filteredPool.length > BATCH_SIZE && nextOffset < filteredPool.length) {
      setBatchOffset(nextOffset);
      showToast('🔄 已為您換一批 4 道不同輕食');
      return;
    }

    // 若已設 API Key，觸發 AI 產生 4 道全新不重複菜色；否則回頭循環本地食譜
    if (getSavedApiKey()) {
      setAiRefreshing(true);
      try {
        const excludeTitles = allRecipes.map((r) => r.title);
        const generated = await generateAiRecipes({
          meal: filter,
          style: '均衡輕食、台灣外食與居家友善',
          maxKcal: 520,
          excludeTitles,
          count: BATCH_SIZE,
        });
        addCustomRecipes(generated);
        setBatchOffset(0);
        showToast(`✨ AI 已為您新推薦 ${generated.length} 道不重複輕食！`);
      } catch {
        setBatchOffset(filteredPool.length > 0 ? nextOffset % filteredPool.length : 0);
        showToast('🔄 已切換下一批精選輕食');
      } finally {
        setAiRefreshing(false);
      }
    } else {
      setBatchOffset(filteredPool.length > 0 ? nextOffset % filteredPool.length : 0);
      showToast('🔄 已為您輪換 4 道輕食（設定金鑰可啟用 AI 無限換新菜）');
    }
  };

  const handleLogRecipe = (r: Recipe) => {
    const photo = getRecipePhoto(r) || r.img;
    addFoodToMeal(r.meal, {
      name: r.title,
      kcal: r.kcal,
      carbs: r.carbs,
      protein: r.protein,
      fat: r.fat,
      fiber: r.fiber,
      photo,
    });
    showToast(`已記錄「${r.title}」至當日飲食`);
  };

  const handleGenerateDishPhoto = async (recipe: Recipe) => {
    setGeneratingImg(true);
    try {
      const dataUrl = await generateDishPhoto(recipe.title);
      setRecipePhoto(recipe.id, dataUrl);
      showToast(`✨ 已生成「${recipe.title}」專屬餐點照！`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : '生成照片失敗，請稍後再試');
    } finally {
      setGeneratingImg(false);
    }
  };

  const handleAiCustomizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiGenerating(true);
    try {
      const excludeTitles = allRecipes.map((r) => r.title);
      const generated = await generateAiRecipes({
        meal: aiMeal,
        style: aiStyle,
        maxKcal: Number(aiMaxKcal) || 450,
        ingredients: aiIngredients.trim() || undefined,
        excludeTitles,
        count: 1,
      });
      addCustomRecipes(generated);
      setFilter(aiMeal);
      setBatchOffset(0);
      setAiModalOpen(false);
      setAiIngredients('');
      showToast(`✨ AI 已客製 ${generated.length} 道專屬輕食並加入清單！`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'AI 客製食譜失敗');
    } finally {
      setAiGenerating(false);
    }
  };

  const handleCreateCustomRecipe = (e: React.FormEvent) => {
    e.preventDefault();
    const title = cTitle.trim();
    if (!title) return;
    const newRecipe: Recipe = {
      id: `custom_${Date.now()}`,
      meal: cMeal,
      title,
      kcal: Math.max(1, Math.round(Number(cKcal) || 350)),
      carbs: Math.max(0, Number(cCarbs) || 0),
      protein: Math.max(0, Number(cProtein) || 0),
      fat: Math.max(0, Number(cFat) || 0),
      fiber: Math.max(0, Number(cFiber) || 0),
      time: cTime.trim() || '15 分鐘',
      tags: cTags
        .split(/[,，、\s]+/)
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 3),
      img: cPhoto,
      steps: cSteps
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      isCustom: true,
    };
    if (newRecipe.steps.length === 0) {
      newRecipe.steps = ['依個人口味簡單烹調並擺盤享用。'];
    }
    addCustomRecipes([newRecipe]);
    setFilter('all');
    setBatchOffset(0);
    setCustomModalOpen(false);
    setCTitle('');
    setCSteps('');
    setCPhoto(undefined);
    showToast(`已新增私房食譜「${title}」`);
  };

  const activeDetailPhoto = detailRecipe ? getRecipePhoto(detailRecipe) : undefined;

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
            <div className="text-center py-5">
              <p className="text-sm font-medium text-gray-500">尚未加入此餐別的飲食計畫</p>
              <p className="text-xs text-gray-400 mt-1">可從下方輕食清單點選「加入計畫」</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {currentPlanRecipes.map((r) => {
                const photo = getRecipePhoto(r);
                return (
                  <div key={r.id} className="flex items-center gap-3 bg-gray-50 rounded-2xl p-2.5">
                    {photo ? (
                      <img
                        src={photo}
                        alt={r.title}
                        className="w-12 h-12 rounded-xl object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 font-bold text-sm flex items-center justify-center shrink-0">
                        {r.title.slice(0, 2)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <button
                        type="button"
                        onClick={() => setDetailRecipe(r)}
                        className="text-sm font-bold text-gray-800 truncate block text-left hover:text-cyan-600"
                      >
                        {r.title}
                      </button>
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
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 熱門輕食食譜：精簡 4 道文字優先 + 換一批 / AI 客製 / + 自訂 */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-gray-900">精選輕食食譜</h2>
            <p className="text-[11px] text-gray-400">
              每次精選 4 道 · 點開菜色可按需生成專屬照片
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleShuffleBatch}
              disabled={aiRefreshing}
              className="px-2.5 py-1.5 rounded-full bg-white text-gray-700 text-xs font-semibold shadow-sm hover:bg-gray-50 inline-flex items-center gap-1 disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-cyan-500 ${aiRefreshing ? 'animate-spin' : ''}`} />
              換一批
            </button>
            <button
              type="button"
              onClick={() => setAiModalOpen(true)}
              className="px-2.5 py-1.5 rounded-full bg-indigo-50 text-indigo-600 text-xs font-semibold hover:bg-indigo-100 inline-flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              AI 客製
            </button>
            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="px-2.5 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100 inline-flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" />
              自訂
            </button>
          </div>
        </div>

        {/* 搜尋列 + 餐別篩選 */}
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setBatchOffset(0);
              }}
              placeholder="搜尋菜名、食材或標籤（如：鮭魚、高蛋白、超商）..."
              className="w-full pl-9 pr-3.5 py-2 rounded-2xl bg-white border border-gray-100 shadow-sm focus:outline-none focus:border-cyan-400"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {FILTERS.map((f) => {
                const active = filter === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => {
                      setFilter(f.key);
                      setBatchOffset(0);
                    }}
                    className={`px-3 py-1 rounded-full text-xs transition ${
                      active
                        ? 'font-semibold bg-cyan-500 text-white'
                        : 'font-medium bg-white text-gray-600'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
            <span className="text-[11px] text-gray-400">共 {filteredPool.length} 道</span>
          </div>
        </div>

        {/* 精簡 4 道純文字優先卡片 */}
        <div className="space-y-3">
          {displayedRecipes.length === 0 ? (
            <div className="card-soft p-6 text-center text-xs text-gray-400">
              找不到相符的食譜，試試其他關鍵字或點「✨ AI 客製」生成新菜色！
            </div>
          ) : (
            displayedRecipes.map((r) => {
              const inPlan = (recipePlan[r.meal] || []).includes(r.id);
              const photo = getRecipePhoto(r);
              const mealLabel =
                r.meal === 'breakfast' ? '早餐' : r.meal === 'lunch' ? '午餐' : '晚餐';

              return (
                <article key={r.id} className="card-soft p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setDetailRecipe(r)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-50 text-orange-600">
                          {mealLabel}
                        </span>
                        {r.isAiGenerated && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600">
                            AI 推薦
                          </span>
                        )}
                        {r.isCustom && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                            私房
                          </span>
                        )}
                        {r.tags.slice(0, 2).map((tag) => (
                          <span
                            key={tag}
                            className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-cyan-50 text-cyan-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <h3 className="text-base font-bold text-gray-900 mt-1.5 hover:text-cyan-600">
                        {r.title}
                      </h3>
                      <div className="flex items-center gap-2 text-[11px] text-gray-500 mt-1">
                        <span className="font-bold text-orange-500">{r.kcal} kcal</span>
                        <span>·</span>
                        <span>
                          碳{r.carbs}g 蛋{r.protein}g 脂{r.fat}g 纖{r.fiber}g
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-400 mt-1 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{r.time}</span>
                        <span>· 點擊查看步驟與生成餐點照</span>
                      </div>
                    </button>

                    {photo && (
                      <button
                        type="button"
                        onClick={() => setDetailRecipe(r)}
                        className="w-16 h-16 rounded-2xl overflow-hidden shrink-0 border border-gray-100"
                      >
                        <img src={photo} alt={r.title} className="w-full h-full object-cover" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-1 border-t border-gray-50">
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
                      className="px-3.5 py-1.5 rounded-full btn-cyan text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      記今日
                    </button>
                    {(r.isCustom || r.isAiGenerated) && (
                      <button
                        type="button"
                        onClick={() => {
                          removeCustomRecipe(r.id);
                          showToast(`已刪除「${r.title}」`);
                        }}
                        aria-label={`刪除${r.title}`}
                        className="p-1.5 rounded-full bg-rose-50 text-rose-500 hover:bg-rose-100"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* 食譜詳情與按需生圖彈窗 */}
      <ModalSheet
        open={Boolean(detailRecipe)}
        title={detailRecipe?.title || '食譜詳情'}
        onClose={() => setDetailRecipe(null)}
      >
        {detailRecipe && (
          <div className="space-y-3.5">
            {activeDetailPhoto ? (
              <div className="relative rounded-2xl overflow-hidden bg-slate-100 h-48">
                <img
                  src={activeDetailPhoto}
                  alt={detailRecipe.title}
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  disabled={generatingImg}
                  onClick={() => handleGenerateDishPhoto(detailRecipe)}
                  className="absolute bottom-2.5 right-2.5 bg-slate-900/75 text-white text-xs font-semibold px-3 py-1.5 rounded-full inline-flex items-center gap-1.5 hover:bg-slate-900 disabled:opacity-60"
                >
                  {generatingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5" />
                  )}
                  {generatingImg ? '生成中...' : '重新生成'}
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-gradient-to-br from-cyan-50 to-indigo-50 border border-dashed border-cyan-200 p-5 text-center space-y-2.5">
                <p className="text-xs text-gray-600">
                  這道菜目前以純文字呈現，喜歡的話可按需生成專屬餐點照！
                </p>
                <button
                  type="button"
                  disabled={generatingImg}
                  onClick={() => handleGenerateDishPhoto(detailRecipe)}
                  className="btn-cyan px-4 py-2 rounded-full text-xs font-bold shadow-sm inline-flex items-center gap-1.5 disabled:opacity-60"
                >
                  {generatingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  {generatingImg ? '正在生成餐點照...' : '✨ 生成這道菜的照片'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-5 gap-1.5 text-center bg-gray-50 rounded-2xl p-2.5 text-xs">
              <div>
                <div className="font-bold text-orange-500">{detailRecipe.kcal}</div>
                <div className="text-[10px] text-gray-400">kcal</div>
              </div>
              <div>
                <div className="font-bold text-sky-500">{detailRecipe.carbs}g</div>
                <div className="text-[10px] text-gray-400">碳水</div>
              </div>
              <div>
                <div className="font-bold text-amber-500">{detailRecipe.protein}g</div>
                <div className="text-[10px] text-gray-400">蛋白質</div>
              </div>
              <div>
                <div className="font-bold text-rose-500">{detailRecipe.fat}g</div>
                <div className="text-[10px] text-gray-400">脂肪</div>
              </div>
              <div>
                <div className="font-bold text-teal-500">{detailRecipe.fiber}g</div>
                <div className="text-[10px] text-gray-400">纖維</div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-gray-700 mb-1.5">料理步驟（{detailRecipe.time}）</h4>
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

      {/* AI 客製食譜彈窗 */}
      <ModalSheet
        open={aiModalOpen}
        title="✨ AI 客製專屬輕食"
        onClose={() => setAiModalOpen(false)}
      >
        <form onSubmit={handleAiCustomizeSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-gray-600">餐別</label>
              <select
                value={aiMeal}
                onChange={(e) => setAiMeal(e.target.value as 'all' | PlanMealKey)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
              >
                <option value="all">不限餐別</option>
                <option value="breakfast">早餐</option>
                <option value="lunch">午餐</option>
                <option value="dinner">晚餐</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">單份熱量上限</label>
              <select
                value={aiMaxKcal}
                onChange={(e) => setAiMaxKcal(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
              >
                <option value="350">350 kcal 以下</option>
                <option value="450">450 kcal 以下</option>
                <option value="550">550 kcal 以下</option>
                <option value="650">650 kcal 以下</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600">飲食風格</label>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {AI_STYLES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setAiStyle(st)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                    aiStyle === st
                      ? 'bg-indigo-500 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600">忌口或手邊食材（選填）</label>
            <input
              type="text"
              value={aiIngredients}
              onChange={(e) => setAiIngredients(e.target.value)}
              placeholder="例如：有雞蛋跟豆腐、不吃香菜..."
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>

          <p className="text-[11px] text-gray-400">
            將使用您在「我的」分頁設定的 Gemini 金鑰即時生成 1 道不重複的 5～8 字質感輕食。
          </p>

          <button
            type="submit"
            disabled={aiGenerating}
            className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm inline-flex items-center justify-center gap-1.5 disabled:opacity-60"
          >
            {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {aiGenerating ? 'AI 正在設計食譜...' : '立即生成 1 道專屬食譜'}
          </button>
        </form>
      </ModalSheet>

      {/* 私房自訂食譜彈窗 */}
      <ModalSheet
        open={customModalOpen}
        title="新增私房輕食食譜"
        onClose={() => setCustomModalOpen(false)}
      >
        <form onSubmit={handleCreateCustomRecipe} className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600">菜色名稱（建議 5～8 字）</label>
              <input
                type="text"
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="例如：香煎豆腐時蔬碗"
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">餐別</label>
              <select
                value={cMeal}
                onChange={(e) => setCMeal(e.target.value as PlanMealKey)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              >
                <option value="breakfast">早餐</option>
                <option value="lunch">午餐</option>
                <option value="dinner">晚餐</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-xs font-semibold text-gray-600">熱量 (kcal)</label>
              <input
                type="number"
                required
                value={cKcal}
                onChange={(e) => setCKcal(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">碳水 (g)</label>
              <input
                type="number"
                step="0.1"
                value={cCarbs}
                onChange={(e) => setCCarbs(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">蛋白質 (g)</label>
              <input
                type="number"
                step="0.1"
                value={cProtein}
                onChange={(e) => setCProtein(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">脂肪 (g)</label>
              <input
                type="number"
                step="0.1"
                value={cFat}
                onChange={(e) => setCFat(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">纖維 (g)</label>
              <input
                type="number"
                step="0.1"
                value={cFiber}
                onChange={(e) => setCFiber(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-600">時間</label>
              <input
                type="text"
                value={cTime}
                onChange={(e) => setCTime(e.target.value)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600">標籤（逗號分隔）</label>
            <input
              type="text"
              value={cTags}
              onChange={(e) => setCTags(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-600">料理步驟（每行一步，選填）</label>
            <textarea
              rows={2}
              value={cSteps}
              onChange={(e) => setCSteps(e.target.value)}
              placeholder="1. 準備食材...&#10;2. 少油乾煎至金黃..."
              className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="flex-1 py-2 px-3 rounded-xl bg-gray-100 text-gray-700 text-xs font-semibold hover:bg-gray-200 inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              {cPhoto ? '已上傳照片（點擊更換）' : '上傳私房食譜照片（選填）'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  try {
                    const { thumbDataUrl } = await compressImageDual(file);
                    setCPhoto(thumbDataUrl);
                  } catch {
                    showToast('讀取照片失敗');
                  }
                }}
              />
            </label>
            {cPhoto && (
              <img src={cPhoto} alt="預覽" className="w-10 h-10 rounded-xl object-cover shrink-0" />
            )}
          </div>

          <button type="submit" className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm">
            儲存私房食譜
          </button>
        </form>
      </ModalSheet>
    </main>
  );
}
