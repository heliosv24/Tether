#!/usr/bin/env python3
"""
Pre-compact hook: auto-generates a handover document before context compaction.

Fires only on automatic compaction (not manual /compact). Reads the full
conversation transcript while it's still intact, sends it to a fresh Claude
instance via `claude -p`, and saves the summary as HANDOVER-YYYY-MM-DD.md.
"""

import json
import subprocess
import sys
from datetime import datetime
from pathlib import Path


def extract_transcript(transcript_path: str) -> str:
    """Read conversation content from the JSONL transcript file."""
    messages = []
    try:
        with open(transcript_path, "r") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                try:
                    entry = json.loads(line)
                    role = entry.get("role", "")
                    content = entry.get("content", "")

                    # Handle structured content blocks (text, tool_use, etc.)
                    if isinstance(content, list):
                        text_parts = []
                        for part in content:
                            if isinstance(part, dict):
                                if part.get("type") == "text":
                                    text_parts.append(part.get("text", ""))
                                elif part.get("type") == "tool_result":
                                    text_parts.append(
                                        f"[tool result: {part.get('content', '')[:200]}]"
                                    )
                        content = "\n".join(text_parts)

                    if content and role in ("user", "assistant"):
                        messages.append(f"[{role}]: {content}")
                except json.JSONDecodeError:
                    continue
    except Exception as e:
        print(f"Error reading transcript: {e}", file=sys.stderr)
        return ""

    full_text = "\n\n".join(messages)

    # Truncate to ~80k chars to stay within claude -p limits
    # Keep the end (most recent context) if truncating
    if len(full_text) > 80000:
        full_text = "...[earlier conversation truncated]...\n\n" + full_text[-80000:]

    return full_text


def generate_handover(transcript_text: str, cwd: str) -> str | None:
    """Send transcript to claude -p to generate a handover document."""
    date_str = datetime.now().strftime("%Y-%m-%d")

    prompt = f"""You are generating a handover document for a Claude Code session that is about to be auto-compacted (the context window is full).

Analyze the conversation transcript below and create a comprehensive, specific handover summary. Include file paths, function names, and exact details — not vague summaries.

Write the document in this exact format:

# Session Handover — {date_str}

## What We're Working On
> One-sentence summary of the primary task.

[2-3 sentences of broader context.]

## Current State
- **Status**: [In progress / Blocked / Ready for review]
- **Branch**: [if mentioned]
- **Last action**: [what was last completed]
- **Uncommitted changes**: [if any mentioned]

## Key Decisions Made
- [Decision — and *why* it was chosen over alternatives]

## What Was Accomplished
- [Completed items with specifics]

## Pitfalls & Lessons Learned
- [What went wrong, the root cause, and how it was resolved]

## Important Context
- [Non-obvious facts, constraints, preferences, environment details]

## Files Modified
| File | What Changed |
|------|-------------|
| `path` | description |

## Next Steps
1. [ ] [Immediate next action]
2. [ ] [Following action]

## Open Questions
- [Unresolved decisions or blockers]

---
CONVERSATION TRANSCRIPT:

{transcript_text}"""

    try:
        result = subprocess.run(
            ["claude", "-p", prompt],
            capture_output=True,
            text=True,
            timeout=120,
            cwd=cwd,
        )
        if result.returncode == 0 and result.stdout.strip():
            return result.stdout.strip()
    except (subprocess.TimeoutExpired, FileNotFoundError) as e:
        print(f"Error running claude -p: {e}", file=sys.stderr)

    return None


def main():
    # Read hook input from stdin
    try:
        input_data = json.loads(sys.stdin.read())
    except json.JSONDecodeError:
        print("Failed to parse hook input JSON", file=sys.stderr)
        sys.exit(0)

    transcript_path = input_data.get("transcript_path", "")
    cwd = input_data.get("cwd", ".")

    if not transcript_path:
        print("No transcript path in hook input, skipping", file=sys.stderr)
        sys.exit(0)

    # Extract conversation content
    transcript_text = extract_transcript(transcript_path)
    if not transcript_text:
        print("Empty transcript, skipping handover generation", file=sys.stderr)
        sys.exit(0)

    # Generate handover via claude -p
    handover_content = generate_handover(transcript_text, cwd)

    if not handover_content:
        # Fallback: save a basic excerpt so context isn't totally lost
        date_str = datetime.now().strftime("%Y-%m-%d")
        handover_content = (
            f"# Session Handover — {date_str}\n\n"
            f"> Auto-generated before compaction. Claude summarization was unavailable.\n\n"
            f"## Transcript Excerpt (last ~3000 chars)\n\n"
            f"```\n{transcript_text[-3000:]}\n```"
        )

    # Save handover document
    date_str = datetime.now().strftime("%Y-%m-%d")
    output_path = Path(cwd) / f"HANDOVER-{date_str}.md"

    # Don't overwrite existing handovers from the same day
    if output_path.exists():
        counter = 1
        while True:
            output_path = Path(cwd) / f"HANDOVER-{date_str}-{counter}.md"
            if not output_path.exists():
                break
            counter += 1

    output_path.write_text(handover_content)
    print(f"Handover saved: {output_path.name}", file=sys.stderr)
    sys.exit(0)


if __name__ == "__main__":
    main()
