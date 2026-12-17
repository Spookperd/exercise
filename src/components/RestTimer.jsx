import React, { useState, useEffect, useRef } from 'react'
import { Minus, Plus, Undo2 } from 'lucide-react'
import useStore from '../store/useStore.js'
import { EXERCISES } from '../data/workouts.js'

function fmt(sec) {
  const s = Math.max(0, sec)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

function alertRestOver() {
  try {
    if (navigator.vibrate) navigator.vibrate([200, 100, 200])
  } catch {}
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    if (!Ctx) return
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.value = 880
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.45)
    osc.onended = () => ctx.close()
  } catch {}
}

function adjust(delta) {
  const st = useStore.getState()
  if (typeof st.adjustRest === 'function') {
    st.adjustRest(delta)
    return
  }
  const session = st.session
  if (!session || !session.restingUntil) return
  const next = Math.max(Date.now() + 1000, session.restingUntil + delta * 1000)
  useStore.setState({ session: { ...session, restingUntil: next } })
}

/**
 * Optional props (rendered only when provided):
 *  lastLogged: { weight, reps }
 *  onUndo: () => void
 *  nextSet: { name, setNumber, totalSets, weight, reps, warmup: string|null }
 */
export default function RestTimer({ restingUntil, nextExerciseId, lastLogged, onUndo, nextSet }) {
  const skipRestTimer = useStore((s) => s.skipRestTimer)
  const session = useStore((s) => s.session)

  const calc = () => Math.max(0, Math.ceil((restingUntil - Date.now()) / 1000))
  const [remaining, setRemaining] = useState(calc)
  const [overdue, setOverdue] = useState(0)

  // Total: session.restDuration if present, else captured once per restingUntil
  // (grows if the user adds time).
  const totalRef = useRef(0)
  const lastUntilRef = useRef(null)
  const stale = useRef(restingUntil && restingUntil < Date.now() - 2000)
  if (lastUntilRef.current === null) {
    totalRef.current = calc()
  } else if (lastUntilRef.current !== restingUntil) {
    const delta = Math.round((restingUntil - lastUntilRef.current) / 1000)
    if (delta > 0) totalRef.current += delta
  }
  lastUntilRef.current = restingUntil
  const total = session?.restDuration > 0 ? session.restDuration : Math.max(totalRef.current, remaining)

  useEffect(() => {
    if (!restingUntil) return
    if (stale.current) {
      // Returned after rest already ran out: show how long ago, don't auto-dismiss.
      const tick = () => setOverdue(Math.floor((Date.now() - restingUntil) / 1000))
      tick()
      const i = setInterval(tick, 1000)
      return () => clearInterval(i)
    }
    setRemaining(calc())
    const interval = setInterval(() => {
      const r = calc()
      setRemaining(r)
      if (r <= 0) {
        clearInterval(interval)
        if (useStore.getState().restSound !== false) alertRestOver()
        else if (navigator.vibrate) try { navigator.vibrate([200, 100, 200]) } catch {}
        skipRestTimer()
      }
    }, 250)
    return () => clearInterval(interval)
  }, [restingUntil])

  const nextEx = nextExerciseId ? EXERCISES[nextExerciseId] : null
  const getDisplayName = (ex) => {
    if (!ex) return ''
    const subIndex = session?.substitutions?.[ex.id]
    if (subIndex !== undefined && ex.subs?.[subIndex]) return ex.subs[subIndex]
    return `${ex.name}${ex.variant ? ` (${ex.variant})` : ''}`
  }

  const shown = stale.current ? 0 : remaining
  const r = 96
  const circumference = 2 * Math.PI * r
  const progress = total > 0 ? Math.min(1, shown / total) : 0
  const dashoffset = circumference * (1 - progress)

  const nextLine = nextSet
    ? [
        `Set ${nextSet.setNumber}/${nextSet.totalSets}`,
        nextSet.weight != null && nextSet.reps != null
          ? `${nextSet.weight} kg × ${nextSet.reps}`
          : nextSet.reps != null ? `${nextSet.reps} reps`
          : nextSet.repRange ? `${nextSet.repRange} reps` : null,
      ].filter(Boolean).join(' · ')
    : null

  return (
    <div className="rest-timer-overlay" role="timer" aria-label="Rest timer">
      {lastLogged && (
        <div className="rest-timer-logged">
          <span>Set logged: {lastLogged.weight > 0 ? `${lastLogged.weight} kg` : 'BW'} × {lastLogged.reps}</span>
          {onUndo && (
            <button className="rest-timer-undo" onClick={onUndo}>
              <Undo2 size={18} strokeWidth={1.75} aria-hidden="true" />
              Undo
            </button>
          )}
        </div>
      )}

      <div className="rest-timer-main">
        <div className="rest-timer-label">
          {stale.current ? `Rest done ${fmt(overdue)} ago` : 'Rest'}
        </div>

        <div className="rest-timer-ring">
          <svg width="220" height="220" viewBox="0 0 220 220" aria-hidden="true">
            <circle className="rest-timer-track" cx="110" cy="110" r={r} />
            <circle
              className="rest-timer-progress"
              cx="110"
              cy="110"
              r={r}
              strokeDasharray={circumference}
              strokeDashoffset={dashoffset}
            />
          </svg>
          <div className="rest-timer-number">{fmt(shown)}</div>
        </div>

        {!stale.current && (
          <div className="rest-timer-adjust">
            <button className="rest-timer-adj-btn" onClick={() => adjust(-15)} aria-label="Subtract 15 seconds">
              <Minus size={18} strokeWidth={1.75} aria-hidden="true" />
              15s
            </button>
            <button className="rest-timer-adj-btn" onClick={() => adjust(30)} aria-label="Add 30 seconds">
              <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
              30s
            </button>
          </div>
        )}

        {nextSet ? (
          <div className="rest-timer-card">
            <div className="rest-timer-next-label">Up next</div>
            <div className="rest-timer-next-name">{nextSet.name}</div>
            {nextLine && <div className="rest-timer-next-detail">{nextLine}</div>}
            {nextSet.warmup && <div className="rest-timer-next-warmup">Warm-up: {nextSet.warmup}</div>}
          </div>
        ) : (
          nextEx && (
            <div className="rest-timer-card">
              <div className="rest-timer-next-label">Up next</div>
              <div className="rest-timer-next-name">{getDisplayName(nextEx)}</div>
            </div>
          )
        )}
      </div>

      <button className="btn btn-primary rest-timer-start" onClick={skipRestTimer}>
        Start next set
      </button>
    </div>
  )
}
