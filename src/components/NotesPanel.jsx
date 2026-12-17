import React from 'react'
import { Dumbbell, Repeat, Check, PlayCircle } from 'lucide-react'
import useStore from '../store/useStore.js'
import { getExerciseInfo } from '../data/workouts.js'

/** Exercise info for the active movement (sub-aware) and the swap list. */
export default function NotesPanel({ exercise, onClose }) {
  const setSubstitution = useStore((s) => s.setSubstitution)
  const session = useStore((s) => s.session)

  if (!exercise) return null

  const activeSubIndex = session?.substitutions?.[exercise.id]
  const info = getExerciseInfo(exercise, activeSubIndex ?? null)
  const originalName = exercise.variant ? `${exercise.name} (${exercise.variant})` : exercise.name
  const isSub = activeSubIndex !== undefined && activeSubIndex !== null

  const handleSub = (index) => {
    setSubstitution(exercise.id, index)
    onClose()
  }

  const handleUseOriginal = () => {
    setSubstitution(exercise.id, undefined)
    onClose()
  }

  const subName = (s) => (typeof s === 'string' ? s : s?.name)

  return (
    <div className="bottom-sheet-overlay" onClick={onClose}>
      <div className="bottom-sheet" role="dialog" aria-label="Exercise info" onClick={(e) => e.stopPropagation()}>
        <div className="bottom-sheet-handle" />

        <div className="bottom-sheet-title">{info.name}</div>
        {isSub && <div className="sheet-subtitle">Sub for {originalName}</div>}

        {info.what && <p className="sheet-what">{info.what}</p>}
        {info.cues.length > 0 && (
          <ul className="warmup-cues sheet-cues">
            {info.cues.map((c, i) => <li key={i}>{c}</li>)}
          </ul>
        )}
        <a className="warmup-watch tap" href={info.video} target="_blank" rel="noopener noreferrer">
          <PlayCircle size={20} strokeWidth={1.75} aria-hidden="true" />
          Watch form
        </a>
        {info.notes && !isSub && <p className="sheet-note" style={{ marginTop: 12 }}>{info.notes}</p>}

        {exercise.subs?.length > 0 && (
          <>
            <div className="section-title">Swap exercise</div>
            <div className="sub-buttons">
              <button
                className={`sub-btn ${!isSub ? 'active' : ''}`}
                onClick={handleUseOriginal}
              >
                <span className="sub-btn-icon"><Dumbbell size={22} strokeWidth={1.75} /></span>
                <span className="sub-btn-text">
                  <div className="sub-btn-label">Original</div>
                  <div className="sub-btn-name">{originalName}</div>
                </span>
                {!isSub && <Check size={22} strokeWidth={1.75} color="var(--accent)" />}
              </button>

              {exercise.subs.map((sub, idx) => (
                <button
                  key={idx}
                  className={`sub-btn ${activeSubIndex === idx ? 'active' : ''}`}
                  onClick={() => handleSub(idx)}
                >
                  <span className="sub-btn-icon"><Repeat size={22} strokeWidth={1.75} /></span>
                  <span className="sub-btn-text">
                    <div className="sub-btn-label">Sub {idx + 1}</div>
                    <div className="sub-btn-name">{subName(sub)}</div>
                  </span>
                  {activeSubIndex === idx && <Check size={22} strokeWidth={1.75} color="var(--accent)" />}
                </button>
              ))}
            </div>
          </>
        )}

        <button className="btn btn-secondary btn-full mt-16" onClick={onClose} style={{ marginBottom: 8 }}>
          Done
        </button>
      </div>
    </div>
  )
}
