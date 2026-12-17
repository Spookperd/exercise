# 19 — QA follow-ups

**Status:** mostly done. Items 2 and 6 need a manual live check. Not browser-tested (Playwright not installed here); build and unit tests pass.

Found in the QA pass on 2026-12-17 (Playwright at 375×667, light and dark, Google Sheets traffic blocked). Small bugs were fixed in place (RestTimer BW, Home bounce after reload, History/CSV variant names, progress title case, contrast tokens, 48px targets, next-week banner, two bad video links). What's left:

## Not met or partial
1. [x] **Ticket 01, sync status UI.** Done for the workout nav bar (cloud icon: synced, pending, offline). The per-set outbox works, but status only shows on the "Workout saved" screen. No indicator on Home, History or Settings, and no Settings sync row (ticket 18 note).
2. [ ] **Ticket 01, live check.** Sync was never run against the real Apps Script (blocked on purpose). Verify "log 2 sets, kill the app, sheet shows in_progress" and the airplane-mode catch-up by hand.
3. [x] **Ticket 06, increment override** in Settings (Weight steps, per movement, used by steppers, targets and warm-up ramp).
4. [x] **Ticket 18, Exercises tab** done (History, links to progress page). Sparkline not built.
5. [x] **Ticket 04, Pain flow** now two taps; the optional note sits above the options.
6. [ ] **Ticket 09/10, wake lock** untested in the iOS home-screen PWA.

## Polish
- [x] Set screen: exercise title, "what" line and the Last week / Today rows are 20–30px tall tap targets (they link to progress/info). Make the hit area 48px without changing the layout.
- [x] Settings sound toggle is 52×32.
- [x] Progress chart: the min-value label ("62 kg") collides with the first point when there are only two sessions.
- Rest overlay "Up next" shows no weight/reps for an exercise with no history, and the fallback name ignores the variant (`RestTimer.getDisplayName`).
- [ ] Videos: 47 unique links resolve and match their exercise by title. Several are general technique videos (for example Skull Crusher uses a triceps guide, 2-Grip Lat Pulldown a lat-training guide). EZ Bar Curl and Helms DB Row are now `null` and use the search fallback; consider adding direct demos.
- [ ] Week 5 (block 2) prefill showing block-1 numbers for the same movement is covered by unit tests only, not walked through in the UI.
