# Changelog

All notable changes to the Tether project will be documented in this file.

This changelog is manually maintained. The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [0.1.0] - 2026-02-10

Initial development of Tether -- a personal life management system and cognitive prosthetic for ADHD. Everything below represents the first build of the project, from zero to a working MCP server with full test coverage.

### Added

#### Project Setup
- Initialized Node.js project with TypeScript and ESM modules (`"type": "module"` in `package.json`)
- Configured TypeScript compilation targeting ES2022 with Node16 module resolution (`tsconfig.json`)
- Installed core dependencies: `@modelcontextprotocol/sdk` (^1.12.0), `better-sqlite3` (^11.8.1), `uuid` (^11.1.0), `zod` (^3.24.2)
- Installed dev dependencies: `typescript`, `tsx`, `vitest`, and corresponding `@types/*` packages
- Set up npm scripts: `dev`, `build`, `start`, `seed`, `test`, `test:watch`
- Created `.gitignore` covering `node_modules/`, `.env`, `dist/`, `data/*.db`, `HANDOVER-*.md`, and other generated files
- Registered the Tether MCP server in `.mcp.json` with stdio transport via `npx tsx`

#### Database Layer (`src/db/`)
- **Schema** (`src/db/schema.ts`): Defined 5 SQLite tables:
  - `captures` -- thoughts from any source, with content, source type, dedup key (`source_id` UNIQUE), status lifecycle, sentiment, importance, tags (JSON), and review linkage
  - `themes` -- emergent patterns across captures, with status (proposed/confirmed/dormant/resolved), sentiment, trend (rising/stable/falling), and occurrence tracking
  - `capture_themes` -- junction table linking captures to themes with confidence scores
  - `projects` -- life domains with status, quarterly goals (JSON), and blockers (JSON)
  - `reviews` -- weekly review records with energy arc, summary, wins/struggles (JSON), goals (JSON), and Notion URL
- Created 8 performance indexes across all tables (status, date, source, review linkage, week start)
- **Database wrapper** (`src/db/database.ts`): `TetherDatabase` class handling connection lifecycle, auto-creating parent directories, and setting SQLite pragmas (WAL mode, foreign keys, 5s busy timeout)
- **Query layer** (`src/db/queries.ts`): 16 exported functions covering full CRUD:
  - Captures: `insertCapture` (with source_id deduplication), `getUnprocessedCaptures` (date/limit filtering), `processCapture` (status + sentiment + importance + theme linking with occurrence count updates), `searchCaptures` (LIKE search), `getRecentCaptures`
  - Themes: `getActiveThemes` (proposed + confirmed only), `getAllThemes`, `insertTheme`, `updateTheme` (partial updates via COALESCE), `searchThemes` (name + description LIKE search)
  - Projects: `getProjects` (optional status filter), `insertProject`, `updateProject`
  - Reviews: `insertReview`, `getLastReview`, `getReviewByWeek`
  - Stats: `getStats` (aggregate counts across all tables)

#### MCP Server (`src/index.ts`)
- Built MCP server (name: "tether", version: "0.1.0") using `@modelcontextprotocol/sdk` with stdio transport
- Implemented 7 tools with Zod input validation:
  - `tether_capture` -- save a thought from any source (notion_reflection, apple_notes, manual, notion_other) with optional source_id for deduplication, source_date, and tags
  - `tether_get_context` -- load full context including active themes, active projects, last review summary, aggregate stats, and constitution file contents
  - `tether_get_unprocessed` -- retrieve unprocessed captures with optional date filter and limit, content truncated to 500 chars in response
  - `tether_process_capture` -- mark a capture as processed/deferred/released with optional sentiment, importance (1-5), theme linkages, and review association
  - `tether_themes` -- list active themes, propose new themes, or update existing themes (name, description, status, sentiment, trend)
  - `tether_save_review` -- persist a complete weekly review with week range, energy arc, summary, wins, struggles, theme updates, next-week goals, and capture counts
  - `tether_search` -- full-text search across captures, themes, or both with configurable scope and limit
- Database path configurable via `TETHER_DB_PATH` environment variable, defaults to `data/tether.db`
- All logging uses `console.error()` to avoid corrupting the stdio JSON-RPC transport

#### TypeScript Types (`src/types/index.ts`)
- Defined interfaces: `Capture`, `Theme`, `CaptureTheme`, `Project`, `Review`
- Defined union types: `CaptureSource`, `CaptureStatus`, `Sentiment`, `ThemeStatus`, `ThemeTrend`, `ProjectStatus`

