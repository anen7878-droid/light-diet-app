import { Camera, Maximize2, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { compressImageDual } from '../../services/foodVisionApi';
import { useAppStore } from '../../store/useAppStore';
import type { FoodItem, MealKey } from '../../types/diet';
import { ModalSheet } from '../layout/ModalSheet';

interface FoodEditModalProps {
  open: boolean;
  mealKey: MealKey;
  index: number;
  food: FoodItem | null;
  onClose: () => void;
}

export function FoodEditModal({ open, mealKey, index, food, onClose }: FoodEditModalProps) {
  const updateFoodInMeal = useAppStore((s) => s.updateFoodInMeal);
  const removeFoodFromMeal = useAppStore((s) => s.removeFoodFromMeal);
  const showToast = useAppStore((s) => s.showToast);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [targetMeal, setTargetMeal] = useState<MealKey>(mealKey);
  const [name, setName] = useState('');
  const [kcal, setKcal] = useState('0');
  const [carbs, setCarbs] = useState('0');
  const [protein, setProtein] = useState('0');
  const [fat, setFat] = useState('0');
  const [fiber, setFiber] = useState('0');
  const [photo, setPhoto] = useState<string | undefined>(undefined);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    if (open && food) {
      setTargetMeal(mealKey);
      setName(food.name);
      setKcal(String(food.kcal));
      setCarbs(String(food.carbs));
      setProtein(String(food.protein));
      setFat(String(food.fat));
      setFiber(String(food.fiber));
      setPhoto(food.photo);
      setLightboxOpen(false);
    }
  }, [open, food, mealKey]);

  const handlePhotoChange = async (file?: File) => {
    if (!file) return;
    try {
      const { thumbDataUrl } = await compressImageDual(file);
      setPhoto(thumbDataUrl);
      showToast('已更新餐點照片');
    } catch {
      showToast('讀取照片失敗，請改選其他圖片');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  if (!open || !food) return null;

  return (
    <>
      <ModalSheet open={open} title="餐點詳情與編輯" onClose={onClose}>
        {/* 照片區塊 */}
        <div className="space-y-2">
          {photo ? (
            <div className="relative rounded-2xl overflow-hidden bg-slate-100 h-44 border border-gray-200">
              <button
                type="button"
                onClick={() => setLightboxOpen(true)}
                className="w-full h-full block group relative"
                aria-label="全螢幕檢視餐點大圖"
              >
                <img src={photo} alt={name} className="w-full h-full object-cover" />
                <span className="absolute bottom-2 right-2 bg-slate-900/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full inline-flex items-center gap-1">
                  <Maximize2 className="w-3 h-3" />
                  點我看大圖
                </span>
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 py-5 text-center">
              <p className="text-xs text-gray-400">這筆餐點尚未附上照片</p>
            </div>
          )}

          <div className="flex items-center gap-2">
            <label className="flex-1 py-2 px-3 rounded-xl bg-cyan-50 text-cyan-700 text-xs font-semibold hover:bg-cyan-100 transition inline-flex items-center justify-center gap-1.5 cursor-pointer">
              <Camera className="w-3.5 h-3.5" />
              {photo ? '更換照片' : '補傳餐點照片'}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoChange(e.target.files?.[0])}
              />
            </label>
            {photo && (
              <button
                type="button"
                onClick={() => {
                  setPhoto(undefined);
                  showToast('已移除餐點照片');
                }}
                className="py-2 px-3 rounded-xl bg-gray-100 text-gray-600 text-xs font-semibold hover:bg-gray-200 transition"
              >
                移除照片
              </button>
            )}
          </div>
        </div>

        {/* 編輯表單 */}
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            const trimmed = name.trim();
            if (!trimmed) return;
            updateFoodInMeal(mealKey, index, targetMeal, {
              name: trimmed,
              kcal: Math.max(0, Math.round(Number(kcal) || 0)),
              carbs: Math.max(0, Number(carbs) || 0),
              protein: Math.max(0, Number(protein) || 0),
              fat: Math.max(0, Number(fat) || 0),
              fiber: Math.max(0, Number(fiber) || 0),
              photo,
            });
            showToast(`已更新「${trimmed}」`);
            onClose();
          }}
        >
          <div className="grid grid-cols-3 gap-2.5">
            <div className="col-span-1">
              <label className="text-xs font-semibold text-gray-600">餐別</label>
              <select
                value={targetMeal}
                onChange={(e) => setTargetMeal(e.target.value as MealKey)}
                className="mt-1 w-full px-2.5 py-2 rounded-xl bg-gray-50 border border-gray-200"
              >
                <option value="breakfast">早餐</option>
                <option value="lunch">午餐</option>
                <option value="dinner">晚餐</option>
                <option value="snack">加餐</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="text-xs font-semibold text-gray-600">餐點名稱</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="text-xs font-semibold text-gray-600">熱量 (kcal)</label>
              <input
                type="number"
                min={0}
                max={5000}
                required
                value={kcal}
                onChange={(e) => setKcal(e.target.value)}
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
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
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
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
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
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
                className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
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
              className="mt-1 w-full px-3 py-2 rounded-xl bg-gray-50 border border-gray-200"
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                removeFoodFromMeal(mealKey, index);
                showToast(`已刪除「${food.name}」`);
                onClose();
              }}
              className="px-4 py-3 rounded-full bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 transition inline-flex items-center gap-1"
            >
              <Trash2 className="w-3.5 h-3.5" />
              刪除
            </button>
            <button
              type="submit"
              className="flex-1 btn-cyan py-3 rounded-full text-sm font-bold shadow-sm"
            >
              儲存修改
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* 全螢幕大圖檢視 Lightbox */}
      {lightboxOpen && photo && (
        <div
          className="fixed inset-0 z-[90] bg-black/90 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="餐點照片大圖"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="關閉大圖"
            className="fixed top-6 right-5 w-10 h-10 rounded-full bg-white/20 text-white flex items-center justify-center hover:bg-white/30"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={photo}
            alt={name}
            className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
