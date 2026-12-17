import { describe, it, expect } from 'vitest'
import { exerciseKey, getLastPerformance, getExerciseHistory, parseRepRange, roundToIncrement, prefillFor, getTarget, targetForSet, warmupRamp, compareToLast } from './performance.js'

const EX = {
  'press-b1': { id: 'press-b1', name: 'Incline DB Press', variant: null, subs: ['Machine Press', { name: 'Push-up' }] },
  'press-b2': { id: 'press-b2', name: 'Incline DB Press', variant: null, subs: ['Machine Press'] },
  'curl': { id: 'curl', name: 'BB Curl', variant: 'Heavy', subs: [] },
}
const set = (setNumber, weight, reps, isDropset = false) => ({ setNumber, weight, reps, isDropset })
const history = [
  { id: 's3', completedAt: 3000, logs: { 'press-b2': [set(1, 30, 8), set(2, 30, 7)] }, substitutions: {} },
  { id: 's2', completedAt: 2000, logs: { 'press-b1': [set(2, 27.5, 9), set(1, 27.5, 10)], curl: [set(1, 20, 6), set(1, 10, 12, true)] }, substitutions: {} },
  { id: 's1', completedAt: 1000, logs: { 'press-b1': [set(1, 25, 10)] }, substitutions: { 'press-b1': 0 } },
]

describe('exerciseKey', () => {
  it('normalises name and variant', () => {
    expect(exerciseKey(EX.curl)).toBe('bb curl|heavy')
    expect(exerciseKey(EX['press-b1'])).toBe('incline db press|')
  })
  it('is shared across blocks', () => {
    expect(exerciseKey(EX['press-b1'])).toBe(exerciseKey(EX['press-b2']))
  })
  it('uses sub name for string or object subs', () => {
    expect(exerciseKey(EX['press-b1'], 0)).toBe('machine press')
    expect(exerciseKey(EX['press-b1'], 1)).toBe('push-up')
  })
  it('falls back to the original when sub is missing', () => {
    expect(exerciseKey(EX['press-b1'], 5)).toBe('incline db press|')
  })
})

describe('getLastPerformance', () => {
  it('returns the newest session across blocks, sorted by set', () => {
    const p = getLastPerformance(history, exerciseKey(EX['press-b1']), EX)
    expect(p.sessionId).toBe('s3')
    expect(p.working.map((s) => s.reps)).toEqual([8, 7])
  })
  it('separates drop sets', () => {
    const p = getLastPerformance(history, 'bb curl|heavy', EX)
    expect(p.working).toHaveLength(1)
    expect(p.drops[0].weight).toBe(10)
  })
  it('keeps substituted history separate', () => {
    const p = getLastPerformance(history, 'machine press', EX)
    expect(p.sessionId).toBe('s1')
  })
  it('returns null when nothing matches', () => {
    expect(getLastPerformance(history, 'nope|', EX)).toBeNull()
    expect(getLastPerformance([], 'bb curl|heavy', EX)).toBeNull()
  })
})

describe('getExerciseHistory', () => {
  it('is oldest first with top working set', () => {
    const h = getExerciseHistory(history, 'incline db press|', EX)
    expect(h.map((e) => e.sessionId)).toEqual(['s2', 's3'])
    expect(h[0]).toMatchObject({ topWeight: 27.5, topReps: 10 })
  })
  it('ignores drop sets for the top set', () => {
    expect(getExerciseHistory(history, 'bb curl|heavy', EX)[0].topWeight).toBe(20)
  })
})

describe('parseRepRange', () => {
  it('parses ranges and singles', () => {
    expect(parseRepRange('8-10')).toEqual({ min: 8, max: 10 })
    expect(parseRepRange('12')).toEqual({ min: 12, max: 12 })
    expect(parseRepRange('10–12')).toEqual({ min: 10, max: 12 })
    expect(parseRepRange(6)).toEqual({ min: 6, max: 6 })
  })
  it('returns null for non-numeric', () => {
    expect(parseRepRange('AMRAP')).toBeNull()
    expect(parseRepRange(null)).toBeNull()
  })
})

describe('roundToIncrement', () => {
  it('rounds to 2.5 by default', () => {
    expect(roundToIncrement(31)).toBe(30)
  })
})
describe('roundToIncrement extra', () => {
  it('supports custom increments', () => {
    expect(roundToIncrement(31.3)).toBe(32.5)
    expect(roundToIncrement(33, 5)).toBe(35)
  })
})

