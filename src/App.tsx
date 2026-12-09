import { Camera } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BodyTab } from './components/body/BodyTab';
import { HomeTab } from './components/home/HomeTab';
import { BottomNav } from './components/layout/BottomNav';
import { ModalSheet } from './components/layout/ModalSheet';
import { Toast } from './components/layout/Toast';
import { MeTab } from './components/me/MeTab';
import { CameraAnalyzeModal } from './components/modals/CameraAnalyzeModal';
import { FoodEditModal } from './components/modals/FoodEditModal';
import { FoodModal } from './components/modals/FoodModal';
import { ProfileModal } from './components/modals/ProfileModal';
import { WaterModal } from './components/modals/WaterModal';
import { WeightModal } from './components/modals/WeightModal';
import { WorkoutModal } from './components/modals/WorkoutModal';
import { RecipesTab } from './components/recipes/RecipesTab';
import { computeDayTotalsFromLog, useAppStore } from './store/useAppStore';
import type { FoodItem, MealKey } from './types/diet';

export default function App() {
  const activeTab = useAppStore((s) => s.activeTab);
  const selectedDate = useAppStore((s) => s.selectedDate);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const profile = useAppStore((s) => s.profile);
  const fastingRunning = useAppStore((s) => s.fasting.running);
  const tickFasting = useAppStore((s) => s.tickFasting);

  const [foodModalMeal, setFoodModalMeal] = useState<MealKey | null>(null);
  const [editingFood, setEditingFood] = useState<{
    mealKey: MealKey;
    index: number;
    food: FoodItem;
  } | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [workoutOpen, setWorkoutOpen] = useState(false);
  const [waterOpen, setWaterOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [weightOpen, setWeightOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<'calorie' | 'summary' | null>(null);

  useEffect(() => {
    if (!fastingRunning) return;
    const id = setInterval(() => {
      tickFasting();
    }, 1000);
    return () => clearInterval(id);
  }, [fastingRunning, tickFasting]);

  const currentTotals = computeDayTotalsFromLog(dailyLogs[selectedDate]);

  return (
    <>
      <Toast />
      <div className="app-shell">
        {activeTab === 'home' && (
          <HomeTab
            onOpenDailySummary={() => setInfoModal('summary')}
            onOpenCalorieInfo={() => setInfoModal('calorie')}
            onOpenWaterModal={() => setWaterOpen(true)}
            onOpenFoodModal={(meal) => setFoodModalMeal(meal)}
            onEditFood={(mealKey, index, food) => setEditingFood({ mealKey, index, food })}
            onOpenWorkoutModal={() => setWorkoutOpen(true)}
          />
        )}

        {activeTab === 'recipes' && <RecipesTab />}

        {activeTab === 'body' && (
          <BodyTab
            onOpenProfileModal={() => setProfileOpen(true)}
            onOpenWeightModal={() => setWeightOpen(true)}
          />
        )}

        {activeTab === 'me' && <MeTab onOpenProfileModal={() => setProfileOpen(true)} />}

        {/* 浮動拍照識別按鈕（保留於首頁） */}
        {activeTab === 'home' && (
          <button
            type="button"
            onClick={() => setCameraOpen(true)}
            className="fab-camera fixed right-4 sm:right-[max(1rem,calc(50%-198px))] w-[74px] h-[74px] rounded-full text-white flex flex-col items-center justify-center gap-0.5 z-30"
            aria-label="拍照識別食物"
          >
            <Camera className="w-6 h-6" />
            <span className="text-[11px] font-bold leading-tight">拍照識別</span>
          </button>
        )}

        <BottomNav />
      </div>

      {/* 各項互動彈窗 */}
      <FoodModal
        open={Boolean(foodModalMeal)}
        mealKey={foodModalMeal || 'breakfast'}
        onClose={() => setFoodModalMeal(null)}
      />
      <FoodEditModal
        open={Boolean(editingFood)}
        mealKey={editingFood?.mealKey || 'breakfast'}
        index={editingFood?.index ?? 0}
        food={editingFood?.food || null}
        onClose={() => setEditingFood(null)}
      />
      <CameraAnalyzeModal open={cameraOpen} onClose={() => setCameraOpen(false)} />
      <WorkoutModal open={workoutOpen} onClose={() => setWorkoutOpen(false)} />
      <WaterModal open={waterOpen} onClose={() => setWaterOpen(false)} />
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
      <WeightModal open={weightOpen} onClose={() => setWeightOpen(false)} />

      {/* 資訊 / 每日總覽彈窗 */}
      <ModalSheet
        open={infoModal === 'calorie'}
        title="熱量預算說明"
        onClose={() => setInfoModal(null)}
      >
        <div className="space-y-2.5 text-sm text-gray-600">
          <p>
            <strong>當日推薦攝入</strong> = 每日基礎目標 ({profile.dailyKcalGoal} kcal) +
            當日運動消耗。
          </p>
          <p>
            <strong>還可攝入</strong> = 當日推薦攝入 − 當日已記錄飲食熱量。
          </p>
          <p className="text-xs text-gray-400">
            你隨時可以在「身體檔案 → 修改資訊」調整每日熱量目標。
          </p>
        </div>
      </ModalSheet>

      <ModalSheet
        open={infoModal === 'summary'}
        title={`${selectedDate} 每日總覽`}
        onClose={() => setInfoModal(null)}
      >
        <div className="grid grid-cols-2 gap-2.5 text-center">
          <div className="bg-orange-50 rounded-2xl p-3">
            <div className="text-lg font-extrabold text-orange-600">{currentTotals.kcal} kcal</div>
            <div className="text-xs text-gray-500">飲食攝入</div>
          </div>
          <div className="bg-emerald-50 rounded-2xl p-3">
            <div className="text-lg font-extrabold text-emerald-600">
              {currentTotals.burnKcal} kcal
            </div>
            <div className="text-xs text-gray-500">運動消耗 ({currentTotals.workoutMins}分)</div>
          </div>
          <div className="bg-cyan-50 rounded-2xl p-3">
            <div className="text-lg font-extrabold text-cyan-600">{currentTotals.waterMl} ml</div>
            <div className="text-xs text-gray-500">今日飲水</div>
          </div>
          <div className="bg-purple-50 rounded-2xl p-3">
            <div className="text-lg font-extrabold text-purple-600">{currentTotals.protein} g</div>
            <div className="text-xs text-gray-500">蛋白質攝入</div>
          </div>
        </div>
      </ModalSheet>
    </>
  );
}
