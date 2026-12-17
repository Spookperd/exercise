# Poosh — UX, design and bug backlog

This backlog comes from a review on 2026-12-17. It combines Stefan's in-gym feedback, a walk-through of the live app (spookperd.github.io/exercise), a read of the code, and a separate gym-floor UX review.

**The core user story every ticket serves:** *I'm in the gym, mid-workout, tired, phone in one hand. In one glance I want to see what this exercise is, what I did last week, what to do today, and what's next, and log it with one tap. Mobile first. Simple, simple, simple.*

> Tasks live in `backlog/`, not `docs/`. `vite build` writes the GitHub Pages site to `docs/` and clears that folder on every build.

## Tickets

| # | Ticket | Type | Size | Main files |
|---|---|---|---|---|
| 01 | [Save progress per set, not on finish](01-save-progress-per-set.md) | Bug, critical | M | `useStore.js` (sync), `Code.gs` |
| 02 | [Leave, end or abandon a workout](02-leave-and-end-workout.md) | Bug, blocker | S | `Home.jsx`, `ActiveWorkout.jsx`, `useStore.js` |
| 03 | [Prefill last week's weight and reps](03-prefill-last-performance.md) | Bug + feature | M | **new** `data/performance.js`, `ActiveWorkout.jsx`, `useStore.js` |
| 04 | [Rework skipping](04-skip-rework.md) | Bug + feature | M | `ActiveWorkout.jsx`, `useStore.js`, new `SkipSheet.jsx` |
| 05 | [Sticky primary buttons](05-sticky-begin-button.md) | UX | S | `index.css`, `WorkoutOverview.jsx` |
| 06 | [Today's target and progression rule](06-warmup-and-progression-targets.md) | Feature | M | `data/performance.js`, `workouts.js` (`increment`) |
| 07 | [Smarter steppers and set inputs](07-set-input-defaults.md) | UX | S | `ActiveWorkout.jsx` |
| 08 | [Rest timer fixes](08-rest-timer.md) | Bug + UX | S | `RestTimer.jsx`, `ActiveWorkout.jsx` |
| 09 | [Active-screen cleanup (mostly folded into 17)](09-active-screen-cleanup.md) | UX | S | `ActiveWorkout.jsx`, `NotesPanel.jsx` |
| 10 | [Rotation and week progression](10-rotation-and-week.md) | Bug | S | `useStore.js`, `WorkoutComplete.jsx` |
| 11 | [History: restore from sheet, dates](11-history-and-restore.md) | Feature | M | `History.jsx`, `Settings.jsx`, `useStore.js` |
| 12 | [Housekeeping](12-housekeeping.md) | Chore | S | `CLAUDE.md`, `dist/`, misc |
| 13 | [**Design system: light/dark, new look, no emoji**](13-design-system-and-theming.md) | Design | M | `index.css`, `index.html`, `vite.config.js`, `Settings.jsx`, icons |
| 14 | [Exercise info: description, cues, video links](14-exercise-info-cues-and-videos.md) | Content | M | `workouts.js` (+ readers of `ex.subs`) |
| 15 | [Warm-up screen: what it is, how heavy to start](15-warmup-screen-redesign.md) | UX | S | `ActiveWorkout.jsx` (warm-up branch) |
| 16 | [Exercise progress page (one graph)](16-exercise-progress-page.md) | Feature | S | **new** `pages/ExerciseProgress.jsx`, `components/ProgressChart.jsx`, `App.jsx` |
| 17 | [**Set screen: one-glance layout, one-tap logging**](17-set-screen-core-loop.md) | UX | M | `ActiveWorkout.jsx` (set branch) |
| 18 | [Screen polish: Home, Overview, Complete, History, Settings](18-screen-polish-home-overview-complete-history.md) | UX | M | those pages |

## Running this with subagents

`ActiveWorkout.jsx` and `useStore.js` are touched by many tickets, so the plan below gives each of those files to a single **lane** (one agent, working its tickets in order). Everything else runs in parallel.

### Wave 0 — foundation (sequential, before anything else)
1. **12** housekeeping: fix `CLAUDE.md`, remove `dist/`, add `program/` to `.gitignore`.
2. **13** design system: tokens, themes, font, icons. Every UI ticket depends on it.
3. **03 (part 1 only)**: `src/data/performance.js` with `exerciseKey`, `getLastPerformance`, `getExerciseHistory`, rep-range parsing, plus Vitest tests. Pure functions only, no UI. Tickets 06, 15, 16, 17 and 18 import it.

### Wave 1 — parallel (non-overlapping files)
| Agent | Tickets | Owns |
|---|---|---|
| A — store & sync | 01, 10, then the store parts of 02/04/11 | `useStore.js`, `Code.gs` |
| B — content | 14, then `increment` from 06 | `workouts.js` |
| C — overview | 05, 18 (Overview) | `WorkoutOverview.jsx` |
| D — home/settings/history | 18 (Home, Settings, History), 11 (UI) | `Home.jsx`, `Settings.jsx`, `History.jsx` |
| E — progress page | 16 | new files + one route in `App.jsx` |
| F — rest timer | 08 (everything inside `RestTimer.jsx`) | `RestTimer.jsx` |

### Wave 2 — the active-workout lane (one agent, in order)
02 (UI) → 03 (wire prefill) → 07 → 04 (UI) → 17 → 15 → 08 (render the rest overlay above every branch) → 09 leftovers. Then 18 (Complete), `WorkoutComplete.jsx`.

### Rules for every agent
- One ticket, or one lane, per agent. Touch only the files listed for your ticket. If you need a change elsewhere, note it in your ticket under "Follow-ups" instead of making it.
- Branch `ticket/NN-short-name`. Small commits. Change your ticket's `**Status:**` line to `in progress`, then `done`. Don't edit this README (avoids merge conflicts).
- Read `CLAUDE.md` first. Keep HashRouter, localStorage-first, plain CSS with variables, no backend.
- Use only the tokens from ticket 13: no hard-coded colours, no emoji, sentence case.
- Before marking done: `npm run build` passes. Check at 375×667 in **both** light and dark (`npm run preview` + Playwright screenshots). Every "Done when" box is met.
- **Don't commit `docs/`** (the built site). The orchestrator builds and commits `docs/` once after merging each wave, so Pages deploys one consistent build.
