# 03 — Prefill last week's weight and reps

**Status:** done (activity-lane UI: set-screen prefill + "Last week" line; overview "last" shown by C)

## Stefan's feedback
> When I'm in an exercise, I don't think the data from previous workouts is showing. Ideally I want last week's sets and weight there as the default. Some may have it shown.

## Root causes found in code
1. **The stored weight is never shown.** `ActiveWorkout.jsx` works out `lastWeight` and `effectiveWeight` (~line 109 and line 251), but the input is bound to `displayWeight = weight`, which starts as `''`. `effectiveWeight` is never used. The placeholder is `'0'` for normal sets.
2. **"Some have it shown" = drop sets only.** In the drop-set phase the placeholder is `getSuggestedDropWeight(lastWeight)`, which is why half the weight appears there and nowhere else. It's still only a grey placeholder, not a value.
3. **Drop sets corrupt the default.** `logSet` saves `exerciseDefaults[id] = { weight }` for *every* set, drop sets included. So on dropset exercises (e.g. BB Bicep Curl) next week's "default" is the ~50% drop weight.
4. **Defaults are keyed by block-specific IDs.** `incline-db-press-b1` and `incline-db-press-b2` are different keys, so everything resets at weeks 5 and 9.
5. **Substitutions share one default.** Swapping Hack Squat → Leg Press uses the hack-squat weight.
6. **Only weight is stored.** Reps and RPE from last time are lost.
7. **"Previous Sets" only shows this session's sets.** Nothing from last week appears.

## Fix
- Build `src/data/performance.js` (see README): `exerciseKey(ex, subIndex)` = normalised `name|variant`, or the sub name when subbed. `getLastPerformance(history, key)` returns the last session's working sets and drop sets separately.
- On entering an exercise/set, **set the input values** (not placeholders) to:
  - Set *n*: last session's set *n* weight and reps (fall back to its last set, then to `exerciseDefaults`).
  - Drop set: last session's drop weight, else 50% of the weight just logged, rounded to 2.5.
- Stop writing drop-set weights into `exerciseDefaults` (or remove `exerciseDefaults` entirely once history lookup works; migrate the old values once).
- Add a **"Last time"** line under the set-info bar: `Last week · 80kg × 6, 80kg × 5 @9` with the date. Keep "This session" under it as now.
- Show last-time weights on the overview page rows too (`2 sets × 8-10 · last 32.5kg`).

## Done when
- Second session of the same workout: every exercise opens with last week's numbers already filled in. Log Set works with one tap if nothing changed.
- Week 5 (block 2) still shows block-1 numbers for the same movement.
- Subbing to Leg Press shows Leg Press history, not Hack Squat's.
- Dropset exercises keep their top-set weight as the default.

## Store API (agent A)
- `logSet` no longer writes drop-set weights into `exerciseDefaults`.
