# 0006 — Three kinds of skip: later, today, pain

**Status:** Accepted · 2026-12-17

## Context
Skipping had one meaning ("park it") and took two taps through an awkward confirmation. Parked exercises blocked finishing the workout, and returning one restarted it from set 1. Stefan skips for different reasons: the machine is busy, he's not doing it today, or he has pain.

## Decision
- One tap on Skip (from the warm-up or set screen, or the ⋯ menu) opens a sheet: **Later** / **Skip today** / **Pain or injury** (optional note) / Cancel. A pain skip takes two taps.
- Store: `skipExercise(reason, note)`.
  - `later` parks the exercise. `returnParked(id)` re-queues only the **remaining** sets, and both superset partners if they were parked together.
  - `today` and `pain` remove the remaining sets and record `session.skipped[id] = { reason, note, at, setsDone }`.
- Only parked exercises are offered at the end. "Finish without these" is always available, and `finishWorkoutEarly()` / `abandonWorkout()` exist from the ⋯ menu.
- History and the sheet record skipped exercises with their reason, so patterns (e.g. repeated pain) are visible.

## Consequences
- `skipExercise()` with no arguments still means "later", for backward compatibility.
- The completion screen title reflects whether the workout ended early.
