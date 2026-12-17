# 18 — Screen polish: Home, Overview, Complete, History

**Status:** done (Overview by C, Home/History/Settings by D, Workout complete by the active-workout lane)

Overview: done by C

Source: the gym-floor UX review. Apply after ticket 13 (tokens). Each section is a separate file, so they can be split across agents.

## Home (`Home.jsx`)
- [P1] The first card is the week stepper, which you rarely change and which is duplicated in Settings. Make Home a single card: **"Full Body" · Week 3 of 12 · Block 1**, the exercise list as plain lines, and **Start workout** pinned low (thumb zone). Move the week and rotation controls to Settings only.
- [P2] History and Settings are big secondary buttons inside the scroll → small icons in the header (`History`, `Settings` lucide icons, 48px targets).
- [P2] The "Full Body" tag duplicates the title (see 10) → remove it.
- [P3] Rebuild the resume banner (inline styles, Home.jsx ~81–108) as a design-system class: "Workout in progress: Full Body, 3 of 8 · Resume".

## Overview (`WorkoutOverview.jsx`), alongside ticket 05
- The nav title "Full Body — Block 1" likely truncates at 375px → title "Full Body", subtitle "Block 1 · 8 exercises · about 50 min" (estimate from sets × (rest + 45s)).
- Each row shows the `what` line (ticket 14) without expanding, plus **last week's top set** on the right ("30 × 9"), so the plan and the history are both visible at a glance.
- Supersets: group the two rows with one left rule, labelled "Superset: back to back" (not "SUPERSET — A").
- Remove the 9-colour muscle chips → muscle as plain `--text2` text.
- Expand a row → cues, Watch form, and a link to the progress page (16).
- Begin button: sticky (ticket 05). Label "Start workout" (consistent with Home).

## Workout complete (`WorkoutComplete.jsx`)
- Duration is shown twice (lines ~42 and ~61) → once.
- Replace 🏆 with a one-line result that means something: "4 sets beat last week" or "Same as last week, consistent". Work it out with `getLastPerformance`.
- Per exercise: today's sets next to last week's, with ↑ / = / ↓ per exercise.
- Title by status: "Workout done" vs "Ended early: 5 of 8 exercises" (ticket 02) and list any skipped ones with their reason (04).
- **Finish & save** sticky (ticket 05). Rename to "Save workout", and show the sync state afterwards (ticket 01: "Saved to sheet" / "Saved on phone, will sync").

## History (`History.jsx`), alongside ticket 11
- [P1] The 🗑 delete sits on every row header, next to the tap-to-expand area, so it's easy to hit by accident → move Delete inside the expanded session, as a text button at the bottom, with a confirmation.
- Replace the ▲/▼ glyphs with a rotating chevron icon. Replace the 📋 empty state with plain text: "No workouts yet. Your finished workouts show up here."
- Tap an exercise name → progress page (16).

## Settings (`Settings.jsx`)
- Add **Appearance: System / Light / Dark** (ticket 13).
- Becomes the only place for week and rotation controls.
- Group into: Program, Appearance, Data (sync status, restore from sheet, export, clear), About (version from build).

## Done when
Each bullet is done or explicitly dropped. Screenshots of each screen in both themes at 375×667.

done by D: Home, History, Settings sections (Export CSV, restore button, skipped display, delete inside expanded session). Not done: Settings sync status row; Exercises tab/sparkline.
