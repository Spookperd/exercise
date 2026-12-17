import React, { useState, useMemo } from 'react'
import { ChevronLeft, ChevronDown, ChevronRight, ArrowDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES, WORKOUTS } from '../data/workouts.js'
import { exerciseKey } from '../data/performance.js'

/** One row per movement (via exerciseKey) found in history, most recently done first. */
function listExercises(history) {
  const map = new Map()
  for (const session of history) {
    const t = session.completedAt || session.startedAt || 0
    for (const [exId, sets] of Object.entries(session.logs || {})) {
      const ex = EXERCISES[exId]
      if (!ex || !sets?.length) continue
      const sub = session.substitutions?.[exId]
      const key = exerciseKey(ex, sub)
      const name = sub !== undefined && ex.subs?.[sub]
        ? (typeof ex.subs[sub] === 'string' ? ex.subs[sub] : ex.subs[sub].name)
        : `${ex.name}${ex.variant ? ` (${ex.variant})` : ''}`
      const row = map.get(key) || { key, name, sessions: new Set(), last: 0, muscle: ex.muscle }
      row.sessions.add(session.id)
      row.last = Math.max(row.last, t)
      map.set(key, row)
    }
  }
  return [...map.values()].sort((a, b) => b.last - a.last)
}

function formatDate(ts) {
  const d = new Date(ts)
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

function formatTime(ts) {
  const d = new Date(ts)
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function formatDuration(ms) {
  if (!ms || ms < 0) return '—'
  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes}m ${seconds}s`
}

export default function History() {
  const navigate = useNavigate()
  const history = useStore((s) => s.history)
  const deleteSession = useStore((s) => s.deleteSession)
  const [tab, setTab] = useState('workouts')
  const exercises = useMemo(() => listExercises(history), [history])
  const [expandedIds, setExpandedIds] = useState(new Set())
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="page">
      {/* Nav */}
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate('/')}>
          <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
          Home
        </button>
        <div className="nav-title">History</div>
        <div className="nav-spacer" />
      </div>

      <div className="page-content">
        {history.length === 0 ? (
          <div className="empty-state" style={{ marginTop: 48 }}>
            <div className="empty-body">
              No workouts yet. Your finished workouts show up here.
            </div>
          </div>
        ) : (
          <>
            <div className="segmented" role="tablist" aria-label="History view" style={{ marginBottom: 16 }}>
              {[['workouts', 'Workouts'], ['exercises', 'Exercises']].map(([value, label]) => (
                <button
                  key={value}
                  role="tab"
                  aria-selected={tab === value}
                  className={`segmented-btn${tab === value ? ' selected' : ''}`}
                  onClick={() => setTab(value)}
                >
                  {label}
                </button>
              ))}
            </div>

            {tab === 'exercises' && (
              <div className="settings-section">
                {exercises.map((e) => (
                  <button
                    key={e.key}
                    className="settings-row settings-d-btn"
                    onClick={() => navigate('/exercise/' + encodeURIComponent(e.key))}
                  >
                    <span className="settings-step-name">
                      {e.name}
                      <span className="exlist-meta">{e.sessions.size} session{e.sessions.size !== 1 ? 's' : ''} · last {formatDate(e.last)}</span>
                    </span>
                    <ChevronRight size={20} strokeWidth={1.75} className="history-d-chevron" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}

            {tab === 'workouts' && <>
            <div style={{ fontSize: 13, color: 'var(--text3)', marginBottom: 16 }}>
              {history.length} workout{history.length !== 1 ? 's' : ''} completed
            </div>

            {history.map((session) => {
              const workout = WORKOUTS.find((w) => w.id === session.workoutId)
              const isExpanded = expandedIds.has(session.id)
              const duration = session.completedAt
                ? session.completedAt - session.startedAt
                : null

              const loggedExerciseIds = Object.keys(session.logs || {}).filter(
                (id) => (session.logs[id]?.length || 0) > 0
              )

              const totalSets = loggedExerciseIds.reduce(
                (acc, id) => acc + (session.logs[id]?.length || 0),
                0
              )

              return (
                <div key={session.id} className="history-session">
                  <div
                    className="history-session-header"
                    onClick={() => toggleExpand(session.id)}
                  >
                    <div style={{ flex: 1 }}>
                      <div className="history-session-title">
                        {workout?.name || 'Workout'} — Block {workout?.block || '?'}
                      </div>
                      <div className="history-session-meta">
                        {formatDate(session.startedAt)} at {formatTime(session.startedAt)}
                        {duration ? ` • ${formatDuration(duration)}` : ''}
                        {` • ${totalSets} sets`}
                      </div>
                    </div>
                    <ChevronDown
                      size={20}
                      strokeWidth={1.75}
                      className={`history-d-chevron${isExpanded ? ' open' : ''}`}
                    />
                  </div>

                  {isExpanded && (
                    <div className="history-session-body">
                      {loggedExerciseIds.length === 0 ? (
                        <div style={{ color: 'var(--text3)', fontSize: 14, paddingTop: 8 }}>
                          No sets logged
                        </div>
                      ) : (
                        loggedExerciseIds.map((exId) => {
                          const ex = EXERCISES[exId]
                          const sets = session.logs[exId] || []
                          const subIndex = session.substitutions?.[exId]
                          const displayName =
                            subIndex !== undefined && ex?.subs?.[subIndex]
                              ? ex.subs[subIndex]
                              : ex ? `${ex.name}${ex.variant ? ` (${ex.variant})` : ''}` : exId

                          return (
                            <div key={exId} className="history-exercise">
                              <button
                                className="history-d-exname"
                                onClick={() => navigate('/exercise/' + encodeURIComponent(exerciseKey(ex, subIndex)))}
                              >
                                {displayName}
                              </button>
                              <div className="history-sets">
                                {sets.map((s, i) => (
                                  <div key={i} className="history-set-chip">
                                    {s.weight > 0 ? `${s.weight}kg` : 'BW'} × {s.reps}
                                    {s.rpe ? ` @${s.rpe}` : ''}
                                    {s.isDropset && <ArrowDown size={14} strokeWidth={1.75} style={{ verticalAlign: '-2px', marginLeft: 4 }} />}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )
                        })
                      )}
                      {Object.entries(session.skipped || {}).map(([exId, sk]) => (
                        <div key={exId} className="history-d-skipped">
                          {EXERCISES[exId] ? `${EXERCISES[exId].name}${EXERCISES[exId].variant ? ` (${EXERCISES[exId].variant})` : ''}` : exId} — skipped{sk?.reason ? ` (${sk.reason})` : ''}
                        </div>
                      ))}
                      <div className="history-d-delete">
                        {confirmDeleteId === session.id ? (
                          <>
                            <span>Delete this workout? This can't be undone.</span>
                            <button className="btn btn-sm btn-danger" onClick={() => deleteSession(session.id)}>
                              Delete
                            </button>
                            <button className="btn btn-sm btn-secondary" onClick={() => setConfirmDeleteId(null)}>
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button className="history-d-textbtn" onClick={() => setConfirmDeleteId(session.id)}>
                            Delete workout
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
            </>}
          </>
        )}
        <div style={{ height: 32 }} />
      </div>
    </div>
  )
}
