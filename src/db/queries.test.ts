import { describe, it, expect, beforeEach } from "vitest";
import Database from "better-sqlite3";
import { SCHEMA_SQL } from "./schema.js";
import * as queries from "./queries.js";

/**
 * Creates a fresh in-memory SQLite database with the Tether schema.
 * Each test gets a completely isolated database instance.
 */
function createTestDb(): Database.Database {
  const db = new Database(":memory:");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA_SQL);
  return db;
}

// ─── Captures ──────────────────────────────────────────────────

describe("insertCapture", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("saves a minimal capture", () => {
    const result = queries.insertCapture(db, {
      content: "A fleeting thought",
      source: "manual",
    });

    expect(result.status).toBe("saved");
    expect(result.id).toBeDefined();
    expect(typeof result.id).toBe("string");
  });

  it("saves a capture with all optional fields", () => {
    const result = queries.insertCapture(db, {
      content: "Morning reflection on creativity",
      source: "notion_reflection",
      source_id: "https://notion.so/page-123",
      source_date: "2026-02-10T08:00:00.000Z",
      tags: ["creativity", "morning"],
    });

    expect(result.status).toBe("saved");

    // Verify it was actually stored
    const row = db.prepare("SELECT * FROM captures WHERE id = ?").get(result.id) as any;
    expect(row.content).toBe("Morning reflection on creativity");
    expect(row.source).toBe("notion_reflection");
    expect(row.source_id).toBe("https://notion.so/page-123");
    expect(row.source_date).toBe("2026-02-10T08:00:00.000Z");
    expect(JSON.parse(row.tags)).toEqual(["creativity", "morning"]);
    expect(row.status).toBe("unprocessed");
  });

  it("prevents duplicate source_id ingestion", () => {
    const first = queries.insertCapture(db, {
      content: "Original thought",
      source: "notion_reflection",
      source_id: "notion://page-abc",
    });

    const second = queries.insertCapture(db, {
      content: "Same thought, different day",
      source: "notion_reflection",
      source_id: "notion://page-abc",
    });

    expect(first.status).toBe("saved");
    expect(second.status).toBe("duplicate");
    expect(second.existing_id).toBe(first.id);

    // Only one row in the DB
    const count = db.prepare("SELECT COUNT(*) as c FROM captures").get() as any;
    expect(count.c).toBe(1);
  });

  it("allows multiple captures without source_id", () => {
    const a = queries.insertCapture(db, { content: "Thought A", source: "manual" });
    const b = queries.insertCapture(db, { content: "Thought B", source: "manual" });

    expect(a.status).toBe("saved");
    expect(b.status).toBe("saved");
    expect(a.id).not.toBe(b.id);
  });
});

describe("getUnprocessedCaptures", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    // Insert captures with fully controlled timestamps via raw SQL
    // so we can properly test date filtering (created_at must also be old)
    const stmt = db.prepare(
      `INSERT INTO captures (id, content, source, source_date, status, created_at, updated_at)
       VALUES (?, ?, 'manual', ?, 'unprocessed', ?, ?)`
    );
    stmt.run("cap-old", "Old thought", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z");
    stmt.run("cap-recent", "Recent thought", "2026-02-08T00:00:00.000Z", "2026-02-08T00:00:00.000Z", "2026-02-08T00:00:00.000Z");
    stmt.run("cap-today", "Today's thought", "2026-02-10T12:00:00.000Z", "2026-02-10T12:00:00.000Z", "2026-02-10T12:00:00.000Z");
  });

  it("returns all unprocessed captures", () => {
    const captures = queries.getUnprocessedCaptures(db);
    expect(captures).toHaveLength(3);
  });

  it("filters by since date", () => {
    const captures = queries.getUnprocessedCaptures(db, { since: "2026-02-01" });
    expect(captures).toHaveLength(2);
    expect(captures.every((c) => c.content !== "Old thought")).toBe(true);
  });

  it("respects limit", () => {
    const captures = queries.getUnprocessedCaptures(db, { limit: 1 });
    expect(captures).toHaveLength(1);
  });

  it("returns newest first (DESC order)", () => {
    const captures = queries.getUnprocessedCaptures(db);
    expect(captures[0].content).toBe("Today's thought");
    expect(captures[2].content).toBe("Old thought");
  });

  it("excludes processed captures", () => {
    const all = queries.getUnprocessedCaptures(db);
    queries.processCapture(db, { id: all[0].id, status: "processed" });

    const remaining = queries.getUnprocessedCaptures(db);
    expect(remaining).toHaveLength(2);
  });
});

