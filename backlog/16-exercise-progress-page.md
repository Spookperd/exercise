# 16 — Exercise progress page (one graph)

**Status:** todo

## Stefan's brief
> On an exercise, I'd love to navigate to a small analytics page, literally a single graph showing progress. Don't overcomplicate it.

## Scope: deliberately small
A new route `/#/exercise/:key`, where `key` = `exerciseKey()` from ticket 03 (shared across blocks and keyed per substitution).

```
‹ Back
Incline DB Press
Chest

  [ one line chart — top-set weight per session ]
  32.5 ─────────────────────────●
  30   ───────●────●────●
  27.5 ●──●
       W1  W2  W3  W4  W5  W6  W7

Best     32.5 kg × 9      12 Dec
Last     32.5 kg × 9, 32.5 × 8
Started  27.5 kg × 10     21 Oct
```

- **One chart:** the heaviest working set's weight per session (exclude drop sets). Dot per session, line through them, no grid clutter. The y-axis shows only min and max labels; the x-axis shows week numbers.
- Tap or hold a dot to show that session's sets in a small label above it. That's the only interaction.
- Three text rows below: Best, Last, Started. No extra stats (no e1RM, volume or tonnage) unless Stefan asks.
- Fewer than 2 sessions: show "Log this exercise twice to see a trend" and the Last row.

## Implementation
- **No chart library.** It's one polyline: a ~60-line `<svg>` component (`src/components/ProgressChart.jsx`) with a `viewBox` and responsive width. Colours: line `--accent`, area `--accent-soft`, labels `--text2`.
- Data comes from `history` in the store, through `getLastPerformance`'s sibling `getExerciseHistory(history, key)` in `src/data/performance.js`.
- Add the route in `App.jsx` (HashRouter, keep it).

## Entry points
- Set screen: tap the exercise name or the "Last week" line (ticket 17). Opens as a full page; Back returns to the same set with state intact.
- Overview: a small chart icon on each row.
- History: tap an exercise name inside a session.

## Done when
- From a set screen, two taps (open, back) show the trend and return to the set without losing input.
- Renders correctly in both themes at 375px wide, with 1, 2 and 20+ sessions.
