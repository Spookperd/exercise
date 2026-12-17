import React from 'react'
import { EXERCISES } from '../data/workouts.js'

/** Pick which skipped ("later") exercise to bring back. */
export default function ParkedSheet({ ids, displayName, onPick, onClose }) {
  return (
    <div className="bottom-sheet-overlay" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-label="Skipped exercises" onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />
        <div className="bottom-sheet-title">Skipped for later</div>
        <div className="sheet-list">
          {ids.map((id) => {
            const ex = EXERCISES[id]
            if (!ex) return null
            return (
              <button key={id} className="sheet-item sheet-item-stack" onClick={() => onPick(id)}>
                <span>
                  {displayName(id)}
                  <small>{ex.workingSets} sets × {ex.reps}. Add it back to the end of the workout.</small>
                </span>
              </button>
            )
          })}
        </div>
        <button className="btn btn-secondary btn-full" style={{ marginTop: 8 }} onClick={onClose}>Close</button>
      </div>
    </div>
  )
}
