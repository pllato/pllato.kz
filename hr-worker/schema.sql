-- pllato-hr-d1 — воронка найма.
CREATE TABLE IF NOT EXISTS submissions (
  id           TEXT PRIMARY KEY,   -- телефон_должность_этап (повторное прохождение этапа обновляет)
  name         TEXT,
  phone        TEXT,
  email        TEXT,
  fam          TEXT,               -- должность (manager|itr|sales|worker)
  stage        TEXT DEFAULT 'full',-- personality | iq | full
  kp           TEXT,               -- профиль профзнаний (для ИТР)
  status       TEXT,               -- 'passed' | 'failed' (по порогам, оценка кандидатом)
  fit          INTEGER,            -- Fit Score на момент отправки
  code         TEXT,               -- полный код-результат HR1 (источник для разбора в панели)
  reviewed_at  TEXT,
  decision     TEXT,               -- решение ответственного: hire|reserve|reject
  notes        TEXT,               -- заметки ответственного
  interview    TEXT,               -- JSON оценок собеседования (BARS)
  submitted_at TEXT,
  updated_at   TEXT,
  updated_by   TEXT
);
CREATE INDEX IF NOT EXISTS idx_sub_status ON submissions(status);
CREATE INDEX IF NOT EXISTS idx_sub_fam ON submissions(fam);
CREATE INDEX IF NOT EXISTS idx_sub_stage ON submissions(stage);

CREATE TABLE IF NOT EXISTS settings (
  id         TEXT PRIMARY KEY,      -- 'global'
  data       TEXT NOT NULL,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS hr_attempts (
 id TEXT PRIMARY KEY, token TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
 fam TEXT NOT NULL, stage TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'in_progress',
 progress INTEGER NOT NULL DEFAULT 0, started_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_hr_attempts_status ON hr_attempts(status, updated_at);

CREATE TABLE IF NOT EXISTS hr_push_subscriptions (endpoint TEXT PRIMARY KEY, p256dh TEXT NOT NULL, auth TEXT NOT NULL, created_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS hr_practical_sessions (
 id TEXT PRIMARY KEY, token TEXT NOT NULL, deadline TEXT NOT NULL,
 revision INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS hr_intake (
  candidate_id TEXT PRIMARY KEY REFERENCES submissions(id) ON DELETE CASCADE,
  phone TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL,
  delivery_state TEXT NOT NULL DEFAULT 'pending'
    CHECK (delivery_state IN ('pending','sending','sent','failed','uncertain')),
  attempted_at TEXT,
  sent_at TEXT,
  delivery_id TEXT,
  answers TEXT,
  submitted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_hr_intake_delivery ON hr_intake(delivery_state, created_at);

CREATE TABLE IF NOT EXISTS hr_intake_recipients (
  phone TEXT PRIMARY KEY,
  approved_at TEXT NOT NULL
);
