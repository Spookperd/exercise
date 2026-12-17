import React, { useState } from 'react'

const W = 320
const H = 180
const PAD = { l: 8, r: 8, t: 34, b: 26 }

const fmt = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)))

/** Pure: map sessions to chart geometry. Returns { points, min, max, labelIdx }. */
export function shapeChartPoints(sessions, width = W, height = H, pad = PAD) {
  if (!sessions?.length) return { points: [], min: 0, max: 0, labelIdx: [] }
  const weights = sessions.map((s) => s.topWeight)
  const min = Math.min(...weights)
  const max = Math.max(...weights)
  const span = max - min || 1
  const iw = width - pad.l - pad.r
  const ih = height - pad.t - pad.b
  const n = sessions.length
  const points = sessions.map((s, i) => ({
    x: pad.l + (n === 1 ? iw / 2 : (i / (n - 1)) * iw),
    y: max === min ? pad.t + ih / 2 : pad.t + ih - ((s.topWeight - min) / span) * ih,
    session: s,
    n: i + 1,
  }))
  // At most ~7 x labels, always including first and last
  const step = Math.max(1, Math.ceil(n / 7))
  const labelIdx = []
  for (let i = 0; i < n; i += step) labelIdx.push(i)
  if (labelIdx[labelIdx.length - 1] !== n - 1) {
    if (n - 1 - labelIdx[labelIdx.length - 1] < step / 2 + 0.5) labelIdx.pop()
    labelIdx.push(n - 1)
  }
  return { points, min, max, labelIdx }
}

export function sessionLabel(s) {
  return s.sets.map((x) => `${fmt(x.weight)} x ${x.reps}`).join(', ')
}

export default function ProgressChart({ sessions }) {
  const [active, setActive] = useState(null)
  const { points, min, max, labelIdx } = shapeChartPoints(sessions)
  if (!points.length) return null
  const line = points.map((p) => `${p.x},${p.y}`).join(' ')
  const base = H - PAD.b
  const area = `${points[0].x},${base} ${line} ${points[points.length - 1].x},${base}`
  const a = active !== null ? points[active] : null
  const lbl = a ? sessionLabel(a.session) : ''
  const lblW = Math.min(W - 8, lbl.length * 6.6 + 16)
  const lblX = a ? Math.max(4, Math.min(W - lblW - 4, a.x - lblW / 2)) : 0

  return (
    <svg
      className="progress-chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Top set weight over ${points.length} sessions, from ${fmt(min)} to ${fmt(max)} kilograms`}
    >
      <polygon className="progress-chart-area" points={area} />
      {points.length > 1 && <polyline className="progress-chart-line" points={line} />}
      <text className="progress-chart-label" x={PAD.l} y={PAD.t - 8}>{fmt(max)} kg</text>
      {min !== max && (
        <text className="progress-chart-label" x={PAD.l} y={base - 6}>{fmt(min)} kg</text>
      )}
      {labelIdx.map((i) => (
        <text key={i} className="progress-chart-label" x={points[i].x} y={H - 8} textAnchor="middle">
          {points[i].n}
        </text>
      ))}
      {points.map((p, i) => (
        <g
          key={p.session.sessionId ?? i}
          tabIndex={0}
          role="button"
          aria-label={`Session ${p.n}: ${sessionLabel(p.session)}`}
          onClick={() => setActive(active === i ? null : i)}
          onFocus={() => setActive(i)}
          onKeyDown={(e) => e.key === 'Enter' && setActive(active === i ? null : i)}
        >
          <circle cx={p.x} cy={p.y} r={14} fill="transparent" />
          <circle className="progress-chart-dot" cx={p.x} cy={p.y} r={active === i ? 5 : points.length > 20 ? 2.5 : 4} />
        </g>
      ))}
      {a && (
        <g className="progress-chart-tip" pointerEvents="none">
          <rect x={lblX} y={Math.max(2, a.y - 30)} width={lblW} height={22} rx={11} />
          <text x={lblX + lblW / 2} y={Math.max(2, a.y - 30) + 15} textAnchor="middle">{lbl}</text>
        </g>
      )}
    </svg>
  )
}
