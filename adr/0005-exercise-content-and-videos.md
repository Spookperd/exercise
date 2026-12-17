# 0005 — Exercise descriptions, cues and video links live in `workouts.js`

**Status:** Accepted · 2026-12-17

## Context
Stefan sometimes forgets what an exercise name means after a break, and wanted a short description, clearer cues and a form video one tap away. The program is Jeff Nippard's Essentials. Its PDF has demo-video links, but the PDF isn't in the repo, and the repo is public.

## Decision
- Every exercise in `src/data/workouts.js` has `what` (one plain sentence: what the movement is), `cues` (2–4 short imperative cues written in our own words), `video` (URL or null) and `increment`.
- **`subs` stays an array of strings.** Substitution details live in a separate `SUB_INFO` map keyed by name. This deviates from ticket 14, which proposed turning subs into objects. It was chosen so parallel agents didn't all have to edit every reader of `ex.subs`.
- Read through `getExerciseInfo(ex, subIndex)`, which always returns a usable video URL. If there's no direct link, `videoUrlFor()` falls back to a YouTube search for "Jeff Nippard *name* technique". The UI labels it **Watch form**.
- **Video links were found by web search**, one per exercise, preferring Jeff Nippard's own videos. Only URLs that appeared in search results were used; none were guessed. The QA pass checked 49 links by title and removed two wrong ones. Most links are from other reputable channels; only about 13 are Nippard's.
- **No copyrighted program material in git.** `program/` is gitignored for local PDFs, and cues are paraphrased.

## Consequences
- Content edits are a single-file change.
- If the program PDF is added to `program/` later, its official demo links can replace the search-found ones.
- Search links depend on YouTube search results, which can change over time.
