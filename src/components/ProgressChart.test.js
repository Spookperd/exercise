import { describe, it, expect } from 'vitest'
import { shapeChartPoints, sessionLabel } from './ProgressChart.jsx'

const s = (w) => ({ topWeight: w, sets: [{ weight: w, reps: 8 }] })

describe('shapeChartPoints', () => {
  it('handles empty', () => expect(shapeChartPoints([]).points).toEqual([]))
  it('centres a single session', () => {
    const { points } = shapeChartPoints([s(30)])
    expect(points).toHaveLength(1)
    expect(points[0].x).toBe(160)
  })
  it('puts heavier sessions higher and spans the width', () => {
    const { points, min, max } = shapeChartPoints([s(20), s(30), s(25)])
    expect([min, max]).toEqual([20, 30])
    expect(points[1].y).toBeLessThan(points[0].y)
    expect(points[0].x).toBeLessThan(points[2].x)
  })
  it('limits x labels for 25 sessions and keeps the last', () => {
    const { labelIdx } = shapeChartPoints(Array.from({ length: 25 }, (_, i) => s(20 + i)))
    expect(labelIdx.length).toBeLessThanOrEqual(9)
    expect(labelIdx[labelIdx.length - 1]).toBe(24)
  })
})
describe('sessionLabel', () => {
  it('lists sets', () =>
    expect(sessionLabel({ sets: [{ weight: 30, reps: 8 }, { weight: 27.5, reps: 9 }] })).toBe('30 x 8, 27.5 x 9'))
})
