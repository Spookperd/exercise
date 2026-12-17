# 08 — Rest timer fixes

**Status:** done (rest overlay rendered above every branch with lastLogged, onUndo, nextSet incl. warm-up ramp)


## Problems
0. **The rest timer is hidden behind the warm-up screen (bug, found in the UX review).** `<RestTimer>` is only rendered in the set-logging branch of `ActiveWorkout.jsx` (~line 456), not in the warm-up branch (~198–246). Finishing the last set of one exercise jumps straight to the next exercise's warm-up screen with no timer, and tapping "Done Warming Up" then shows a ~3-minute rest. Fix: render the rest overlay above *every* branch, so rest happens first and the warm-up screen (ticket 15) comes after. The rest overlay's "Up next" card can preview the warm-up ramp.
1. **The progress ring never animates (bug, checked on the live site):** only the grey track shows. In `RestTimer.jsx` the first effect sets `totalRef.current = rem`, then the second effect (same deps, runs after it) resets `totalRef.current = 0`. So `progress` is always 0. Fix: remove the second effect, and work out the total from a stored `restStartedAt`/`restDuration` on the session rather than from refs.
2. **No alert when rest ends.** It quietly vanishes at 0:00. Add `navigator.vibrate([200,100,200])` and an optional short beep (Settings toggle). Note iOS Safari doesn't support vibrate, so the beep matters there.
3. **No way to adjust.** Add **−15s / +30s** buttons. Rest needs vary (a heavy hack squat set vs. machine busy).
4. **"Up next" is too thin:** it shows "Hack Squat" without the variant, set number or weight. Show `Hack Squat (Back off) · Set 1/1 · 70kg × 8-10`, so you can load the bar while resting.
5. **The overlay shows the logging screen faintly behind it** (`rgba(0,0,0,0.92)`), which reads as visual noise in screenshots. Use solid `var(--bg)`.
6. **The timer is lost if the app is backgrounded for a long time.** `restingUntil` is persisted, so it recovers; just make sure the "rest over" alert still fires if you come back after it ran out (show "Rest done 0:45 ago").
7. Optional: the rest overlay could show a mini "Last time" line for the next set (task 03).

8. **Bottom layout (from the UX review):** "Skip Rest" is a ghost button mid-screen. Make the bottom of the screen: "Set 2 logged: 32.5 × 8 · Undo" at the top → ring → next-set card → `−15s` `+30s` → full-width **Start next set** button in the thumb zone.

## Done when
- The ring drains smoothly from full to empty.
- The phone vibrates or beeps at 0. The time can be adjusted. The next set's details show while resting.

## Store API (agent A)
- Session fields `restStartedAt`, `restDuration` (set by `logSet`). `adjustRest(deltaSeconds)` updates `restingUntil` and `restDuration`; clears the rest if it drops to 0.
- Settings: `restSound` (default true), `setRestSound(bool)`.

## Done by F / left for active-workout lane
**Done by F (RestTimer.jsx + CSS):** ring fix (total from `session.restDuration`, else captured once and grown on +30s), solid `--bg`, vibrate + WebAudio beep at 0 (skipped when `restSound === false`), -15s/+30s (`adjustRest` if present, else sets `session.restingUntil`), full-width "Start next set", "Rest done m:ss ago" when returning after expiry, reduced-motion. New optional props: `lastLogged {weight,reps}`, `onUndo`, `nextSet {name,setNumber,totalSets,weight,reps,warmup}`.

**Left for active-workout lane:** render `<RestTimer>` above every branch (warm-up too); pass `lastLogged`/`onUndo`/`nextSet`; optionally set `restDuration` in the store when rest starts and add `adjustRest` / `restSound` setting (Settings toggle).
