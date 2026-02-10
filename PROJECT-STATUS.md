# Tether -- Project Status

**Last Updated:** 2026-02-10

---

## Overview

Tether is a personal life management system designed as a cognitive prosthetic for ADHD. It captures thoughts from multiple sources (Notion, Apple Notes, manual input), connects them into a knowledge graph of themes and patterns, and guides a structured weekly review ritual. The interface is conversational -- Claude Code acts as the primary UI, orchestrating three MCP servers behind the scenes.

The Phase 1 MVP is complete: a fully functional MCP server backed by SQLite, with a test suite, weekly review protocol, and session continuity system.

---

## What's Built

### MCP Server (`src/index.ts`)
Seven tools exposed over stdio JSON-RPC:

| Tool | Purpose |
|------|---------|
| `tether_capture` | Ingest thoughts from any source. Deduplicates via `source_id` UNIQUE constraint. |
| `tether_get_context` | Load full state: active themes, projects, last review, stats, constitution. |
| `tether_get_unprocessed` | Retrieve unprocessed captures with optional date filter and limit. |
| `tether_process_capture` | Mark captures as processed/deferred/released with sentiment, importance, theme links. |
| `tether_themes` | List, propose, or update themes (patterns discovered across captures). |
| `tether_save_review` | Persist a completed weekly review with all metadata. |
| `tether_search` | Full-text keyword search across captures and themes (LIKE-based). |

### Database Layer (`src/db/`)
- **schema.ts** -- 5 tables: `captures`, `themes`, `capture_themes`, `projects`, `reviews`. 8 indexes for query performance.
- **database.ts** -- `TetherDatabase` wrapper class. WAL mode, foreign keys, auto-directory creation, idempotent initialization.
- **queries.ts** -- All CRUD operations as pure functions taking a `Database` handle. 19 exported functions covering inserts, updates, searches, stats, and lookups.

### Type System (`src/types/index.ts`)
TypeScript interfaces for all five entities plus union types for status enums: `CaptureSource`, `CaptureStatus`, `Sentiment`, `ThemeStatus`, `ThemeTrend`, `ProjectStatus`.

### Test Suite
50 tests (vitest) across two files:
- `queries.test.ts` -- 42 tests covering captures (insert, dedup, unprocessed, process, search, recent), themes (insert, update, active, all, search), projects (insert, update, get with filters), reviews (insert, last, by-week), and stats.
- `database.test.ts` -- 8 tests covering file creation, WAL mode, foreign keys, table/index creation, idempotency, clean close, nested directory creation.

All tests use in-memory SQLite for isolation.

### Weekly Review Protocol (CLAUDE.md)
An 8-step conversational protocol:
1. **Gather** -- Pull from Notion reflections, all Notion pages, and Apple Notes for the week
2. **Cluster** -- Pre-analyze captures into groups by topic/emotion
3. **Free Roam Reflection** -- Check for/prompt a free-form weekly reflection
4. **Energy Arc** -- Map energy patterns across the week
5. **Walk Through** -- Process each cluster one at a time (action/store/release/defer/merge)
6. **Theme Check** -- Review, update, propose, and resolve themes
7. **Goal Alignment** -- Map last week's goals to outcomes, set next week's micro-goals
8. **Save & Publish** -- Persist to SQLite and create Notion page in Weekly Reviews DB

### Session Continuity
- **Handover command** (`.claude/commands/handover.md`) -- Generates a `HANDOVER-YYYY-MM-DD.md` snapshot for cross-session context transfer
- **Pre-compact hook** (`.claude/hooks/pre-compact-handover.py`) -- Fires before auto-compaction to preserve context
- **MEMORY.md** -- Cumulative project memory updated by the handover system

### Constitution (`constitution/constitution.md`)
Harry's core identity document: values, goals, ADHD patterns, strengths, known traps. Loaded automatically by `tether_get_context` and referenced during reviews for alignment.

### Configuration
- `.mcp.json` -- Registers the Tether MCP server for Claude Code
- `tsconfig.json` -- ES2022 target, Node16 module resolution, strict mode
- `package.json` -- ESM (`"type": "module"`), scripts for dev/build/test/seed

---

## Architecture

