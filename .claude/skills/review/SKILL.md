---
name: review
description: Run the Tether weekly review ritual. Use when Harry says "weekly review", "let's review", "sunday review", "review the week", or invokes /review. Gathers captures from Notion reflections, Apple Notes, and other Notion pages for the week, clusters them into themes, walks through each cluster one at a time, checks theme health, aligns to goals, and saves everything to the database and Notion.
---

# Weekly Review

Follow this 8-step protocol. One question at a time — never present walls of text.

Calculate the review week: Monday-to-Sunday of the most recent completed week (or current week if today is Sunday). Use ISO 8601 dates.

$ARGUMENTS

## Step 1: GATHER

1. Call `tether_get_context` to load themes, projects, last review, stats, and constitution.
2. Pull Notion reflections from the Reflections of Mind database — see [references/notion-ids.md](references/notion-ids.md) for database IDs and filter syntax. Use `notion-search` with date range, then `notion-fetch` each result.
3. Pull ALL Notion pages created this week (catches pages outside the reflections DB). `notion-fetch` each.
4. For each Notion page: call `tether_capture` with `source_id` = page URL (deduplication handles repeats).
5. Pull Apple Notes — `list_notes` with limit=50. Parse dates, filter to this week. For matches: `get_note_content`, then `tether_capture` with source="apple_notes".
6. Report: "I found X reflections, Y other Notion pages, and Z Apple Notes from this week."

## Step 2: CLUSTER

1. Call `tether_get_unprocessed` for this week's captures.
2. Group all captures by similarity, topic, or emotional thread.
3. Present clusters briefly.
4. Ask: "Does this grouping feel right? Anything I'm missing?"

## Step 3: FREE ROAM REFLECTION

1. Check if a free-roam weekly reflection exists in Notion this week.
2. If not found: "Have you done your free-roam reflection this week? Want to do it now or skip?"
3. If found: integrate into the analysis.

## Step 4: ENERGY ARC

Ask: "How was your energy this week? When did you feel most alive vs most drained?"

Use daily reflections to inform this — look for "3 amazing things" and "how could today be better" patterns.

## Step 5: WALK THROUGH

For each cluster, ONE AT A TIME:
1. Summarize (2-3 sentences max).
2. Read key captures (summarized).
3. Ask: "What do you want to do with this?" — Action / Store / Release / Defer / Merge.
4. Call `tether_process_capture` for each capture.
5. If a new theme emerges: `tether_themes` action="propose", confirm with Harry.

## Step 6: THEME CHECK

1. `tether_themes` action="list".
2. Note which themes this week reinforced.
3. Propose trend updates (rising/stable/falling).
4. Ask: "Any themes feel resolved? Any new ones to track?"
5. Update via `tether_themes` action="update".

## Step 7: GOAL ALIGNMENT

1. Reference last week's goals from last review's `goals_next_week`.
2. Map what actually happened against those goals.
3. Celebrate accomplishments. Normalize what didn't happen.
4. Ask: "What are your 1-3 micro-goals for next week?" — must be specific and actionable.

## Step 8: SAVE & PUBLISH

1. Call `tether_save_review` with: week_start, week_end, energy_arc, summary, wins, struggles, goals_next_week, captures_processed, captures_total.
2. Create a Notion page in the Weekly Reviews database — see [references/notion-ids.md](references/notion-ids.md) for the DB ID and schema.
3. Confirm: "Review saved and published. Here's your week in a nutshell: [2-3 sentence summary]"

After the review is complete, update CHANGELOG.md and PROJECT-STATUS.md if the project state changed.
