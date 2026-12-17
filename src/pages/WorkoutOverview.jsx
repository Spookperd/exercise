import React, { useState } from 'react'
import { ChevronLeft, ChevronRight, LineChart, PlayCircle } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { getWorkoutForWeek, EXERCISES, WORKOUTS, getExerciseInfo } from '../data/workouts.js'
import { exerciseKey, getLastPerformance } from '../data/performance.js'

function getBlockForWeek(week) {
  if (week <= 4) return 1
  if (week <= 8) return 2
  return 3
}

export default function WorkoutOverview() {
  const navigate = useNavigate()
  const currentWeek = useStore((s) => s.currentWeek)
  const workoutRotation = useStore((s) => s.workoutRotation)
  const session = useStore((s) => s.session)
  const startWorkout = useStore((s) => s.startWorkout)
  const history = useStore((s) => s.history)

  const suggestedWorkout = getWorkoutForWeek(currentWeek, workoutRotation)
  const [selectedId, setSelectedId] = useState(suggestedWorkout?.id)
  const [expandedIds, setExpandedIds] = useState(new Set())

  const block = getBlockForWeek(currentWeek)
  const blockWorkouts = WORKOUTS.filter((w) => w.block === block)
  const workout = WORKOUTS.find((w) => w.id === selectedId) || suggestedWorkout

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleBegin = () => {
    if (!session) startWorkout(workout.id)
    navigate('/workout')
  }

  const exercises = (workout?.exercises || []).map((id) => EXERCISES[id]).filter(Boolean)

  const totalMin = Math.round(
    exercises.reduce((sum, e) => sum + (Number(e.workingSets) || 0) * ((Number(e.restSeconds) || 0) + 45), 0) / 60 / 5
  ) * 5

  // Group rows: supersets become one group of two
  const seen = new Set()
  const groups = []
  for (const ex of exercises) {
    if (seen.has(ex.id)) continue
    seen.add(ex.id)
    const partner = ex.supersetGroup
      ? exercises.find((e) => e.id !== ex.id && !seen.has(e.id) && e.supersetGroup === ex.supersetGroup)
      : null
    if (partner) seen.add(partner.id)
    groups.push(partner ? [ex, partner] : [ex])
  }

  const renderRow = (ex) => {
    const isExpanded = expandedIds.has(ex.id)
    const key = exerciseKey(ex)
    const last = getLastPerformance(history, key)
    const top = last?.working?.length
      ? last.working.reduce((b, s) => (s.weight > b.weight || (s.weight === b.weight && s.reps > b.reps) ? s : b))
      : null
    const info = getExerciseInfo(ex)
    const setsLabel = ex.workingSets === 1 ? '1 set' : `${ex.workingSets} sets`
    return (
      <div className="ov-row" key={ex.id}>
        <div className="ov-row-main">
          <button
            className="ov-row-toggle"
            onClick={() => toggleExpand(ex.id)}
            aria-expanded={isExpanded}
          >
            <span className="ov-row-info">
              <span className="ov-row-name">
                {ex.name}
                {ex.variant && <span className="ov-row-variant"> ({ex.variant})</span>}
              </span>
              {info.what && <span className="ov-row-what">{info.what}</span>}
              <span className="ov-row-detail">
                {setsLabel} × {ex.reps} reps · RPE {ex.rpe} · {ex.muscle}
              </span>
            </span>
            <span className="ov-row-last">
              {top ? (
                <>
                  <span className="ov-row-last-num">{top.weight} × {top.reps}</span>
                  <span className="ov-row-last-label">last time</span>
                </>
              ) : null}
            </span>
            <span className={`overview-expand-icon ${isExpanded ? 'expanded' : ''}`}>
              <ChevronRight size={20} strokeWidth={1.75} />
            </span>
          </button>
          <button
            className="ov-row-chart"
            aria-label={`${ex.name} progress`}
            onClick={() => navigate('/exercise/' + encodeURIComponent(key))}
          >
            <LineChart size={22} strokeWidth={1.75} />
          </button>
        </div>
        {isExpanded && (
          <div className="ov-row-more">
            {info.cues.length > 0 && (
              <ul className="ov-row-cues">
                {info.cues.map((c, i) => <li key={i}>{c}</li>)}
              </ul>
            )}
            {info.video && (
              <a className="ov-row-link" href={info.video} target="_blank" rel="noopener noreferrer">
                <PlayCircle size={20} strokeWidth={1.75} /> Watch form
              </a>
            )}
            {ex.isDropset && (
              <p>Drop set: reduce weight by about half after the main set.</p>
            )}
            {ex.warmupSets !== '0' && <p className="ov-muted">Warm-up sets: {ex.warmupSets}</p>}
            {ex.notes && <p>{ex.notes}</p>}
            {ex.subs?.length > 0 && (
              <p className="ov-muted">Subs: {ex.subs.map((x) => (typeof x === 'string' ? x : x.name)).join(', ')}</p>
            )}
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="page overview-page">
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate('/')}>
          <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
          <span>Home</span>
        </button>
        <div className="nav-spacer" />
      </div>

      <div className="page-content">
        <h1 className="ov-title">{workout?.name}</h1>
        <div className="ov-subtitle">
          Block {workout?.block} · {exercises.length} exercises · about {totalMin} min
        </div>

        <div className="workout-selector">
          {blockWorkouts.map((w) => {
            const isSuggested = w.id === suggestedWorkout?.id
            const isSelected = w.id === selectedId
            return (
              <button
                key={w.id}
                className={`workout-selector-btn${isSelected ? ' selected' : ''}`}
                onClick={() => { setSelectedId(w.id); setExpandedIds(new Set()) }}
                disabled={!!session && w.id !== session.workoutId}
              >
                {w.name}
                {isSuggested && <span className="workout-selector-suggested">suggested</span>}
              </button>
            )
          })}
        </div>

        <div className="ov-list">
          {groups.map((g) =>
            g.length === 2 ? (
              <div className="ov-superset" key={g[0].id}>
                <div className="ov-superset-label">Superset: back to back</div>
                {g.map(renderRow)}
              </div>
            ) : (
              renderRow(g[0])
            )
          )}
        </div>
      </div>

      <div className="page-footer">
        <button className="btn btn-primary btn-full" onClick={handleBegin}>
          {session ? 'Resume workout' : 'Start workout'}
        </button>
      </div>
    </div>
  )
}
