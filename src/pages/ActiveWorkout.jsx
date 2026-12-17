import React, { useState, useEffect, useMemo, useRef } from 'react'
import { ChevronLeft, ChevronDown, Ellipsis, Pause, Undo2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES, WORKOUTS } from '../data/workouts.js'
import { exerciseKey, getLastPerformance, prefillFor, parseRepRange, getTarget, targetForSet } from '../data/performance.js'
import RestTimer from '../components/RestTimer.jsx'
import NotesPanel from '../components/NotesPanel.jsx'
import WorkoutComplete from '../components/WorkoutComplete.jsx'
import WorkoutMenu from '../components/WorkoutMenu.jsx'
import SetEditSheet from '../components/SetEditSheet.jsx'
import SkipSheet from '../components/SkipSheet.jsx'
import ParkedSheet from '../components/ParkedSheet.jsx'

function fmtSet(s) {
  return `${s.weight > 0 ? `${s.weight}kg` : 'BW'} × ${s.reps}${s.rpe ? ` @${s.rpe}` : ''}`
}

/** "Hack Squat (Heavy)", or the sub's name when a substitution is active. */
function titleFor(ex, subIndex) {
  if (!ex) return ''
  const sub = subIndex !== undefined && ex.subs?.[subIndex]
  if (sub) return typeof sub === 'string' ? sub : sub.name
  return ex.variant ? `${ex.name} (${ex.variant})` : ex.name
}

function lastLabel(date) {
  const days = (Date.now() - date) / 86400000
  if (days <= 10) return 'Last week'
  return `Last time (${new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })})`
}

export default function ActiveWorkout() {
  const navigate = useNavigate()
  const session = useStore((s) => s.session)

  // Redirect if no session
  useEffect(() => {
    if (!session) navigate('/')
  }, [session, navigate])

  if (!session) return null
  return <ActiveSession session={session} />
}