#### Testing Infrastructure
- Configured Vitest as the test runner
- Excluded test files (`src/**/*.test.ts`) from TypeScript build output
- **Database tests** (`src/db/database.test.ts`) -- 8 tests covering:
  - Database file and directory creation
  - WAL journal mode verification
  - Foreign keys enabled
  - All 5 tables created on `initialize()`
  - All 8 indexes created
  - Idempotent initialization (safe to call twice)
  - Clean close behavior
  - Nested parent directory creation
- **Query tests** (`src/db/queries.test.ts`) -- 42 tests using in-memory SQLite databases, covering:
  - `insertCapture`: minimal capture, full fields, source_id deduplication, multiple captures without source_id
  - `getUnprocessedCaptures`: all unprocessed, date filtering, limit, DESC ordering, exclusion of processed captures
  - `processCapture`: status update, sentiment/importance, theme linking with occurrence count, non-existent capture, deferred/released statuses
  - `searchCaptures`: keyword match, no match, limit, case-insensitive
  - `getRecentCaptures`: date filtering
  - `insertTheme`: defaults, all fields
  - `updateTheme`: name/status update, trend update, non-existent theme
  - `getActiveThemes`: proposed + confirmed only
  - `getAllThemes`: all statuses returned
  - `searchThemes`: name search, description search
  - `insertProject`: minimal, with goals and blockers
  - `updateProject`: status update, non-existent project
  - `getProjects`: all projects, filtered by status
  - `insertReview`: complete review, minimal review
  - `getLastReview`: empty DB returns null, returns most recent
  - `getReviewByWeek`: found by week_start, returns null for non-existent
  - `getStats`: zeroes for empty DB, accurate counts with data
- All 50 tests passing (600ms total runtime)

#### Documentation
- **CLAUDE.md** -- Comprehensive operating instructions for the AI assistant, including:
  - ADHD design principles (8 rules: one question at a time, celebrate before criticizing, normalize abandoned threads, energy awareness, zero data loss, instant capture, wild ideas are precious, action bias)
  - MCP tool reference tables for Tether, Notion, and Apple Notes servers
  - Key Notion database/page IDs
  - Three conversation modes: Quick Capture, Weekly Review, Exploration
  - Full 8-step Weekly Review Protocol (Gather, Cluster, Free Roam Reflection, Energy Arc, Walk Through, Theme Check, Goal Alignment, Save & Publish)
  - Constitution reference guidelines
  - Technical notes and project architecture
  - Tone guide (warm, curious, non-judgmental, direct, no guilt-tripping)
- **docs/PRD.md** -- Full product requirements document (v1.0) covering:
  - Vision, problem statement, user persona
  - The Four Layers data model (Constitution, Life Projects, Themes, Captures)
  - 10-step Weekly Review Protocol
  - Knowledge graph design (node types, connection types, edge properties, time travel)
  - Data sources and integration architecture
  - User model specification
  - Visualization vision (galaxy metaphor)
  - Technical architecture across 5 phases
  - Database schema (v1 + v2 additions)
  - Multi-user SaaS path and separation principles
  - Notion integration map
  - ADHD design principles
  - Zero data loss principle
  - Success metrics
  - Phased roadmap (MVP through Scale)
- **constitution/constitution.md** -- Personal constitution (v1.0) containing:
  - Core identity and values
  - Non-negotiable principles (autonomy, brotherhood, creativity, learning velocity, beauty, adventure, ownership)
  - Q1 2026 seasonal context and goals across 5 life domains (Work, Creation, Health, Life, Play)
  - ADHD operating manual (hyperfocus triggers, dysfunction triggers, shiny object syndrome, dopamine management, comparison trap)
  - Strengths inventory (cognitive, creative, social, X-factor)
  - Known traps and failure patterns (prestige vs. freedom, comparison spirals, overthinking paralysis, identity loop, boredom seeking, external validation)
  - Vision statement

#### Session Continuity System
- **Handover command** (`.claude/commands/handover.md`): Slash command (`/project:handover`) that generates a structured `HANDOVER-YYYY-MM-DD.md` document capturing session state, decisions, accomplishments, pitfalls, modified files, and next steps; also updates cumulative project memory
- **Pre-compact hook** (`.claude/hooks/pre-compact-handover.py`): Python script that fires automatically before context compaction, reads the full conversation transcript from JSONL, sends it to a fresh Claude instance via `claude -p` for summarization, and saves the handover document; includes fallback to raw transcript excerpt if summarization fails; handles same-day deduplication with counter suffix

#### Data Directory
- Created `data/` directory with `.gitkeep` for version control
- SQLite database files (`*.db`, `*.db-shm`, `*.db-wal`) gitignored
- Empty `scripts/` directory created for future seed scripts (referenced by `npm run seed`)
