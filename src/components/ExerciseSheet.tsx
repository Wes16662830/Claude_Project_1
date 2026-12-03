import { useEffect, useState, type CSSProperties } from 'react'
import type { CustomExercise } from '../data/profile'
import { loadExerciseDb, findExercise, EX_IMG_BASE, type ExDbEntry, type DayBias } from '../data/exerciseLibrary'

function videoLink(name: string) {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to ${name} exercise form`)}`
}

const chip: CSSProperties = {
  fontSize: 11, padding: '3px 9px', borderRadius: 20, background: '#1a1a1a', border: '1px solid #2a2a2a', color: '#bbb',
}

// Full-screen exercise card: picture (start/end positions), muscles, how-to,
// the programme's prescription, notes and substitutions.
export function ExerciseSheet({ exercise, onClose, bias }: { exercise: CustomExercise; onClose: () => void; bias?: DayBias }) {
  const [shown, setShown] = useState<CustomExercise>(exercise)
  const [match, setMatch] = useState<ExDbEntry | null | undefined>(undefined)
  const [err, setErr] = useState(false)
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    let live = true
    setMatch(undefined); setErr(false); setFrame(0)
    loadExerciseDb()
      .then(db => { if (live) setMatch(findExercise(shown.name, db, bias)) })
      .catch(() => { if (live) { setErr(true); setMatch(null) } })
    return () => { live = false }
  }, [shown.name, bias])

  // Alternate start/end photos so it reads like a short demo
  useEffect(() => {
    if (!match || match.images.length < 2) return
    const t = setInterval(() => setFrame(f => (f + 1) % match.images.length), 1100)
    return () => clearInterval(t)
  }, [match])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const isSub = shown !== exercise
  const prescription = [
    exercise.warmup && exercise.warmup !== '0' ? `${exercise.warmup} warm-up` : '',
    [exercise.sets && `${exercise.sets} sets`, exercise.reps && `${exercise.reps} reps`].filter(Boolean).join(' × '),
    exercise.load ? `load ${exercise.load}` : '',
    exercise.rpe && exercise.rpe.toUpperCase() !== 'N/A' ? `RPE ${exercise.rpe}` : '',
    exercise.rest ? `rest ${exercise.rest}` : '',
  ].filter(Boolean)

  return (
    <div
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: '#000c', zIndex: 1000, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        role="dialog" aria-label={shown.name}
        style={{
          background: '#111', width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto',
          borderRadius: '18px 18px 0 0', border: '1px solid #222', padding: '16px 18px 28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 12 }}>
          <div style={{ flex: 1 }}>
            {isSub && (
              <button onClick={() => setShown(exercise)} style={{ background: 'none', border: 'none', color: '#4a9fd4', fontSize: 12, padding: 0, marginBottom: 4, cursor: 'pointer' }}>
                ← back to {exercise.name}
              </button>
            )}
            <div style={{ fontSize: 20, fontWeight: 800, color: '#f0ede8', lineHeight: 1.2 }}>{shown.name}</div>
            {match && match.name.toLowerCase() !== shown.name.toLowerCase() && (
              <div style={{ fontSize: 11, color: '#666', marginTop: 3 }}>Shown as: {match.name}</div>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" style={{ background: '#1e1e1e', border: 'none', color: '#aaa', width: 32, height: 32, borderRadius: 16, fontSize: 16, cursor: 'pointer', flexShrink: 0 }}>✕</button>
        </div>

        {/* Picture */}
        <div style={{ background: '#fff', borderRadius: 12, overflow: 'hidden', aspectRatio: '4 / 3', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 12, position: 'relative' }}>
          {match === undefined && <div style={{ color: '#888', fontSize: 13 }}>Loading picture…</div>}
          {match && match.images.length > 0 && (
            <>
              <img
                src={EX_IMG_BASE + match.images[frame]}
                alt={`${match.name} — position ${frame + 1}`}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
              {match.images.length > 1 && (
                <div style={{ position: 'absolute', bottom: 8, right: 10, fontSize: 10, fontWeight: 700, color: '#fff', background: '#000a', padding: '2px 8px', borderRadius: 10 }}>
                  {frame === 0 ? 'START' : 'FINISH'}
                </div>
              )}
            </>
          )}
          {match === null && (
            <div style={{ textAlign: 'center', padding: 20, color: '#555', fontSize: 13, lineHeight: 1.6 }}>
              {err ? 'Couldn’t load pictures — check your connection.' : 'No picture for this one yet.'}<br />
              <a href={videoLink(shown.name)} target="_blank" rel="noopener noreferrer" style={{ color: '#d63b2f', fontWeight: 700 }}>▶ Watch a demo video</a>
            </div>
          )}
        </div>

        {/* Programme prescription */}
        {!isSub && prescription.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 12 }}>
            {prescription.map(p => <span key={p} style={{ ...chip, color: '#e8962a', borderColor: '#e8962a44' }}>{p}</span>)}
          </div>
        )}

        {/* Muscles */}
        {match && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
            {match.primaryMuscles.map(m => <span key={m} style={{ ...chip, color: '#f0ede8', background: '#a855f733', borderColor: '#a855f766' }}>{m}</span>)}
            {match.secondaryMuscles.map(m => <span key={m} style={chip}>{m}</span>)}
          </div>
        )}

        {/* Programme notes */}
        {!isSub && exercise.notes && (
          <div style={{ fontSize: 13, color: '#ddd', lineHeight: 1.6, background: '#1a1400', borderLeft: '3px solid #e8962a', borderRadius: 6, padding: '10px 12px', marginBottom: 14 }}>
            {exercise.notes}
          </div>
        )}

        {/* How-to */}
        {match && match.instructions.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 6 }}>How to do it</div>
            <ol style={{ margin: 0, paddingLeft: 18, color: '#bbb', fontSize: 13, lineHeight: 1.65 }}>
              {match.instructions.map((s, i) => <li key={i} style={{ marginBottom: 4 }}>{s}</li>)}
            </ol>
          </div>
        )}

        {/* Substitutions */}
        {!isSub && exercise.subs && exercise.subs.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#888', textTransform: 'uppercase', letterSpacing: '0.6px', marginBottom: 6 }}>Substitutions — tap to see</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {exercise.subs.map(s => (
                <button key={s} onClick={() => setShown({ name: s, sets: '', reps: '' })}
                  style={{ ...chip, cursor: 'pointer', color: '#4a9fd4', borderColor: '#4a9fd444' }}>{s} ›</button>
              ))}
            </div>
          </div>
        )}

        <a href={videoLink(shown.name)} target="_blank" rel="noopener noreferrer"
          style={{ display: 'block', textAlign: 'center', fontSize: 13, color: '#aaa', textDecoration: 'none', border: '1px solid #2a2a2a', borderRadius: 10, padding: '10px' }}>
          ▶ Watch a demo video
        </a>
        <div style={{ fontSize: 9, color: '#444', textAlign: 'center', marginTop: 10 }}>Pictures & how-to: Free Exercise DB (public domain)</div>
      </div>
    </div>
  )
}

