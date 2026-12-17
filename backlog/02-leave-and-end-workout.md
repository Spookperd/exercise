# 02 — Leaving, ending or abandoning a workout (blocker)

**Status:** done

## Problems (all checked on the live site)
1. **"‹ Home" in a workout does nothing.** `Home.jsx` has a mount effect `if (session) navigate('/workout')`, so tapping Home lands on Home and bounces straight back. History and Settings can't be reached during a workout, and nothing on Home's resume banner can be used.
2. **No way to end early or abandon.** There's no "Finish now" or "Discard workout". A session can only end by working through every queued set.
3. **Can't finish with skipped exercises.** Once the queue is empty but `parkedExercises` isn't, `ActiveWorkout` shows "Main sets done" with only **Do Now** buttons. There is no "Finish without these", so a skipped exercise can never be dropped (also see task 04).

## Where
- `src/pages/Home.jsx`: the auto-resume `useEffect`.
- `src/pages/ActiveWorkout.jsx` lines ~61–98 (the parked-only screen) and the nav bar.
- `src/store/useStore.js`: needs `abandonWorkout()`.

## Fix
- Only auto-resume on a **cold start** (first load of the app), not on in-app navigation. For example, pass `navigate('/', { state: { fromWorkout: true } })` and skip the redirect when it's set. Or drop the auto-redirect and rely on the Resume banner, which is already there.
- Add a `⋯` menu (or a long-press on the title) in the workout nav with:
  - **Finish workout now**: goes to `WorkoutComplete` with whatever was logged.
  - **Discard workout**: asks for confirmation, then clears the session without adding it to history (sync status `abandoned`, see task 01).
- Add a **"Finish without these"** button to the parked-only screen.

## Done when
- Home works mid-workout, and Resume brings you back to the same set.
- A workout can be finished or discarded at any point.
- A workout with skipped exercises can be finished without doing them.

## Store API (agent A)
- `finishWorkoutEarly()`: sets `completedAt` + `endedEarly`, keeps logs; session stays active until `finishWorkout()` (call it from the complete screen).
- `abandonWorkout()`: clears session, never in history; sheet row marked `abandoned` if it had synced.
- `finishWorkout()` records never-returned parked exercises as `skipped[id] = {reason:"today"}`.

done by D: Home only redirects on cold start (module flag).

UI done: nav menu (Swap, Skip, Finish workout now, Discard with confirm) in `WorkoutMenu.jsx`; "Finish without these" on the parked-only screen.
