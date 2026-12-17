import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { History as HistoryIcon, Settings as SettingsIcon } from 'lucide-react'
import useStore from '../store/useStore.js'
import { getWorkoutForWeek, EXERCISES } from '../data/workouts.js'

const ROTATION_NAMES = ['Full Body', 'Upper', 'Lower']

// Module-level: true only until Home has mounted once, so we auto-resume on
// a cold start but not when navigating back from a workout. A cold start that
// lands on another route (reload on #/workout, then tap Home) must not bounce.
let coldStart = typeof window === 'undefined' || ['', '#', '#/'].includes(window.location.hash)

function getBlockForWeek(week) {
  if (week <= 4) return 1
  if (week <= 8) return 2
  return 3
}

export default function Home() {
  const navigate = useNavigate()
  const currentWeek = useStore((s) => s.currentWeek)
  const workoutRotation = useStore((s) => s.workoutRotation)
  const session = useStore((s) => s.session)
  const weekDone = useStore((s) => s.weekDone)
  const advanceWeek = useStore((s) => s.advanceWeek)

  useEffect(() => {
    const wasCold = coldStart
    coldStart = false
    if (wasCold && session) navigate('/workout', { replace: true })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const workout = getWorkoutForWeek(currentWeek, workoutRotation)
  const block = getBlockForWeek(currentWeek)
  const name = ROTATION_NAMES[workoutRotation] || workout?.name || 'Workout'
  const exercises = (workout?.exercises || []).map((id) => EXERCISES[id]).filter(Boolean)

  const total = session?.queue?.length || 0
  const done = session?.queueIndex || 0

  return (
    <div className="page">
      <div className="home-header home-d-header">
        <div className="home-title">
          Poosh<span>.</span>
        </div>
        <div className="home-d-actions">
          <button className="btn-icon" aria-label="History" onClick={() => navigate('/history')}>
            <HistoryIcon size={22} strokeWidth={1.75} />
          </button>
          <button className="btn-icon" aria-label="Settings" onClick={() => navigate('/settings')}>
            <SettingsIcon size={22} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="page-content">
        {session && (
          <button className="resume-banner" onClick={() => navigate('/workout')}>
            <span>
              <span className="resume-banner-title">Workout in progress</span>
              <span className="resume-banner-meta">
                {name}{total ? `, set ${Math.min(done + 1, total)} of ${total}` : ''}
              </span>
            </span>
            <span className="resume-banner-action">Resume</span>
          </button>
        )}

        {weekDone && !session && currentWeek < 12 && (
          <button className="resume-banner" onClick={advanceWeek}>
            <span>
              <span className="resume-banner-title">Week {currentWeek} done</span>
              <span className="resume-banner-meta">All three workouts logged</span>
            </span>
            <span className="resume-banner-action">Start week {currentWeek + 1}</span>
          </button>
        )}

        <div className="home-d-card">
          <div className="home-d-name">{workout?.name || name}</div>
          <div className="home-d-meta">
            Week {currentWeek} of 12 · Block {block}
          </div>
          <div className="home-d-list">
            {exercises.map((ex) => (
              <div key={ex.id} className="home-d-item">
                {ex.name}
                {ex.variant ? ` (${ex.variant})` : ''}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="page-footer">
        <button className="btn btn-primary btn-full" onClick={() => navigate('/overview')}>
          {session ? 'Preview workout' : 'Start workout'}
        </button>
      </div>
    </div>
  )
}
