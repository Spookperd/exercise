// ============================================================
// Pure session logic used by useStore.js. No store, no network,
// no Date.now() unless passed in, so everything is unit-testable.
// ============================================================
import { EXERCISES, WORKOUTS, buildSetQueue } from '../data/workouts.js'

export const ROTATION_TYPES = ['fullbody', 'upper', 'lower']

/** 0=fullbody, 1=upper, 2=lower, or -1 if unknown. */
export function typeIndexOf(workoutId) {
  return ROTATION_TYPES.indexOf(String(workoutId || '').split('_')[1])
}

/** Rotation index that should follow a completed workout of this type. */
export function rotationAfter(workoutId, fallback = 0) {
  const i = typeIndexOf(workoutId)
  return i < 0 ? fallback : (i + 1) % 3
}

/** Working (non-drop) sets logged for an exercise in a session. */
export function setsDone(session, exerciseId) {
  return (session.logs?.[exerciseId] || []).filter((l) => !l.isDropset).length
}

/**
 * True when all three workout types have been completed in `week`
 * (since weekStartedAt, if given). `history` is newest-first or any order.
 */
export function weekDoneFor(history, week, weekStartedAt = 0) {
  const types = new Set()
  for (const s of history || []) {
    if (!s.completedAt) continue
    if (s.week !== undefined && s.week !== null && s.week !== week) continue
    if (weekStartedAt && s.completedAt < weekStartedAt) continue
    const t = typeIndexOf(s.workoutId)
    if (t >= 0) types.add(t)
  }
  return types.size >= 3
}

// ─── Skipping ────────────────────────────────────────────────

export function applySkip(session, reason = 'later', note = '', now = Date.now()) {
  const { queue, queueIndex, parkedExercises } = session
  const current = queue[queueIndex]
  if (!current) return session

  const ids = new Set([current.exerciseId])
  if (current.supersetPartner) ids.add(current.supersetPartner)

  const newQueue = queue.filter((item, idx) => idx < queueIndex || !ids.has(item.exerciseId))
  let parked = [...parkedExercises]
  const next = {
    ...session,
    queue: newQueue,
    dropsetPhase: false,
    restingUntil: null,
    restStartedAt: null,
    restDuration: null,
  }

  if (reason === 'later') {
    for (const id of ids) if (!parked.includes(id)) parked.push(id)
  } else {
    parked = parked.filter((id) => !ids.has(id))
    const skipped = { ...(session.skipped || {}) }
    for (const id of ids) {
      skipped[id] = { reason, note: note || '', at: now, setsDone: setsDone(session, id) }
    }
    next.skipped = skipped
    // Queue exhausted and nothing blocks finishing: mark done like logSet does.
    if (queueIndex >= newQueue.length && !session.completedAt) next.completedAt = now
  }
  next.parkedExercises = parked
  return next
}

/** Re-queue only the remaining sets (and the superset partner if also parked). */
export function applyReturn(session, exerciseId) {
  if (!EXERCISES[exerciseId] || !session.parkedExercises.includes(exerciseId)) return session
  const template = buildSetQueue(session.workoutId, {})
  const tItem = template.find((i) => i.exerciseId === exerciseId)
  const partner = tItem?.supersetPartner
  const ids = new Set([exerciseId])
  if (partner && session.parkedExercises.includes(partner)) ids.add(partner)

  const items = template
    .filter((i) => ids.has(i.exerciseId) && i.setNumber > setsDone(session, i.exerciseId))
    .map((i) =>
      ids.size === 2
        ? { ...i }
        : {
            ...i,
            isSuperset: false,
            supersetPartner: null,
            supersetRole: null,
            restAfter: EXERCISES[i.exerciseId].restSeconds,
          }
    )

  const queue = [...session.queue, ...items]
  const next = {
    ...session,
    queue,
    parkedExercises: session.parkedExercises.filter((id) => !ids.has(id)),
  }
  if (!session.endedEarly && items.length && session.completedAt) next.completedAt = null
  return next
}

// ─── Undo / edit ─────────────────────────────────────────────

/** Remove the most recently logged set. Returns { session, removed } (removed null if none). */
export function applyUndo(session) {
  let last = null
  for (const [exerciseId, entries] of Object.entries(session.logs || {})) {
    entries.forEach((e, index) => {
      if (!last || (e.timestamp || 0) >= (last.entry.timestamp || 0)) last = { exerciseId, index, entry: e }
    })
  }
  if (!last) return { session, removed: null }

  const { exerciseId, index, entry } = last
  const entries = session.logs[exerciseId].filter((_, i) => i !== index)
  const logs = { ...session.logs, [exerciseId]: entries }
  if (!entries.length) delete logs[exerciseId]

  let { queueIndex, dropsetPhase } = session
  const matches = (item) => item && item.exerciseId === exerciseId && item.setNumber === entry.setNumber
  if (dropsetPhase && !entry.isDropset && matches(session.queue[queueIndex])) {
    dropsetPhase = false
  } else if (entry.isDropset && matches(session.queue[queueIndex - 1])) {
    queueIndex -= 1
    dropsetPhase = true
  } else if (!entry.isDropset && matches(session.queue[queueIndex - 1])) {
    queueIndex -= 1
    dropsetPhase = false
  }

  return {
    removed: entry,
    session: {
      ...session,
      logs,
      queueIndex,
      dropsetPhase,
      restingUntil: null,
      restStartedAt: null,
      restDuration: null,
      completedAt: session.endedEarly ? session.completedAt : null,
    },
  }
}

