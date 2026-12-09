import { useEffect, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { ModalSheet } from '../layout/ModalSheet';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
}

export function ProfileModal({ open, onClose }: ProfileModalProps) {
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const showToast = useAppStore((s) => s.showToast);

  const [nickname, setNickname] = useState(profile.nickname);
  const [gender, setGender] = useState<'女' | '男'>(profile.gender);
  const [age, setAge] = useState(String(profile.age));
  const [heightCm, setHeightCm] = useState(String(profile.heightCm));
  const [targetWeightKg, setTargetWeightKg] = useState(String(profile.targetWeightKg));
  const [dailyKcalGoal, setDailyKcalGoal] = useState(String(profile.dailyKcalGoal));
  const [dailyWaterGoal, setDailyWaterGoal] = useState(String(profile.dailyWaterGoal));

  useEffect(() => {
    if (open) {
      setNickname(profile.nickname);
      setGender(profile.gender);
      setAge(String(profile.age));
      setHeightCm(String(profile.heightCm));
      setTargetWeightKg(String(profile.targetWeightKg));
      setDailyKcalGoal(String(profile.dailyKcalGoal));
      setDailyWaterGoal(String(profile.dailyWaterGoal));
    }
  }, [open, profile]);

  return (
    <ModalSheet open={open} title="修改個人與身體資訊" onClose={onClose}>
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          updateProfile({
            nickname: nickname.trim() || '輕食生活家',
            gender,
            age: Number(age) || 28,
            heightCm: Number(heightCm) || 165,
            targetWeightKg: Number(targetWeightKg) || 56,
            dailyKcalGoal: Number(dailyKcalGoal) || 1600,
            dailyWaterGoal: Number(dailyWaterGoal) || 2000,
          });
          showToast('已更新個人檔案設定');
          onClose();
        }}
      >
        <div>
          <label className="text-xs font-semibold text-gray-600">暱稱</label>
          <input
            type="text"
            required
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
            className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-gray-600">性別</label>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as '女' | '男')}
              className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
            >
              <option value="女">女</option>
              <option value="男">男</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">年齡</label>
            <input
              type="number"
              min={10}
              max={100}
              required
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">身高 (cm)</label>
            <input
              type="number"
              min={100}
              max={230}
              required
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">目標體重 (kg)</label>
            <input
              type="number"
              step="0.1"
              min={30}
              max={200}
              required
              value={targetWeightKg}
              onChange={(e) => setTargetWeightKg(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">每日熱量目標 (kcal)</label>
            <input
              type="number"
              min={800}
              max={4500}
              required
              value={dailyKcalGoal}
              onChange={(e) => setDailyKcalGoal(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600">每日喝水目標 (ml)</label>
            <input
              type="number"
              min={500}
              max={5000}
              step={100}
              required
              value={dailyWaterGoal}
              onChange={(e) => setDailyWaterGoal(e.target.value)}
              className="mt-1 w-full px-3.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>
        </div>
        <button type="submit" className="btn-cyan w-full py-3 rounded-full text-sm font-bold shadow-sm mt-2">
          儲存設定
        </button>
      </form>
    </ModalSheet>
  );
}
