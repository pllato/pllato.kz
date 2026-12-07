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
