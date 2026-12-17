# 14 — Exercise info: plain description, better cues, video links

**Status:** done

**Note (deviation):** `subs` stays an array of strings. Sub details live in a new exported `SUB_INFO` map keyed by sub name (`{ what, cues, video }`), with helpers `getExerciseInfo(ex, subIndex)` and `videoUrlFor(name, url)` in `workouts.js`. `increment` (ticket 06) is also on every exercise. 40 of 60 exercises have a direct video; the rest use the search fallback.

## Stefan's brief
> Sometimes I get confused about what the exercise names are, especially if I haven't trained in a while. The cues could be more descriptive. The PDF or his channel has YouTube links. Linking to the video is useful, so you can quickly revise form.

## Current state
- Each exercise in `src/data/workouts.js` has one `notes` string. Many are program logistics ("Do seated if available. Otherwise…") rather than "what is this movement".
- There is no video link, and an "Image placeholder — add exercise photo" box in `NotesPanel`.
- The program PDF is **not** in the repo (checked). `CLAUDE.md` refers to `docs/essentials-program-workouts.md`, which doesn't exist.

## Data changes (`src/data/workouts.js` only)
Add three fields to every exercise, and to each substitution, by turning `subs: ['Leg Press']` into `subs: [{ name, what, cues, video }]`. Update all readers of `ex.subs` (NotesPanel, WorkoutOverview, ActiveWorkout, RestTimer, History, WorkoutComplete) in the same change.

```js
what:  'Machine squat on an angled sled, back against the pad. Quads focus.',   // ≤ 90 chars, plain English: what the movement IS
cues:  ['Feet shoulder-width, mid-platform', 'Sink as deep as you can control', 'Drive through the whole foot'], // 2–4, ≤ 45 chars each, imperative
video: 'https://…',   // Jeff Nippard demo link from the program, else null
```

Keep the existing `notes` for program-specific advice (e.g. "Focus on strength here, each week add weight or reps"). Show it below the cues, in smaller text.

Write `what` and `cues` in our own words. Short, scannable, and something a tired person can read in 3 seconds. Don't paste paragraphs from the PDF.

## Video links
The demo videos come with the purchased program, and their links are listed in the program PDF.
1. **Stefan:** drop the PDF into `program/` locally. Add `program/` to `.gitignore` *first*: the PDF is copyrighted and the repo is public. Only the URLs get committed.
2. Agent: pull link annotations with `pdfx`/`pypdf` (or `pdftotext -layout` plus a URL regex), match them to exercises by name, and fill in `video`.
3. Fallback when no link is found: build the URL at render time, without storing it:
   `https://www.youtube.com/results?search_query=${encodeURIComponent('Jeff Nippard ' + name + ' technique')}`
   Label it **"Watch form"** either way. Open in a new tab (`target="_blank" rel="noopener"`), which on iOS opens the YouTube app.

## Where it shows
- Warm-up screen (ticket 15): `what` + cues + Watch form.
- Set screen: the collapsible "Cues" row shows the cues as a list, with Watch form inline. Collapsed by default after the first set of the exercise; expanded on set 1.
- Overview rows: on expand, show `what` and cues, not the logistics note.
- Swap-exercise sheet (ticket 09 #2): each sub shows its `what`, so you can choose an alternative you recognise.

## Done when
- Every one of the ~45 exercises and their subs has `what` and 2–4 `cues`.
- Every exercise has a working **Watch form** link (direct demo, or the search fallback).
- No PDF or copied program text is in git.
