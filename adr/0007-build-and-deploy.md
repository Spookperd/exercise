# 0007 — `docs/` is the built site; one build per merge

**Status:** Accepted · 2026-12-17

## Context
The app is hosted on GitHub Pages from the `docs/` folder of `main`. `vite.config.js` builds into `docs/` and clears it every time. The old `CLAUDE.md` said builds went to `dist/`, and a stale `dist/` was committed. Parallel agents each building and committing `docs/` would conflict on hashed asset names.

## Decision
- `npm run build` writes the site to `docs/`. Nothing is hand-edited there, and planning docs live in `backlog/` and `adr/`.
- Feature branches and agents **don't commit `docs/`**. One build is committed after each merge (`git add -A docs && git commit -m "Build site"`), then pushed. Pages deploys from that.
- `dist/` was deleted and gitignored.
- The PWA uses `registerType: 'autoUpdate'`. After a deploy, a phone may need the app closed and reopened (sometimes twice) to pick up the new version. Settings shows the build version (`__APP_VERSION__`) so this can be checked.
- `npm test` (Vitest) covers the pure logic and must pass before a build is committed.

## Consequences
- The live site only changes when a build commit is pushed, so source and site can briefly differ on `main`.
- The repo's `CLAUDE.md` describes this setup for any future agent.
