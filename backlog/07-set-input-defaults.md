# 07 — Smarter steppers and set inputs

**Status:** store done (UI pending)

## Stefan's feedback
> Reps: if you click plus, it should go straight to the minimum of the rep range.

## Problems (checked on the live site)
1. **Reps "+" from empty goes 0 → 1.** The target is shown (`Target: 4-6 reps`) but ignored. Most taps are wasted.
2. **Weight "+" from empty goes 0 → 2.5,** even when last week was 80kg.
3. **RPE stepper from empty starts at 5,** even though the target is 8-9.
4. **Inputs are cleared after every set.** Set 2 almost always uses set 1's weight, but you have to type it again.
5. **Log Set validation is wrong.** `if (!weight && !rpe) return`: a weight-only set with 0 reps logs fine, while a bodyweight set (weight 0, reps 12) is blocked unless you add an RPE.
6. **No undo or edit** of a logged set. A typo (e.g. 800kg) goes straight to history and the sheet.
7. Number inputs open the keyboard over the steppers. Fine as a fallback, but the steppers should make typing rarely needed.

## Fix
- Parse the rep range (`'8-10'` → `{min: 8, max: 10}`, `'12-15'`, `'AMRAP'` → null) in `workouts.js`.
- Reps: empty + "+" → `min`. Empty + "−" → `max`. Otherwise ±1.
- Weight: empty + "±" → start from the prefill (task 03) or the last value this session, ± the increment (task 06).
- RPE: empty + "±" → start from the bottom of the target RPE.
- After logging, **keep** weight and reps for the next set of the same exercise. Clear them only when the exercise changes, and prefill from history then.
- Log Set needs `reps > 0`. Weight 0 is allowed and shows as BW.
- "Previous sets" rows: tap to edit, swipe or long-press to delete. Add a 5-second **Undo** toast after Log Set.

## Done when
- Typical set: arrive, (values already filled in), tap Log Set. One tap.
- Changing reps from the target takes at most 1–2 taps.
- A mistyped set can be fixed without leaving the workout.

## Store API (agent A)
- `undoLastSet()` returns the removed entry (or null) and steps queue/drop-set state back. `editSet(exerciseId, index, patch)` patches weight/reps/rpe.
