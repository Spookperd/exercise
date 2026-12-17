import { describe, it, expect } from 'vitest'
import { EXERCISES, SUB_INFO, getExerciseInfo, videoUrlFor } from './workouts.js'

describe('exercise content', () => {
  it('every exercise has what, cues, video, increment', () => {
    for (const ex of Object.values(EXERCISES)) {
      expect(ex.what.length).toBeGreaterThan(0)
      expect(ex.what.length).toBeLessThanOrEqual(90)
      expect(ex.cues.length).toBeGreaterThanOrEqual(2)
      expect(ex.cues.length).toBeLessThanOrEqual(4)
      ex.cues.forEach((c) => expect(c.length).toBeLessThanOrEqual(45))
      expect(ex.video === null || /^https:\/\//.test(ex.video)).toBe(true)
      expect([2, 2.5]).toContain(ex.increment)
      expect(Array.isArray(ex.subs) && ex.subs.every((s) => typeof s === 'string')).toBe(true)
    }
  })
  it('SUB_INFO covers every substitution', () => {
    for (const ex of Object.values(EXERCISES)) {
      for (const s of ex.subs) {
        const i = SUB_INFO[s]
        expect(i, s).toBeTruthy()
        expect(i.what.length).toBeLessThanOrEqual(90)
        expect(i.cues.length).toBeGreaterThanOrEqual(2)
        i.cues.forEach((c) => expect(c.length).toBeLessThanOrEqual(45))
      }
    }
  })
  it('videoUrlFor falls back to a search', () => {
    expect(videoUrlFor('X', 'https://a.b/c')).toBe('https://a.b/c')
    expect(videoUrlFor('Leg Press', null)).toBe(
      'https://www.youtube.com/results?search_query=' + encodeURIComponent('Jeff Nippard Leg Press technique'),
    )
  })
  it('getExerciseInfo returns main or sub info', () => {
    const ex = EXERCISES['hack-squat-heavy']
    const main = getExerciseInfo(ex)
    expect(main.name).toBe('Hack Squat')
    expect(main.notes).toBe(ex.notes)
    const sub = getExerciseInfo(ex, 1)
    expect(sub.name).toBe('Leg Press')
    expect(sub.what).toBe(SUB_INFO['Leg Press'].what)
    expect(sub.video).toContain('youtube.com/results')
  })
})