```
tether/
├── CLAUDE.md                  -- Persona, ADHD principles, review protocol, tool reference
├── PROJECT-STATUS.md          -- You are here
├── docs/PRD.md                -- Full product requirements and roadmap
├── constitution/
│   └── constitution.md        -- Values, goals, self-knowledge
├── .claude/
│   ├── commands/handover.md   -- Session handover slash command
│   └── hooks/pre-compact-handover.py -- Auto-compaction hook
├── src/
│   ├── index.ts               -- MCP server (7 tools, thin wrappers over queries)
│   ├── types/index.ts         -- TypeScript interfaces and union types
│   └── db/
│       ├── schema.ts          -- SQLite DDL (5 tables, 8 indexes)
│       ├── database.ts        -- Connection wrapper (WAL, FK, auto-init)
│       ├── queries.ts         -- 19 pure CRUD functions
│       ├── queries.test.ts    -- 42 tests
│       └── database.test.ts   -- 8 tests
├── data/
│   └── tether.db              -- SQLite database (gitignored)
├── .mcp.json                  -- MCP server registration
├── package.json               -- Dependencies and scripts
└── tsconfig.json              -- TypeScript configuration
```

### Data Flow

```
Notion / Apple Notes / Manual Input
         │
         ▼
   Claude Code (orchestrator)
         │
    ┌────┼────┐
    ▼    ▼    ▼
 Notion  Apple  Tether
  MCP   Notes   MCP
  (read) (read) (read/write)
                  │
                  ▼
              SQLite DB
           (captures, themes,
            projects, reviews)
```

### Tech Stack
- **Runtime:** Node.js, TypeScript, ESM modules
- **Database:** SQLite via better-sqlite3
- **Protocol:** MCP SDK (`@modelcontextprotocol/sdk` v1.12)
- **Validation:** Zod v3
- **IDs:** UUID v4
- **Testing:** Vitest
- **Dev tooling:** tsx (TypeScript execution without compile step)

---

## Current Capabilities

**What works right now:**
- Capture thoughts from any source with deduplication
- Process captures during reviews (status, sentiment, importance, theme linking)
- Theme lifecycle: propose, confirm, track trends (rising/stable/falling), resolve
- Project tracking with quarterly goals and blockers
- Weekly review persistence with energy arc, wins, struggles, goals
- Full-text search across captures and themes
- Stats dashboard (unprocessed count, total captures, active themes, total reviews)
- Constitution-aware context loading

**What the system does NOT yet do:**
- No web UI -- all interaction is through Claude Code conversations
- No semantic/vector search -- keyword LIKE matching only
- No automatic ingestion -- data is pulled on-demand during reviews
- No visualization of the knowledge graph
- No multi-user support

---

## Next Steps

These are the immediate priorities, roughly ordered:

1. **End-to-end weekly review test** -- Run the full 8-step review protocol with live Notion and Apple Notes MCP connections. Identify friction points and protocol gaps.

2. **Seed script** -- Create `scripts/seed-projects.ts` (referenced in package.json but does not exist) to populate initial project data.

3. **Weekly review as slash command** -- Package the review trigger as a proper Claude Code skill/slash command for quick invocation.

4. **Search improvements** -- The current LIKE-based search is fragile. Consider SQLite FTS5 as an intermediate step before vector search.

---

## Long-term Roadmap (from PRD)

### Phase 2: Web Frontend
- Next.js 15 + Tailwind + Shadcn/ui
- Dashboard showing captures, themes, review history
- Quick capture from browser

### Phase 3: Knowledge Graph Visualization
- 3D galaxy view (React Three Fiber) -- themes as star clusters, captures as stars
- 2D graph view (Sigma.js) -- network of connections between captures and themes

### Phase 4: Intelligence Layer
- PostgreSQL + pgvector migration
- OpenAI text-embedding-3-small for semantic search and auto-clustering
- Similarity-based theme suggestions

### Phase 5: Platform
- Multi-user SaaS with Clerk auth
- Railway deployment
- API layer via tRPC, ORM via Drizzle
- Voice memo integration
- Obsidian/Granola integration

---

## Key Technical Notes

- **Never use `console.log()` in MCP server code.** It corrupts the stdio JSON-RPC transport. Use `console.error()` only.
- **ESM modules throughout.** `"type": "module"` in package.json; use `.js` extensions in imports even for TypeScript files.
- **`source_id` UNIQUE constraint** is the deduplication mechanism. Always set it when ingesting from external sources.
- **Zod v3 is required** -- the MCP SDK has a peer dependency on v3, not v4.
- **Use `import.meta.dirname`** (or `dirname(fileURLToPath(import.meta.url))`) for path resolution in MCP server context.
- **Notion MCP only supports `created_date_range` filters**, not modified date.
- **Apple Notes MCP returns formatted date strings** (not ISO) -- parse client-side.

---

## Common Commands

```bash
npm run dev          # Start MCP server with tsx (development)
npm run build        # TypeScript compilation to dist/
npm run test         # Run all 50 tests
npm run test:watch   # Watch mode for tests
npm run start        # Run compiled output from dist/
```
