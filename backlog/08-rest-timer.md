# 08 — Rest timer fixes

## Problems
1. **The progress ring never animates (bug, checked on the live site):** only the grey track shows. In `RestTimer.jsx` the first effect sets `totalRef.current = rem`, then the second effect (same deps, runs after it) resets `totalRef.current = 0`. So `progress` is always 0. Fix: remove the second effect, and work out the total from a stored `restStartedAt`/`restDuration` on the session rather than from refs.
2. **No alert when rest ends.** It quietly vanishes at 0:00. Add `navigator.vibrate([200,100,200])` and an optional short beep (Settings toggle). Note iOS Safari doesn't support vibrate, so the beep matters there.
3. **No way to adjust.** Add **−15s / +30s** buttons. Rest needs vary (a heavy hack squat set vs. machine busy).
4. **"Up next" is too thin:** it shows "Hack Squat" without the variant, set number or weight. Show `Hack Squat (Back off) · Set 1/1 · 70kg × 8-10`, so you can load the bar while resting.
5. **The overlay shows the logging screen faintly behind it** (`rgba(0,0,0,0.92)`), which reads as visual noise in screenshots. Use solid `var(--bg)`.
6. **The timer is lost if the app is backgrounded for a long time.** `restingUntil` is persisted, so it recovers; just make sure the "rest over" alert still fires if you come back after it ran out (show "Rest done 0:45 ago").
7. Optional: the rest overlay could show a mini "Last time" line for the next set (task 03).

## Done when
- The ring drains smoothly from full to empty.
- The phone vibrates or beeps at 0. The time can be adjusted. The next set's details show while resting.
