import React from 'react'
import { Check, ArrowUp, ArrowDown, Equal, Flag, CloudCheck, CloudOff, Cloud } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES, WORKOUTS } from '../data/workouts.js'
import { exerciseKey, getLastPerformance, compareToLast } from '../data/performance.js'
import { setsDone } from '../store/logic.js'

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  if (hours > 0) return `${hours}h ${minutes}m`
  return `${minutes} min`
}

const fmtNum = (n) => String(Math.round(n * 100) / 100)
const fmtSet = (s) => `${s.weight > 0 ? fmtNum(s.weight) : 'BW'} × ${s.reps}`

function titleFor(ex, subIndex) {
  if (!ex) return ''
  const sub = subIndex !== undefined && subIndex !== null && ex.subs?.[subIndex]
  if (sub) return typeof sub === 'string' ? sub : sub.name
  return ex.variant ? `${ex.name} (${ex.variant})` : ex.name
}

const REASON = { later: 'not done', today: 'not today', pain: 'pain or injury' }

const TREND = {
  up: { Icon: ArrowUp, label: 'Better than last week', cls: 'trend-up' },
  same: { Icon: Equal, label: 'Same as last week', cls: 'trend-same' },
  down: { Icon: ArrowDown, label: 'Below last week', cls: 'trend-down' },
}

export default function WorkoutComplete({ session, onSave }) {
  const history = useStore((s) => s.history)

  const workout = WORKOUTS.find((w) => w.id === session.workoutId)
  const planned = workout?.exercises || []
  const duration = (session.completedAt || Date.now()) - session.startedAt
  const subs = session.substitutions || {}

  // Skipped: recorded skips, plus parked exercises that never came back.
  const skippedMap = { ...(session.skipped || {}) }
  for (const id of session.parkedExercises || []) {
    if (!skippedMap[id]) skippedMap[id] = { reason: 'later', note: '' }
  }
  const skippedIds = planned.filter((id) => skippedMap[id])

  const loggedIds = planned.filter((id) => (session.logs[id] || []).length > 0)
  const totalSets = loggedIds.reduce((n, id) => n + session.logs[id].length, 0)

  // "Done" when every exercise that was not skipped has all of its sets.
  const allDone = planned.every(
    (id) => skippedMap[id] || setsDone(session, id) >= (EXERCISES[id]?.workingSets || 0)
  )
  const title = allDone ? 'Workout done' : `Ended early: ${loggedIds.length} of ${planned.length} exercises`

  const rows = loggedIds.map((id) => {
    const ex = EXERCISES[id]
    const sets = session.logs[id]
    const last = getLastPerformance(history, exerciseKey(ex, subs[id]))
    const cmp = compareToLast(sets, last?.working)
    return { id, ex, sets, last, cmp }
  })

  const compared = rows.filter((r) => r.cmp)
  const beats = compared.reduce((n, r) => n + r.cmp.beats, 0)
  const below = compared.reduce((n, r) => n + r.cmp.below, 0)
  let result
  if (!compared.length) result = 'First time on record. Next time you will see how it compares.'
  else if (beats > 0 && beats >= below) result = `${beats} ${beats === 1 ? 'set' : 'sets'} beat last week`
  else if (below === 0) result = 'Same as last week, consistent'
  else result = `${below} ${below === 1 ? 'set' : 'sets'} below last week`

  return (
    <>
      <div className="page-content complete-content">
        <div className="complete-head">
          <span className="complete-badge" aria-hidden="true">
            {allDone ? <Check size={24} strokeWidth={2} /> : <Flag size={24} strokeWidth={1.75} />}
          </span>
          <div>
            <h1 className="complete-title2">{title}</h1>
            <div className="complete-sub">
              {workout?.name}, block {workout?.block} · {formatDuration(duration)} · {totalSets} {totalSets === 1 ? 'set' : 'sets'}
            </div>
          </div>
        </div>
        <div className="complete-result">{result}</div>

        {rows.length > 0 && (
          <div className="complete-list">
            {rows.map(({ id, ex, sets, last, cmp }) => {
              const t = cmp ? TREND[cmp.trend] : null
              return (
                <div key={id} className="complete-row">
                  <div className="complete-row-top">
                    <span className="complete-row-name">{titleFor(ex, subs[id])}</span>
                    {t && (
                      <span className={`complete-trend ${t.cls}`} role="img" aria-label={t.label}>
                        <t.Icon size={20} strokeWidth={2} aria-hidden="true" />
                      </span>
                    )}
                  </div>
                  <div className="complete-sets">
                    <span className="complete-sets-label">Today</span>
                    <span>
                      {sets.map((s, i) => (
                        <span key={i} className="complete-set">{fmtSet(s)}{s.isDropset ? ' drop' : ''}</span>
                      ))}
                    </span>
                  </div>
                  <div className="complete-sets complete-sets-last">
                    <span className="complete-sets-label">Last week</span>
                    <span>
                      {last?.working?.length
                        ? last.working.map((s, i) => <span key={i} className="complete-set">{fmtSet(s)}</span>)
                        : <span className="complete-set">First time</span>}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {skippedIds.length > 0 && (
          <div className="complete-skipped">
            <div className="section-title" style={{ marginTop: 0 }}>Skipped</div>
            {skippedIds.map((id) => {
              const sk = skippedMap[id]
              return (
                <div key={id} className="complete-skip-row">
                  <span>{titleFor(EXERCISES[id], subs[id])}</span>
                  <span className="complete-skip-reason">
                    {REASON[sk.reason] || sk.reason}{sk.note ? `: ${sk.note}` : ''}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <div className="page-footer">
        <button className="btn btn-primary btn-full btn-log" onClick={onSave}>
          Save workout
        </button>
      </div>
    </>
  )
}

/** Shown after saving, with the sync state from the store. */
export function WorkoutSaved({ sessionId, onDone }) {
  const state = useStore((s) => s.syncState[sessionId])
  const flushSync = useStore((s) => s.flushSync)

  let Icon = CloudOff
  let line = 'Saved on phone'
  if (state === 'synced') { Icon = CloudCheck; line = 'Saved to sheet' }
  else if (state === 'pending') { Icon = Cloud; line = 'Saved on phone, syncing to sheet' }
  else if (state === 'offline') { Icon = CloudOff; line = 'Saved on phone, will sync when you are online' }

  return (
    <>
      <div className="page-content complete-content">
        <div className="complete-head">
          <span className="complete-badge" aria-hidden="true"><Check size={24} strokeWidth={2} /></span>
          <div>
            <h1 className="complete-title2">Workout saved</h1>
            <div className="complete-sub complete-sync" role="status">
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" /> {line}
            </div>
          </div>
        </div>
        {state === 'offline' && (
          <button className="btn btn-secondary" onClick={flushSync}>Try again now</button>
        )}
      </div>
      <div className="page-footer">
        <button className="btn btn-primary btn-full btn-log" onClick={onDone}>Done</button>
      </div>
    </>
  )
}
