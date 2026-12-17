# 11 — History: progress per exercise, restore from sheet

**Status:** store done (UI pending)

## Problems
1. History is a flat list of sessions. There's no way to answer "how has my incline press moved over 6 weeks?"
2. If localStorage is wiped (new phone, iOS eviction, clearing Safari data), all history is gone, so prefill (task 03) and targets (task 06) stop working. `Code.gs` already has a `doGet` that returns every session, but the app never calls it.
3. Dates use `en-US` (`Thu, Dec 17, 2026`). Use the device locale (`undefined`) so it reads naturally in SA.
4. Skipped exercises and reasons (task 04) aren't shown.

## Fix
- Add an **Exercises** tab in History: a list of exercise keys (task 03's `exerciseKey`). Tap one to see a set-by-set table and a small sparkline of top-set weight and estimated 1RM (Epley: `w × (1 + reps/30)`).
- **Settings → "Restore from Google Sheet"**: calls `doGet`, merges by `session.id` (no duplicates), and keeps the newer copy on conflict. Also offer it automatically on first launch when history is empty.
- Change `toLocaleDateString('en-US', …)` → `toLocaleDateString(undefined, …)`.
- Show skipped exercises in the session detail, e.g. `T-Bar Row — skipped (pain)`.
- Optional: **Export CSV** button as a backup that doesn't depend on Apps Script.

## Done when
- Clearing site data and tapping Restore brings back full history, and prefill works again.
- Any exercise's progress over time is visible in two taps.

## Store API (agent A)
- `restoreFromSheet()` -> Promise<{added}>; merges doGet sessions by id, keeps newer, skips `abandoned`/`in_progress` rows. Throws if offline/unconfigured.

done by D: UI parts (device-locale dates, Export CSV, Restore button if store action exists, skipped shown). Exercises tab not done.