describe("processCapture", () => {
  let db: Database.Database;
  let captureId: string;

  beforeEach(() => {
    db = createTestDb();
    const result = queries.insertCapture(db, {
      content: "A thought to process",
      source: "manual",
    });
    captureId = result.id;
  });

  it("updates status to processed", () => {
    const success = queries.processCapture(db, {
      id: captureId,
      status: "processed",
    });

    expect(success).toBe(true);

    const row = db.prepare("SELECT * FROM captures WHERE id = ?").get(captureId) as any;
    expect(row.status).toBe("processed");
    expect(row.processed_at).toBeDefined();
  });

  it("sets sentiment and importance", () => {
    queries.processCapture(db, {
      id: captureId,
      status: "processed",
      sentiment: "positive",
      importance: 4,
    });

    const row = db.prepare("SELECT * FROM captures WHERE id = ?").get(captureId) as any;
    expect(row.sentiment).toBe("positive");
    expect(row.importance).toBe(4);
  });

  it("links capture to themes", () => {
    const themeId = queries.insertTheme(db, {
      name: "Creativity",
      description: "Creative pursuits",
    });

    queries.processCapture(db, {
      id: captureId,
      status: "processed",
      theme_ids: [themeId],
    });

    // Check capture_themes junction table
    const link = db
      .prepare("SELECT * FROM capture_themes WHERE capture_id = ? AND theme_id = ?")
      .get(captureId, themeId) as any;
    expect(link).toBeDefined();
    expect(link.confidence).toBe(1.0);

    // Check theme occurrence_count incremented
    const theme = db.prepare("SELECT * FROM themes WHERE id = ?").get(themeId) as any;
    expect(theme.occurrence_count).toBe(1);
  });

  it("returns false for non-existent capture", () => {
    const success = queries.processCapture(db, {
      id: "non-existent-uuid",
      status: "released",
    });
    expect(success).toBe(false);
  });

  it("supports deferred and released statuses", () => {
    queries.processCapture(db, { id: captureId, status: "deferred" });
    let row = db.prepare("SELECT status FROM captures WHERE id = ?").get(captureId) as any;
    expect(row.status).toBe("deferred");

    queries.processCapture(db, { id: captureId, status: "released" });
    row = db.prepare("SELECT status FROM captures WHERE id = ?").get(captureId) as any;
    expect(row.status).toBe("released");
  });
});

describe("searchCaptures", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertCapture(db, { content: "I love morning runs in the park", source: "manual" });
    queries.insertCapture(db, { content: "Coding session was productive", source: "manual" });
    queries.insertCapture(db, { content: "Morning coffee ritual", source: "manual" });
  });

  it("finds captures by keyword", () => {
    const results = queries.searchCaptures(db, "morning");
    expect(results).toHaveLength(2);
  });

  it("returns empty for no match", () => {
    const results = queries.searchCaptures(db, "zzzzz_nonexistent");
    expect(results).toHaveLength(0);
  });

  it("respects limit", () => {
    const results = queries.searchCaptures(db, "morning", 1);
    expect(results).toHaveLength(1);
  });

  it("is case-insensitive (SQLite LIKE default)", () => {
    const results = queries.searchCaptures(db, "MORNING");
    expect(results).toHaveLength(2);
  });
});

describe("getRecentCaptures", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    // Use raw SQL with controlled created_at to test date filtering
    const stmt = db.prepare(
      `INSERT INTO captures (id, content, source, source_date, status, created_at, updated_at)
       VALUES (?, ?, 'manual', ?, 'unprocessed', ?, ?)`
    );
    stmt.run("rc-old", "Old one", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z", "2026-01-01T00:00:00.000Z");
    stmt.run("rc-new", "New one", "2026-02-10T00:00:00.000Z", "2026-02-10T00:00:00.000Z", "2026-02-10T00:00:00.000Z");
  });

  it("returns captures since a given date", () => {
    const results = queries.getRecentCaptures(db, "2026-02-01");
    expect(results).toHaveLength(1);
    expect(results[0].content).toBe("New one");
  });
});

// ─── Themes ────────────────────────────────────────────────────

describe("insertTheme", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("creates a theme with defaults", () => {
    const id = queries.insertTheme(db, { name: "Self-doubt" });
    expect(typeof id).toBe("string");

    const row = db.prepare("SELECT * FROM themes WHERE id = ?").get(id) as any;
    expect(row.name).toBe("Self-doubt");
    expect(row.status).toBe("proposed");
    expect(row.occurrence_count).toBe(0);
  });

  it("creates a theme with all fields", () => {
    const id = queries.insertTheme(db, {
      name: "Growth mindset",
      description: "Embracing challenges",
      status: "confirmed",
      sentiment: "positive",
    });

    const row = db.prepare("SELECT * FROM themes WHERE id = ?").get(id) as any;
    expect(row.description).toBe("Embracing challenges");
    expect(row.status).toBe("confirmed");
    expect(row.sentiment).toBe("positive");
  });
});

