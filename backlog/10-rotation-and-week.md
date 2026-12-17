# 10 — Rotation and week progression

**Status:** done (store; Home/WorkoutComplete UI pending)

## Problems
1. **The rotation ignores what you actually did.** `finishWorkout` always does `workoutRotation + 1`. If the suggestion is Full Body but you pick Lower on the overview page, the next suggestion is Upper, and you end up doing Lower twice.
2. **The week never advances.** `currentWeek` only changes via the manual stepper. After Full/Upper/Lower it should offer to go to the next week. Block changes (weeks 5 and 9) switch the program, so this matters.
3. **The resume banner can show the wrong workout.** `Home.jsx` labels it with `ROTATION_NAMES[workoutRotation]` instead of the session's own `workoutId`.
4. **"Next Workout" on Home** shows the Full Body tag *and* the title "Full Body" (duplicated).

## Fix
- On finish: set the rotation to *the index after the workout type just completed* (from `session.workoutId`).
- After the third type of the week is finished, `WorkoutComplete` shows "Week 3 done → move to week 4?" (one tap, default yes). Also store `weekStartedAt` so Home can show "Week 4 · day 2 of 3".
- The resume banner reads the name and block from `WORKOUTS.find(w => w.id === session.workoutId)`.
- Home card: replace the duplicate tag with something useful, e.g. `Last done: Mon · 52 min`.

## Done when
- Picking a non-suggested workout moves the rotation forward correctly.
- Finishing the week's third workout offers to move to the next week.

## Store API (agent A)
- `finishWorkout()` sets rotation to the index after `session.workoutId`'s type.
- New state: `weekDone` (true when all 3 types done this week), `weekStartedAt`. Sessions now carry `week`.
- `advanceWeek()`: week+1 (max 12), rotation 0, resets `weekDone`. `setCurrentWeek()` also resets them.
- Not done (other files): resume banner name and Home card text.
