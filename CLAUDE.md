# Poosh — Claude Context

## What this is
Poosh: a personal PWA workout tracker for Jeff Nippard's Essentials Program (12-week hypertrophy, 3x/week).
React 18 + Vite. Data lives in localStorage. Optional Google Apps Script sync. Hosted on GitHub Pages (spookperd.github.io/exercise).

## Decisions
Why things are built the way they are: see `adr/` (start with `adr/README.md`). Add a new ADR for any significant change; don't rewrite accepted ones.

## Backlog
Work is planned in `backlog/` (not `docs/`). Read `backlog/README.md` first: ticket list, subagent lanes and rules. Update the `**Status:**` line of the ticket you work on.

## Tech stack
- React 18, React Router v6 (HashRouter — required for file:// protocol)
- Zustand with persist middleware (localStorage key: `poosh-tracker`)
- vite-plugin-pwa (service worker + manifest)
- Plain CSS in `src/index.css` — no Tailwind, no CSS modules. Theme tokens (light/dark) live at the top.
- Vitest for pure-logic tests (`npm test`)
- `base: './'` in vite.config.js so built files work from file:// on iPhone

## Project structure
```
src/
  data/workouts.js       — Exercises, workouts, buildSetQueue()
  data/performance.js    — Pure helpers: exerciseKey, getLastPerformance, parseRepRange, ...
  store/useStore.js      — Zustand store: session, history, settings (incl. theme)
  pages/                 — Home, WorkoutOverview, ActiveWorkout, History, Settings
  components/            — RestTimer, NotesPanel, WorkoutComplete
  index.css              — Design system (CSS variables, component classes)
  App.jsx                — HashRouter routes, theme effect
backlog/                 — Tickets (see backlog/README.md)
adr/                     — Architecture decision records
google-apps-script/Code.gs — Paste into Apps Script for sheet sync
scripts/generate-icons.mjs — Regenerates public/icon-*.png
program/                 — gitignored; local-only source PDFs (copyrighted)
```

## Data model
**Exercise** (EXERCISES object, keyed by id): warmupSets, workingSets, reps, rpe, restSeconds, isDropset, dropReps, lastSetOnly, supersetGroup/supersetOrder, subs.

**Session** (store.session): queue (flat set-by-set list from buildSetQueue), queueIndex, logs `{ exerciseId: [{ setNumber, weight, reps, rpe, isDropset }] }`, parkedExercises, dropsetPhase, restingUntil, substitutions.

## Cloud sync (optional)
`APPS_SCRIPT_URL` at top of `src/store/useStore.js`. Every session change is queued in an outbox (`pendingSync`) and upserted by session id; see `adr/0003`. Redeploy `Code.gs` whenever its schema changes. Works offline if empty. Source: `google-apps-script/Code.gs`.

## Development
```bash
npm run dev       # http://localhost:5173
npm test          # Vitest
npm run build     # outputs to docs/ — this is the GitHub Pages site
```
`vite build` clears `docs/` each time. Do not hand-edit `docs/`; feature branches should not commit it (the orchestrator commits one build per wave). `dist/` is obsolete and gitignored.

## Conventions
- HashRouter is intentional — do not switch to BrowserRouter
- Workout data lives in src/data/workouts.js
- Colours only via CSS variables (see top of index.css); no hard-coded colours, no emoji, sentence case; icons from lucide-react
- Zustand store is flat — no nested slices
- No backend, no auth — local-first
