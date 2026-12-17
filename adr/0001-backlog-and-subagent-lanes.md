# 0001 — Backlog tickets, built by subagents in file-owned lanes

**Status:** Accepted · 2026-12-17

## Context
Stefan gave in-gym feedback on Poosh (missing previous-week data, hidden Begin button, vague warm-up, awkward skip, progress only saved at the end) and asked for a general UX and visual overhaul. He wanted the work split into small, self-contained tasks that cheaper models (Sonnet) could build in parallel, with an orchestrating model doing as little as possible.

## Decision
- All work is written up first as tickets in `backlog/` (01–19). Each has the problem, where it is in the code, the fix, and "Done when" checks. `backlog/README.md` is the index and the run plan.
- `backlog/` rather than `docs/`, because `vite build` wipes `docs/` (see 0007).
- Every ticket has a `**Status:**` line that agents update. Agents don't edit the README, which avoids merge conflicts.
- Work ran in waves:
  - **Wave 0**, one agent, sequential: housekeeping (12), design system (13), pure helpers in `src/data/performance.js` (03 part 1).
  - **Wave 1**, six agents in parallel, each in its own git worktree under `/home/claude/wt/` and branch `ticket/*`: store & sync, content, overview, home/settings/history, progress page, rest timer. Each agent owned specific files and appended CSS only in its own labelled section at the end of `index.css`.
  - **Merge**: one agent merged the branches with `--no-ff` and fixed integration (shared names, helper usage).
  - **Wave 2**: a single "active-workout lane" agent did every ticket that touches `ActiveWorkout.jsx`, in order. That file is too central to share.
  - **QA**: a separate agent walked through the app with Playwright in light and dark, with `script.google.com` blocked. It fixed small bugs, checked video links and contrast, and filed `backlog/19-qa-followups.md`.
  - **Follow-ups**: one agent did ticket 19.
- Agents committed locally. The orchestrator pushed `main` after each stage.

## Consequences
- Parallel agents never edited the same file, so merges only conflicted in CSS sections and ticket notes.
- A UX review was delegated to a separate agent so that findings didn't come from the same model that wrote the code.
- Integration bugs (e.g. a field name one agent guessed) only show up at merge time, so a merge-and-fix step is part of every wave.
- A visual check is not guaranteed: some agents couldn't run a browser. The QA pass is where screens actually get looked at.
- Lesson: block the Apps Script URL in any automated browser test. One early smoke test may have posted a fake session to the live sheet.
