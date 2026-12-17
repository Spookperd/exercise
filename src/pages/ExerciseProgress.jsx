import React, { useMemo } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES } from '../data/workouts.js'
import { exerciseKey, getExerciseHistory } from '../data/performance.js'
import ProgressChart from '../components/ProgressChart.jsx'

function safeDecode(s) {
  try { return decodeURIComponent(s || '') } catch { return s || '' }
}

/** Resolve display name and muscle for a key by scanning EXERCISES and sub names. */
export function resolveExercise(key) {
  for (const ex of Object.values(EXERCISES)) {
    if (exerciseKey(ex) === key) {
      return { name: ex.variant ? `${ex.name} (${ex.variant.toLowerCase()})` : ex.name, muscle: ex.muscle }
    }
    for (let i = 0; i < (ex.subs || []).length; i++) {
      if (exerciseKey(ex, i) === key) {
        const sub = ex.subs[i]
        return { name: typeof sub === 'string' ? sub : sub.name, muscle: ex.muscle }
      }
    }
  }
  return { name: key.split('|')[0], muscle: null }
}

const fmtDate = (t) =>
  t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''
const fmtW = (n) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)))

export default function ExerciseProgress() {
  const navigate = useNavigate()
  const { key: raw } = useParams()
  const key = safeDecode(raw)
  const history = useStore((s) => s.history)
  const info = useMemo(() => resolveExercise(key), [key])
  const sessions = useMemo(() => getExerciseHistory(history, key), [history, key])

  const last = sessions[sessions.length - 1]
  const first = sessions[0]
  const best = sessions.reduce(
    (b, s) => (!b || s.topWeight > b.topWeight || (s.topWeight === b.topWeight && s.topReps > b.topReps) ? s : b),
    null
  )
  const row = (label, s, text) => (
    <div className="progress-row">
      <span className="progress-row-label">{label}</span>
      <span className="progress-row-value">{text}</span>
      <span className="progress-row-date">{fmtDate(s.date)}</span>
    </div>
  )

  return (
    <div className="page">
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate(-1)} aria-label="Back">
          <ChevronLeft size={22} strokeWidth={1.75} />
          <span>Back</span>
        </button>
        <div className="nav-spacer" />
      </div>
      <div className="page-content">
        <h1 className="progress-title">{info.name}</h1>
        {info.muscle && <div className="progress-muscle">{info.muscle}</div>}

        {sessions.length === 0 && (
          <p className="progress-empty">No sessions logged yet. Log this exercise twice to see a trend.</p>
        )}
        {sessions.length === 1 && (
          <p className="progress-empty">Log this exercise twice to see a trend.</p>
        )}
        {sessions.length > 0 && (
          <>
            <ProgressChart sessions={sessions} />
            <div className="progress-rows">
              {sessions.length > 1 && row('Best', best, `${fmtW(best.topWeight)} kg x ${best.topReps}`)}
              {row('Last', last, last.sets.map((x) => `${fmtW(x.weight)} kg x ${x.reps}`).join(', '))}
              {sessions.length > 1 && row('Started', first, `${fmtW(first.topWeight)} kg x ${first.topReps}`)}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
