import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { SCHEMA_SQL } from "./schema.js";

export class TetherDatabase {
  public db: Database.Database;

  constructor(dbPath: string) {
    // Ensure the directory exists
    mkdirSync(dirname(dbPath), { recursive: true });

    this.db = new Database(dbPath);

    // Performance and safety pragmas
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("foreign_keys = ON");
    this.db.pragma("busy_timeout = 5000");
  }

  initialize(): void {
    this.db.exec(SCHEMA_SQL);
    console.error("[tether] Database initialized");
  }

  close(): void {
    this.db.close();
  }
}
