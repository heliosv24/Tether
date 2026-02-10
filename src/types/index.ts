export interface Capture {
  id: string;
  content: string;
  source: CaptureSource;
  source_id: string | null;
  source_date: string | null;
  status: CaptureStatus;
  sentiment: Sentiment | null;
  importance: number | null;
  tags: string | null; // JSON array of strings
  review_id: string | null;
  created_at: string;
  updated_at: string;
  processed_at: string | null;
}

export type CaptureSource =
  | "notion_reflection"
  | "apple_notes"
  | "manual"
  | "notion_other";

export type CaptureStatus =
  | "unprocessed"
  | "processed"
  | "deferred"
  | "released";

export type Sentiment = "positive" | "negative" | "neutral" | "mixed";

export interface Theme {
  id: string;
  name: string;
  description: string | null;
  status: ThemeStatus;
  sentiment: Sentiment | null;
  trend: ThemeTrend | null;
  occurrence_count: number;
  first_seen: string;
  last_seen: string;
  created_at: string;
  updated_at: string;
}

export type ThemeStatus = "proposed" | "confirmed" | "dormant" | "resolved";

export type ThemeTrend = "rising" | "stable" | "falling";

export interface CaptureTheme {
  capture_id: string;
  theme_id: string;
  confidence: number;
  created_at: string;
}

export interface Project {
  id: string;
  name: string;
  status: ProjectStatus;
  description: string | null;
  quarterly_goals: string | null; // JSON array
  current_blockers: string | null; // JSON array
  created_at: string;
  updated_at: string;
}

export type ProjectStatus = "active" | "paused" | "completed" | "abandoned";

export interface Review {
  id: string;
  week_start: string;
  week_end: string;
  energy_arc: string | null;
  summary: string | null;
  wins: string | null; // JSON array
  struggles: string | null; // JSON array
  theme_updates: string | null; // JSON object
  goals_next_week: string | null; // JSON array
  captures_processed: number;
  captures_total: number;
  notion_review_url: string | null;
  created_at: string;
}