describe('prefillFor', () => {
  const last = {
    working: [set(1, 30, 9), set(2, 30, 8), set(3, 27.5, 7)],
    drops: [set(3, 15, 12, true)],
  }
  const ex = { dropReps: '8-10' }
  it('uses the same set number from last time', () => {
    expect(prefillFor({ ex, last, setNumber: 2 })).toEqual({ weight: 30, reps: 8 })
  })
  it('falls back to the last working set when there are more sets today', () => {
    expect(prefillFor({ ex, last, setNumber: 4 })).toEqual({ weight: 27.5, reps: 7 })
  })
  it('falls back to the stored weight with no history', () => {
    expect(prefillFor({ ex, last: null, setNumber: 1, fallbackWeight: 20 })).toEqual({ weight: 20, reps: '' })
    expect(prefillFor({ ex, last: null, setNumber: 1 })).toEqual({ weight: '', reps: '' })
  })
  it('uses last time drop weight', () => {
    expect(prefillFor({ ex, last, setNumber: 3, isDrop: true, workingWeight: 40 })).toEqual({ weight: 15, reps: 12 })
  })
  it('halves the working weight for a drop with no history, rounded to 2.5', () => {
    expect(prefillFor({ ex, last: null, setNumber: 1, isDrop: true, workingWeight: 32.5 })).toEqual({ weight: 17.5, reps: 8 })
  })
})

describe('getTarget (double progression)', () => {
  const ex = { reps: '4-6', rpe: '8-9' }
  const w = (...sets) => ({ working: sets, drops: [] })
  const s = (setNumber, weight, reps, rpe) => ({ setNumber, weight, reps, rpe })

  it('returns null with no history', () => {
    expect(getTarget({ ex, last: null })).toBeNull()
    expect(getTarget({ ex, last: w() })).toBeNull()
  })
  it('adds the increment and resets reps when every set hit the top', () => {
    const t = getTarget({ ex, last: w(s(1, 80, 6, 8), s(2, 80, 6, 9)), increment: 2.5 })
    expect(t.progressed).toBe(true)
    expect(t.weight).toBe(82.5)
    expect(t.sets).toEqual([{ weight: 82.5, reps: 4 }, { weight: 82.5, reps: 4 }])
    expect(t.reason).toMatch(/Up 2.5 kg/)
  })
  it('keeps the weight and adds a rep on sets that fell short', () => {
    const t = getTarget({ ex, last: w(s(1, 80, 6), s(2, 80, 5)) })
    expect(t.progressed).toBe(false)
    expect(t.weight).toBe(80)
    expect(t.sets).toEqual([{ weight: 80, reps: 6 }, { weight: 80, reps: 6 }])
  })
  it('does not progress when RPE was above target', () => {
    const t = getTarget({ ex, last: w(s(1, 80, 6, 10)) })
    expect(t.progressed).toBe(false)
  })
  it('never progresses a bodyweight set by weight', () => {
    const t = getTarget({ ex: { reps: '10-12', rpe: '8-9' }, last: w(s(1, 0, 12)) })
    expect(t.progressed).toBe(false)
    expect(t.weight).toBe(0)
  })
  it('respects a custom increment', () => {
    const t = getTarget({ ex: { reps: '8-10', rpe: '9' }, last: w(s(1, 30, 10)), increment: 2 })
    expect(t.weight).toBe(32)
  })
  it('targetForSet falls back to the last set', () => {
    const t = getTarget({ ex, last: w(s(1, 80, 6), s(2, 77.5, 4)) })
    expect(targetForSet(t, 2)).toEqual({ weight: 77.5, reps: 5 })
    expect(targetForSet(t, 5)).toEqual({ weight: 77.5, reps: 5 })
    expect(targetForSet(null, 1)).toBeNull()
  })
})

describe('warmupRamp', () => {
  it('one set is half the weight', () => {
    expect(warmupRamp('1', 80)).toEqual([{ weight: 40, reps: 8 }])
  })
  it('two sets, and "2-3", use 50% and 75%', () => {
    expect(warmupRamp('2', 80)).toEqual([{ weight: 40, reps: 8 }, { weight: 60, reps: 4 }])
    expect(warmupRamp('2-3', 80)).toEqual(warmupRamp('2', 80))
  })
  it('three sets use 40, 60, 80%, rounded to the increment', () => {
    expect(warmupRamp('3', 82.5, 2.5)).toEqual([
      { weight: 32.5, reps: 8 }, { weight: 50, reps: 5 }, { weight: 65, reps: 3 },
    ])
  })
  it('returns nothing without sets or a weight', () => {
    expect(warmupRamp('0', 80)).toEqual([])
    expect(warmupRamp('2', 0)).toEqual([])
    expect(warmupRamp('2', null)).toEqual([])
  })
})

describe('compareToLast', () => {
  const lastW = [set(1, 30, 9), set(2, 30, 8)]
  it('is null without both sides', () => {
    expect(compareToLast([], lastW)).toBeNull()
    expect(compareToLast([set(1, 30, 9)], [])).toBeNull()
  })
  it('counts heavier or more reps as a beat', () => {
    expect(compareToLast([set(1, 30, 10), set(2, 32.5, 6)], lastW)).toEqual({ trend: 'up', beats: 2, below: 0 })
  })
  it('equal sets are the same', () => {
    expect(compareToLast([set(1, 30, 9), set(2, 30, 8)], lastW).trend).toBe('same')
  })
  it('lighter or fewer reps is down; drop sets are ignored', () => {
    expect(compareToLast([set(1, 30, 8), set(2, 30, 7), set(2, 10, 20, true)], lastW)).toEqual({ trend: 'down', beats: 0, below: 2 })
  })
})
