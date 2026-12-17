# 01 — Save progress per set, not on finish (critical)

**Status:** done (store + Code.gs; sync indicator UI pending)

## Problem
Data only reaches the Google Sheet when **Finish & Save** is tapped. If the app is reset, the PWA cache is evicted (iOS does this), the phone dies, or **Finish & Save** is never tapped, the session never leaves the phone. The request is fire-and-forget, so if the gym has no signal at the moment of finishing, the workout never reaches the sheet and nothing retries.

## Where
- `src/store/useStore.js`: `syncToSheet()` is called only from `finishWorkout()`. `.catch(() => {})` swallows failures.
- `google-apps-script/Code.gs`: `doPost` only appends one row per session, with all the set data as a JSON blob.

## Fix
1. **Sync on every `logSet`** (and on skip/finish), not just at the end.
2. **Make the sheet idempotent.** Change `Code.gs` to upsert by `session.id`: find the row with that id and overwrite it, or append if it isn't there. Then the app can send the full session each time without creating duplicates. Add `status` (`in_progress` / `complete` / `abandoned`) and `updatedAt` columns.
   - Option: also write one row per set to a second tab (`Sets`: sessionId, date, exercise, setNumber, weight, reps, rpe, isDropset). This makes the sheet useful for charts.
3. **Outbox with retry.** Keep `pendingSync: [sessionId…]` in the persisted store. On failure, leave it queued. Retry on `online` events, on app open and after the next successful log.
4. **Small sync indicator** in the workout nav bar (✓ synced / ⟳ pending / ! offline), so it's visible whether the data is safe.
5. Keep localStorage as the primary store (zustand `persist` already saves the in-progress session locally, so a page reload is fine today). The risk is the device side, which is why the sheet needs to be updated continuously.

## Done when
- Log 2 sets, kill the app: the sheet already shows the session with 2 sets and status `in_progress`.
- Airplane mode, log sets, reconnect: the sheet catches up with no duplicate rows.
- Finishing flips status to `complete` and doesn't add a second row.

## Store API (agent A)
- Every `logSet`/skip/undo/edit/finishEarly/finish enqueues a sync; `Code.gs` upserts by id (tabs `Sheet1` + `Sets`, columns incl. `status`, `updatedAt`, `meta`). Redeploy the Apps Script.
- State: `pendingSync: id[]`, `syncState: {[sessionId]: 'synced'|'pending'|'offline'}`, `abandonedPending`. Action `flushSync()`. Retries on `online`, foreground and app open.
- UI: read `syncState[session.id]` for the indicator.