export function applyEdit(session, exerciseId, index, patch) {
  const entries = session.logs?.[exerciseId]
  if (!entries || !entries[index]) return session
  const clean = {}
  if (patch.weight !== undefined) clean.weight = parseFloat(patch.weight) || 0
  if (patch.reps !== undefined) clean.reps = parseInt(patch.reps) || 0
  if (patch.rpe !== undefined) clean.rpe = parseFloat(patch.rpe) || null
  const updated = entries.map((e, i) => (i === index ? { ...e, ...clean, editedAt: Date.now() } : e))
  return { ...session, logs: { ...session.logs, [exerciseId]: updated } }
}

// ─── Rest ────────────────────────────────────────────────────

export function applyAdjustRest(session, deltaSeconds, now = Date.now()) {
  if (!session.restingUntil || session.restingUntil <= now) return session
  const until = session.restingUntil + deltaSeconds * 1000
  if (until <= now) {
    return { ...session, restingUntil: null, restStartedAt: null, restDuration: null }
  }
  return {
    ...session,
    restingUntil: until,
    restDuration: Math.max(1, (session.restDuration || 0) + deltaSeconds),
  }
}

// ─── Sync payloads ───────────────────────────────────────────

function exerciseLabel(id) {
  const ex = EXERCISES[id]
  if (!ex) return id
  return ex.variant ? `${ex.name} (${ex.variant})` : ex.name
}

export function flattenSets(session) {
  const rows = []
  for (const [exerciseId, entries] of Object.entries(session.logs || {})) {
    for (const e of entries) {
      rows.push({
        exercise: exerciseLabel(exerciseId),
        exerciseId,
        setNumber: e.setNumber,
        weight: e.weight,
        reps: e.reps,
        rpe: e.rpe,
        isDropset: !!e.isDropset,
      })
    }
  }
  return rows
}

/** status: 'in_progress' | 'complete' | 'abandoned' */
export function buildPayload(session, status, now = Date.now()) {
  const workout = WORKOUTS.find((w) => w.id === session.workoutId)
  const end = session.completedAt || now
  return {
    id: session.id,
    date: new Date(session.startedAt).toISOString(),
    workout: workout ? `${workout.name} — Block ${workout.block}` : session.workoutId,
    duration: Math.round((end - session.startedAt) / 60000) + ' min',
    status,
    updatedAt: now,
    data: session.logs || {},
    sets: flattenSets(session),
    meta: {
      workoutId: session.workoutId,
      startedAt: session.startedAt,
      completedAt: session.completedAt || null,
      substitutions: session.substitutions || {},
      skipped: session.skipped || {},
      week: session.week ?? null,
      endedEarly: !!session.endedEarly,
    },
  }
}

// ─── Restore from sheet ──────────────────────────────────────

function workoutIdFromName(name) {
  const m = /^(.*?)\s+—\s+Block\s+(\d)/.exec(String(name || ''))
  if (!m) return null
  const w = WORKOUTS.find((x) => x.name === m[1] && String(x.block) === m[2])
  return w ? w.id : null
}

/** Convert one doGet row into a local session object (or null if not restorable). */
export function remoteToSession(row) {
  if (!row || row.id === undefined || row.id === '') return null
  if (row.status === 'abandoned' || row.status === 'in_progress') return null
  let meta = row.meta
  if (typeof meta === 'string') {
    try { meta = JSON.parse(meta) } catch (_) { meta = {} }
  }
  meta = meta || {}
  const startedAt = meta.startedAt || Date.parse(row.date) || 0
  const durMin = parseInt(row.duration) || 0
  const completedAt = meta.completedAt || Number(row.updatedAt) || startedAt + durMin * 60000
  return {
    id: String(row.id),
    workoutId: meta.workoutId || workoutIdFromName(row.workout),
    startedAt,
    completedAt,
    logs: row.data || {},
    substitutions: meta.substitutions || {},
    skipped: meta.skipped || {},
    week: meta.week ?? undefined,
    endedEarly: !!meta.endedEarly,
    parkedExercises: [],
    queue: [],
    queueIndex: 0,
    restored: true,
  }
}

/** Merge remote rows into local history by id, keeping the newer. Returns { history, added }. */
export function mergeSessions(history, remoteRows) {
  const byId = new Map(history.map((s) => [String(s.id), s]))
  let added = 0
  for (const row of remoteRows || []) {
    const r = remoteToSession(row)
    if (!r) continue
    const local = byId.get(r.id)
    if (!local) {
      byId.set(r.id, r)
      added++
    } else if ((r.completedAt || 0) > (local.completedAt || 0)) {
      byId.set(r.id, { ...local, ...r, queue: local.queue, parkedExercises: local.parkedExercises })
    }
  }
  const merged = [...byId.values()].sort((a, b) => (b.startedAt || 0) - (a.startedAt || 0))
  return { history: merged, added }
}
