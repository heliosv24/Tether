export const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS captures (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    source TEXT NOT NULL CHECK (source IN ('notion_reflection', 'apple_notes', 'manual', 'notion_other')),
    source_id TEXT UNIQUE,
    source_date TEXT,
    status TEXT NOT NULL DEFAULT 'unprocessed' CHECK (status IN ('unprocessed', 'processed', 'deferred', 'released')),
    sentiment TEXT CHECK (sentiment IN ('positive', 'negative', 'neutral', 'mixed')),
    importance INTEGER CHECK (importance BETWEEN 1 AND 5),
    tags TEXT,
    review_id TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    processed_at TEXT,
    FOREIGN KEY (review_id) REFERENCES reviews(id)
  );

  CREATE INDEX IF NOT EXISTS idx_captures_status ON captures(status);
  CREATE INDEX IF NOT EXISTS idx_captures_source_date ON captures(source_date);
  CREATE INDEX IF NOT EXISTS idx_captures_source ON captures(source);
  CREATE INDEX IF NOT EXISTS idx_captures_created_at ON captures(created_at);
  CREATE INDEX IF NOT EXISTS idx_captures_review_id ON captures(review_id);

  CREATE TABLE IF NOT EXISTS themes (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed', 'confirmed', 'dormant', 'resolved')),
    sentiment TEXT CHECK (sentiment IN ('positive', 'negative', 'neutral', 'mixed')),
    trend TEXT CHECK (trend IN ('rising', 'stable', 'falling')),
    occurrence_count INTEGER NOT NULL DEFAULT 0,
    first_seen TEXT NOT NULL,
    last_seen TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_themes_status ON themes(status);

  CREATE TABLE IF NOT EXISTS capture_themes (
    capture_id TEXT NOT NULL,
    theme_id TEXT NOT NULL,
    confidence REAL NOT NULL DEFAULT 1.0,
    created_at TEXT NOT NULL,
    PRIMARY KEY (capture_id, theme_id),
    FOREIGN KEY (capture_id) REFERENCES captures(id),
    FOREIGN KEY (theme_id) REFERENCES themes(id)
  );

  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'completed', 'abandoned')),
    description TEXT,
    quarterly_goals TEXT,
    current_blockers TEXT,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    week_start TEXT NOT NULL,
    week_end TEXT NOT NULL,
    energy_arc TEXT,
    summary TEXT,
    wins TEXT,
    struggles TEXT,
    theme_updates TEXT,
    goals_next_week TEXT,
    captures_processed INTEGER NOT NULL DEFAULT 0,
    captures_total INTEGER NOT NULL DEFAULT 0,
    notion_review_url TEXT,
    created_at TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_reviews_week_start ON reviews(week_start);
`;