describe("updateTheme", () => {
  let db: Database.Database;
  let themeId: string;

  beforeEach(() => {
    db = createTestDb();
    themeId = queries.insertTheme(db, {
      name: "Original name",
      description: "Original desc",
    });
  });

  it("updates name and status", () => {
    const success = queries.updateTheme(db, {
      id: themeId,
      name: "Updated name",
      status: "confirmed",
    });

    expect(success).toBe(true);
    const row = db.prepare("SELECT * FROM themes WHERE id = ?").get(themeId) as any;
    expect(row.name).toBe("Updated name");
    expect(row.status).toBe("confirmed");
  });

  it("updates trend", () => {
    queries.updateTheme(db, { id: themeId, trend: "rising" });
    const row = db.prepare("SELECT * FROM themes WHERE id = ?").get(themeId) as any;
    expect(row.trend).toBe("rising");
  });

  it("returns false for non-existent theme", () => {
    const success = queries.updateTheme(db, { id: "fake-id", name: "nope" });
    expect(success).toBe(false);
  });
});

describe("getActiveThemes", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertTheme(db, { name: "Active 1", status: "proposed" });
    queries.insertTheme(db, { name: "Active 2", status: "confirmed" });
    const dormantId = queries.insertTheme(db, { name: "Dormant" });
    queries.updateTheme(db, { id: dormantId, status: "dormant" });
    const resolvedId = queries.insertTheme(db, { name: "Resolved" });
    queries.updateTheme(db, { id: resolvedId, status: "resolved" });
  });

  it("returns only proposed and confirmed themes", () => {
    const themes = queries.getActiveThemes(db);
    expect(themes).toHaveLength(2);
    expect(themes.map((t) => t.name).sort()).toEqual(["Active 1", "Active 2"]);
  });
});

describe("getAllThemes", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertTheme(db, { name: "A" });
    queries.insertTheme(db, { name: "B" });
    const cId = queries.insertTheme(db, { name: "C" });
    queries.updateTheme(db, { id: cId, status: "resolved" });
  });

  it("returns all themes regardless of status", () => {
    const themes = queries.getAllThemes(db);
    expect(themes).toHaveLength(3);
  });
});

describe("searchThemes", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertTheme(db, { name: "Creativity", description: "Making things" });
    queries.insertTheme(db, { name: "Anxiety", description: "Worry patterns" });
    queries.insertTheme(db, { name: "Creative energy", description: "Flow states" });
  });

  it("searches by name", () => {
    const results = queries.searchThemes(db, "creat");
    expect(results).toHaveLength(2);
  });

  it("searches by description", () => {
    const results = queries.searchThemes(db, "worry");
    expect(results).toHaveLength(1);
    expect(results[0].name).toBe("Anxiety");
  });
});

// ─── Projects ──────────────────────────────────────────────────

describe("insertProject", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("creates a project with minimal fields", () => {
    const id = queries.insertProject(db, { name: "Tether" });
    const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as any;
    expect(row.name).toBe("Tether");
    expect(row.status).toBe("active");
  });

  it("creates a project with goals and blockers", () => {
    const id = queries.insertProject(db, {
      name: "Side project",
      description: "A fun thing",
      quarterly_goals: ["Ship MVP", "Get feedback"],
      current_blockers: ["Time"],
    });

    const row = db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as any;
    expect(JSON.parse(row.quarterly_goals)).toEqual(["Ship MVP", "Get feedback"]);
    expect(JSON.parse(row.current_blockers)).toEqual(["Time"]);
  });
});

describe("updateProject", () => {
  let db: Database.Database;
  let projectId: string;

  beforeEach(() => {
    db = createTestDb();
    projectId = queries.insertProject(db, { name: "Test Project" });
  });

  it("updates project status", () => {
    const success = queries.updateProject(db, { id: projectId, status: "paused" });
    expect(success).toBe(true);

    const row = db.prepare("SELECT status FROM projects WHERE id = ?").get(projectId) as any;
    expect(row.status).toBe("paused");
  });

  it("returns false for non-existent project", () => {
    const success = queries.updateProject(db, { id: "fake", status: "completed" });
    expect(success).toBe(false);
  });
});

