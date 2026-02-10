import { describe, it, expect, afterEach } from "vitest";
import { TetherDatabase } from "./database.js";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

describe("TetherDatabase", () => {
  let tempDir: string;
  let tetherDb: TetherDatabase;

  afterEach(() => {
    tetherDb?.close();
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  });

  function createTempDb(): TetherDatabase {
    tempDir = mkdtempSync(join(tmpdir(), "tether-test-"));
    const dbPath = join(tempDir, "test.db");
    tetherDb = new TetherDatabase(dbPath);
    return tetherDb;
  }

  it("creates the database file and directory", () => {
    const db = createTempDb();
    // The constructor itself creates the dir and opens the file
    expect(db.db.open).toBe(true);
  });

  it("sets WAL journal mode", () => {
    const db = createTempDb();
    const mode = db.db.pragma("journal_mode", { simple: true });
    expect(mode).toBe("wal");
  });

  it("enables foreign keys", () => {
    const db = createTempDb();
    const fk = db.db.pragma("foreign_keys", { simple: true });
    expect(fk).toBe(1);
  });

  it("creates all tables on initialize()", () => {
    const db = createTempDb();
    db.initialize();

    const tables = db.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
      )
      .all() as { name: string }[];

    const tableNames = tables.map((t) => t.name).sort();
    expect(tableNames).toEqual([
      "capture_themes",
      "captures",
      "projects",
      "reviews",
      "themes",
    ]);
  });

  it("creates expected indexes", () => {
    const db = createTempDb();
    db.initialize();

    const indexes = db.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='index' AND name LIKE 'idx_%' ORDER BY name"
      )
      .all() as { name: string }[];

    const indexNames = indexes.map((i) => i.name);
    expect(indexNames).toContain("idx_captures_status");
    expect(indexNames).toContain("idx_captures_source_date");
    expect(indexNames).toContain("idx_captures_source");
    expect(indexNames).toContain("idx_captures_created_at");
    expect(indexNames).toContain("idx_captures_review_id");
    expect(indexNames).toContain("idx_themes_status");
    expect(indexNames).toContain("idx_projects_status");
    expect(indexNames).toContain("idx_reviews_week_start");
  });

  it("is idempotent (can initialize twice)", () => {
    const db = createTempDb();
    db.initialize();
    // Should not throw
    db.initialize();

    const tables = db.db
      .prepare("SELECT COUNT(*) as c FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")
      .get() as { c: number };
    expect(tables.c).toBe(5);
  });

  it("closes cleanly", () => {
    const db = createTempDb();
    db.initialize();
    db.close();
    expect(db.db.open).toBe(false);
  });

  it("creates parent directories if they don't exist", () => {
    tempDir = mkdtempSync(join(tmpdir(), "tether-test-"));
    const nestedPath = join(tempDir, "nested", "deep", "test.db");
    tetherDb = new TetherDatabase(nestedPath);
    expect(tetherDb.db.open).toBe(true);
  });
});
