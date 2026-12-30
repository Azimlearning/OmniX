-- OmniX production ledger. Apply through Neon SQL editor or the deployment migration runner before
-- setting OMNIX_DB_MODE=neon. Keep created_at/updated_at text-compatible with the current local UI.
CREATE TABLE IF NOT EXISTS jobs (
  id UUID PRIMARY KEY,
  module TEXT NOT NULL CHECK (module IN ('pdf', 'video', 'image', 'face')),
  type TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'done', 'failed')) DEFAULT 'pending',
  input_path TEXT,
  output_path TEXT,
  provider TEXT,
  cost_estimate DOUBLE PRECISION,
  error TEXT,
  progress DOUBLE PRECISION,
  attempts INTEGER NOT NULL DEFAULT 0,
  request_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  started_at TEXT,
  completed_at TEXT,
  created_at TEXT NOT NULL DEFAULT NOW()::text,
  updated_at TEXT NOT NULL DEFAULT NOW()::text
);

CREATE TABLE IF NOT EXISTS assets (
  id UUID PRIMARY KEY,
  job_id UUID REFERENCES jobs(id),
  module TEXT NOT NULL,
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  content_type TEXT,
  size_bytes BIGINT,
  created_at TEXT NOT NULL DEFAULT NOW()::text
);

CREATE TABLE IF NOT EXISTS api_calls (
  id UUID PRIMARY KEY,
  job_id UUID REFERENCES jobs(id),
  provider TEXT NOT NULL,
  function TEXT NOT NULL,
  cost_estimate DOUBLE PRECISION,
  success BOOLEAN NOT NULL,
  created_at TEXT NOT NULL DEFAULT NOW()::text
);

CREATE INDEX IF NOT EXISTS jobs_created_at_idx ON jobs (created_at DESC);
CREATE INDEX IF NOT EXISTS jobs_status_idx ON jobs (status);
CREATE INDEX IF NOT EXISTS assets_job_id_idx ON assets (job_id);

-- What visitors to a public site may have cost so far on each day (UTC).
CREATE TABLE IF NOT EXISTS visitor_spend (
  day TEXT PRIMARY KEY,
  reserved DOUBLE PRECISION NOT NULL
);
