---
name: handover
description: Generate a session handover document so a fresh Claude Code session can pick up where we left off.
disable-model-invocation: true
---

# Session Handover

Generate a comprehensive handover document for this coding session so that a fresh Claude Code session can pick up exactly where we left off.

## Instructions

1. **Analyze the current session** — Review everything we've discussed, built, debugged, and decided in this conversation.
2. **Check project state** — Run `git status` and `git diff` to capture the current state of the codebase.
3. **Generate the handover document** — Write it to `HANDOVER-YYYY-MM-DD.md` (using today's date) in the project root, using the template below.
4. **Update project files** — Update `CHANGELOG.md` with what was accomplished this session. Update `PROJECT-STATUS.md` if the project state has meaningfully changed.
5. **Update cumulative memory** — Update the auto memory file at `/Users/harryvellios/.claude/projects/-Users-harryvellios-Desktop-Projects-Tether/memory/MEMORY.md` with any **new stable patterns, conventions, or lessons learned**. Only add information useful across future sessions — not session-specific details.

$ARGUMENTS

## Handover Document Template

Write the document using this structure:

```markdown
# Session Handover — [DATE]

## What We're Working On
> One-sentence summary of the primary task or feature.

[2-3 sentences of broader context about the project and what this session was focused on.]

## Current State
- **Status**: [e.g., In progress / Blocked / Ready for review]
- **Branch**: [current git branch]
- **Last action**: [what was the last thing completed]
- **Uncommitted changes**: [summary of any staged/unstaged changes]

## Key Decisions Made
- [Decision 1 — and *why* it was chosen over alternatives]
- [Decision 2 — and *why*]

## What Was Accomplished
- [Completed item 1]
- [Completed item 2]

## Pitfalls & Lessons Learned
> Things that tripped us up or took longer than expected.

- [Pitfall 1 — what happened and how it was resolved]
- [Pitfall 2 — what happened and how it was resolved]

## Important Context
> Facts, constraints, or preferences that aren't obvious from the code alone.

- [Context item 1]
- [Context item 2]

## Files Modified
| File | What Changed |
|------|-------------|
| `path/to/file` | Brief description |

## Next Steps
> Ordered by priority. The next session should start here.

1. [ ] [Immediate next action]
2. [ ] [Following action]
3. [ ] [Further action]

## Open Questions
- [Any unresolved questions or decisions that need input]
```

## Guidelines

- Be **specific and concrete** — include file paths, function names, and exact details.
- Capture the **"why"** behind decisions, not just the "what."
- For pitfalls, explain both the problem AND the solution.
- Keep it scannable — use bullet points and tables over long paragraphs.
- If there are environment-specific details (API keys needed, services to run, etc.), note them in Important Context.
