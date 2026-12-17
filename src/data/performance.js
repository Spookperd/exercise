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
