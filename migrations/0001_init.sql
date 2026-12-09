-- Phase 2 選配：Cloudflare D1 雲端資料表（解決 iOS Safari 長期未開啟可能清除 localStorage 的風險）

CREATE TABLE IF NOT EXISTS user_profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  nickname TEXT NOT NULL DEFAULT '輕食生活家',
  gender TEXT NOT NULL DEFAULT '女',
  age INTEGER NOT NULL DEFAULT 28,
  height_cm REAL NOT NULL DEFAULT 165,
  start_weight_kg REAL NOT NULL DEFAULT 62.0,
  current_weight_kg REAL NOT NULL DEFAULT 60.8,
  target_weight_kg REAL NOT NULL DEFAULT 56.0,
  target_days INTEGER NOT NULL DEFAULT 60,
  daily_kcal_goal INTEGER NOT NULL DEFAULT 1600,
  daily_water_goal INTEGER NOT NULL DEFAULT 2000,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS meal_logs (
  id TEXT PRIMARY KEY,
  log_date TEXT NOT NULL,           -- YYYY-MM-DD
  meal_type TEXT NOT NULL,          -- breakfast | lunch | dinner | snack
  name TEXT NOT NULL,
  kcal INTEGER NOT NULL,
  carbs REAL NOT NULL DEFAULT 0,
  protein REAL NOT NULL DEFAULT 0,
  fat REAL NOT NULL DEFAULT 0,
  fiber REAL NOT NULL DEFAULT 0,
  photo_data_url TEXT DEFAULT '',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS workout_logs (
  id TEXT PRIMARY KEY,
  log_date TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT '🏃',
  mins INTEGER NOT NULL,
  kcal INTEGER NOT NULL,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS water_logs (
  log_date TEXT PRIMARY KEY,
  water_ml INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS weight_logs (
  log_date TEXT PRIMARY KEY,
  weight_kg REAL NOT NULL,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
