# 06 — Warm-up with real numbers, and next week's target

**Status:** done (rule in `data/performance.js` `getTarget`, tested; `increment` already in workouts.js; Today line on set screen, warm-up shows it via ticket 15; Settings override of increment not done)

> **Update:** the warm-up *screen* and its simpler starting-weight rule now live in **ticket 15**. Stefan asked for simple: no tick boxes, nothing tracked. Use 15's ramp table, not the one below. This ticket keeps: the **"Today" target / progression rule**, the per-exercise **`increment`** field, and the **drop-set weight**.

## Stefan's feedback
> The warm-up says "do half your weight", but you don't know what your half weight is. Based on last week, say what the warm-up sets should be, and what the smallest increment up is for this week.

## Current state
`ActiveWorkout.jsx` warm-up screen: "Perform 2-3 warmup sets… Use light weight". No numbers. It also omits the variant (shows "Hack Squat", not "Hack Squat (Heavy)"). The drop-set banner says "Reduce weight ~50%" with no number either.

## Fix
Needs `getLastPerformance` from task 03.

**Warm-up card.** Let W = last top-set weight. Then for `warmupSets`:

| Warm-up sets | Ramp |
|---|---|
| 1 | 60% × 6 |
| 2 | 50% × 8, 75% × 4 |
| 3 (or "2-3") | 45% × 8, 65% × 5, 85% × 2 |

Round each weight to the exercise's increment. Show the ramp as a list, e.g. `40kg × 8 · 60kg × 5 · 75kg × 2`, with optional tick boxes. With no history, keep the current text and add "Log a set today and next time this will show your numbers".

**Today's target.** Show it on the warm-up card and the set-info bar, using double progression:
- Last time **every** working set hit the top of the rep range at or below the target RPE → **W + increment**, reps back to the bottom of the range.
- Otherwise → **same weight, aim for +1 rep** on the set(s) that fell short.
- Show as: `Target: 82.5kg × 4-6 (↑2.5kg: hit 6 reps last week)`. The reason in brackets tells you why.

**Increment per exercise.** Add `increment` to exercises in `workouts.js`, with defaults by equipment: barbell/machine 2.5, dumbbell 2 (or 2.5 depending on the gym's racks), cable/stack 2.5 (or per machine). Make it editable in Settings, or by long-pressing the weight stepper.

**Drop sets.** Banner: `↓ DROP SET — go to 20kg` (computed, also prefilled per task 03).

## Done when
- Second session onwards: the warm-up screen lists concrete weights per warm-up set.
- The target weight and reps are shown, with a reason, and prefilled into the inputs.
- The weight stepper moves by the exercise's increment, not a hard-coded 2.5.
