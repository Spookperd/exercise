# 0003 — Sync every set to Google Sheets, with upsert and an outbox

**Status:** Accepted · 2026-12-17 · supersedes "fire-and-forget POST on finish"

## Context
The original app sent one POST to the Apps Script only when **Finish & Save** was tapped, and swallowed errors. A crash, an iOS storage eviction, a forgotten tap or no signal at the gym meant the session never reached the sheet. Stefan called this the worst bug.

## Decision
- **localStorage stays the primary store** (zustand `persist`, key `poosh-tracker`). The app stays local-first, with no backend and no auth.
- **Every change to a session** (log, edit, undo, skip, finish, abandon) queues that session id in an **outbox** (`pendingSync`). The app sends the *whole* session each time.
- The outbox retries on the browser `online` event, on app open, and after the next change. `syncState[id]` is `synced` / `pending` / `offline`, shown as a cloud icon in the workout nav bar and on the save screen.
- **Apps Script (`google-apps-script/Code.gs`) upserts by session id**, so resending never duplicates:
  - `Sheet1`: `id, date, workout, duration, status, updatedAt, data, meta`. `status` is `in_progress` / `complete` / `abandoned`.
  - `Sets` tab: one row per set (`sessionId, date, exercise, setNumber, weight, reps, rpe, isDropset`), for charts in Sheets.
  - The script creates both tabs and header rows if they're missing.
- `restoreFromSheet()` (Settings) reads `doGet` and merges sessions by id, keeping the newer copy. It recovers history after a wipe.

## Migration (done 2026-12-17)
The column layout changed (`data` moved from column 5 to 7). The old `Sheet1` tab was renamed (e.g. "Old") before redeploying, so the new script created a fresh `Sheet1`. Redeploy by editing the **existing** deployment with a new version, which keeps `APPS_SCRIPT_URL` unchanged.

## Consequences
- **The deployed script must match the app.** The old script would append one row per sync, giving many duplicates.
- The Apps Script URL is public in a public repo, so anyone could post rows. This was accepted for a personal app. A shared secret was considered and deferred (ticket 12).
- Not yet verified against the live sheet by automated tests: tests always block `script.google.com`.
