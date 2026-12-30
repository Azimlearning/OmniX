CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  module TEXT NOT NULL CHECK(module IN ('pdf','video','image','face')),
  type TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('pending','running','done','failed')) DEFAULT 'pending',
  input_path TEXT,
  output_path TEXT,
  provider TEXT,
  cost_estimate REAL,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  module TEXT NOT NULL,
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS api_calls (
  id TEXT PRIMARY KEY,
  job_id TEXT REFERENCES jobs(id),
  provider TEXT NOT NULL,
  function TEXT NOT NULL,
  cost_estimate REAL,
  success INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS visitor_spend (
  day TEXT PRIMARY KEY,
  reserved REAL NOT NULL
);
