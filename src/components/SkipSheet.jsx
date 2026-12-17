import React, { useState } from 'react'
import { Clock, SkipForward, HeartPulse } from 'lucide-react'

/**
 * One-tap skip (ticket 04). Pick a reason and it applies straight away.
 * "Pain or injury" opens an optional note first.
 * onChoose(reason: 'later' | 'today' | 'pain', note: string)
 */
export default function SkipSheet({ name, onChoose, onClose }) {
  const [painOpen, setPainOpen] = useState(false)
  const [note, setNote] = useState('')

  return (
    <div className="bottom-sheet-overlay" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-label={`Skip ${name}`} onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />
        <div className="bottom-sheet-title">Skip {name}</div>
        <div className="sheet-list">
          <button className="sheet-item sheet-item-stack" onClick={() => onChoose('later', '')}>
            <Clock size={22} strokeWidth={1.75} aria-hidden="true" />
            <span>Later<small>Machine busy. It comes back at the end.</small></span>
          </button>
          <button className="sheet-item sheet-item-stack" onClick={() => onChoose('today', '')}>
            <SkipForward size={22} strokeWidth={1.75} aria-hidden="true" />
            <span>Skip today<small>Not doing it this session.</small></span>
          </button>
          {painOpen ? (
            <div className="sheet-pain">
              <label className="sheet-pain-label" htmlFor="skip-note">Note (optional)</label>
              <input
                id="skip-note"
                className="sheet-pain-input"
                type="text"
                value={note}
                autoFocus
                placeholder="Where does it hurt?"
                onChange={(e) => setNote(e.target.value)}
              />
              <button className="btn btn-danger btn-full" onClick={() => onChoose('pain', note.trim())}>
                Skip for pain or injury
              </button>
            </div>
          ) : (
            <button className="sheet-item sheet-item-stack" onClick={() => setPainOpen(true)}>
              <HeartPulse size={22} strokeWidth={1.75} aria-hidden="true" />
              <span>Pain or injury<small>Skip today and flag it in History.</small></span>
            </button>
          )}
        </div>
        <button className="btn btn-secondary btn-full" style={{ marginTop: 8 }} onClick={onClose}>Cancel</button>
      </div>
    </div>
  )
}