describe("getProjects", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertProject(db, { name: "Active 1" });
    queries.insertProject(db, { name: "Active 2" });
    const pausedId = queries.insertProject(db, { name: "Paused" });
    queries.updateProject(db, { id: pausedId, status: "paused" });
  });

  it("returns all projects without filter", () => {
    const projects = queries.getProjects(db);
    expect(projects).toHaveLength(3);
  });

  it("filters by status", () => {
    const active = queries.getProjects(db, "active");
    expect(active).toHaveLength(2);

    const paused = queries.getProjects(db, "paused");
    expect(paused).toHaveLength(1);
    expect(paused[0].name).toBe("Paused");
  });
});

// ─── Reviews ───────────────────────────────────────────────────

describe("insertReview", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("saves a complete review", () => {
    const id = queries.insertReview(db, {
      week_start: "2026-02-03",
      week_end: "2026-02-09",
      energy_arc: "Started low, peaked mid-week, crashed Friday",
      summary: "A week of creative output",
      wins: ["Shipped feature", "Ran 3 times"],
      struggles: ["Sleep quality"],
      goals_next_week: ["Meditate daily", "Finish PR"],
      captures_processed: 12,
      captures_total: 15,
    });

    expect(typeof id).toBe("string");

    const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as any;
    expect(row.week_start).toBe("2026-02-03");
    expect(row.week_end).toBe("2026-02-09");
    expect(JSON.parse(row.wins)).toEqual(["Shipped feature", "Ran 3 times"]);
    expect(JSON.parse(row.goals_next_week)).toEqual(["Meditate daily", "Finish PR"]);
    expect(row.captures_processed).toBe(12);
    expect(row.captures_total).toBe(15);
  });

  it("saves a minimal review", () => {
    const id = queries.insertReview(db, {
      week_start: "2026-02-03",
      week_end: "2026-02-09",
      captures_processed: 0,
      captures_total: 0,
    });

    const row = db.prepare("SELECT * FROM reviews WHERE id = ?").get(id) as any;
    expect(row.energy_arc).toBeNull();
    expect(row.wins).toBeNull();
  });
});

describe("getLastReview", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("returns null when no reviews exist", () => {
    const review = queries.getLastReview(db);
    expect(review).toBeNull();
  });

  it("returns the most recent review", () => {
    // Use raw SQL with controlled created_at to ensure deterministic ordering
    const stmt = db.prepare(
      `INSERT INTO reviews (id, week_start, week_end, summary, captures_processed, captures_total, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    stmt.run("rev-1", "2026-01-27", "2026-02-02", "First week", 5, 5, "2026-02-02T10:00:00.000Z");
    stmt.run("rev-2", "2026-02-03", "2026-02-09", "Second week", 8, 10, "2026-02-09T10:00:00.000Z");

    const review = queries.getLastReview(db);
    expect(review).not.toBeNull();
    expect(review!.summary).toBe("Second week");
  });
});

describe("getReviewByWeek", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
    queries.insertReview(db, {
      week_start: "2026-02-03",
      week_end: "2026-02-09",
      summary: "This week",
      captures_processed: 5,
      captures_total: 5,
    });
  });

  it("finds review by week_start", () => {
    const review = queries.getReviewByWeek(db, "2026-02-03");
    expect(review).not.toBeNull();
    expect(review!.summary).toBe("This week");
  });

  it("returns null for non-existent week", () => {
    const review = queries.getReviewByWeek(db, "2099-01-01");
    expect(review).toBeNull();
  });
});

// ─── Stats ─────────────────────────────────────────────────────

describe("getStats", () => {
  let db: Database.Database;

  beforeEach(() => {
    db = createTestDb();
  });

  it("returns zeroes for empty database", () => {
    const stats = queries.getStats(db);
    expect(stats).toEqual({
      unprocessed_count: 0,
      total_captures: 0,
      active_themes: 0,
      total_reviews: 0,
    });
  });

  it("counts correctly with data", () => {
    // 2 captures (1 processed, 1 unprocessed)
    const c1 = queries.insertCapture(db, { content: "A", source: "manual" });
    queries.insertCapture(db, { content: "B", source: "manual" });
    queries.processCapture(db, { id: c1.id, status: "processed" });

    // 2 themes (1 active, 1 dormant)
    queries.insertTheme(db, { name: "Active", status: "confirmed" });
    const dormantId = queries.insertTheme(db, { name: "Dormant" });
    queries.updateTheme(db, { id: dormantId, status: "dormant" });

    // 1 review
    queries.insertReview(db, {
      week_start: "2026-02-03",
      week_end: "2026-02-09",
      captures_processed: 1,
      captures_total: 2,
    });

    const stats = queries.getStats(db);
    expect(stats.unprocessed_count).toBe(1);
    expect(stats.total_captures).toBe(2);
    expect(stats.active_themes).toBe(1);
    expect(stats.total_reviews).toBe(1);
  });
});
