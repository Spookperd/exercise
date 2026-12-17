import React, { useState } from 'react'
import { Flag, Trash2, SkipForward, Repeat, Clock } from 'lucide-react'

/**
 * The "..." menu in the workout nav: swap, skip, finish now, discard.
 * Discard asks for confirmation inside the same sheet.
 */
export default function WorkoutMenu({ onClose, onSwap, onSkip, onFinish, onDiscard, canSkip = true, parkedCount = 0, onParked }) {
  const [confirming, setConfirming] = useState(false)

  return (
    <div className="bottom-sheet-overlay" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-label="Workout menu" onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />
        {confirming ? (
          <>
            <div className="bottom-sheet-title">Discard this workout?</div>
            <p className="sheet-note">Nothing you logged today will be saved to your history.</p>
            <div className="sheet-actions">
              <button className="btn btn-danger btn-full" onClick={onDiscard}>Discard workout</button>
              <button className="btn btn-secondary btn-full" onClick={() => setConfirming(false)}>Keep going</button>
            </div>
          </>
        ) : (
          <div className="sheet-list">
            {canSkip && (
              <>
                <button className="sheet-item" onClick={onSwap}>
                  <Repeat size={22} strokeWidth={1.75} aria-hidden="true" />
                  <span>Swap exercise</span>
                </button>
                <button className="sheet-item" onClick={onSkip}>
                  <SkipForward size={22} strokeWidth={1.75} aria-hidden="true" />
                  <span>Skip exercise</span>
                </button>
              </>
            )}
            {parkedCount > 0 && (
              <button className="sheet-item" onClick={onParked}>
                <Clock size={22} strokeWidth={1.75} aria-hidden="true" />
                <span>Skipped exercises ({parkedCount})</span>
              </button>
            )}
            <button className="sheet-item" onClick={onFinish}>
              <Flag size={22} strokeWidth={1.75} aria-hidden="true" />
              <span>Finish workout now</span>
            </button>
            <button className="sheet-item sheet-item-danger" onClick={() => setConfirming(true)}>
              <Trash2 size={22} strokeWidth={1.75} aria-hidden="true" />
              <span>Discard workout</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
