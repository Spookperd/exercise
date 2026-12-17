import React, { useState, useEffect, useMemo, useRef } from 'react'
import { ChevronLeft, ChevronRight, Ellipsis, Minus, Pause, PlayCircle, Plus, Undo2 } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES, WORKOUTS, getExerciseInfo } from '../data/workouts.js'
import { exerciseKey, incrementFor, getLastPerformance, prefillFor, parseRepRange, getTarget, targetForSet, warmupRamp } from '../data/performance.js'
import RestTimer from '../components/RestTimer.jsx'
import NotesPanel from '../components/NotesPanel.jsx'
import WorkoutComplete, { WorkoutSaved } from '../components/WorkoutComplete.jsx'
import WorkoutMenu from '../components/WorkoutMenu.jsx'
import SetEditSheet from '../components/SetEditSheet.jsx'
import SkipSheet from '../components/SkipSheet.jsx'
import SyncStatus from '../components/SyncStatus.jsx'
import ParkedSheet from '../components/ParkedSheet.jsx'

const fmtNum = (n) => String(Math.round(n * 100) / 100)

/** "32.5 × 9" (BW for bodyweight). */
function fmtSet(s) {
  return `${s.weight > 0 ? fmtNum(s.weight) : 'BW'} × ${s.reps}`
}

/** '8-10' -> '8–10' */
function fmtRange(str) {
  const r = parseRepRange(str)
  if (!r) return String(str ?? '')
  return r.min === r.max ? String(r.min) : `${r.min}–${r.max}`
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
  const finishWorkout = useStore((s) => s.finishWorkout)
  const [savedId, setSavedId] = useState(null)

  // Redirect if no session (unless we just saved and are showing the result)
  useEffect(() => {
    if (!session && !savedId) navigate('/')
  }, [session, savedId, navigate])

  // Keep the screen awake during a workout
  useWakeLock(!!session)

  if (!session) {
    if (!savedId) return null
    return (
      <div className="page complete-page">
        <div className="nav-bar">
          <div className="nav-spacer" />
          <div className="nav-title">Workout</div>
          <div className="nav-spacer" />
        </div>
        <WorkoutSaved sessionId={savedId} onDone={() => navigate('/')} />
      </div>
    )
  }

  const handleSave = () => {
    setSavedId(session.id)
    finishWorkout()
  }
  return <ActiveSession session={session} onSave={handleSave} />
}

/** Screen Wake Lock: keep the phone awake while a workout is open. Best effort. */
function useWakeLock(active) {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined' || !navigator.wakeLock) return
    let lock = null
    let cancelled = false
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request('screen')
        if (cancelled) l.release().catch(() => {})
        else lock = l
      } catch {
        // denied or unsupported: ignore
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible' && (!lock || lock.released)) acquire()
    }
    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      if (lock) lock.release().catch(() => {})
    }
  }, [active])
}

