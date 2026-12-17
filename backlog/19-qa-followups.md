# 19 — QA follow-ups

**Status:** open

Found in the QA pass on 2026-12-17 (Playwright at 375×667, light and dark, Google Sheets traffic blocked). Small bugs were fixed in place (RestTimer BW, Home bounce after reload, History/CSV variant names, progress title case, contrast tokens, 48px targets, next-week banner, two bad video links). What's left:

## Not met or partial
1. **Ticket 01, sync status UI.** The per-set outbox works, but status only shows on the "Workout saved" screen. No indicator on Home, History or Settings, and no Settings sync row (ticket 18 note).
2. **Ticket 01, live check.** Sync was never run against the real Apps Script (blocked on purpose). Verify "log 2 sets, kill the app, sheet shows in_progress" and the airplane-mode catch-up by hand.
3. **Ticket 06, increment override** in Settings is not built.
4. **Ticket 18, Exercises tab / sparkline** not built.
5. **Ticket 04, Pain flow** is Skip, Pain, then a confirm button (for the optional note), so three taps instead of two.
6. **Ticket 09/10, wake lock** untested in the iOS home-screen PWA.

## Polish
- Set screen: exercise title, "what" line and the Last week / Today rows are 20–30px tall tap targets (they link to progress/info). Make the hit area 48px without changing the layout.
- Settings sound toggle is 52×32.
- Progress chart: the min-value label ("62 kg") collides with the first point when there are only two sessions.
- Rest overlay "Up next" shows no weight/reps for an exercise with no history, and the fallback name ignores the variant (`RestTimer.getDisplayName`).
- Videos: 47 unique links resolve and match their exercise by title. Several are general technique videos (for example Skull Crusher uses a triceps guide, 2-Grip Lat Pulldown a lat-training guide). EZ Bar Curl and Helms DB Row are now `null` and use the search fallback; consider adding direct demos.
- Week 5 (block 2) prefill showing block-1 numbers for the same movement is covered by unit tests only, not walked through in the UI.
