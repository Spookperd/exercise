import React, { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import useStore from '../store/useStore.js'

/** Bottom sheet to fix a logged set (weight, reps, RPE). */
export default function SetEditSheet({ exerciseId, index, entry, increment = 2.5, onClose }) {
  const editSet = useStore((s) => s.editSet)
  const [weight, setWeight] = useState(String(entry.weight ?? 0))
  const [reps, setReps] = useState(String(entry.reps ?? 0))
  const [rpe, setRpe] = useState(entry.rpe ? String(entry.rpe) : '')

  const stepWeight = (d) => {
    const cur = parseFloat(weight) || 0
    setWeight(String(Math.max(0, Math.round((cur + d) * 100) / 100)))
  }
  const stepReps = (d) => setReps(String(Math.max(0, (parseInt(reps) || 0) + d)))
  const canSave = (parseInt(reps) || 0) > 0

  const save = () => {
    editSet(exerciseId, index, { weight, reps, rpe })
    onClose()
  }

  return (
    <div className="bottom-sheet-overlay" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-label="Edit set" onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />
        <div className="bottom-sheet-title">Edit set {entry.setNumber}{entry.isDropset ? ' (drop)' : ''}</div>

        <div className="stepper-row">
          <button className="stepper-btn" onClick={() => stepWeight(-increment)} aria-label="Less weight"><Minus size={22} strokeWidth={1.75} /></button>
          <div className="stepper-value">
            <input className="stepper-input" type="number" inputMode="decimal" value={weight}
              onFocus={(e) => e.target.select()} onChange={(e) => setWeight(e.target.value)} aria-label="Weight in kilograms" />
            <span className="stepper-unit">kg</span>
          </div>
          <button className="stepper-btn" onClick={() => stepWeight(increment)} aria-label="More weight"><Plus size={22} strokeWidth={1.75} /></button>
        </div>

        <div className="stepper-row">
          <button className="stepper-btn" onClick={() => stepReps(-1)} aria-label="Fewer reps"><Minus size={22} strokeWidth={1.75} /></button>
          <div className="stepper-value">
            <input className="stepper-input" type="number" inputMode="numeric" value={reps}
              onFocus={(e) => e.target.select()} onChange={(e) => setReps(e.target.value)} aria-label="Reps" />
            <span className="stepper-unit">reps</span>
          </div>
          <button className="stepper-btn" onClick={() => stepReps(1)} aria-label="More reps"><Plus size={22} strokeWidth={1.75} /></button>
        </div>

        <div className="rpe-chips" role="group" aria-label="RPE">
          <span className="rpe-chips-label">RPE</span>
          {[7, 8, 9, 10].map((v) => (
            <button key={v} className={`rpe-chip${String(v) === rpe ? ' active' : ''}`}
              aria-pressed={String(v) === rpe}
              onClick={() => setRpe(String(v) === rpe ? '' : String(v))}>{v}</button>
          ))}
        </div>

        <div className="sheet-actions" style={{ marginTop: 20 }}>
          <button className="btn btn-primary btn-full" onClick={save} disabled={!canSave}>Save changes</button>
          <button className="btn btn-secondary btn-full" onClick={onClose}>Cancel</button>
        </div>
      </div>
    </div>
  )
}
