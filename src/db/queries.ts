import type Database from "better-sqlite3";
import { v4 as uuidv4 } from "uuid";
import type {
  Capture,
  CaptureSource,
  CaptureStatus,
  Theme,
  ThemeStatus,
  ThemeTrend,
  Sentiment,
  Project,
  ProjectStatus,
  Review,
} from "../types/index.js";

// ─── Helpers ───────────────────────────────────────────────

function now(): string {
  return new Date().toISOString();
}

// ─── Captures ──────────────────────────────────────────────

export function insertCapture(
  db: Database.Database,
  data: {
    content: string;
    source: CaptureSource;
    source_id?: string | null;
    source_date?: string | null;
    tags?: string[];
  }
): { id: string; status: "saved" | "duplicate"; existing_id?: string } {
  const id = uuidv4();
  const timestamp = now();

  // Check for duplicate source_id
  if (data.source_id) {
    const existing = db
      .prepare("SELECT id FROM captures WHERE source_id = ?")
      .get(data.source_id) as { id: string } | undefined;
    if (existing) {
      return { id: existing.id, status: "duplicate", existing_id: existing.id };
    }
  }

  db.prepare(
    `INSERT INTO captures (id, content, source, source_id, source_date, status, tags, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 'unprocessed', ?, ?, ?)`
  ).run(
    id,
    data.content,
    data.source,
    data.source_id ?? null,
    data.source_date ?? null,
    data.tags ? JSON.stringify(data.tags) : null,
    timestamp,
    timestamp
  );

  return { id, status: "saved" };
}

export function getUnprocessedCaptures(
  db: Database.Database,
  options?: { since?: string; limit?: number }
): Capture[] {
  let sql = "SELECT * FROM captures WHERE status = 'unprocessed'";
  const params: unknown[] = [];

  if (options?.since) {
    sql += " AND (source_date >= ? OR created_at >= ?)";
    params.push(options.since, options.since);
  }

  sql += " ORDER BY COALESCE(source_date, created_at) DESC";

  if (options?.limit) {
    sql += " LIMIT ?";
    params.push(options.limit);
  }

  return db.prepare(sql).all(...params) as Capture[];
}

export function processCapture(
  db: Database.Database,
  data: {
    id: string;
    status: CaptureStatus;
    sentiment?: Sentiment | null;
    importance?: number | null;
    theme_ids?: string[];
    review_id?: string | null;
  }
): boolean {
  const timestamp = now();

  const result = db
    .prepare(
      `UPDATE captures
       SET status = ?, sentiment = COALESCE(?, sentiment), importance = COALESCE(?, importance),
           review_id = COALESCE(?, review_id), processed_at = ?, updated_at = ?
       WHERE id = ?`
    )
    .run(
      data.status,
      data.sentiment ?? null,
      data.importance ?? null,
      data.review_id ?? null,
      timestamp,
      timestamp,
      data.id
    );

  // Link to themes if provided
  if (data.theme_ids && data.theme_ids.length > 0) {
    const linkStmt = db.prepare(
      `INSERT OR IGNORE INTO capture_themes (capture_id, theme_id, confidence, created_at)
       VALUES (?, ?, 1.0, ?)`
    );

    const updateThemeStmt = db.prepare(
      `UPDATE themes SET occurrence_count = occurrence_count + 1, last_seen = ?, updated_at = ? WHERE id = ?`
    );

    for (const themeId of data.theme_ids) {
      linkStmt.run(data.id, themeId, timestamp);
      updateThemeStmt.run(timestamp, timestamp, themeId);
    }
  }

  return result.changes > 0;
}

export function searchCaptures(
  db: Database.Database,
  query: string,
  limit: number = 20
): Capture[] {
  const pattern = `%${query}%`;
  return db
    .prepare(
      `SELECT * FROM captures
       WHERE content LIKE ?
       ORDER BY COALESCE(source_date, created_at) DESC
       LIMIT ?`
    )
    .all(pattern, limit) as Capture[];
}

export function getRecentCaptures(
  db: Database.Database,
  since: string,
  limit: number = 100
): Capture[] {
  return db
    .prepare(
      `SELECT * FROM captures
       WHERE source_date >= ? OR created_at >= ?
       ORDER BY COALESCE(source_date, created_at) DESC
       LIMIT ?`
    )
    .all(since, since, limit) as Capture[];
}

// ─── Themes ────────────────────────────────────────────────

export function getActiveThemes(db: Database.Database): Theme[] {
  return db
    .prepare(
      "SELECT * FROM themes WHERE status IN ('proposed', 'confirmed') ORDER BY occurrence_count DESC"
    )
    .all() as Theme[];
}

export function getAllThemes(db: Database.Database): Theme[] {
  return db
    .prepare("SELECT * FROM themes ORDER BY updated_at DESC")
    .all() as Theme[];
}

export function insertTheme(
  db: Database.Database,
  data: {
    name: string;
    description?: string | null;
    status?: ThemeStatus;
    sentiment?: Sentiment | null;
  }
): string {
  const id = uuidv4();
  const timestamp = now();

  db.prepare(
    `INSERT INTO themes (id, name, description, status, sentiment, occurrence_count, first_seen, last_seen, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, ?)`
  ).run(
    id,
    data.name,
    data.description ?? null,
    data.status ?? "proposed",
    data.sentiment ?? null,
    timestamp,
    timestamp,
    timestamp,
    timestamp
  );

  return id;
}