// Tappable exercise rows for a session
export function ExerciseList({ exercises, compact = false, bias }: { exercises: CustomExercise[]; compact?: boolean; bias?: DayBias }) {
  const [open, setOpen] = useState<CustomExercise | null>(null)
  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 4 : 6 }}>
        {exercises.map((ex, i) => {
          const sr = [ex.sets, ex.reps].filter(Boolean).join(' × ')
          const meta = [ex.rpe && ex.rpe.toUpperCase() !== 'N/A' ? `RPE ${ex.rpe}` : '', ex.rest].filter(Boolean).join(' · ')
          return (
            <button
              key={i}
              onClick={() => setOpen(ex)}
              style={{
                display: 'flex', alignItems: 'center', gap: 10, width: '100%', textAlign: 'left', cursor: 'pointer',
                background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: 10,
                padding: compact ? '7px 10px' : '11px 12px', color: '#f0ede8',
              }}
            >
              <span style={{ fontSize: compact ? 15 : 18 }}>🖼️</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: compact ? 12 : 14, fontWeight: 600, lineHeight: 1.3 }}>{ex.name}</span>
                {(sr || meta) && (
                  <span style={{ display: 'block', fontSize: 11, color: '#888', marginTop: 2 }}>
                    {sr}{sr && meta ? ' · ' : ''}{meta}
                  </span>
                )}
              </span>
              <span style={{ color: '#555', fontSize: 14 }}>›</span>
            </button>
          )
        })}
      </div>
      {open && <ExerciseSheet exercise={open} onClose={() => setOpen(null)} bias={bias} />}
    </>
  )
}
