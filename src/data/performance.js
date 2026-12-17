// ============================================================
// Pure helpers for reading past performance out of history.
// No UI, no store access: pass history in. (Ticket 03, part 1)
// ============================================================
import { EXERCISES } from './workouts.js'

const norm = (s) => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ')

// A substitution entry may be a plain string today, or { name, ... } later.
function subName(sub) {
  if (!sub) return ''
  return typeof sub === 'string' ? sub : sub.name || ''
}

/**
 * Stable key for "the same movement", independent of program block.
 * Normalised `name|variant`, or the sub's name when a substitution is active.
 */
export function exerciseKey(ex, subIndex) {
  if (!ex) return ''
  if (subIndex !== undefined && subIndex !== null) {
    const name = subName(ex.subs?.[subIndex])
    if (name) return norm(name)
  }
  return `${norm(ex.name)}|${norm(ex.variant)}`
}

function sessionTime(session) {
  const t = session.completedAt ?? session.startedAt ?? Date.parse(session.date)
  return Number.isFinite(t) ? t : 0
}

// Every (session, sets) pair in history whose logged exercise matches `key`.
function matches(history, key, exercises) {
  const out = []
  for (const session of history || []) {
    for (const [exerciseId, sets] of Object.entries(session.logs || {})) {
      const ex = exercises[exerciseId]
      if (!ex || !sets?.length) continue
      if (exerciseKey(ex, session.substitutions?.[exerciseId]) === key) {
        out.push({ session, sets })
      }
    }
  }
  return out.sort((a, b) => sessionTime(b.session) - sessionTime(a.session))
}

/**
 * Most recent session containing this movement.
 * Returns { sessionId, date, working: [...], drops: [...] } or null.
 * `working` and `drops` are sorted by setNumber.
 */
export function getLastPerformance(history, key, exercises = EXERCISES) {
  const [latest] = matches(history, key, exercises)
  if (!latest) return null
  const bySet = (a, b) => (a.setNumber || 0) - (b.setNumber || 0)
  return {
    sessionId: latest.session.id,
    date: sessionTime(latest.session),
    working: latest.sets.filter((s) => !s.isDropset).sort(bySet),
    drops: latest.sets.filter((s) => s.isDropset).sort(bySet),
  }
}

/**
 * Oldest-first list for charting: one entry per session with the top working set.
 * [{ sessionId, date, topWeight, topReps, sets }]
 */
export function getExerciseHistory(history, key, exercises = EXERCISES) {
  return matches(history, key, exercises)
    .map(({ session, sets }) => {
      const working = sets.filter((s) => !s.isDropset)
      if (!working.length) return null
      const top = working.reduce((best, s) =>
        s.weight > best.weight || (s.weight === best.weight && s.reps > best.reps) ? s : best
      )
      return {
        sessionId: session.id,
        date: sessionTime(session),
        topWeight: top.weight,
        topReps: top.reps,
        sets: working,
      }
    })
    .filter(Boolean)
    .reverse()
}

/**
 * '8-10' -> { min: 8, max: 10 }; '12' -> { min: 12, max: 12 }.
 * Takes the first range found ('6-8 / 8-10' -> 6-8). Returns null if unparseable (e.g. 'AMRAP').
 */
export function parseRepRange(str) {
  const m = String(str ?? '').match(/(\d+)(?:\s*[-–—]\s*(\d+))?/)
  if (!m) return null
  const min = parseInt(m[1], 10)
  const max = m[2] ? parseInt(m[2], 10) : min
  return { min: Math.min(min, max), max: Math.max(min, max) }
}

/** Weight step for an exercise: the user's override (keyed by movement), else the program value. */
export function incrementFor(ex, overrides = {}) {
  if (!ex) return 2.5
  return overrides[exerciseKey(ex)] || ex.increment || 2.5
}

export function roundToIncrement(w, inc = 2.5) {
  if (!Number.isFinite(w)) return 0
  return Math.round(w / inc) * inc
}

const lastOf = (arr) => (arr && arr.length ? arr[arr.length - 1] : null)

/**
 * Values to put in the weight/reps inputs for a set (ticket 03).
 *  - Working set n: last session's set n, else its last working set, else `fallbackWeight`.
 *  - Drop set: last session's drop, else 50% of `workingWeight` rounded to 2.5.
 * `last` is the result of getLastPerformance (or null). Returns { weight, reps }; '' = unknown.
 */