export function updateTheme(
  db: Database.Database,
  data: {
    id: string;
    name?: string;
    description?: string | null;
    status?: ThemeStatus;
    sentiment?: Sentiment | null;
    trend?: ThemeTrend | null;
  }
): boolean {
  const timestamp = now();
  const theme = db
    .prepare("SELECT * FROM themes WHERE id = ?")
    .get(data.id) as Theme | undefined;

  if (!theme) return false;

  db.prepare(
    `UPDATE themes
     SET name = COALESCE(?, name),
         description = COALESCE(?, description),
         status = COALESCE(?, status),
         sentiment = COALESCE(?, sentiment),
         trend = COALESCE(?, trend),
         updated_at = ?
     WHERE id = ?`
  ).run(
    data.name ?? null,
    data.description ?? undefined,
    data.status ?? null,
    data.sentiment ?? null,
    data.trend ?? null,
    timestamp,
    data.id
  );

  return true;
}

export function searchThemes(
  db: Database.Database,
  query: string,
  limit: number = 20
): Theme[] {
  const pattern = `%${query}%`;
  return db
    .prepare(
      `SELECT * FROM themes
       WHERE name LIKE ? OR description LIKE ?
       ORDER BY occurrence_count DESC
       LIMIT ?`
    )
    .all(pattern, pattern, limit) as Theme[];
}

// ─── Projects ──────────────────────────────────────────────

export function getProjects(
  db: Database.Database,
  statusFilter?: ProjectStatus
): Project[] {
  if (statusFilter) {
    return db
      .prepare("SELECT * FROM projects WHERE status = ? ORDER BY name")
      .all(statusFilter) as Project[];
  }
  return db
    .prepare("SELECT * FROM projects ORDER BY name")
    .all() as Project[];
}

export function insertProject(
  db: Database.Database,
  data: {
    name: string;
    description?: string | null;
    quarterly_goals?: string[];
    current_blockers?: string[];
  }
): string {
  const id = uuidv4();
  const timestamp = now();

  db.prepare(
    `INSERT INTO projects (id, name, status, description, quarterly_goals, current_blockers, created_at, updated_at)
     VALUES (?, ?, 'active', ?, ?, ?, ?, ?)`
  ).run(
    id,
    data.name,
    data.description ?? null,
    data.quarterly_goals ? JSON.stringify(data.quarterly_goals) : null,
    data.current_blockers ? JSON.stringify(data.current_blockers) : null,
    timestamp,
    timestamp
  );

  return id;
}

export function updateProject(
  db: Database.Database,
  data: {
    id: string;
    name?: string;
    status?: ProjectStatus;
    description?: string | null;
    quarterly_goals?: string[];
    current_blockers?: string[];
  }
): boolean {
  const timestamp = now();

  const result = db
    .prepare(
      `UPDATE projects
       SET name = COALESCE(?, name),
           status = COALESCE(?, status),
           description = COALESCE(?, description),
           quarterly_goals = COALESCE(?, quarterly_goals),
           current_blockers = COALESCE(?, current_blockers),
           updated_at = ?
       WHERE id = ?`
    )
    .run(
      data.name ?? null,
      data.status ?? null,
      data.description ?? undefined,
      data.quarterly_goals ? JSON.stringify(data.quarterly_goals) : null,
      data.current_blockers ? JSON.stringify(data.current_blockers) : null,
      timestamp,
      data.id
    );

  return result.changes > 0;
}

// ─── Reviews ───────────────────────────────────────────────

export function insertReview(
  db: Database.Database,
  data: {
    week_start: string;
    week_end: string;
    energy_arc?: string | null;
    summary?: string | null;
    wins?: string[];
    struggles?: string[];
    theme_updates?: string | null;
    goals_next_week?: string[];
    captures_processed: number;
    captures_total: number;
    notion_review_url?: string | null;
  }
): string {
  const id = uuidv4();
  const timestamp = now();

  db.prepare(
    `INSERT INTO reviews (id, week_start, week_end, energy_arc, summary, wins, struggles,
     theme_updates, goals_next_week, captures_processed, captures_total, notion_review_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    data.week_start,
    data.week_end,
    data.energy_arc ?? null,
    data.summary ?? null,
    data.wins ? JSON.stringify(data.wins) : null,
    data.struggles ? JSON.stringify(data.struggles) : null,
    data.theme_updates ?? null,
    data.goals_next_week ? JSON.stringify(data.goals_next_week) : null,
    data.captures_processed,
    data.captures_total,
    data.notion_review_url ?? null,
    timestamp
  );

  return id;
}

export function getLastReview(db: Database.Database): Review | null {
  return (
    (db
      .prepare("SELECT * FROM reviews ORDER BY created_at DESC LIMIT 1")
      .get() as Review | undefined) ?? null
  );
}

export function getReviewByWeek(
  db: Database.Database,
  weekStart: string
): Review | null {
  return (
    (db
      .prepare("SELECT * FROM reviews WHERE week_start = ?")
      .get(weekStart) as Review | undefined) ?? null
  );
}

// ─── Stats ─────────────────────────────────────────────────

export function getStats(db: Database.Database): {
  unprocessed_count: number;
  total_captures: number;
  active_themes: number;
  total_reviews: number;
} {
  const unprocessed = db
    .prepare("SELECT COUNT(*) as count FROM captures WHERE status = 'unprocessed'")
    .get() as { count: number };
  const total = db
    .prepare("SELECT COUNT(*) as count FROM captures")
    .get() as { count: number };
  const themes = db
    .prepare(
      "SELECT COUNT(*) as count FROM themes WHERE status IN ('proposed', 'confirmed')"
    )
    .get() as { count: number };
  const reviews = db
    .prepare("SELECT COUNT(*) as count FROM reviews")
    .get() as { count: number };

  return {
    unprocessed_count: unprocessed.count,
    total_captures: total.count,
    active_themes: themes.count,
    total_reviews: reviews.count,
  };
}
