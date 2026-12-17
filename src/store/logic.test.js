import { describe, it, expect } from 'vitest'
import { buildSetQueue } from '../data/workouts.js'
import {
  rotationAfter, weekDoneFor, applySkip, applyReturn, applyUndo, applyEdit,
  applyAdjustRest, buildPayload, mergeSessions,
} from './logic.js'

function mk(workoutId = 'b1_fullbody') {
  return {
    id: '1', workoutId, week: 1, startedAt: 1000, queue: buildSetQueue(workoutId, {}), queueIndex: 0,
    parkedExercises: [], skipped: {}, substitutions: {}, logs: {}, dropsetPhase: false,
    restingUntil: null, completedAt: null,
  }
}
const log = (s, id, n, t, drop = false) => ({
  ...s,
  logs: { ...s.logs, [id]: [...(s.logs[id] || []), { setNumber: n, weight: 50, reps: 8, rpe: null, isDropset: drop, timestamp: t }] },
})

describe('rotation / week', () => {
  it('follows the completed type', () => {
    expect(rotationAfter('b1_fullbody')).toBe(1)
    expect(rotationAfter('b2_lower')).toBe(0)
    expect(rotationAfter('b3_upper')).toBe(2)
  })
  it('detects a done week', () => {
    const h = ['b1_lower', 'b1_fullbody', 'b1_upper'].map((w, i) => ({ workoutId: w, week: 2, completedAt: 100 + i }))
    expect(weekDoneFor(h, 2, 0)).toBe(true)
    expect(weekDoneFor(h.slice(0, 2), 2, 0)).toBe(false)
    expect(weekDoneFor(h, 3, 0)).toBe(false)
    expect(weekDoneFor(h, 2, 200)).toBe(false)
  })
})

describe('skip / return', () => {
  it('later parks, today records and does not park', () => {
    const s = mk()
    const later = applySkip(s, 'later')
    expect(later.parkedExercises).toContain(s.queue[0].exerciseId)
    const pain = applySkip(s, 'pain', 'knee', 5)
    expect(pain.parkedExercises).toEqual([])
    expect(pain.skipped[s.queue[0].exerciseId]).toMatchObject({ reason: 'pain', note: 'knee', at: 5, setsDone: 0 })
    expect(pain.queue.some((i) => i.exerciseId === s.queue[0].exerciseId)).toBe(false)
  })
  it('returns only remaining sets', () => {
    let s = mk()
    const id = s.queue[0].exerciseId
    s = log(s, id, 1, 1)
    s = { ...s, queueIndex: 1 }
    s = applySkip(s, 'later')
    const before = s.queue.length
    s = applyReturn(s, id)
    const added = s.queue.slice(before).filter((i) => i.exerciseId === id)
    expect(added.every((i) => i.setNumber >= 2)).toBe(true)
    expect(s.parkedExercises).not.toContain(id)
  })
  it('returns superset partners together', () => {
    let s = mk('b1_upper')
    const idx = s.queue.findIndex((i) => i.isSuperset)
    s = { ...s, queueIndex: idx }
    const item = s.queue[idx]
    s = applySkip(s, 'later')
    expect(s.parkedExercises).toContain(item.supersetPartner)
    s = applyReturn(s, item.exerciseId)
    expect(s.parkedExercises).toEqual([])
    expect(s.queue.slice(-2).map((i) => i.exerciseId)).toContain(item.supersetPartner)
  })
})

describe('undo / edit / rest', () => {
  it('undo steps back one set', () => {
    let s = mk()
    const id = s.queue[0].exerciseId
    s = { ...log(s, id, 1, 10), queueIndex: 1, restingUntil: 99 }
    const { session, removed } = applyUndo(s)
    expect(removed.setNumber).toBe(1)
    expect(session.queueIndex).toBe(0)
    expect(session.logs[id]).toBeUndefined()
    expect(session.restingUntil).toBe(null)
  })
  it('undo of a drop-set entry re-enters drop phase', () => {
    let s = mk()
    const id = s.queue[0].exerciseId
    s = log(log(s, id, 1, 10), id, 1, 11, true)
    s = { ...s, queueIndex: 1 }
    const { session } = applyUndo(s)
    expect(session.queueIndex).toBe(0)
    expect(session.dropsetPhase).toBe(true)
  })
  it('edits a set', () => {
    let s = log(mk(), 'x', 1, 1)
    s = applyEdit(s, 'x', 0, { weight: '80', reps: '6' })
    expect(s.logs.x[0]).toMatchObject({ weight: 80, reps: 6 })
  })
  it('adjusts rest', () => {
    const s = { ...mk(), restingUntil: 100000 + 60000, restDuration: 60 }
    const a = applyAdjustRest(s, 30, 100000)
    expect(a.restingUntil).toBe(190000)
    expect(a.restDuration).toBe(90)
    expect(applyAdjustRest(s, -90, 100000).restingUntil).toBe(null)
  })
})

describe('payload / merge', () => {
  it('builds a payload with sets and meta', () => {
    const p = buildPayload(log(mk(), 'hack-squat-heavy', 1, 1), 'in_progress', 5000)
    expect(p.status).toBe('in_progress')
    expect(p.sets).toHaveLength(1)
    expect(p.meta.workoutId).toBe('b1_fullbody')
  })
  it('merges by id keeping newer', () => {
    const local = [{ id: '1', startedAt: 1, completedAt: 100, logs: { a: [] } }]
    const rows = [
      { id: 1, status: 'complete', date: new Date(1).toISOString(), updatedAt: 50, data: {}, meta: { startedAt: 1, completedAt: 50, workoutId: 'b1_upper' } },
      { id: 2, status: 'complete', date: new Date(2).toISOString(), data: { b: [] }, meta: { startedAt: 2, completedAt: 90, workoutId: 'b1_lower' } },
      { id: 3, status: 'abandoned', date: new Date(3).toISOString(), data: {} },
    ]
    const { history, added } = mergeSessions(local, rows)
    expect(added).toBe(1)
    expect(history.map((s) => s.id).sort()).toEqual(['1', '2'])
    expect(history.find((s) => s.id === '1').completedAt).toBe(100)
  })
})
