# Tether -- Product Requirements Document

**Version:** 1.0
**Last Updated:** 2026-02-10
**Status:** Active Development (Phase 1 -- MVP)

---

## Table of Contents

1. [Vision](#1-vision)
2. [Problem Statement](#2-problem-statement)
3. [User Persona](#3-user-persona)
4. [Product Principles](#4-product-principles)
5. [The Four Layers (Data Model)](#5-the-four-layers-data-model)
6. [Weekly Review Protocol](#6-weekly-review-protocol)
7. [Knowledge Graph Design](#7-knowledge-graph-design)
8. [Data Sources and Integrations](#8-data-sources-and-integrations)
9. [User Model](#9-user-model)
10. [Visualization Vision](#10-visualization-vision)
11. [Technical Architecture](#11-technical-architecture)
12. [Database Schema](#12-database-schema)
13. [Multi-User SaaS Path](#13-multi-user-saas-path)
14. [Notion Integration Map](#14-notion-integration-map)
15. [ADHD Design Principles](#15-adhd-design-principles)
16. [Zero Data Loss Principle](#16-zero-data-loss-principle)
17. [Success Metrics](#17-success-metrics)
18. [Phased Roadmap](#18-phased-roadmap)

---

## 1. Vision

Tether is a personal life management system and cognitive prosthetic for ADHD.

It captures everything from every source -- Notion, Apple Notes, manual input, and eventually voice memos, Obsidian, and Granola -- connects it all together into a living graph of thinking, and helps the user make sense of it through a weekly review ritual.

Over time, Tether learns who the user is: patterns, values, recurring anxieties, the themes that keep surfacing. It uses that understanding to help them live more intentionally.

**Product trajectory:**

```
Personal CLI / Claude Code tool  -->  Web UI  -->  Multi-user SaaS platform
```

This is not another note-taking app. It is an intelligent processing layer that sits on top of all the places thoughts already live, connects them, and turns them into understanding and action.

---

## 2. Problem Statement

### The Core Problem

Thoughts, reflections, and ideas are scattered across multiple tools that don't talk to each other. Most thoughts are never processed, connected, or revisited -- they decay. Valuable thinking is lost every single day.

### Why This Hits Harder With ADHD

ADHD makes it structurally hard to:

- **Maintain consistency** -- Following through on any system requires executive function that is unreliable by definition.
- **Process information** -- The gap between capturing a thought and doing something with it is where ADHD kills productivity. Thoughts pile up unprocessed.
- **Avoid losing ideas** -- Working memory is limited. Without instant, frictionless capture, the thought is gone forever.
- **See patterns** -- When information lives in 5 different tools with no connections, recognizing recurring themes across weeks or months is nearly impossible.

### Why Existing Tools Fail

Existing note-taking apps (Notion, Obsidian, Apple Notes, etc.) are just another place to dump things. They are containers, not intelligence. They don't:

- Pull from multiple sources automatically
- Connect related thoughts across tools and time
- Surface patterns the user can't see
- Guide a structured review process
- Build a model of who the user is
- Turn reflection into action

Tether is the missing processing layer between raw thought and intentional living.

---

## 3. User Persona

### Primary Persona (v1)

Someone with ADHD who has many interests, projects, and thought streams. They:

- Take notes across multiple tools (Notion for structured reflections, Apple Notes for quick mobile captures)
- Have a rich internal life of ideas, anxieties, creative impulses that need a system to catch them
- Struggle with consistency but can commit to a weekly ritual if it is ADHD-friendly
- Have tried many productivity systems but found them either too rigid (breaks under ADHD pressure) or too freeform (becomes another junk drawer)
- Need a system that meets them where they are, not where they "should" be

### Expanded Persona (Future)

Anyone who wants a thoughtful personal life management system -- people who journal, reflect, and want to live intentionally but lack the tooling to connect their thinking across time and sources.

---

## 4. Product Principles

These are non-negotiable and inform every design decision.

| Principle | What It Means |
|---|---|
| **Capture must be instant and frictionless** | More than two steps and the thought is gone. Friction is the enemy. |
| **Structure without rigidity** | Scaffolding exists (projects, themes, reviews) but categorization is never forced. Uncategorized thoughts are fine. Wild ideas are celebrated. |
| **One question at a time** | During reviews, never present walls of information or multiple questions simultaneously. Guide step by step. |
| **Celebration over criticism** | "You wrote 5 reflections this week, up from 3" -- never "You missed 2 days." |
| **Normalize abandoned threads** | "This theme faded -- revisit or release?" No guilt. Letting things go is healthy. |
| **Energy awareness** | Track and respect energy patterns. Don't suggest ambitious goal-setting when reflections show exhaustion. |
| **Zero data loss** | Nothing is ever deleted. Every thought is permanent. This guarantee is part of the therapeutic value. |
| **Massive action bias** | Reflection without action is just rumination. Every review must produce concrete next steps. "We want results." |

---

## 5. The Four Layers (Data Model)

Tether organizes the user's life into four conceptual layers, from most stable to most fluid.

### Layer 1: Constitution (Stable -- Changes ~Yearly)

The bedrock anchor. This is the foundational "who am I and what am I building toward."

**Contents:**
- Yearly vision and strategy
- Core values and principles
- Self-knowledge: strengths, weaknesses, biases, ADHD patterns
- Inner child work notes and personal growth context

**Behavior:**
- Loaded into every AI interaction as the deepest context layer
- Rarely changes, but when it does the change cascades through everything below it
- Version-controlled -- every change is preserved in history
- Reviewed quarterly during Constitution Check (see Weekly Review, step 8)

### Layer 2: Life Projects (Semi-Stable -- Changes ~Quarterly)

Active domains of focus that organize the user's life at a high level.

**Each project has:**
- Description
- Status (active / paused / completed / archived)
- Quarterly objectives
- Success criteria
- Current blockers

**Examples:** Work, Content Creation, Learning to Code, Investing, Social Life, Music

**Behavior:**
- These are the primary categories but NOT the only categories -- themes (Layer 3) can exist independently
- Shift quarterly but remain stable within a quarter
- Captures and themes can be linked to projects, but don't have to be

### Layer 3: Themes (Dynamic -- Emerge and Evolve Organically)

Patterns the AI discovers across captures. This is where Tether's intelligence lives.

**Key characteristics:**
- **Discovered, not declared** -- The AI proposes themes based on recurring patterns. The user confirms, renames, merges, or dismisses them. Themes are never auto-created or auto-removed.
- Some map to projects ("career uncertainty" maps to the Work project)
- Many are free-floating: emotional currents, relational patterns, existential questions, creative impulses
- User always has final say on theme creation, naming, merging, and removal

**Theme properties:**
| Property | Description |
|---|---|
| Name | User-approved label |
| Description | What this theme represents |
| Status | active / paused / resolved / faded |
| Sentiment | positive / negative / neutral / mixed |
| Trend | rising / stable / falling |
| Occurrence count | How many captures connect to this theme |
| First seen / Last seen | Temporal bounds |

**Theme lifecycle:**
- **Strengthen** -- Recurring pattern, keeps coming up
- **Resolve** -- Worked through it, no longer active (but preserved in history)
- **Fade** -- Stopped coming up naturally (surfaced during Theme Check for user decision)

### Layer 4: Captures (Raw -- Constant, Unstructured)

Every thought from every source flows in here.

**Sources:** Notion daily reflections, random Notion pages, Apple Notes quick captures, manual input, voice memos (future)

**Behavior:**
- Flow in raw and unprocessed
- During weekly review: tagged, connected to projects and themes, then actioned/stored/released/deferred
- Nothing is ever deleted (see Zero Data Loss Principle)

**Capture statuses:**
| Status | Meaning |
|---|---|
| unprocessed | Just captured, not yet reviewed |
| processed | Reviewed and categorized during weekly review |
| actioned | Turned into a concrete action or goal |
| stored | Valuable, filed for reference |
| released | Acknowledged and let go -- still preserved, just not active |
| deferred | Revisit later |

---

## 6. Weekly Review Protocol

The heart of Tether. Sunday evenings. One question at a time. This is the ritual that turns scattered thoughts into understanding and action.

### Step 1: GATHER

Pull ALL unprocessed captures from the past week.

- **Notion:** Search the "Reflections of Mind" database plus the entire workspace for all pages created in the review period
- **Apple Notes:** List all notes, filter by date, fetch content
- **Manual captures:** Any thoughts captured directly through Tether during the week

Show the user what they've been thinking about. Start with volume: "You had 12 captures this week across 3 sources."

### Step 2: CLUSTER

AI pre-analyzes before the conversation begins.

- Group captures by similarity (semantic, not just keyword)
- Identify which existing themes and projects each cluster connects to
- Flag wild ideas or orphan thoughts that don't fit anywhere
- Save the user from tedious sorting work -- present pre-organized clusters

### Step 3: FREE ROAM REFLECTION

Check for a weekly reflection entry in Notion. If one exists, use it as context. If missing, prompt the user to do a brief free-form reflection before proceeding.

This is unstructured -- the user says whatever is on their mind about the week.

### Step 4: ENERGY ARC

Start the structured review with energy and emotional patterns.

- How was energy across the days?
- Any dips, breakthroughs, or patterns?
- Interactive discussion, especially if the weekly reflection hasn't been done or is sparse
- Respect what the energy data shows -- if the week was exhausting, adjust the tone and ambition of the rest of the review

### Step 5: WALK THROUGH

For each cluster, one at a time:

- **Summarize** the cluster in 2-3 sentences
- **User decides** the action for each capture within the cluster:
  - **Action** -- Turn into a concrete next step
  - **Store** -- Valuable, keep for reference
  - **Release** -- Acknowledge and let go (still preserved forever)
  - **Defer** -- Come back to this later
  - **Merge** -- Combine with another capture or theme
- Surface things that don't fit anywhere -- celebrate wild ideas rather than forcing them into categories

### Step 6: THEME CHECK

AI proposes updates to themes based on the week's data.

- **New themes:** "Dating has come up 4 times in 3 weeks -- should we track this as a theme?"
- **Fading themes:** "Guitar hasn't appeared in 6 weeks -- pause this theme?"
- **Evolving themes:** "Career uncertainty seems to be shifting toward career excitement -- update the sentiment?"
- **Merging themes:** "These two themes seem to be about the same thing -- combine them?"

User always has final say. No automatic changes.

### Step 7: GOAL ALIGNMENT

Map the week against goals.

- Check weekly goals set during the previous review
- Compare progress against quarterly objectives for each active project
- Set realistic micro-goals for next week -- informed by the energy arc and what actually happened this week, not aspirational fantasies
- Goals must be concrete and actionable, not vague intentions

### Step 8: CONSTITUTION CHECK (Quarterly)

Less frequent -- triggered quarterly or when significant pattern shifts are detected.

- Has what the user cares about shifted?
- Use evidence from weeks of captures -- not vibes, data
- Propose constitution updates if warranted
- All changes require explicit user approval

### Step 9: ACTION STEPS

Channel everything from the review into concrete action.

- Specific, time-bound actions for the coming week
- Linked to projects and goals where applicable
- Massive action bias -- the review exists to produce results, not just understanding
- Every review must end with a clear "here's what I'm doing this week" list

### Step 10: SAVE

Everything from the review is persisted.

- Processed captures with updated status, themes, and sentiment
- Updated themes (new, merged, status changes)
- Review summary including: energy arc, decisions made, wins, struggles, theme updates, goals for next week, total captures processed
- Written to both the Tether database and the Notion Weekly Reviews database

---

## 7. Knowledge Graph Design

The knowledge graph is what makes Tether more than a note-taking app. It is the connective tissue between all thoughts, themes, projects, and people across time.

### Node Types

| Type | Description |
|---|---|
| **Capture** | A single thought, reflection, or note from any source |
| **Theme** | An emergent pattern across captures |
| **Project** | An active life domain |
| **Person** | Someone mentioned or relevant to the user's life |
| **Idea** | A distinct creative or intellectual concept |
| **Goal** | A specific, actionable objective |
| **Review** | A weekly review session record |

### Connection Types

#### Explicit Connections

Deliberately linked by the user or confirmed by the user after AI proposal.

- **Typed** -- Each connection has a semantic type
- **Directed** -- Connections have a from-node and to-node
- **Weighted** -- Strength of connection varies

**Connection types:**
| Type | Example |
|---|---|
| `relates_to` | "This thought relates to my career project" |
| `part_of` | "This capture is part of this theme" |
| `evolved_from` | "This idea evolved from an earlier thought" |
| `triggered_by` | "This anxiety was triggered by this event" |
| `contradicts` | "This thought contradicts what I said last month" |
| `supports` | "This evidence supports this theme" |
| `inspired_by` | "This idea was inspired by this capture" |
| `blocked_by` | "This goal is blocked by this issue" |

#### Implicit Connections

Semantically similar but not manually linked. These emerge from content meaning via embeddings.

- Discovered through vector similarity of capture embeddings
- These produce "Oh, I didn't realize those were connected" moments -- the most valuable insight type for ADHD brains that struggle to hold multiple threads in working memory
- Surfaced during weekly reviews and on-demand searches

### Node Properties (Change Over Time)

| Property | Description |
|---|---|
| **Importance** | How central this node is to the graph. Calculated PageRank-style: a node connected to many important nodes becomes more important itself. |
| **Energy** | How recently active. Recent activity = glowing. Old and disconnected = fading. Old but highly connected = still warm. |
| **Sentiment** | For themes and captures: positive / negative / neutral / mixed. Tracked over time to show trends. |

### Edge Properties

| Property | Description |
|---|---|
| **Weight** | Strengthens each time both connected nodes come up together in the same context. |
| **Confidence** | User-created edges = 1.0. AI-proposed edges start lower and increase when confirmed by the user. |
| **Type** | One of the connection types listed above. |

### Time Travel

- Snapshot the entire graph at each weekly review
- Look backwards and watch thinking evolve over months and years
- Compare graph structure across time periods to identify shifts in focus, values, and priorities
- Data model must support this from the start, even though visualization comes later

---

## 8. Data Sources and Integrations

### v1 Sources (Current)

| Source | Description | Content Type |
|---|---|---|
| **Notion** | Primary tool. Daily reflections database ("Reflections of Mind"), weekly goals, life design pages, random pages created during the week. | Structured reflections, goals, long-form writing |
| **Apple Notes** | Quick mobile captures. Raw, unstructured, sometimes just a sentence. | Quick thoughts, ideas, captures on the go |
| **Manual Capture** | "Capture this thought" during any Tether session. Must be instant and frictionless. | Anything -- whatever the user says |

### v2 Sources (Future)

| Source | Description |
|---|---|
| **Voice Memos** | Transcribed via Whisper API. Spoken thoughts captured on the go. |
| **Obsidian** | For deeper, longer-form writing and networked notes. |
| **Granola / Meeting Notes** | Insights and action items extracted from meetings. |
| **Google Docs** | If used for writing or planning. |

### Integration Architecture

**Pluggable connector pattern.** Adding a new source should not change the core system.

- Each source has a **connector** that normalizes its output into a universal capture format
- Connectors handle: authentication, fetching, date filtering, content extraction, deduplication
- **MCP-based:** Each source is its own MCP server, keeping integrations modular and independently deployable
- Universal capture format ensures the core system is source-agnostic

```
[Notion MCP] --\
[Apple Notes MCP] --> [Universal Capture Format] --> [Tether Core]
[Manual Input] --/
```

---

## 9. User Model

Over time, Tether builds a model of who the user is. This is the long-term moat -- the thing that makes the system irreplaceable.

### What the Model Tracks

- **Energy patterns:** When do creative breakthroughs vs. anxious spirals tend to happen? Day of week, time of day, seasonal patterns.
- **Recurring topics:** What subjects keep resurfacing across months? Which thoughts are persistent vs. transient?
- **Project relationships:** Is the user energized or drained by each life project? How does engagement correlate with mood?
- **Reflection-to-action correlation:** How do daily reflections correlate with actual accomplishments? Do weeks with more captures produce better outcomes?
- **Blind spots:** Things the user said matter but never thinks about. Values stated in the constitution that don't appear in captures.
- **Pattern shifts:** When core concerns, interests, or emotional states change over time.

### How the Model Is Used

- **Weekly review context:** The AI references patterns when guiding the review. "This is the third week in a row you've mentioned feeling stuck at work."
- **Proactive insights:** "You tend to have your best creative ideas on Tuesday mornings after exercise."
- **Calibrated recommendations:** Goal-setting is informed by actual patterns, not aspirational thinking.
- **Pattern shift detection:** "Your captures about music have tripled in the last month -- this seems like it's becoming important to you."

The user model informs every interaction. It is what makes Tether feel like it knows you.

---

## 10. Visualization Vision (Future Feature)

A visual representation of the mind -- a galaxy of thoughts.

### Core Visual Metaphor

- **Large, bright nodes at center:** Active life projects
- **Medium nodes orbiting:** Confirmed themes, gravitationally pulled toward related projects
- **Small nodes scattered:** Individual captures, clustered by similarity
- **Glowing nodes:** High energy (recent activity)
- **Distant nodes:** Old thoughts that faded but still exist in the outer reaches
- **Color coding:** By type, sentiment, project affiliation
- **Pulsing connections:** Edges recently strengthened or newly proposed by AI

### Advanced Features

| Feature | Description |
|---|---|
| **Time travel slider** | Scrub through weekly snapshots and watch the graph evolve |
| **Heatmap mode** | Density of mental energy -- where is thinking concentrated? |
| **Path finding** | Click two distant nodes, see the chain of connections between them |
| **Weekly review diff** | After a review, new nodes glow and strengthened edges pulse to show what changed |

### Technical Implication

The data model must support this visualization from the start, even though it is a later feature. Node positions, weights, energies, and temporal snapshots must all be stored and queryable.

---

## 11. Technical Architecture

### Phase 1: MVP (Current)

| Component | Technology | Rationale |
|---|---|---|
| **Runtime** | TypeScript + Node.js | Type safety, broad ecosystem, foundation for future web UI |
| **Database** | SQLite (better-sqlite3) | Zero config, single file, perfect for personal tool. No server to manage. |
| **Interface** | Claude Code conversations via custom MCP server | Leverages existing AI capabilities. No UI to build yet. |
| **Notion Integration** | Notion MCP server (existing) | Already available, battle-tested |
| **Apple Notes Integration** | Apple Notes MCP server (existing) | Already available for macOS |

### MCP Server: tether-mcp

The custom MCP server exposes 7 tools to Claude Code:

| Tool | Purpose |
|---|---|
| `capture` | Save a new thought instantly from any context |
| `get_context` | Load user context (constitution, active projects, recent themes) for any interaction |
| `get_unprocessed` | Retrieve all unprocessed captures for the weekly review |
| `process_capture` | Update a capture's status, themes, and connections during review |
| `themes` | List, create, update, merge, or query themes |
| `save_review` | Persist a complete weekly review record |
| `search` | Full-text and semantic search across all captures and themes |

### Phase 2: Knowledge Graph + Embeddings (Months 1-2)

- **Embeddings:** OpenAI text-embedding-3-small for semantic similarity
- **Graph tables:** `nodes` and `edges` with types, weights, and confidence scores
- **Semantic search:** Vector similarity queries across all captures
- **Implicit connection discovery:** Automatic detection of related content

### Phase 3: Web UI (Months 2-4)

| Component | Technology |
|---|---|
| **Framework** | Next.js 15 (App Router) |
| **Styling** | Tailwind CSS + Shadcn/ui |
| **API Layer** | tRPC |
| **3D Visualization** | React Three Fiber + Three.js (galaxy view) |
| **2D Fallback** | Sigma.js (graph view) |

### Phase 4: SaaS Infrastructure (Months 4-6)

| Component | Technology |
|---|---|
| **Database** | PostgreSQL 15+ with pgvector |
| **ORM** | Drizzle ORM |
| **Auth** | Clerk |
| **Real-time** | tRPC subscriptions (WebSockets) |
| **Deployment** | Railway |

### Phase 5: Scale (Months 6+)

- Per-user MCP configurations
- Voice memos via Whisper API
- Obsidian, Granola, Google Docs connectors
- Mobile app
- Advanced visualization features

---

## 12. Database Schema

### v1 Schema (SQLite)

#### `captures`

| Column | Type | Description |
|---|---|---|
| id | TEXT PRIMARY KEY | UUID |
| content | TEXT NOT NULL | The raw capture content |
| source | TEXT NOT NULL | Origin: notion / apple_notes / manual / voice |
| source_id | TEXT UNIQUE | Deduplication key from the source system |
| source_date | TEXT | When the thought was originally created |
| status | TEXT DEFAULT 'unprocessed' | unprocessed / processed / actioned / stored / released / deferred |
| sentiment | TEXT | positive / negative / neutral / mixed |
| importance | REAL | 0.0 to 1.0, calculated from graph position |
| tags | TEXT | JSON array of user-applied tags |
| review_id | TEXT | FK to reviews -- which review processed this capture |
| created_at | TEXT | Tether ingestion timestamp |
| updated_at | TEXT | Last modification timestamp |

#### `themes`

| Column | Type | Description |
|---|---|---|
| id | TEXT PRIMARY KEY | UUID |
| name | TEXT NOT NULL | User-approved theme name |
| description | TEXT | What this theme represents |
| status | TEXT DEFAULT 'active' | active / paused / resolved / faded |
| sentiment | TEXT | positive / negative / neutral / mixed |
| trend | TEXT | rising / stable / falling |
| occurrence_count | INTEGER DEFAULT 0 | How many captures connect to this theme |
| first_seen | TEXT | When this theme first appeared |
| last_seen | TEXT | When this theme was last active |

#### `capture_themes`

| Column | Type | Description |
|---|---|---|
| capture_id | TEXT | FK to captures |
| theme_id | TEXT | FK to themes |
| confidence | REAL DEFAULT 1.0 | 1.0 for user-linked, lower for AI-proposed |

#### `projects`

| Column | Type | Description |
|---|---|---|
| id | TEXT PRIMARY KEY | UUID |
| name | TEXT NOT NULL | Project name |
| status | TEXT DEFAULT 'active' | active / paused / completed / archived |
| description | TEXT | What this project is about |
| quarterly_goals | TEXT | JSON array of goals for the current quarter |
| current_blockers | TEXT | JSON array of current blockers |

#### `reviews`

| Column | Type | Description |
|---|---|---|
| id | TEXT PRIMARY KEY | UUID |
| week_start | TEXT NOT NULL | Start of the review period |
| week_end | TEXT NOT NULL | End of the review period |
| energy_arc | TEXT | Description of energy patterns for the week |
| summary | TEXT | Overall review summary |
| wins | TEXT | JSON array of wins from the week |
| struggles | TEXT | JSON array of struggles from the week |
| theme_updates | TEXT | JSON record of theme changes made during review |
| goals_next_week | TEXT | JSON array of goals set for the coming week |
| captures_processed | INTEGER | Number of captures processed in this review |
| captures_total | INTEGER | Total captures available for this review |
| notion_review_url | TEXT | URL to the review page created in Notion |

### v2 Schema Additions

#### `nodes`

Full knowledge graph node table with type, properties, embedding vector, and temporal metadata.

#### `edges`

Connections between nodes with type, weight, confidence, directionality, and timestamps.

#### `graph_snapshots`

Point-in-time snapshots of the full graph, taken at each weekly review for time travel functionality.

#### `constitution`

Versioned constitution entries with full change history. Every edit creates a new version.

#### Embedding Storage

BLOB columns on captures for OpenAI text-embedding-3-small vectors, enabling semantic similarity search.

---

## 13. Multi-User SaaS Path

Architecture decisions made now to prevent painting into a corner later.

### Separation Principles

- **Core logic is separable from personal config.** Capture processing, the review engine, theme discovery, and user model logic are implemented as pure functions/services that don't depend on a specific user's setup.
- **Auth and per-user data isolation are possible without rewriting core.** Database schema uses user-scoped IDs. Switching from SQLite to PostgreSQL with row-level security is a migration, not a rewrite.
- **AI interactions are wrappable.** Today: terminal/Claude Code. Eventually: API calls from a web frontend. The review protocol is a state machine, not a CLI script.
- **Integrations are per-user configurable.** Each user brings their own Notion workspace, Apple Notes, etc. The MCP layer must support per-user connector configurations.

### What We Are NOT Building Now

- Multi-tenancy infrastructure
- User management
- Billing
- Shared workspaces

### What We ARE Doing Now

- Keeping core logic in pure, testable modules with no side effects
- Using dependency injection for database and integration access
- Designing the schema with future `user_id` columns in mind
- Keeping MCP server configuration external and swappable

---

## 14. Notion Integration Map

These are the specific Notion resources Tether integrates with.

| Resource | ID | Purpose |
|---|---|---|
| **Reflections of Mind DB** | `collection://1f432572-0dee-80da-978d-000b6e8520ed` | Daily reflections -- primary capture source |
| **Weekly Reviews DB** | `collection://2e532572-0dee-80f3-b121-000bace2a718` | Review output -- where completed reviews are saved |
| **Goals Page** | `2e132572-0dee-8083-b77c-fdba20e5576c` | Current goals reference |
| **What Do I Want** | `2fe325720dee8040b1afddaf70d4144e` | Life direction / desires document |
| **Strengths/Weaknesses** | `2fe325720dee807896f5c88524e9d8c3` | Self-knowledge -- feeds into constitution |
| **Life Design** | `2fc32572-0dee-80eb-8603-c98a9d5782ee` | Overarching life design framework |

---

## 15. ADHD Design Principles

These are non-negotiable. Every feature, interaction, and design decision must pass through these filters.

### 1. Capture Must Be Instant and Frictionless

More than two steps and the thought is gone. The ADHD brain has a narrow window between "I should write this down" and "what was I thinking about?" Capture must be a single action.

### 2. Structure Without Rigidity

Scaffolding exists -- projects, themes, reviews -- but categorization is never forced. A capture that doesn't fit anywhere is fine. It sits in the graph as an orphan until a pattern emerges, or it doesn't, and that's okay too. Wild ideas are celebrated, not squeezed into boxes.

### 3. One Question at a Time

During reviews, never present walls of information or multiple questions simultaneously. The ADHD brain freezes in front of complexity. Guide step by step. One cluster. One question. One decision. Then the next.

### 4. Celebration Over Criticism

"You wrote 5 reflections this week, up from 3" -- never "You missed 2 days." The system tracks consistency to help, not to shame. Progress is always framed positively.

### 5. Normalize Abandoned Threads

"This theme faded -- revisit or release?" No guilt. Interests change. Projects stall. Themes resolve. The system treats this as natural, not as failure. Letting things go is presented as a healthy decision, not giving up.

### 6. Energy Awareness

Track and respect energy patterns. If captures show a week of exhaustion and stress, the review should not push ambitious goal-setting. Meet the user where they are. Some weeks the goal is survival, and that's a valid outcome.

---

## 16. Zero Data Loss Principle

**Absolute. Non-negotiable.**

This is both a technical requirement and a therapeutic one. The guarantee that nothing can be lost is part of what makes Tether safe to think into.

### Rules

- **Nothing is ever deleted.** Every capture is immutable once created.
- **Status changes, not deletions.** Captures are marked as processed, released, deferred -- never removed.
- **Themes persist.** Themes that fade to "resolved" still exist in the graph history.
- **Reviews are permanent records.** Every weekly review is a snapshot of thinking at that point in time.
- **Constitution is versioned.** Every edit creates a new version. Old versions are always accessible.
- **"Released" means acknowledged, not destroyed.** Even thoughts the user consciously lets go of remain searchable forever.

### Why This Matters

For someone with ADHD, the fear of losing thoughts is real and constant. Knowing that Tether structurally cannot lose anything -- that the system is designed from the ground up to be a perfect memory -- removes that anxiety entirely. The user can think freely because they know everything is caught.

---

## 17. Success Metrics

| Metric | Target | Why It Matters |
|---|---|---|
| **Weekly review consistency** | Every Sunday | The review is the heartbeat of the system. Consistency = value. |
| **Zero thoughts lost** | 100% capture-to-processing rate | Every captured thought gets reviewed. Nothing falls through cracks. |
| **Theme emergence** | Themes emerge and evolve meaningfully | The system produces genuine insight, not just storage. |
| **Action bias** | Concrete goals every week that get done | Reflection without action is rumination. Results matter. |
| **User feels understood** | System references patterns accurately | The user model is working. Tether knows them. |
| **Momentum** | Each week builds on the last | Visible progress toward goals. Compounding understanding over time. |

---

## 18. Phased Roadmap

### Phase 1: MVP -- CLI/Claude Code (Now)

**Goal:** Working weekly review loop with core data model.

- TypeScript + Node.js runtime
- SQLite database with v1 schema (captures, themes, projects, reviews, capture_themes)
- Custom tether-mcp server with 7 tools
- Notion integration (Reflections of Mind + Weekly Reviews)
- Apple Notes integration
- Manual capture
- Full weekly review protocol (all 10 steps)
- Constitution loading for context

**Success criteria:** Complete one full weekly review cycle, end-to-end, with data persisted and review saved to Notion.

### Phase 2: Knowledge Graph + Embeddings (Months 1-2)

**Goal:** Semantic understanding and implicit connections.

- OpenAI text-embedding-3-small embeddings on all captures
- Nodes and edges tables for full knowledge graph
- Implicit connection discovery via vector similarity
- Graph snapshots at each review for time travel
- Versioned constitution table
- Smarter theme discovery using semantic clustering

**Success criteria:** System surfaces non-obvious connections between captures that the user finds genuinely insightful.

### Phase 3: Web UI (Months 2-4)

**Goal:** Visual interface for the knowledge graph and review process.

- Next.js 15 with App Router
- Tailwind CSS + Shadcn/ui for UI components
- tRPC API layer
- Galaxy visualization with React Three Fiber + Three.js
- 2D graph fallback with Sigma.js
- Guided review flow in the browser
- Dashboard with captures, themes, and project status

**Success criteria:** Weekly review can be completed entirely in the web UI with the galaxy visualization providing genuine navigational value.

### Phase 4: SaaS Infrastructure (Months 4-6)

**Goal:** Multi-user capability.

- PostgreSQL 15+ with pgvector (migrate from SQLite)
- Drizzle ORM
- Clerk authentication
- Per-user data isolation
- tRPC subscriptions for real-time updates
- Railway deployment
- Per-user MCP connector configuration

**Success criteria:** A second user can sign up, connect their own Notion workspace, and complete a weekly review independently.

### Phase 5: Scale (Months 6+)

**Goal:** Expand sources, platforms, and capabilities.

- Voice memo capture via Whisper API
- Obsidian connector
- Granola / meeting notes connector
- Google Docs connector
- Mobile app (capture on the go)
- Advanced visualization (time travel slider, heatmaps, path finding)
- Enhanced user model with predictive insights

**Success criteria:** Tether is the single processing layer for all of the user's thinking, regardless of where the thought originated.