function ActiveSession({ session, onSave }) {
  const navigate = useNavigate()
  const logSet = useStore((s) => s.logSet)
  const undoLastSet = useStore((s) => s.undoLastSet)
  const skipExercise = useStore((s) => s.skipExercise)
  const returnParked = useStore((s) => s.returnParked)
  const skipRestTimer = useStore((s) => s.skipRestTimer)
  const finishWorkoutEarly = useStore((s) => s.finishWorkoutEarly)
  const abandonWorkout = useStore((s) => s.abandonWorkout)
  const exerciseDefaults = useStore((s) => s.exerciseDefaults)
  const incrementOverrides = useStore((s) => s.incrementOverrides) || {}
  const incFor = (id) => incrementFor(EXERCISES[id], incrementOverrides)

  // Local state
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [rpe, setRpe] = useState('')
  const markWarmupDone = useStore((s) => s.markWarmupDone)
  const warmupAcknowledged = session.warmupDone || {}
  const [showNotes, setShowNotes] = useState(false)
  const [showReason, setShowReason] = useState(false)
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
    () => (curEx ? getTarget({ ex: curEx, last, increment: incFor(cur.exerciseId) }) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [curEx, last, incrementOverrides]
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

  const { queue, queueIndex, parkedExercises, substitutions, logs, dropsetPhase } = session
  const workout = WORKOUTS.find((w) => w.id === session.workoutId)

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

  // ─── Rest timer overlay (rendered above every branch, ticket 08) ──
  const isResting = !!(session.restingUntil && session.restingUntil > Date.now()) && !session.endedEarly
  let lastLogged = null
  for (const entries of Object.values(session.logs)) {
    for (const e of entries) if (!lastLogged || (e.timestamp || 0) >= (lastLogged.timestamp || 0)) lastLogged = e
  }
  let nextSetInfo
  if (cur && curEx) {
    const nTop = last?.working?.length ? Math.max(...last.working.map((x) => x.weight || 0)) : 0
    const nRamp =
      !session.dropsetPhase && cur.setNumber === 1 && !warmupAcknowledged[cur.exerciseId]
        ? warmupRamp(curEx.warmupSets, nTop, incFor(cur.exerciseId))
        : []
    nextSetInfo = {
      name: titleFor(curEx, curSub),
      setNumber: cur.setNumber,
      totalSets: cur.totalSets,
      weight: parseFloat(weight) > 0 ? fmtNum(parseFloat(weight)) : null,
      reps: parseInt(reps) > 0 ? parseInt(reps) : null,
      repRange: session.dropsetPhase ? curEx.dropReps : curEx.reps,
      warmup: nRamp.length ? nRamp.map((r) => `${fmtNum(r.weight)} × ${r.reps}`).join(', ') : null,
    }
  }
  const restOverlay = isResting && (
    <RestTimer
      restingUntil={session.restingUntil}
      nextExerciseId={cur?.exerciseId}
      lastLogged={lastLogged ? { weight: lastLogged.weight, reps: lastLogged.reps } : undefined}
      onUndo={handleUndo}
      nextSet={nextSetInfo}
    />
  )

  // ─── Workout Complete ────────────────────────────────────────
  if (session.endedEarly || (queueIndex >= queue.length && parkedExercises.length === 0)) {
    return (
      <div className="page complete-page">
        <div className="nav-bar">
          <button className="nav-back" onClick={() => navigate('/')} aria-label="Home">
            <ChevronLeft className="nav-back-icon" size={26} strokeWidth={1.75} />
          </button>
          <div className="nav-title">Workout</div>
          <div className="nav-spacer" />
        </div>
        <WorkoutComplete session={session} onSave={onSave} />
      </div>
    )
  }

  const currentItem = queue[queueIndex]
  if (!currentItem) {
    // Queue exhausted but parked exercises remain — show option to return them
    return (
      <div className="page complete-page">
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
        {restOverlay}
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

  // ─── Handlers ────────────────────────────────────────────────
  const handleAcknowledgeWarmup = () => {
    markWarmupDone(exerciseId)
  }

  const repsValue = parseInt(reps) || 0
  const canLog = repsValue > 0

  const handleLogSet = () => {
    if (!canLog) return
    const w = parseFloat(weight) || 0
    const rpeVal = parseFloat(rpe) || null
    logSet(w, repsValue, rpeVal)
    // The rest overlay carries Undo when there is a rest; otherwise show a short toast.
    const entersDrop = !dropsetPhase && ex.isDropset && (!ex.lastSetOnly || currentItem.setNumber === currentItem.totalSets)
    if (currentItem.restAfter <= 0 || entersDrop) {
      setToast({ until: Date.now() + 3000, label: `${w > 0 ? `${fmtNum(w)} kg` : 'BW'} × ${repsValue}` })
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
      parkedCount={parkedExercises.length}
      onParked={() => { setShowMenu(false); setShowParked(true) }}
      onSwap={() => { setShowMenu(false); setShowNotes(true) }}
      onSkip={handleMenuSkip}
      onFinish={handleFinishNow}
      onDiscard={handleDiscard}
    />
  )

  const increment = incFor(exerciseId)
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

  // ─── Warmup Screen (ticket 15) ───────────────────────────────
  if (needsWarmup) {
    const wInfo = getExerciseInfo(ex, subIndex ?? null)
    const wList = workout?.exercises || []
    const wNumber = Math.max(1, wList.indexOf(exerciseId) + 1)
    const wInc = incFor(exerciseId)
    const topWeight = last?.working?.length ? Math.max(...last.working.map((x) => x.weight || 0)) : 0
    const ramp = warmupRamp(ex.warmupSets, topWeight, wInc)
    const nSets = parseInt(ex.warmupSets, 10) || 1
    const wTs = targetForSet(target, 1)
    return (
      <div className="page active-page">
        <div className="nav-bar">
          <button className="nav-back" onClick={() => navigate('/')} aria-label="Home">
            <ChevronLeft className="nav-back-icon" size={26} strokeWidth={1.75} />
          </button>
          <div className="nav-title">{wNumber} of {wList.length || '?'} · {workout?.name}</div>
          <div className="nav-right">
            <SyncStatus sessionId={session.id} />
            <button className="nav-menu-btn" onClick={() => setShowMenu(true)} aria-label="Workout menu">
              <Ellipsis size={24} strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="page-content active-content warmup-content">
          <div>
            <button className="set-name tap" onClick={() => navigate('/exercise/' + encodeURIComponent(curKey))}>
              {titleFor(ex, subIndex)}
            </button>
            <div className="warmup-muscle">{ex.muscle}</div>
          </div>

          {wInfo.what && <p className="warmup-what">{wInfo.what}</p>}
          {wInfo.cues.length > 0 && (
            <ul className="warmup-cues">
              {wInfo.cues.slice(0, 4).map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          )}
          <a className="warmup-watch tap" href={wInfo.video} target="_blank" rel="noopener noreferrer">
            <PlayCircle size={20} strokeWidth={1.75} aria-hidden="true" />
            Watch form
          </a>

          <div className="warmup-card">
            <div className="warmup-card-title">Warm up</div>
            {ramp.length > 0 ? (
              <>
                <div className="warmup-card-sub">{ramp.length} {ramp.length === 1 ? 'set' : 'sets'}, then working weight</div>
                <div className="warmup-ramp">
                  {ramp.map((r, i) => (
                    <React.Fragment key={i}>
                      {i > 0 && <span className="warmup-arrow" aria-hidden="true">→</span>}
                      <span className="warmup-step">{fmtNum(r.weight)} kg × {r.reps}</span>
                    </React.Fragment>
                  ))}
                </div>
                {wTs && (
                  <div className="warmup-working">
                    Working: {wTs.weight > 0 ? `${fmtNum(wTs.weight)} kg` : 'BW'} × {fmtRange(ex.reps)}
                  </div>
                )}
              </>
            ) : (
              <div className="warmup-card-sub">
                {last
                  ? `${nSets} light ${nSets === 1 ? 'set' : 'sets'}, then your working weight.`
                  : 'First time: warm up with an empty bar or the lightest setting, then pick a weight you could lift about 12 times.'}
              </div>
            )}
          </div>
        </div>

        <div className="page-footer set-footer">
          <button className="btn btn-primary btn-full btn-log" onClick={handleAcknowledgeWarmup}>
            Start working sets
          </button>
          <button className="skip-btn" onClick={() => setShowSkip(true)}>Skip exercise</button>
        </div>

        {menu}
        {sheets}
        {restOverlay}
        {showNotes && (
          <NotesPanel exercise={ex} onClose={() => setShowNotes(false)} />
        )}
      </div>
    )
  }

  // ─── Main Set Logging Screen ─────────────────────────────────
  const exTitle = titleFor(ex, subIndex)
  const info = getExerciseInfo(ex, subIndex ?? null)
  const progressPath = '/exercise/' + encodeURIComponent(curKey)
  const exList = workout?.exercises || []
  const exNumber = Math.max(1, exList.indexOf(exerciseId) + 1)
  const isLastSetOfEx = currentItem.setNumber === currentItem.totalSets
  const willDrop = !dropsetPhase && ex.isDropset && (!ex.lastSetOnly || isLastSetOfEx)

  const nextQ = queue[queueIndex + 1]
  let nextText = 'finish workout'
  if (willDrop) nextText = 'drop set'
  else if (nextQ) {
    nextText = nextQ.exerciseId === exerciseId
      ? `set ${nextQ.setNumber} of ${nextQ.totalSets}`
      : titleFor(EXERCISES[nextQ.exerciseId], substitutions[nextQ.exerciseId])
  } else if (parkedExercises.length) nextText = 'skipped exercises'

  let hint = null
  if (dropsetPhase) {
    hint = weight !== '' ? `Drop set: now ${fmtNum(parseFloat(weight) || 0)} kg` : 'Drop set: lower the weight'
  } else if (currentItem.isSuperset) {
    const partner = EXERCISES[currentItem.supersetPartner]
    hint = currentItem.supersetRole === 'A1'
      ? `Superset: go straight to ${titleFor(partner, substitutions[currentItem.supersetPartner])}`
      : 'Superset: rest after this set'
  }

  const ts = !dropsetPhase ? targetForSet(target, currentItem.setNumber) : null
  const todayText = dropsetPhase
    ? `${fmtRange(ex.dropReps)} reps`
    : ts
      ? `${ts.weight > 0 ? `${fmtNum(ts.weight)} kg` : 'BW'} × ${fmtRange(ex.reps)}`
      : `${fmtRange(ex.reps)} reps`
  const lastSets = last ? (dropsetPhase ? last.drops : last.working) : []
  const entries = logs[exerciseId] || []
  const weightNum = parseFloat(weight) || 0
  const logLabel = !canLog
    ? 'Enter reps'
    : `${dropsetPhase ? 'Log drop' : 'Log'} ${weightNum > 0 ? fmtNum(weightNum) : 'BW'} × ${repsValue}`

  return (
    <div className="page active-page">
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate('/')} aria-label="Home">
          <ChevronLeft className="nav-back-icon" size={26} strokeWidth={1.75} />
        </button>
        <div className="nav-title">{exNumber} of {exList.length || '?'} · {workout?.name}</div>
        <div className="nav-right">
          <SyncStatus sessionId={session.id} />
          <button className="nav-menu-btn" onClick={() => setShowMenu(true)} aria-label="Workout menu">
            <Ellipsis size={24} strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="page-content active-content">
        <div className="set-head">
          <button className="set-name tap" onClick={() => navigate(progressPath)}>{exTitle}</button>
          <div className="set-count">{dropsetPhase ? 'Drop set' : `Set ${currentItem.setNumber} of ${currentItem.totalSets}`}</div>
        </div>
        {info.what && (
          <button className="set-what tap" onClick={() => setShowNotes(true)}>
            <span>{info.what}</span>
            <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        )}
        {hint && <div className="set-hint">{hint}</div>}

        <div className="hero">
          <button className="hero-row tap" onClick={() => navigate(progressPath)}>
            <span className="hero-label">{last ? lastLabel(last.date).split(' (')[0] : 'Last week'}</span>
            <span className="hero-last">
              {lastSets.length
                ? lastSets.map((st, i) => <span key={i}>{fmtSet(st)}</span>)
                : <span className="hero-muted">{last ? 'No drop set' : 'First time'}</span>}
            </span>
          </button>
          <button
            className="hero-row hero-today tap"
            onClick={() => ts && setShowReason((v) => !v)}
            aria-expanded={ts ? showReason : undefined}
          >
            <span className="hero-label">Today</span>
            <span className="hero-today-value">{todayText}</span>
          </button>
          {showReason && ts && target && <div className="hero-reason">{target.reason}</div>}
          {entries.length > 0 && (
            <div className="hero-row">
              <span className="hero-label">This session</span>
              <span className="hero-last">
                {entries.map((st, i) => (
                  <button key={i} className="session-chip tap" onClick={() => setEditing({ exerciseId, index: i })} aria-label={`Edit set ${i + 1}`}>
                    {fmtSet(st)}{st.isDropset ? ' drop' : ''}
                  </button>
                ))}
              </span>
            </div>
          )}
        </div>

        <div className="stepper-row">
          <button className="stepper-btn" onClick={() => adjustWeight(-1)} aria-label="Less weight"><Minus size={24} strokeWidth={1.75} /></button>
          <div className="stepper-value">
            <input
              className="stepper-input"
              type="number"
              inputMode="decimal"
              placeholder="0"
              value={weight}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setWeight(e.target.value)}
              aria-label="Weight in kilograms"
            />
            <span className="stepper-unit">kg</span>
          </div>
          <button className="stepper-btn" onClick={() => adjustWeight(1)} aria-label="More weight"><Plus size={24} strokeWidth={1.75} /></button>
        </div>

        <div className="stepper-row">
          <button className="stepper-btn" onClick={() => adjustReps(-1)} aria-label="Fewer reps"><Minus size={24} strokeWidth={1.75} /></button>
          <div className="stepper-value">
            <input
              className="stepper-input"
              type="number"
              inputMode="numeric"
              placeholder="0"
              value={reps}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setReps(e.target.value)}
              aria-label="Reps"
            />
            <span className="stepper-unit">reps</span>
          </div>
          <button className="stepper-btn" onClick={() => adjustReps(1)} aria-label="More reps"><Plus size={24} strokeWidth={1.75} /></button>
        </div>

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

      <div className="page-footer set-footer">
        <button className="btn btn-primary btn-full btn-log" onClick={handleLogSet} disabled={!canLog}>
          {logLabel}
        </button>
        <div className="next-line">Next: {nextText}</div>
      </div>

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
          increment={incFor(editing.exerciseId)}
          onClose={() => setEditing(null)}
        />
      )}

      {restOverlay}

      {showNotes && (
        <NotesPanel exercise={ex} onClose={() => setShowNotes(false)} />
      )}
    </div>
  )
}