function ActiveSession({ session }) {
  const navigate = useNavigate()
  const logSet = useStore((s) => s.logSet)
  const undoLastSet = useStore((s) => s.undoLastSet)
  const skipExercise = useStore((s) => s.skipExercise)
  const returnParked = useStore((s) => s.returnParked)
  const skipRestTimer = useStore((s) => s.skipRestTimer)
  const finishWorkoutEarly = useStore((s) => s.finishWorkoutEarly)
  const abandonWorkout = useStore((s) => s.abandonWorkout)
  const exerciseDefaults = useStore((s) => s.exerciseDefaults)

  // Local state
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [rpe, setRpe] = useState('')
  const [warmupAcknowledged, setWarmupAcknowledged] = useState({}) // { exerciseId: true }
  const [showNotes, setShowNotes] = useState(false)
  const [showCue, setShowCue] = useState(false)
  const [showSkip, setShowSkip] = useState(false)
  const [showParked, setShowParked] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [editing, setEditing] = useState(null) // { exerciseId, index }
  const [toast, setToast] = useState(null) // { until }
  const keepNext = useRef(false)

  const history = useStore((s) => s.history)

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), Math.max(0, toast.until - Date.now()))
    return () => clearTimeout(t)
  }, [toast])

  // ─── Prefill inputs from last performance (ticket 03) ────────
  const cur = session.queue[session.queueIndex]
  const curEx = cur ? EXERCISES[cur.exerciseId] : null
  const curSub = cur ? session.substitutions[cur.exerciseId] : undefined
  const curKey = curEx ? exerciseKey(curEx, curSub) : ''
  const last = useMemo(() => (curKey ? getLastPerformance(history, curKey) : null), [history, curKey])
  const target = useMemo(
    () => (curEx ? getTarget({ ex: curEx, last, increment: curEx.increment || 2.5 }) : null),
    [curEx, last]
  )
  const fillKey = cur
    ? `${cur.exerciseId}|${curSub ?? ''}|${cur.setNumber}|${session.dropsetPhase ? 'd' : 'w'}`
    : ''
  const [filledFor, setFilledFor] = useState('')
  if (fillKey && fillKey !== filledFor) {
    setFilledFor(fillKey)
    const [prevEx, prevSub, , prevPhase] = filledFor.split('|')
    const sameExercise = prevEx === cur.exerciseId && prevSub === String(curSub ?? '')
    const phase = session.dropsetPhase ? 'd' : 'w'
    const done = (session.logs[cur.exerciseId] || []).filter((l) => !l.isDropset)
    const lastWorking = done.length ? done[done.length - 1] : null
    setRpe('')
    if (keepNext.current) {
      // undo: the inputs were restored by the handler
      keepNext.current = false
    } else if (sameExercise && prevPhase === phase) {
      // next set of the same exercise: keep what is in the inputs
    } else if (sameExercise && phase === 'w' && lastWorking) {
      setWeight(String(lastWorking.weight))
      setReps(String(lastWorking.reps))
    } else {
      const ts = phase === 'w' ? targetForSet(target, cur.setNumber) : null
      const p = ts ? { weight: ts.weight, reps: ts.reps } : prefillFor({
        ex: curEx,
        last,
        setNumber: cur.setNumber,
        isDrop: session.dropsetPhase,
        workingWeight: lastWorking ? lastWorking.weight : 0,
        fallbackWeight: exerciseDefaults[cur.exerciseId]?.weight || 0,
      })
      setWeight(p.weight === '' ? '' : String(p.weight))
      setReps(p.reps === '' ? '' : String(p.reps))
    }
  }

  const { queue, queueIndex, parkedExercises, substitutions, logs, dropsetPhase, restingUntil, completedAt } = session

  // ─── Workout Complete ────────────────────────────────────────
  if (session.endedEarly || (queueIndex >= queue.length && parkedExercises.length === 0)) {
    return (
      <div className="page" style={{ overflowY: 'auto' }}>
        <div className="nav-bar">
          <div className="nav-spacer" />
          <div className="nav-title">Workout</div>
          <div className="nav-spacer" />
        </div>
        <div className="page-content">
          <WorkoutComplete session={session} />
        </div>
      </div>
    )
  }

  const currentItem = queue[queueIndex]
  if (!currentItem) {
    // Queue exhausted but parked exercises remain — show option to return them
    return (
      <div className="page">
        <div className="nav-bar">
          <button className="nav-back" onClick={() => navigate('/')}>
            <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
            Home
          </button>
          <div className="nav-title">Workout</div>
          <div className="nav-spacer" />
        </div>
        <div className="page-content">
          <div className="empty-state">
            <div className="empty-icon"><Pause size={32} strokeWidth={1.75} /></div>
            <div className="empty-title">Main sets done</div>
            <div className="empty-body">You have {parkedExercises.length} skipped exercise(s) remaining.</div>
          </div>
          <div className="section-title">Skipped exercises</div>
          {parkedExercises.map((exId) => {
            const ex = EXERCISES[exId]
            if (!ex) return null
            return (
              <div key={exId} className="card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontWeight: 600 }}>{ex.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--text2)' }}>{ex.workingSets} sets × {ex.reps}</div>
                </div>
                <button className="btn btn-sm btn-primary" onClick={() => returnParked(exId)}>
                  Do Now
                </button>
              </div>
            )
          })}
        </div>
        <div className="page-footer">
          <button className="btn btn-secondary btn-full" onClick={finishWorkoutEarly}>
            Finish without these
          </button>
        </div>
      </div>
    )
  }

  const exerciseId = currentItem.exerciseId
  const ex = EXERCISES[exerciseId]
  if (!ex) return null

  // Get display name (consider substitution)
  const subIndex = substitutions[exerciseId]
  const displayName = subIndex !== undefined && ex.subs[subIndex] ? ex.subs[subIndex] : ex.name

  // ─── Warmup check ────────────────────────────────────────────
  const needsWarmup =
    !dropsetPhase &&
    ex.warmupSets !== '0' &&
    currentItem.setNumber === 1 &&
    !warmupAcknowledged[exerciseId]

  // ─── Rest Timer ──────────────────────────────────────────────
  const isResting = restingUntil && restingUntil > Date.now()

  // Get next exercise for rest timer
  const nextItem = queue[queueIndex]
  const nextEx = nextItem ? EXERCISES[nextItem.exerciseId] : null

  // ─── Progress dots ───────────────────────────────────────────
  // Get unique exercise IDs in order
  const allExerciseIds = []
  const seen = new Set()
  for (const item of queue) {
    if (!seen.has(item.exerciseId)) {
      seen.add(item.exerciseId)
      allExerciseIds.push(item.exerciseId)
    }
  }
  // Add parked
  for (const id of parkedExercises) {
    if (!seen.has(id)) {
      seen.add(id)
      allExerciseIds.push(id)
    }
  }

  const completedExIds = new Set(
    queue.slice(0, queueIndex).map((item) => item.exerciseId)
  )

  // ─── Handlers ────────────────────────────────────────────────
  const handleAcknowledgeWarmup = () => {
    setWarmupAcknowledged((prev) => ({ ...prev, [exerciseId]: true }))
  }

  const repsValue = parseInt(reps) || 0
  const canLog = repsValue > 0

  const handleLogSet = () => {
    if (!canLog) return
    const w = parseFloat(weight) || 0
    const rpeVal = parseFloat(rpe) || null
    logSet(w, repsValue, rpeVal)
    setToast({ until: Date.now() + 5000, label: `${w > 0 ? `${w}kg` : 'BW'} × ${repsValue}` })
  }

  const handleUndo = () => {
    const removed = undoLastSet()
    setToast(null)
    if (removed) {
      keepNext.current = true
      setWeight(String(removed.weight))
      setReps(String(removed.reps))
      setRpe(removed.rpe ? String(removed.rpe) : '')
    }
  }

  const handleSkipChoice = (reason, note) => {
    setShowSkip(false)
    skipExercise(reason, note)
  }

  const handleMenuSkip = () => {
    setShowMenu(false)
    setShowSkip(true)
  }

  const handleFinishNow = () => {
    setShowMenu(false)
    finishWorkoutEarly()
  }

  const handleDiscard = () => {
    setShowMenu(false)
    abandonWorkout()
    navigate('/')
  }

  const sheets = (
    <>
      {showSkip && (
        <SkipSheet
          name={titleFor(ex, subIndex)}
          onChoose={handleSkipChoice}
          onClose={() => setShowSkip(false)}
        />
      )}
      {showParked && (
        <ParkedSheet
          ids={parkedExercises}
          displayName={(id) => titleFor(EXERCISES[id], substitutions[id])}
          onPick={(id) => { setShowParked(false); returnParked(id) }}
          onClose={() => setShowParked(false)}
        />
      )}
    </>
  )

  const menu = showMenu && (
    <WorkoutMenu
      onClose={() => setShowMenu(false)}
      onSwap={() => { setShowMenu(false); setShowNotes(true) }}
      onSkip={handleMenuSkip}
      onFinish={handleFinishNow}
      onDiscard={handleDiscard}
    />
  )

  const increment = ex.increment || 2.5
  const repRange = parseRepRange(dropsetPhase ? ex.dropReps : ex.reps)

  const adjustWeight = (dir) => {
    const typed = parseFloat(weight)
    const loggedNow = (logs[exerciseId] || []).filter((l) => !l.isDropset)
    const base = Number.isFinite(typed) ? typed : (loggedNow.length ? loggedNow[loggedNow.length - 1].weight : 0)
    const next = Math.max(0, Math.round((base + dir * increment) * 100) / 100)
    setWeight(String(next))
  }

  const adjustReps = (dir) => {
    if (reps === '' || repsValue === 0) {
      if (dir > 0) setReps(String(repRange ? repRange.min : 1))
      else if (repRange) setReps(String(repRange.max))
      return
    }
    setReps(String(Math.max(0, repsValue + dir)))
  }

  // ─── Warmup Screen ───────────────────────────────────────────
  if (needsWarmup) {
    return (
      <div className="page">
        <div className="nav-bar">
          <button className="nav-back" onClick={() => navigate('/')}>
            <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
            Home
          </button>
          <div className="nav-title">Warmup</div>
          <button className="nav-menu-btn" onClick={() => setShowMenu(true)} aria-label="Workout menu">
            <Ellipsis size={24} strokeWidth={1.75} />
          </button>
        </div>

        {/* Progress dots */}
        <ProgressDots
          allIds={allExerciseIds}
          completedIds={completedExIds}
          currentId={exerciseId}
          parkedIds={parkedExercises}
        />

        <div className="warmup-screen">
                    <div className="warmup-title">Warm up first</div>
          <div className="warmup-exercise">{displayName}</div>
          <div className="warmup-sets">
            Perform <strong>{ex.warmupSets} warmup set{ex.warmupSets !== '1' ? 's' : ''}</strong> before
            your working sets.
            <br /><br />
            Use light weight to prepare your joints and activate the target muscle.
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, width: '100%', maxWidth: 320 }}>
            <button className="btn btn-primary btn-full" onClick={handleAcknowledgeWarmup}>
              Done warming up
            </button>
            <button
              className="skip-btn"
              onClick={() => setShowSkip(true)}
            >
              Skip exercise
            </button>
          </div>
        </div>
        {menu}
        {sheets}
        {showNotes && (
          <NotesPanel exercise={ex} onClose={() => setShowNotes(false)} />
        )}
      </div>
    )
  }

  // ─── Main Set Logging Screen ─────────────────────────────────

  return (
    <div className="page">
      {/* Nav */}
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate('/')}>
          <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
          Home
        </button>
        <div className="nav-title">
          {dropsetPhase ? 'Drop set' : `Set ${currentItem.setNumber} / ${currentItem.totalSets}`}
        </div>
        <button className="nav-menu-btn" onClick={() => setShowMenu(true)} aria-label="Workout menu">
          <Ellipsis size={24} strokeWidth={1.75} />
        </button>
      </div>

      {/* Progress dots */}
      <ProgressDots
        allIds={allExerciseIds}
        completedIds={completedExIds}
        currentId={exerciseId}
        parkedIds={parkedExercises}
      />

      <div className="page-content">
        {/* Superset banner */}
        {currentItem.isSuperset && (
          <div className="superset-banner">
            Superset {currentItem.supersetRole === 'A1' ? 'A1, then A2' : 'A2'}, no rest between
          </div>
        )}

        {/* Dropset banner */}
        {dropsetPhase && (
          <div className="dropset-banner">
            Drop set: reduce weight by about half
          </div>
        )}

        {/* Exercise Header */}
        <div className="exercise-header">
          <div className="exercise-name">{displayName}</div>
          {ex.variant && <div className="exercise-variant">{ex.variant}</div>}
          <div className="exercise-meta">
            <span className="chip">{ex.muscle}</span>
            <span className="chip chip-accent">RPE {ex.rpe}</span>
            {ex.isDropset && !dropsetPhase && (
              <span className="chip" style={{ color: 'var(--danger)' }}>
                Dropset
              </span>
            )}
          </div>
        </div>

        {/* Inline cue */}
        <button className="cue-toggle" onClick={() => setShowCue((v) => !v)}>
          <span>Cues</span>
          <span className={`cue-chevron${showCue ? ' open' : ''}`}><ChevronDown size={18} strokeWidth={1.75} /></span>
        </button>
        {showCue && (
          <div className="cue-body">{ex.notes}</div>
        )}

        {/* Set info bar */}
        <div className="set-info-bar">
          <div className="set-counter">
            {dropsetPhase ? 'Drop set' : `Set ${currentItem.setNumber} / ${currentItem.totalSets}`}
          </div>
          <div className="set-target">
            Target: {dropsetPhase ? ex.dropReps : ex.reps} reps
          </div>
        </div>

        {/* Last time */}
        {last && (
          <div className="last-line">
            <span className="last-line-label">{lastLabel(last.date)}</span>{' '}
            {dropsetPhase
              ? (last.drops.length ? last.drops.map(fmtSet).join(', ') : 'no drop set')
              : last.working.map(fmtSet).join(', ')}
          </div>
        )}

        {/* Today's target (double progression) */}
        {target && !dropsetPhase && (() => {
          const ts = targetForSet(target, currentItem.setNumber)
          return (
            <div className="today-line">
              <span className="last-line-label">Today</span>{' '}
              {ts.weight > 0 ? `${ts.weight}kg` : 'BW'} × {target.repsMin === target.repsMax ? target.repsMin : `${target.repsMin}-${target.repsMax}`}
              <div className="today-reason">{target.reason}</div>
            </div>
          )
        })()}

        {/* Inputs */}
        <div className="input-row" style={{ marginTop: 16 }}>
          {/* Weight */}
          <div className="input-group">
            <div className="input-label">Weight (kg)</div>
            <div className="big-input-wrapper">
              <button className="stepper-btn" onClick={() => adjustWeight(-1)} aria-label="Less weight">−</button>
              <input
                className="big-input"
                type="number"
                inputMode="decimal"
                placeholder="0"
                value={weight}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setWeight(e.target.value)}
              />
              <button className="stepper-btn" onClick={() => adjustWeight(1)} aria-label="More weight">+</button>
            </div>
          </div>

          {/* Reps */}
          <div className="input-group">
            <div className="input-label">Reps</div>
            <div className="big-input-wrapper">
              <button className="stepper-btn" onClick={() => adjustReps(-1)} aria-label="Fewer reps">−</button>
              <input
                className="big-input"
                type="number"
                inputMode="numeric"
                placeholder="0"
                value={reps}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setReps(e.target.value)}
              />
              <button className="stepper-btn" onClick={() => adjustReps(1)} aria-label="More reps">+</button>
            </div>
          </div>
        </div>

        {/* RPE */}
        <div className="rpe-section">
          <div className="rpe-chips" role="group" aria-label="RPE, optional">
            <span className="rpe-chips-label">RPE</span>
            {[7, 8, 9, 10].map((v) => (
              <button
                key={v}
                className={`rpe-chip${String(v) === rpe ? ' active' : ''}`}
                aria-pressed={String(v) === rpe}
                onClick={() => setRpe(String(v) === rpe ? '' : String(v))}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        {/* Previous sets for this exercise */}
        {logs[exerciseId] && logs[exerciseId].length > 0 && (
          <div style={{ marginTop: 20 }}>
            <div className="section-title" style={{ marginTop: 0 }}>This session</div>
            <div className="card" style={{ padding: '8px 12px' }}>
              {logs[exerciseId].map((s, i) => (
                <button key={i} className="set-row set-row-btn" onClick={() => setEditing({ exerciseId, index: i })} aria-label={`Edit set ${i + 1}`}>
                  <span className="set-num">#{i + 1}</span>
                  <span className="set-weight">
                    {s.weight > 0 ? `${s.weight}kg` : 'BW'}
                  </span>
                  <span className="set-reps">× {s.reps} reps</span>
                  {s.rpe && <span className="set-rpe">RPE {s.rpe}</span>}
                  {s.isDropset && <span className="set-dropset-badge">Drop</span>}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Log button */}
        <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button
            className="btn btn-primary btn-full"
            onClick={handleLogSet}
            disabled={!canLog}
          >
            {dropsetPhase ? 'Log drop set' : 'Log set'}
          </button>

          {/* Parked pill */}
          {parkedExercises.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <div
                className="parked-pill"
                onClick={() => setShowParked(true)}
              >
                <span className="parked-pill-count">{parkedExercises.length}</span>
                <span>Skipped for later. Tap to add back</span>
              </div>
            </div>
          )}

          {/* Skip */}
          <button className="skip-btn" onClick={() => setShowSkip(true)}>
            Skip exercise
          </button>
        </div>

        <div style={{ height: 40 }} />
      </div>

      {/* Rest Timer Overlay */}
      {isResting && (
        <RestTimer
          restingUntil={restingUntil}
          nextExerciseId={nextEx?.id}
        />
      )}

      {menu}
      {sheets}

      {toast && toast.until > Date.now() && (
        <div className="undo-toast" role="status">
          <span>Logged {toast.label}</span>
          <button onClick={handleUndo}><Undo2 size={18} strokeWidth={1.75} aria-hidden="true" />Undo</button>
        </div>
      )}

      {editing && logs[editing.exerciseId]?.[editing.index] && (
        <SetEditSheet
          exerciseId={editing.exerciseId}
          index={editing.index}
          entry={logs[editing.exerciseId][editing.index]}
          increment={EXERCISES[editing.exerciseId]?.increment || 2.5}
          onClose={() => setEditing(null)}
        />
      )}

      {/* Notes Panel */}
      {showNotes && (
        <NotesPanel exercise={ex} onClose={() => setShowNotes(false)} />
      )}
    </div>
  )
}

// ─── Progress Dots Component ─────────────────────────────────

function ProgressDots({ allIds, completedIds, currentId, parkedIds }) {
  return (
    <div className="progress-dots">
      {allIds.map((id) => {
        const isDone = completedIds.has(id) && id !== currentId
        const isActive = id === currentId
        const isParked = parkedIds.includes(id)
        let cls = 'progress-dot'
        if (isDone) cls += ' done'
        else if (isActive) cls += ' active'
        else if (isParked) cls += ' parked'
        return <div key={id} className={cls} title={EXERCISES[id]?.name || id} />
      })}
    </div>
  )
}
