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

---

## 7. 新增必做功能（使用者最新需求）
1. **AI 拍照識別食物（使用者自行填入 API Key — BYOK 模式）**：
   - 在「我的」分頁與「拍照識別」彈窗中，提供 **Gemini API Key 設定介面**（密碼遮罩輸入、可選擇模型 `gemini-3.5-flash-lite` / `gemini-3.5-pro`、可一鍵清除），金鑰僅儲存於使用者手機本機 `localStorage`。
   - 拍照／選圖後先在前端用 `<canvas>` 壓縮至最長邊 `960px`（供辨識）與 `360px` 縮圖（供存檔）。
   - 若使用者已填 API Key，透過 `POST /api/analyze-food`（帶 `X-Gemini-Api-Key` header）或直接呼叫 Gemini API 取得真實辨識結果，並允許使用者在加入前修改餐點名稱、份量倍率與餐別；若未填 Key 則自動顯示提示並提供模擬模式。
2. **飲食紀錄內餐點：支援編輯與查看照片**：
   - 首頁「飲食紀錄」四餐卡片（早餐／午餐／晚餐／加餐）中，已記錄的每筆餐點若附有照片須顯示小縮圖，**點擊任一筆餐點**即開啟「餐點詳情與編輯」彈窗。
   - 彈窗內支援：
     - **檢視照片**：顯示餐點照片，點擊照片可全螢幕大圖檢視（Lightbox）。
     - **上傳／更換／移除照片**：手動新增的餐點也能補傳或更換照片。
     - **完整編輯**：可修改餐別（如早餐改午餐）、食物名稱、熱量與四大營養素（碳水／蛋白質／脂肪／膳食纖維），以及刪除此筆紀錄。

3. **熱門輕食食譜：多樣化輪換、AI 客製生成與私房自訂**：
   - 內建至少 14 道以上台灣常見／外食友善輕食食譜，支援關鍵字搜尋（食材／標籤）與 **「🔄 換一批」** 隨時輪換菜色。
   - 支援 **「✨ AI 客製」**：使用者可選擇餐別、飲食風格（高蛋白減脂／低碳水／超商外食／10 分鐘快煮／蔬食）、熱量上限與忌口／手邊食材，呼叫使用者自設的 Gemini API 即時生成 3 道全新食譜並保存於本機清單。
   - 支援 **「+ 自訂」**：使用者可建立、上傳照片與刪除自己的私房食譜，所有食譜皆可一鍵加入飲食計畫或記錄至當日餐點。

4. **食譜文字優先呈現＋選中菜色後按需生成照片（無次數限制）**：
   - 取消 5 次上限；「食譜」清單與「🔄 換一批」「✨ AI 客製」產出的菜色**先以純文字卡片呈現**（顯示菜名、熱量、四大營養素、時間與標籤），瀏覽速度最快且不浪費生圖額度。
   - 使用者點選喜歡的菜色進入詳情後，點擊 **「✨ 生成這道菜的照片」**（或「🔄 重新生成」），才透過 Gemini Image API（預設 `gemini-3.1-flash-lite-image`，或經由 `functions/api/generate-dish-image.ts`）為該道菜生成專屬餐點照，壓縮後儲存並同步顯示於食譜卡片與今日飲食紀錄中。
- **生圖免費方案備註**：Google AI Studio 免費方案（Free Tier）對 Gemini 官方生圖模型（如 `gemini-nano-banana-3`、`gemini-3.1-flash-lite-image`）限制額度為 0；若未啟用 Google 計費，可於原型直接使用內建免費生圖模式，或於 Cloudflare Pages 專案中改綁定 **Cloudflare Workers AI（`@cf/black-forest-labs/flux-1-schnell`）** 提供免費每日生圖額度。
