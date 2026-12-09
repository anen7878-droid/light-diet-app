import { SlidersHorizontal } from 'lucide-react';
import { useState } from 'react';
import { computeBMIInfo, useAppStore } from '../../store/useAppStore';
import { ModalSheet } from '../layout/ModalSheet';
import { WeightChart } from './WeightChart';

interface BodyTabProps {
  onOpenProfileModal: () => void;
  onOpenWeightModal: () => void;
}

export function BodyTab({ onOpenProfileModal, onOpenWeightModal }: BodyTabProps) {
  const profile = useAppStore((s) => s.profile);
  const weightHistory = useAppStore((s) => s.weightHistory);
  const [historyOpen, setHistoryOpen] = useState(false);

  const { bmi, status, colorClass, dotClass } = computeBMIInfo(
    profile.heightCm,
    profile.currentWeightKg
  );

  const planLoss = Math.max(0.1, +(profile.startWeightKg - profile.targetWeightKg).toFixed(1));
  const lost = Math.max(0, +(profile.startWeightKg - profile.currentWeightKg).toFixed(1));
  const pct = Math.min(100, Math.round((lost / planLoss) * 100));

  const sortedDesc = [...weightHistory].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <main className="px-4 pt-5 space-y-4">
      <header className="text-center relative">
        <h1 className="text-xl font-bold text-gray-900">身體檔案</h1>
      </header>

      {/* 基本資料與 BMI 卡片 */}
      <section className="card-soft p-5 relative overflow-hidden">
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <span className="text-xs text-gray-400">性別</span>
              <p className="text-base font-bold text-gray-800 mt-0.5">{profile.gender}</p>
            </div>
            <div>
              <span className="text-xs text-gray-400">年齡</span>
              <p className="text-base font-bold text-gray-800 mt-0.5">{profile.age} 歲</p>
            </div>
            <div>
              <span className="text-xs text-gray-400">身高</span>
              <p className="text-base font-bold text-gray-800 mt-0.5">{profile.heightCm} cm</p>
            </div>
          </div>
          <div className="flex flex-col items-end justify-between">
            <div className="text-right">
              <span className="text-xs text-gray-400 inline-flex items-center gap-1">BMI</span>
              <div className="text-3xl font-extrabold text-gray-900 mt-0.5">{bmi}</div>
              <div
                className={`mt-1 inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-0.5 rounded-full ${colorClass}`}
              >
                <span className={`w-2 h-2 rounded-full ${dotClass}`} />
                <span>{status}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenProfileModal}
              className="btn-cyan text-xs font-semibold px-4 py-2 rounded-full shadow-sm inline-flex items-center gap-1.5 mt-4"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>修改資訊</span>
            </button>
          </div>
        </div>
      </section>

      {/* 體重紀錄卡片 */}
      <section className="card-soft p-5 space-y-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">體重紀錄</h2>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="text-xs font-medium text-gray-500 hover:text-cyan-600 transition"
          >
            查看紀錄 &gt;
          </button>
        </div>

        <div className="grid grid-cols-3 text-center gap-2 bg-gray-50/80 rounded-2xl py-3.5 px-2">
          <div>
            <div className="text-lg font-extrabold text-gray-900">
              {profile.currentWeightKg.toFixed(1)}{' '}
              <span className="text-xs font-normal text-gray-400">kg</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">當前體重</div>
          </div>
          <div className="border-x border-gray-200/70">
            <div className="text-lg font-extrabold text-cyan-600">
              {profile.targetWeightKg.toFixed(1)}{' '}
              <span className="text-xs font-normal text-gray-400">kg</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">目標體重</div>
          </div>
          <div>
            <div className="text-lg font-extrabold text-gray-900">
              {profile.targetDays} <span className="text-xs font-normal text-gray-400">天</span>
            </div>
            <div className="text-[11px] text-gray-400 mt-0.5">目標時長</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWeightModal}
          className="btn-cyan w-full py-3.5 rounded-full text-sm font-bold shadow-md transition"
        >
          記錄當前體重
        </button>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-medium text-gray-700">
            <span>
              已減重：<strong className="text-base font-bold text-gray-900">{lost.toFixed(1)}</strong>{' '}
              KG
            </span>
            <span>
              計畫減重：
              <strong className="text-base font-bold text-gray-900">{planLoss.toFixed(1)}</strong> KG
            </span>
          </div>
          <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${pct}%`,
                background: 'linear-gradient(90deg, #42e0c8, #24c5dc)',
              }}
            />
          </div>
          <div className="text-right text-xs text-gray-500">
            已完成 <strong className="text-cyan-600">{pct}%</strong>
          </div>
        </div>
      </section>

      {/* 體重變化趨勢圖 */}
      <section className="card-soft p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-gray-800">近期體重趨勢</h2>
          <span className="text-[11px] text-gray-400">單位：kg</span>
        </div>
        <WeightChart history={weightHistory} />
      </section>

      <ModalSheet open={historyOpen} title="歷史體重紀錄" onClose={() => setHistoryOpen(false)}>
        {sortedDesc.length === 0 ? (
          <p className="text-center text-gray-400 py-4 text-sm">尚無體重紀錄</p>
        ) : (
          <ul className="space-y-2">
            {sortedDesc.map((x) => (
              <li
                key={x.date}
                className="flex items-center justify-between bg-gray-50 rounded-xl px-3.5 py-2.5"
              >
                <span className="text-xs text-gray-500">{x.date}</span>
                <span className="text-sm font-bold text-gray-900">{x.kg.toFixed(1)} kg</span>
              </li>
            ))}
          </ul>
        )}
      </ModalSheet>
    </main>
  );
}
