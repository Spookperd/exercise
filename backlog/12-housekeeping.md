# 12 — Housekeeping

**Status:** done (items 3 and 5 intentionally skipped)

Not user-facing, but these will mislead whoever (or whichever Claude) picks up the tasks above.

1. **`CLAUDE.md` is out of date:**
   - It says the localStorage key is `essentials-tracker`; the code uses `poosh-tracker`.
   - It says `npm run build` outputs to `dist/`; `vite.config.js` uses `outDir: 'docs'` (GitHub Pages).
   - It lists `docs/essentials-program-workouts.md`, which doesn't exist (and would be deleted by each build anyway).
   - It says cloud sync fires on `finishWorkout()`; update this once task 01 lands.
   - Add a pointer to `backlog/`.
2. **The stale `dist/` folder** is committed but no longer used. Delete it and add `dist/` to `.gitignore`.
3. **The Apps Script URL is public** in `useStore.js`, in a public repo. Anyone could POST rows into the sheet. Low risk for a personal app, but cheap to harden: add a shared secret, e.g. `?k=…` checked in `doPost`. Note that a secret in a public client bundle can still be seen, so this only stops drive-by spam. Alternatively, make the repo private and keep Pages on.
4. **`dropsetPhase ? currentItem.restAfter : currentItem.restAfter`** in `logSet` is a no-op ternary. Decide whether the rest after a drop set should differ, then simplify.
5. **Dead code** in `ActiveWorkout.jsx`: `effectiveWeight`, `skipRestTimer` and `WORKOUTS` are unused. The comment "we do this imperatively below via key trick" refers to code that isn't there. Clean this up as part of task 03.
6. **Settings → Version** is hard-coded `1.0.0`. Read it from `package.json` via `import.meta.env` / a Vite `define`, so it's possible to check whether the PWA has picked up a new build. `registerType: 'autoUpdate'` can keep an old version around until the next launch.
7. Add a tiny test setup (Vitest) for `buildSetQueue`, `getLastPerformance`, rep-range parsing and the progression rule. These are the pieces most likely to break quietly.
8. Add `program/` to `.gitignore` **before** anyone drops the Jeff Nippard PDF in there (ticket 14). The repo is public and the PDF is copyrighted.
