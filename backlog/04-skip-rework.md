# 04 — Rework skipping exercises

**Status:** done (SkipSheet + ParkedSheet; skip lives in the ⋯ menu and on the warm-up screen)

## Stefan's feedback
> Sometimes you skip it (not doing that today), and sometimes you're deferring it because the machine is full, or you have cramps or pain, so you want to skip it fully. The skip mechanism is weird: I had to skip twice.

## Problems found
1. **Double skip, reproduced on the live site.** On the warm-up screen, "Skip exercise" sets `warmupAcknowledged` and opens `showSkipConfirm`, which drops you onto the set-logging screen with a "Skip Hack Squat? [Skip] [Cancel]" card under the fold. You have to tap Skip again.
2. **Only one meaning of skip.** Every skip "parks" the exercise. There's no "not today", and parked exercises block finishing (see task 02).
3. **The parked pill only returns the first parked exercise.** "N Skipped — tap to add back" always calls `returnParked(parkedExercises[0])`, with no choice.
4. **Partial progress is lost.** Skipping mid-exercise (after set 1 of 3) removes the remaining sets, but `returnParked` re-adds **all** sets from set 1. Supersets lose their pairing on return.
5. **Skip reason isn't recorded,** so History and the sheet can't tell "skipped (pain)" from "forgot".

## Fix
One tap on **Skip** opens a small bottom sheet (no separate confirm step):

| Option | Effect |
|---|---|
| **Later** (machine busy) | Park it. Comes back after the current exercise or at the end. |
| **Skip today** | Removed from this session and recorded as skipped. |
| **Pain / injury** | Same as Skip today, plus an optional note. Flag it in History so a pattern is visible. |
| Cancel | — |

- Same sheet from the warm-up screen and the set screen. No intermediate screen.
- Store `session.skipped: { [exerciseId]: { reason, note, at, setsDone } }` and sync it (task 01).
- Parked list: the pill opens a picker of parked exercises. `returnParked` re-queues only the **remaining** sets, and puts both superset partners back if the pair was parked together.
- Optional: "Later" puts the exercise back automatically after the next exercise, instead of only at the end.

## Done when
- One tap on Skip plus one tap on a reason, from any screen.
- Skipped-today and pain exercises don't block finishing. Parked ones can be returned in any order and resume at the right set.
- History shows skipped exercises with their reason.

## Store API (agent A)
- `skipExercise(reason = "later", note = "")`, reason `later|today|pain`. later parks; others drop remaining sets and set `session.skipped[id] = {reason, note, at, setsDone}` (superset partner included), and mark `completedAt` if the queue is exhausted.
- `returnParked(id)` re-queues only remaining sets, and the superset partner if also parked.
