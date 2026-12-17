import React, { useState, useMemo } from 'react'
import { ChevronLeft, ChevronDown } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import useStore from '../store/useStore.js'
import { EXERCISES } from '../data/workouts.js'
import { exerciseKey } from '../data/performance.js'

const STEP_OPTIONS = [1, 1.25, 2, 2.5, 5, 10]
const ROTATION_NAMES = ['Full Body', 'Upper', 'Lower']

export default function Settings() {
  const navigate = useNavigate()
  const currentWeek = useStore((s) => s.currentWeek)
  const workoutRotation = useStore((s) => s.workoutRotation)
  const history = useStore((s) => s.history)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const setCurrentWeek = useStore((s) => s.setCurrentWeek)
  const clearHistory = useStore((s) => s.clearHistory)

  const [showClearConfirm, setShowClearConfirm] = useState(false)

  const restSound = useStore((s) => s.restSound)
  const soundOn = restSound !== false
  const canRestore = typeof useStore.getState().restoreFromSheet === 'function'
  const [restoreMsg, setRestoreMsg] = useState('')
  const [restoring, setRestoring] = useState(false)

  const overrides = useStore((s) => s.incrementOverrides) || {}
  const setIncrementOverride = useStore((s) => s.setIncrementOverride)
  const [stepsOpen, setStepsOpen] = useState(false)
  const movements = useMemo(() => {
    const seen = new Map()
    for (const ex of Object.values(EXERCISES)) {
      const key = exerciseKey(ex)
      if (!seen.has(key)) seen.set(key, { key, name: `${ex.name}${ex.variant ? ` (${ex.variant})` : ''}`, def: ex.increment || 2.5 })
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [])

  const handleRestore = async () => {
    setRestoring(true)
    setRestoreMsg('')
    try {
      const res = await useStore.getState().restoreFromSheet()
      const n = res?.added ?? 0
      setRestoreMsg(n === 0 ? 'Nothing new to restore' : `Restored ${n} workout${n !== 1 ? 's' : ''}`)
    } catch {
      setRestoreMsg('Could not reach the sheet')
    }
    setRestoring(false)
  }

  const handleExport = () => {
    const rows = [['date', 'workout', 'exercise', 'set', 'weight_kg', 'reps', 'rpe', 'dropset']]
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
    for (const s of history) {
      const date = new Date(s.startedAt || s.date || 0).toISOString()
      for (const [exId, sets] of Object.entries(s.logs || {})) {
        const ex = EXERCISES[exId]
        const sub = s.substitutions?.[exId]
        const nm = sub !== undefined && ex?.subs?.[sub] ? ex.subs[sub] : ex ? `${ex.name}${ex.variant ? ` (${ex.variant})` : ''}` : exId
        sets.forEach((st, i) => rows.push([date, s.workoutId, nm, st.setNumber ?? i + 1, st.weight, st.reps, st.rpe, st.isDropset ? 'yes' : '']))
      }
    }
    const csv = rows.map((r) => r.map(q).join(',')).join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'poosh-history.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleResetRotation = () => {
    useStore.setState({ workoutRotation: 0 })
  }

  const handleClearHistory = () => {
    clearHistory()
    setShowClearConfirm(false)
  }

  return (
    <div className="page">
      {/* Nav */}
      <div className="nav-bar">
        <button className="nav-back" onClick={() => navigate('/')}>
          <ChevronLeft className="nav-back-icon" size={22} strokeWidth={1.75} />
          Home
        </button>
        <div className="nav-title">Settings</div>
        <div className="nav-spacer" />
      </div>

      <div className="page-content">

        {/* Appearance */}
        <div className="section-title" style={{ marginTop: 8 }}>Appearance</div>
        <div className="segmented" role="radiogroup" aria-label="Appearance">
          {[['system', 'System'], ['light', 'Light'], ['dark', 'Dark']].map(([value, label]) => (
            <button
              key={value}
              role="radio"
              aria-checked={theme === value}
              className={`segmented-btn${theme === value ? ' selected' : ''}`}
              onClick={() => setTheme(value)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="settings-section settings-d-gap">
          <div className="settings-row">
            <span className="settings-row-label">Rest timer sound</span>
            <button
              role="switch"
              aria-checked={soundOn}
              aria-label="Rest timer sound"
              className={`switch${soundOn ? ' on' : ''}`}
              onClick={() => useStore.getState().setRestSound(!soundOn)}
            >
              <span className="switch-knob" />
            </button>
          </div>
        </div>

        {/* Program Settings */}
        <div className="section-title">Program</div>
        <div className="settings-section">
          <div className="settings-row" style={{ borderRadius: 'var(--radius) var(--radius) 0 0' }}>
            <span className="settings-row-label">Current week</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                className="week-btn"
                onClick={() => setCurrentWeek(currentWeek - 1)}
                disabled={currentWeek <= 1}
              >
                −
              </button>
              <span style={{ fontSize: 16, fontWeight: 700, minWidth: 28, textAlign: 'center' }}>
                {currentWeek}
              </span>
              <button
                className="week-btn"
                onClick={() => setCurrentWeek(currentWeek + 1)}
                disabled={currentWeek >= 12}
              >
                +
              </button>
            </div>
          </div>

          <div className="settings-row">
            <span className="settings-row-label">Next workout</span>
            <span className="settings-row-value">{ROTATION_NAMES[workoutRotation]}</span>
          </div>

          <div
            className="settings-row"
            style={{
              borderRadius: '0 0 var(--radius) var(--radius)',
              cursor: 'pointer',
            }}
            onClick={handleResetRotation}
          >
            <span className="settings-row-label" style={{ color: 'var(--accent)' }}>
              Reset to full body
            </span>
          </div>
        </div>

        {/* Weight steps */}
        <div className="section-title">Weight steps</div>
        <div className="settings-section">
          <button
            className="settings-row settings-d-btn"
            aria-expanded={stepsOpen}
            onClick={() => setStepsOpen((v) => !v)}
          >
            <span className="settings-row-label">Step per exercise</span>
            <ChevronDown size={20} strokeWidth={1.75} className={`history-d-chevron${stepsOpen ? ' open' : ''}`} aria-hidden="true" />
          </button>
          {stepsOpen && movements.map((m) => {
            const value = overrides[m.key] || m.def
            const opts = STEP_OPTIONS.includes(value) ? STEP_OPTIONS : [...STEP_OPTIONS, value].sort((a, b) => a - b)
            return (
              <div key={m.key} className="settings-row">
                <label className="settings-row-label settings-step-name" htmlFor={`step-${m.key}`}>{m.name}</label>
                <select
                  id={`step-${m.key}`}
                  className="settings-select"
                  value={value}
                  onChange={(e) => {
                    const n = parseFloat(e.target.value)
                    setIncrementOverride(m.key, n === m.def ? null : n)
                  }}
                >
                  {opts.map((o) => <option key={o} value={o}>{o} kg</option>)}
                </select>
              </div>
            )
          })}
        </div>

        {/* Data */}
        <div className="section-title">Data</div>
        <div className="settings-section">
          <div className="settings-row" style={{ borderRadius: 'var(--radius) var(--radius) 0 0' }}>
            <span className="settings-row-label">Workouts logged</span>
            <span className="settings-row-value">{history.length}</span>
          </div>

          {canRestore && (
            <button className="settings-row settings-d-btn" disabled={restoring} onClick={handleRestore}>
              <span className="settings-row-label" style={{ color: 'var(--accent)' }}>
                {restoring ? 'Restoring…' : 'Restore from Google Sheet'}
              </span>
              {restoreMsg && <span className="settings-row-value">{restoreMsg}</span>}
            </button>
          )}
          <button className="settings-row settings-d-btn" disabled={history.length === 0} onClick={handleExport}>
            <span className="settings-row-label" style={{ color: 'var(--accent)' }}>Export CSV</span>
          </button>

          <div
            className="settings-row"
            style={{
              borderRadius: '0 0 var(--radius) var(--radius)',
              cursor: 'pointer',
            }}
            onClick={() => setShowClearConfirm(true)}
          >
            <span className="settings-row-label" style={{ color: 'var(--red)' }}>
              Clear all history
            </span>
          </div>
        </div>

        {showClearConfirm && (
          <div className="card" style={{ border: '1px solid var(--red)', marginTop: 8 }}>
            <div style={{ fontSize: 15, marginBottom: 16, color: 'var(--text2)' }}>
              Are you sure? This will permanently delete all {history.length} workout{history.length !== 1 ? 's' : ''} from history.
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn-sm btn-danger" style={{ flex: 1 }} onClick={handleClearHistory}>
                Delete all
              </button>
              <button className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={() => setShowClearConfirm(false)}>
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* About */}
        <div className="section-title">About</div>
        <div className="settings-section">
          <div className="settings-row" style={{ borderRadius: 'var(--radius) var(--radius) 0 0' }}>
            <span className="settings-row-label">App</span>
            <span className="settings-row-value">Poosh</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">Program</span>
            <span className="settings-row-value">12-week hypertrophy</span>
          </div>
          <div className="settings-row">
            <span className="settings-row-label">Blocks</span>
            <span className="settings-row-value">3 × 4 weeks</span>
          </div>
          <div
            className="settings-row"
            style={{ borderRadius: '0 0 var(--radius) var(--radius)' }}
          >
            <span className="settings-row-label">Version</span>
            <span className="settings-row-value">{__APP_VERSION__}</span>
          </div>
        </div>

        <div style={{ height: 32 }} />
      </div>
    </div>
  )
}
