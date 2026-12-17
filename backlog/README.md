# Poosh — UX & bug backlog

This backlog comes from a review on 2026-12-17. It combines Stefan's in-gym feedback with a walk-through of the live app (spookperd.github.io/exercise) and a read of the code.

Each file is one self-contained piece of work with the problem, where it lives in the code, the proposed fix and the "done when" checks. Work top to bottom: the order puts data-loss bugs first, then the blockers, then polish.

> Note: tasks live in `backlog/`, not `docs/`. `vite build` writes to `docs/` (GitHub Pages) and clears that folder on every build.

| # | Task | Type | Source | Size |
|---|------|------|--------|------|
| 01 | [Save progress per set, not on finish](01-save-progress-per-set.md) | Bug, critical | Stefan | M |
| 02 | [Leaving, ending or abandoning a workout](02-leave-and-end-workout.md) | Bug, blocker | Review | S |
| 03 | [Prefill last week's weight and reps](03-prefill-last-performance.md) | Bug + feature | Stefan | M |
| 04 | [Rework skipping exercises](04-skip-rework.md) | Bug + feature | Stefan | M |
| 05 | [Sticky "Begin Workout" button](05-sticky-begin-button.md) | UX | Stefan | S |
| 06 | [Warm-up with real numbers, and next week's target](06-warmup-and-progression-targets.md) | Feature | Stefan | M |
| 07 | [Smarter steppers and set inputs](07-set-input-defaults.md) | UX | Stefan + review | S |
| 08 | [Rest timer fixes](08-rest-timer.md) | Bug + UX | Review | S |
| 09 | [Active-workout screen cleanup](09-active-screen-cleanup.md) | UX | Review | S |
| 10 | [Rotation and week progression](10-rotation-and-week.md) | Bug | Review | S |
| 11 | [History: progress per exercise, restore from sheet](11-history-and-restore.md) | Feature | Review | M |
| 12 | [Housekeeping](12-housekeeping.md) | Chore | Review | S |

## Shared building block

Tasks 03, 06, 07 and 11 all need the same helper, so build it first, as part of task 03:

```js
// src/data/performance.js
// Stable key: the same movement across blocks and substitutions.
// 'incline-db-press-b1' and 'incline-db-press-b2' should share history.
exerciseKey(ex, subIndex)            // e.g. "incline db press|" or "leg press|" when subbed
getLastPerformance(history, key)     // → { date, sets: [{weight, reps, rpe, isDropset}] } | null
```
