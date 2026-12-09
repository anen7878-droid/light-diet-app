import { Settings, Timer, UtensilsCrossed } from 'lucide-react';
import { MEAL_META } from '../../data/presetFoods';
import { computeBMIInfo, useAppStore } from '../../store/useAppStore';
import { ApiKeyPrivacyCard } from './ApiKeyPrivacyCard';
import { BackupRestoreCard } from './BackupRestoreCard';
import { WeeklyCalorieChart } from './WeeklyCalorieChart';

interface MeTabProps {
  onOpenProfileModal: () => void;
}

export function MeTab({ onOpenProfileModal }: MeTabProps) {
  const profile = useAppStore((s) => s.profile);
  const dailyLogs = useAppStore((s) => s.dailyLogs);
  const loadDemoData = useAppStore((s) => s.loadDemoData);
  const resetAllData = useAppStore((s) => s.resetAllData);
  const showToast = useAppStore((s) => s.showToast);

  let dietCount = 0;
  let workoutMins = 0;
  Object.values(dailyLogs).forEach((log) => {
    MEAL_META.forEach((m) => {
      dietCount += (log.meals[m.key] || []).length;
    });
    (log.workouts || []).forEach((w) => {
      workoutMins += Number(w.mins) || 0;
    });
  });

  const { bmi, status, colorClass } = computeBMIInfo(
    profile.heightCm,
    profile.currentWeightKg
  );
  const bmiRatio = Math.max(0.05, Math.min(0.95, (bmi - 15) / 17));

  return (
    <main className="px-4 pt-5 space-y-4">
      <header className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-gray-900">個人中心</h1>
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="w-9 h-9 rounded-full bg-white shadow-sm flex items-center justify-center text-gray-600 hover:text-cyan-600"
          aria-label="個人設定"
        >
          <Settings className="w-4 h-4" />
        </button>
      </header>

      {/* 使用者資訊卡 */}
      <section className="card-soft p-4 flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-400 to-teal-300 text-white font-bold text-xl flex items-center justify-center shadow-sm">
            {(profile.nickname || '輕').charAt(0)}
          </div>
          <div>
            <h2 className="text-lg font-bold text-gray-900">{profile.nickname}</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              每日目標 {profile.dailyKcalGoal} kcal · 喝水 {profile.dailyWaterGoal} ml
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenProfileModal}
          className="text-xs font-medium text-cyan-600 bg-cyan-50 px-3 py-1.5 rounded-full hover:bg-cyan-100 transition"
        >
          編輯
        </button>
      </section>

      {/* 累計紀錄統計 */}
      <section className="grid grid-cols-2 gap-3">
        <div className="card-soft p-4">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-cyan-500 text-white flex items-center justify-center">
              <UtensilsCrossed className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-semibold text-gray-700">記錄飲食次數</span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-gray-900">{dietCount}</span>
            <span className="text-xs text-gray-400">次</span>
          </div>
        </div>
        <div className="card-soft p-4">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-rose-400 text-white flex items-center justify-center">
              <Timer className="w-3.5 h-3.5" />
            </span>
            <span className="text-xs font-semibold text-gray-700">記錄運動總時長</span>
          </div>
          <div className="mt-3 flex items-baseline gap-1">
            <span className="text-2xl font-extrabold text-gray-900">{workoutMins}</span>
            <span className="text-xs text-gray-400">min</span>
          </div>
        </div>
      </section>

      {/* 健康數據 BMI 條 */}
      <section className="card-soft p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">
            健康數據：BMI = <span className="text-cyan-600">{bmi}</span>
          </h2>
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${colorClass}`}>
            {status}
          </span>
        </div>
        <div className="relative pt-5">
          <div
            className="absolute top-0 -translate-x-1/2 flex flex-col items-center transition-all duration-500"
            style={{ left: `${(bmiRatio * 100).toFixed(1)}%` }}
          >
            <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-1.5 rounded">
              目前
            </span>
            <span className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-l-transparent border-r-transparent border-t-gray-700" />
          </div>
          <div className="grid grid-cols-4 gap-1.5 text-center text-[11px] text-gray-500 mb-1.5">
            <span>偏瘦</span>
            <span>正常</span>
            <span>偏胖</span>
            <span>肥胖</span>
          </div>
          <div className="grid grid-cols-4 gap-1.5 h-2.5">
            <div className="bg-blue-400 rounded-full" />
            <div className="bg-emerald-400 rounded-full" />
            <div className="bg-amber-400 rounded-full" />
            <div className="bg-rose-500 rounded-full" />
          </div>
          <div className="flex justify-between text-[11px] text-gray-400 mt-1.5 px-6">
            <span>18.5</span>
            <span>23.9</span>
            <span>28.0</span>
          </div>
        </div>
      </section>

      {/* 熱量統計紀錄圖表 */}
      <section className="card-soft p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800 flex items-center gap-1.5">
            <span>🔥</span> 熱量統計紀錄
          </h2>
          <span className="text-[11px] text-gray-400">本週 7 日</span>
        </div>
        <WeeklyCalorieChart />
        <p className="text-[11px] text-gray-400">當日推薦攝入 = 基礎目標 + 運動消耗</p>
      </section>

      {/* AI 金鑰隱私設定 */}
      <ApiKeyPrivacyCard />

      {/* JSON 資料備份與還原 */}
      <BackupRestoreCard />

      {/* 快速示範與重置工具 */}
      <section className="card-soft p-4 space-y-2.5">
        <h3 className="text-xs font-bold text-gray-500 tracking-wider">快速體驗與重置</h3>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              loadDemoData();
              showToast('✨ 已載入三日示範紀錄，可切換日期與圖表查看！');
            }}
            className="py-2.5 px-3 rounded-2xl bg-cyan-50 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition"
          >
            載入示範紀錄
          </button>
          <button
            type="button"
            onClick={() => {
              resetAllData();
              showToast('已清空並重置所有紀錄資料');
            }}
            className="py-2.5 px-3 rounded-2xl bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200 transition"
          >
            清空全部紀錄
          </button>
        </div>
      </section>
    </main>
  );
}
