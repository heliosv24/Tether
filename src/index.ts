import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { readFileSync, existsSync } from "node:fs";
import { TetherDatabase } from "./db/database.js";
import * as queries from "./db/queries.js";

// ─── Database Setup ────────────────────────────────────────

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = resolve(__dirname, "..");
const DB_PATH =
  process.env.TETHER_DB_PATH || resolve(PROJECT_ROOT, "data", "tether.db");

const tetherDb = new TetherDatabase(DB_PATH);
tetherDb.initialize();

// ─── MCP Server ────────────────────────────────────────────

const server = new McpServer({
  name: "tether",
  version: "0.1.0",
});

// ─── Tool 1: tether_capture ────────────────────────────────

server.tool(
  "tether_capture",
  "Save a thought or capture from any source into Tether. Use this to ingest content from Notion reflections, Apple Notes, or manual input. Returns the capture ID and whether it was new or a duplicate.",
  {
    content: z.string().describe("The thought or capture content"),
    source: z
      .enum(["notion_reflection", "apple_notes", "manual", "notion_other"])
      .describe("Where this capture came from"),
    source_id: z
      .string()
      .optional()
      .describe(
        "Unique ID from source system (e.g. Notion page URL). Used to prevent duplicate ingestion."
      ),
    source_date: z
      .string()
      .optional()
      .describe(
        "When the original was created (ISO 8601). Used for chronological ordering."
      ),
    tags: z
      .array(z.string())
      .optional()
      .describe("Optional tags for this capture"),
  },
  async ({ content, source, source_id, source_date, tags }) => {
    try {
      const result = queries.insertCapture(tetherDb.db, {
        content,
        source,
        source_id: source_id ?? null,
        source_date: source_date ?? null,
        tags,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(result, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error saving capture: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 2: tether_get_context ────────────────────────────

server.tool(
  "tether_get_context",
  "Load the full Tether context needed to start a review or conversation. Returns active themes, active projects, last review summary, unprocessed capture count, and constitution excerpt if available.",
  {},
  async () => {
    try {
      const themes = queries.getActiveThemes(tetherDb.db);
      const projects = queries.getProjects(tetherDb.db, "active");
      const lastReview = queries.getLastReview(tetherDb.db);
      const stats = queries.getStats(tetherDb.db);

      // Try to load constitution
      let constitution: string | null = null;
      const constitutionPath = resolve(
        PROJECT_ROOT,
        "constitution",
        "constitution.md"
      );
      if (existsSync(constitutionPath)) {
        constitution = readFileSync(constitutionPath, "utf-8");
      }

      const context = {
        stats,
        themes,
        projects,
        last_review: lastReview
          ? {
              id: lastReview.id,
              week: `${lastReview.week_start} to ${lastReview.week_end}`,
              summary: lastReview.summary,
              goals_next_week: lastReview.goals_next_week
                ? JSON.parse(lastReview.goals_next_week)
                : null,
              captures_processed: lastReview.captures_processed,
              captures_total: lastReview.captures_total,
            }
          : null,
        constitution_loaded: constitution !== null,
      };

      let response = JSON.stringify(context, null, 2);

      // Append constitution if it exists (as separate section for clarity)
      if (constitution) {
        response +=
          "\n\n--- CONSTITUTION ---\n" + constitution;
      }

      return {
        content: [{ type: "text" as const, text: response }],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error loading context: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 3: tether_get_unprocessed ────────────────────────

server.tool(
  "tether_get_unprocessed",
  "Get all unprocessed captures, optionally filtered by date. Use during weekly reviews to see what needs to be processed.",
  {
    since: z
      .string()
      .optional()
      .describe(
        "ISO date to filter from (e.g. '2026-02-03'). Only returns captures from this date onward."
      ),
    limit: z
      .number()
      .optional()
      .default(50)
      .describe("Max captures to return (default 50)"),
  },
  async ({ since, limit }) => {
    try {
      const captures = queries.getUnprocessedCaptures(tetherDb.db, {
        since: since ?? undefined,
        limit,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(
              {
                count: captures.length,
                captures: captures.map((c) => ({
                  id: c.id,
                  content:
                    c.content.length > 500
                      ? c.content.substring(0, 500) + "..."
                      : c.content,
                  source: c.source,
                  source_date: c.source_date,
                  tags: c.tags ? JSON.parse(c.tags) : null,
                })),
              },
              null,
              2
            ),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error getting captures: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 4: tether_process_capture ────────────────────────

server.tool(
  "tether_process_capture",
  "Mark a capture as processed during a weekly review. Set its status, sentiment, importance, and link it to themes.",
  {
    id: z.string().describe("Capture ID to process"),
    status: z
      .enum(["processed", "deferred", "released"])
      .describe(
        "New status: processed (acted on/stored), deferred (revisit later), released (acknowledged and let go)"
      ),
    sentiment: z
      .enum(["positive", "negative", "neutral", "mixed"])
      .optional()
      .describe("Emotional sentiment of this capture"),
    importance: z
      .number()
      .min(1)
      .max(5)
      .optional()
      .describe("Importance rating 1-5"),
    theme_ids: z
      .array(z.string())
      .optional()
      .describe("Theme IDs to link this capture to"),
    review_id: z
      .string()
      .optional()
      .describe("Review ID if processed during a review"),
  },
  async ({ id, status, sentiment, importance, theme_ids, review_id }) => {
    try {
      const success = queries.processCapture(tetherDb.db, {
        id,
        status,
        sentiment: sentiment ?? null,
        importance: importance ?? null,
        theme_ids,
        review_id: review_id ?? null,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: success
              ? `Capture ${id} processed as "${status}"`
              : `Capture ${id} not found`,
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error processing capture: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 5: tether_themes ────────────────────────────────

server.tool(
  "tether_themes",
  "Manage themes — list active themes, propose a new theme, or update an existing one. Themes are patterns discovered across captures.",
  {
    action: z
      .enum(["list", "propose", "update"])
      .describe("Action: list all active themes, propose a new one, or update existing"),
    // For propose:
    name: z.string().optional().describe("Theme name (for propose/update)"),
    description: z
      .string()
      .optional()
      .describe("Theme description (for propose/update)"),
    // For update:
    id: z.string().optional().describe("Theme ID (required for update)"),
    status: z
      .enum(["proposed", "confirmed", "dormant", "resolved"])
      .optional()
      .describe("Theme status (for update)"),
    sentiment: z
      .enum(["positive", "negative", "neutral", "mixed"])
      .optional()
      .describe("Theme sentiment (for propose/update)"),
    trend: z
      .enum(["rising", "stable", "falling"])
      .optional()
      .describe("Theme trend direction (for update)"),
  },
  async ({ action, name, description, id, status, sentiment, trend }) => {
    try {
      switch (action) {
        case "list": {
          const themes = queries.getActiveThemes(tetherDb.db);
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify(
                  { count: themes.length, themes },
                  null,
                  2
                ),
              },
            ],
          };
        }

        case "propose": {
          if (!name) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: "Error: name is required when proposing a theme",
                },
              ],
              isError: true,
            };
          }
          const themeId = queries.insertTheme(tetherDb.db, {
            name,
            description: description ?? null,
            status: "proposed",
            sentiment: sentiment ?? null,
          });
          return {
            content: [
              {
                type: "text" as const,
                text: JSON.stringify({
                  id: themeId,
                  name,
                  status: "proposed",
                  message: `Theme "${name}" proposed. Awaiting confirmation.`,
                }),
              },
            ],
          };
        }

        case "update": {
          if (!id) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: "Error: id is required when updating a theme",
                },
              ],
              isError: true,
            };
          }
          const success = queries.updateTheme(tetherDb.db, {
            id,
            name: name ?? undefined,
            description: description ?? undefined,
            status: status ?? undefined,
            sentiment: sentiment ?? undefined,
            trend: trend ?? undefined,
          });
          return {
            content: [
              {
                type: "text" as const,
                text: success
                  ? `Theme ${id} updated successfully`
                  : `Theme ${id} not found`,
              },
            ],
          };
        }
      }
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error with themes: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 6: tether_save_review ────────────────────────────

server.tool(
  "tether_save_review",
  "Save a completed weekly review. Persists the review summary, wins, struggles, goals, and statistics. Call this at the end of every weekly review.",
  {
    week_start: z
      .string()
      .describe("Monday of the review week (ISO date, e.g. '2026-02-03')"),
    week_end: z
      .string()
      .describe("Sunday of the review week (ISO date, e.g. '2026-02-09')"),
    energy_arc: z
      .string()
      .optional()
      .describe("Narrative of energy throughout the week"),
    summary: z
      .string()
      .describe("AI-generated summary of the entire review"),
    wins: z
      .array(z.string())
      .optional()
      .describe("Key wins and accomplishments this week"),
    struggles: z
      .array(z.string())
      .optional()
      .describe("Key struggles and challenges"),
    theme_updates: z
      .string()
      .optional()
      .describe("JSON description of theme changes made during review"),
    goals_next_week: z
      .array(z.string())
      .optional()
      .describe("Micro-goals set for next week"),
    captures_processed: z
      .number()
      .describe("Number of captures processed in this review"),
    captures_total: z
      .number()
      .describe("Total captures found for this week"),
    notion_review_url: z
      .string()
      .optional()
      .describe("URL of the review page created in Notion"),
  },
  async (data) => {
    try {
      const reviewId = queries.insertReview(tetherDb.db, {
        week_start: data.week_start,
        week_end: data.week_end,
        energy_arc: data.energy_arc ?? null,
        summary: data.summary,
        wins: data.wins,
        struggles: data.struggles,
        theme_updates: data.theme_updates ?? null,
        goals_next_week: data.goals_next_week,
        captures_processed: data.captures_processed,
        captures_total: data.captures_total,
        notion_review_url: data.notion_review_url ?? null,
      });

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify({
              id: reviewId,
              message: `Review saved for week of ${data.week_start} to ${data.week_end}`,
              captures_processed: data.captures_processed,
              captures_total: data.captures_total,
              goals_set: data.goals_next_week?.length ?? 0,
            }),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error saving review: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Tool 7: tether_search ────────────────────────────────

server.tool(
  "tether_search",
  "Search across captures and themes by keyword. Use this to find past thoughts, patterns, or specific content.",
  {
    query: z.string().describe("Search query (keywords)"),
    scope: z
      .enum(["captures", "themes", "all"])
      .optional()
      .default("all")
      .describe("Where to search: captures, themes, or all"),
    limit: z
      .number()
      .optional()
      .default(20)
      .describe("Max results to return"),
  },
  async ({ query, scope, limit }) => {
    try {
      const results: { captures?: unknown[]; themes?: unknown[] } = {};

      if (scope === "captures" || scope === "all") {
        results.captures = queries.searchCaptures(
          tetherDb.db,
          query,
          limit
        );
      }

      if (scope === "themes" || scope === "all") {
        results.themes = queries.searchThemes(
          tetherDb.db,
          query,
          limit
        );
      }

      return {
        content: [
          {
            type: "text" as const,
            text: JSON.stringify(results, null, 2),
          },
        ],
      };
    } catch (error) {
      return {
        content: [
          {
            type: "text" as const,
            text: `Error searching: ${error instanceof Error ? error.message : String(error)}`,
          },
        ],
        isError: true,
      };
    }
  }
);

// ─── Start Server ──────────────────────────────────────────

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("[tether] MCP Server running on stdio");
  console.error(`[tether] Database: ${DB_PATH}`);
}

main().catch((error) => {
  console.error("[tether] Fatal error:", error);
  process.exit(1);
});
