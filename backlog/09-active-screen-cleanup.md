# 09 — Active-workout screen cleanup

**Status:** done (items 1-9 via ticket 17; 6 dropped, dots removed; 8: `session.warmupDone` + `markWarmupDone` store action; 10: wake lock in ActiveWorkout.jsx, untested in the iOS home-screen PWA; 2 and 3: info and swap in NotesPanel, opened from the ⋯ menu and the what line)

Smaller issues found while walking through a workout. Each is a quick change.

1. **Set counter shown twice:** in the nav title (`Set 1 / 1`) and again in the set-info bar. Make the nav title the exercise number (`Exercise 2 of 8`) and keep the set counter in the bar.
2. **Two ways into coaching notes:** the inline "Cues" toggle and the ⓘ bottom sheet show the same `ex.notes`. Keep the inline Cues. Repurpose ⓘ as **Swap exercise** (substitutions), which is the sheet's only unique content.
3. **The notes sheet shows the original name after subbing.** `NotesPanel` title uses `exercise.name`. Use the active sub name, with "(sub for Hack Squat)".
4. **Image placeholder** ("add exercise photo") ships to production. Remove it; ticket 14 adds a "Watch form" video link instead.

> Several items here (1, 5, 6, 7, 9) are superseded by the new set-screen layout in **ticket 17**. Do 17 and tick them off here; don't build them twice.
5. **The warm-up screen drops the variant:** shows "Hack Squat", should be "Hack Squat (Heavy)". The same goes for the rest timer's "Up next" (task 08).
6. **Progress dots are anonymous.** 8 identical dots. Make them tappable to show a mini list of exercises with ✓ / current / parked, and allow jumping to a later exercise (another way to handle "machine busy").
7. **The superset banner** `SUPERSET A1 → A2 — no rest between` should name the partner: `Superset with Lateral Raise — go straight there`.
8. **Warm-up acknowledgement is local state.** If the app reloads mid-exercise, the warm-up screen shows again. Store `warmupDone` in `session`.
9. **RPE input** placeholder shows the range ("8-9") inside a number field, which looks like a value. Show "—" and keep the target to the right.
10. **Keep the screen awake** during a workout: Screen Wake Lock API (`navigator.wakeLock.request('screen')`), supported in recent iOS Safari. Test it in the home-screen PWA specifically, since older iOS versions had bugs there.

## Done when
Each item is ticked off or explicitly dropped.
