# 0004 — Stable exercise keys, prefill from history, double progression

**Status:** Accepted · 2026-12-17

## Context
"Last week's numbers" never appeared, for several reasons. The saved weight was computed but never put in the input. Drop-set weights overwrote the default. Defaults were keyed by block-specific ids (`incline-db-press-b1` vs `-b2`), so they reset at weeks 5 and 9. Substitutions shared the original's weight. Only weight was kept. Stefan wanted last week's numbers as the default, plus a suggestion for this week. He also asked to keep it simple, with no extra tracking.

## Decision
All logic is pure functions in `src/data/performance.js`, covered by Vitest:
- **`exerciseKey(ex, subIndex)`**: normalised `name|variant`, or the substitution's name. The same movement shares history across blocks. A substitute has its own history.
- **`getLastPerformance(history, key)`**: the most recent session's working sets and drop sets, read from `history`. Not from a separate defaults map: history is the single source of truth. `exerciseDefaults` no longer stores drop weights.
- **`prefillFor(...)`**: set *n* opens with last session's set *n* weight and reps as real values, not placeholders. A drop set uses last time's drop weight, or 50% of the working weight.
- **`getTarget(...)`**, double progression: if every working set reached the top of the rep range last time, add one increment and go back to the bottom of the range. Otherwise keep the weight and aim for +1 rep. It returns a short reason, which is shown on screen.
- **`warmupRamp(...)`**: warm-up weights as fractions of last top-set weight (about 50%, then 75%, more steps for 3 sets), rounded to the increment. No history gives a one-line tip. Warm-up sets are never logged.
- **Increment per exercise:** `increment` in `workouts.js` (barbell/machine/cable 2.5 kg, dumbbell 2 kg), with per-movement overrides in Settings ("Weight steps") via `incrementFor(ex, overrides)`.

## Consequences
- Prefill, warm-up, targets, the overview "last" column, the progress page and the complete-screen comparison all read the same helpers.
- History in localStorage matters more now, which is why restoring from the sheet exists (0003).
- The progress chart's x-axis is the session number, not the week, because sessions don't store a week.