export function prefillFor({ ex, last, setNumber, isDrop = false, workingWeight = 0, fallbackWeight = 0 }) {
  if (isDrop) {
    const drops = last?.drops || []
    const d = drops.find((s) => s.setNumber === setNumber) || lastOf(drops)
    if (d) return { weight: d.weight, reps: d.reps || '' }
    const half = workingWeight > 0 ? roundToIncrement(workingWeight * 0.5, 2.5) : ''
    const range = parseRepRange(ex?.dropReps)
    return { weight: half, reps: range ? range.min : '' }
  }
  const working = last?.working || []
  const s = working.find((x) => x.setNumber === setNumber) || lastOf(working)
  if (s) return { weight: s.weight, reps: s.reps || '' }
  return { weight: fallbackWeight > 0 ? fallbackWeight : '', reps: '' }
}

const round2 = (n) => Math.round(n * 100) / 100

/** Upper bound of an RPE target like '8-9' (or '9'). null if none. */
function rpeCeiling(str) {
  const m = String(str ?? '').match(/(\d+(?:\.\d+)?)(?:\s*[-–—]\s*(\d+(?:\.\d+)?))?/)
  if (!m) return null
  return Math.max(parseFloat(m[1]), m[2] ? parseFloat(m[2]) : 0)
}

/**
 * Double progression (ticket 06). Pure.
 *  - Every working set hit the top of the rep range at or below the target RPE
 *    -> every set goes up by `increment`, reps back to the bottom of the range.
 *  - Otherwise -> same weights, +1 rep (capped at the top) on the sets that fell short.
 * Returns null with no history or no rep range. Otherwise:
 *  { weight, repsMin, repsMax, progressed, reason, sets: [{ weight, reps }] }
 * `weight` is the heaviest target set; `sets` lines up with last time's working sets.
 */
export function getTarget({ ex, last, increment = 2.5 }) {
  const range = parseRepRange(ex?.reps)
  const working = last?.working || []
  if (!range || !working.length) return null
  const rpeMax = rpeCeiling(ex?.rpe)
  const top = Math.max(...working.map((s) => s.weight || 0))

  const hitAll = working.every(
    (s) => s.reps >= range.max && (s.rpe == null || rpeMax == null || s.rpe <= rpeMax)
  )

  if (hitAll && top > 0) {
    const sets = working.map((s) => ({ weight: round2((s.weight || 0) + increment), reps: range.min }))
    return {
      weight: round2(top + increment),
      repsMin: range.min,
      repsMax: range.max,
      progressed: true,
      reason: `Up ${round2(increment)} kg: you hit ${range.max} reps on every set last time`,
      sets,
    }
  }

  const sets = working.map((s) => ({
    weight: s.weight || 0,
    reps: s.reps >= range.max ? range.max : Math.max(range.min, (s.reps || 0) + 1),
  }))
  return {
    weight: top,
    repsMin: range.min,
    repsMax: range.max,
    progressed: false,
    reason: hitAll
      ? 'Same weight: add reps or weight if it felt easy'
      : 'Same weight: aim for 1 more rep on the sets that fell short',
    sets,
  }
}

/** The { weight, reps } to prefill for set n of a target (falls back to its last set). */
export function targetForSet(target, setNumber) {
  if (!target?.sets?.length) return null
  return target.sets[setNumber - 1] || target.sets[target.sets.length - 1]
}

/**
 * Warm-up ramp from last top weight (ticket 15). Deliberately simple:
 *   1 set  -> 50% x 8
 *   2 sets ('2' or '2-3') -> 50% x 8, 75% x 4
 *   3 sets -> 40% x 8, 60% x 5, 80% x 3
 * Rounded to `increment`. Returns [] when there are no warm-up sets or no weight to base it on.
 */
export function warmupRamp(warmupSets, topWeight, increment = 2.5) {
  const n = parseInt(String(warmupSets ?? '0'), 10) || 0
  if (n <= 0 || !(topWeight > 0)) return []
  const plan =
    n === 1 ? [[0.5, 8]]
    : n === 2 ? [[0.5, 8], [0.75, 4]]
    : [[0.4, 8], [0.6, 5], [0.8, 3]]
  return plan.map(([pct, reps]) => ({
    weight: Math.max(increment, roundToIncrement(topWeight * pct, increment)),
    reps,
  }))
}

/**
 * Compare today's working sets with last time's, set by set (same set number, else last set).
 * Beat = heavier, or same weight with more reps. Returns null if either side is empty.
 * { trend: 'up' | 'same' | 'down', beats, below }
 */
export function compareToLast(today, lastWorking) {
  const t = (today || []).filter((s) => !s.isDropset)
  if (!t.length || !lastWorking?.length) return null
  let beats = 0
  let below = 0
  t.forEach((s, i) => {
    const l = lastWorking.find((x) => x.setNumber === s.setNumber) || lastWorking[Math.min(i, lastWorking.length - 1)]
    if (s.weight > l.weight || (s.weight === l.weight && s.reps > l.reps)) beats++
    else if (s.weight < l.weight || (s.weight === l.weight && s.reps < l.reps)) below++
  })
  return { trend: beats > below ? 'up' : below > beats ? 'down' : 'same', beats, below }
}
