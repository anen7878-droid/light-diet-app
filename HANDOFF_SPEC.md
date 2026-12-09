# 輕食記（Light Diet App）— iOS PWA 優先 Antigravity 專案交接規格書

## 1. 專案目標與主要使用環境
打造一款**以 iPhone（iOS Safari「加入主畫面」PWA）為主要使用環境**的繁體中文飲食與健康管理 App，視覺與操作體驗參考 `prototype/index.html` 的柔和清新風格。

### 已確認的功能範圍
- **保留並強化**：
  - 首頁：一週日期切換、每日熱量攝取／消耗儀表板、輕斷食計時器（16:8 / 14:10 / 18:6）、喝水波浪視覺與一鍵 `+250ml`、三餐與加餐飲食紀錄（碳水／脂肪／蛋白質／膳食纖維）、運動鍛鍊紀錄。
  - **AI 拍照識別食物**（首頁右下角浮動按鈕）：透過 Cloudflare Pages Functions (`functions/api/analyze-food.ts`) 呼叫 Gemini API 進行真實食物照片辨識與熱量估算。
  - 食譜：早／午／晚餐個人飲食計畫、可篩選的輕食食譜庫（支援一鍵加入計畫或直接記錄至當日飲食）。
  - 身體檔案：性別／年齡／身高／目標體重設定、BMI 自動計算、體重歷史紀錄與趨勢折線圖、減重進度條。
  - 我的：累計飲食次數與運動總時長、4 區間 BMI 視覺條、本週 7 日熱量攝取 vs 消耗統計圖表、**JSON 資料備份與還原**。
- **明確移除**：
  - 步數追蹤模組（不串接 Apple Health 步數）
  - 社群／廣場分頁
  - VIP 付費推廣區塊

---

## 2. iOS Safari PWA 專屬優化規範（必做）
本 App 主要給 iPhone 使用者透過 Safari「分享 → 加入主畫面」開啟，請務必落實以下 iOS 細節：

1. **全螢幕獨立視窗與桌面圖示 (`index.html`)**：
   - `viewport` 必須包含 `viewport-fit=cover`
   - 必須設定：
     - `<meta name="apple-mobile-web-app-capable" content="yes" />`
     - `<meta name="apple-mobile-web-app-status-bar-style" content="default" />`
     - `<meta name="apple-mobile-web-app-title" content="輕食記" />`
     - `<meta name="theme-color" content="#fff1f5" />`
     - `<link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />`
     - `<link rel="manifest" href="/manifest.webmanifest" />`
   - 已預先產出 3 個現成圖示於 `public/icons/`（`apple-touch-icon.png` 180×180、`icon-192.png`、`icon-512.png`），直接沿用即可。
2. **動態島／瀏海與底部 Home 橫條安全區（Safe Area）**：
   - 頂部容器加上 `padding-top: env(safe-area-inset-top)`。
   - 底部固定導覽列（`BottomNav`）與底部彈窗（`ModalSheet`）加上 `padding-bottom: calc(8px + env(safe-area-inset-bottom))`。
   - 主內容底部預留足夠空間，避免被導覽列與右下角拍照按鈕遮擋。
3. **防止 iOS Safari 常見操作瑕疵**：
   - 所有 `<input>`、`<select>`、`<textarea>` 字體大小皆須 `>= 16px`，避免 iOS 點擊輸入框時強制自動放大畫面。
   - 設定 `overscroll-behavior-y: none` 與 `touch-action: manipulation`（消除雙擊縮放延遲）。
   - **拍照上傳按鈕**：`<input type="file" accept="image/*" />` **不要**加上 `capture="environment"`，這樣 iPhone 會彈出原生選單讓使用者自由選擇「拍照或錄影」或「照片圖庫」。
   - 前端上傳照片給 `/api/analyze-food` 前，請先用 `<canvas>` 將 iPhone 高解析度照片縮放至最長邊 `1024px`、JPEG 品質 `0.8`，避免檔案過大逾時。
