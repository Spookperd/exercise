# Architecture decision records

Short records of the decisions behind Poosh, so whoever picks it up next (human or agent) knows *why* things are the way they are. One decision per file. Never rewrite an accepted ADR: write a new one that supersedes it.

| # | Decision | Date | Status |
|---|---|---|---|
| [0001](0001-backlog-and-subagent-lanes.md) | Work is planned as backlog tickets and built by parallel subagents in file-owned lanes | 2026-12-17 | Accepted |
| [0002](0002-design-system-and-theming.md) | "Chalk & rubber" design system, system light/dark, no emoji | 2026-12-17 | Accepted |
| [0003](0003-per-set-sync-and-sheet-schema.md) | Sync every set to Google Sheets with upsert and an outbox | 2026-12-17 | Accepted |
| [0004](0004-exercise-identity-and-progression.md) | Stable exercise keys, prefill from history, double progression | 2026-12-17 | Accepted |
| [0005](0005-exercise-content-and-videos.md) | Exercise descriptions, cues and video links live in `workouts.js` | 2026-12-17 | Accepted |
| [0006](0006-skip-model.md) | Three kinds of skip: later, today, pain | 2026-12-17 | Accepted |
| [0007](0007-build-and-deploy.md) | `docs/` is the built site; one build per merge | 2026-12-17 | Accepted |

Template: Context → Decision → Consequences (plus alternatives considered, where useful).