4. **iOS 離線資料保存策略（防 7 天清除機制）**：
   - Phase 1：使用 `localStorage` 持久化，並在「我的」頁面提供 **「匯出 JSON 備份」與「匯入還原」** 按鈕，避免 iOS Safari 長期未開啟時清除本機資料。
   - Phase 2（選配升級）：已附上 `migrations/0001_init.sql`，後續可一鍵啟用 Cloudflare D1 雲端同步。

---

## 3. 技術架構（專為 Cloudflare Pages 設計）
- **前端**：Vite + React 19 + TypeScript + Tailwind CSS
- **圖示與圖表**：`lucide-react` + `recharts`（或 `chart.js`）
- **PWA**：`vite-plugin-pwa` + `public/manifest.webmanifest`
- **狀態管理**：Zustand + `localStorage` 持久化
- **AI 拍照辨識後端**：Cloudflare Pages Functions (`functions/api/analyze-food.ts`) 呼叫 Gemini API（於 Cloudflare 後台設定 `GEMINI_API_KEY`；若未設定則前端自動切回示範辨識模式）
- **部署平台**：Cloudflare Pages（連結 GitHub 儲存庫，push 至 `main` 自動建置上線）

---

## 4. 專案目錄結構
```text
light-diet-app/
├── public/
│   ├── icons/                   # 已內附 apple-touch-icon.png (180x180), icon-192.png, icon-512.png
│   ├── images/                  # 餐點圖檔（從 prototype/images/ 複製）
│   └── manifest.webmanifest     # 已內附 PWA 設定檔
├── src/
│   ├── components/
│   │   ├── layout/              # BottomNav (4 分頁 + safe-area), MobileShell, Toast
│   │   ├── home/                # WeekStrip, CalorieCard, FastingCard, WaterCard, MealsGrid, WorkoutCard
│   │   ├── modals/              # FoodModal, CameraAnalyzeModal, WorkoutModal, WaterModal, ProfileModal
│   │   ├── recipes/             # MealPlanTabs, RecipeCard, RecipeDetailModal
│   │   ├── body/                # ProfileSummaryCard, WeightProgressCard, WeightChart
│   │   └── me/                  # StatsCards, BmiScaleBar, WeeklyCalorieChart, BackupRestoreCard
│   ├── data/                    # presetFoods.ts, recipes.ts, workoutTypes.ts
│   ├── store/                   # useAppStore.ts
│   ├── types/                   # diet.ts
│   ├── services/                # foodVisionApi.ts (含 iOS 圖片壓縮至 1024px)
│   └── App.tsx
├── functions/
│   └── api/
│       └── analyze-food.ts      # 已內附 Cloudflare Pages Function 範本
├── migrations/
│   └── 0001_init.sql            # 已內附 Cloudflare D1 選配資料表
├── prototype/                   # 視覺與互動原稿（index.html + images）
└── wrangler.toml                # 已內附 Cloudflare Pages 設定
```

---

## 5. AI 拍照識別 API 介面 (`POST /api/analyze-food`)
- **Request**: `{ "imageBase64": "<純 base64>", "mimeType": "image/jpeg" }`
- **Response**: `{ "name": "...", "kcal": 460, "carbs": 44, "protein": 38, "fat": 12, "fiber": 9, "confidence": 0.92, "notes": "..." }`

---

## 6. Antigravity 實作與部署檢查清單
1. 使用 Vite + React + TypeScript + Tailwind 建立專案，保留 `public/icons/`、`public/manifest.webmanifest`、`functions/api/analyze-food.ts`、`wrangler.toml`，並將 `prototype/images/` 移至 `public/images/`。
2. 完整移植 `prototype/index.html` 的 4 個分頁與互動，確保落實第 2 節所有 **iOS Safari PWA 安全區、字體 16px、圖片壓縮與 JSON 備份還原** 需求。
3. 在瀏覽器以 iPhone 尺寸（390×844）驗證所有分頁、彈窗、圖表、拍照辨識流程無 Console Error。
4. 推送至 GitHub 並部署到 Cloudflare Pages（建置指令 `npm run build`、輸出目錄 `dist`），完成後提供正式 `*.pages.dev` 網址與 iOS 加入主畫面測試確認。
