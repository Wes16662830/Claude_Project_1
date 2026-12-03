import { useState, type CSSProperties } from 'react'
import { type Profile, type CustomProgram, type CustomDay, type CustomExercise } from '../data/profile'
import { upperLowerTemplate, parseProgramText, encodeProgram, decodeProgram, BUILTIN_PROGRAMS } from '../data/customProgram'

const card: CSSProperties = {
  background: '#111', border: '1px solid #1e1e1e', borderRadius: 12, padding: '20px 24px',
}
const sectionTitle: CSSProperties = {
  fontSize: 14, fontWeight: 700, color: '#aaa', marginBottom: 6,
  textTransform: 'uppercase', letterSpacing: '0.8px',
}
const input: CSSProperties = {
  background: '#0a0a0a', border: '1px solid #2a2a2a', borderRadius: 6,
  padding: '7px 10px', color: '#f0ede8', fontSize: 13, fontFamily: 'inherit',
}
const smallBtn: CSSProperties = {
  background: 'none', border: '1px solid #2a2a2a', borderRadius: 6,
  padding: '6px 12px', color: '#aaa', fontSize: 12, cursor: 'pointer',
}

// Paste-to-import: user pastes their own program text; it parses into days,
// keeping every detail verbatim. Content stays on the device.
function ImportBox({ onImport, label }: { onImport: (text: string) => void; label: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ ...smallBtn, borderColor: '#4a9fd455', color: '#4a9fd4' }}>
        📋 {label}
      </button>
    )
  }
  return (
    <div style={{ width: '100%', marginTop: 10 }}>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder={'Paste your program here — e.g.\n\nUpper A\nBench Press  3 x 6-8  (chest, triceps)  rest 2-3m\nPull-up  3 x 8-10  (back, biceps)\n…\n\nLower A\nSquat  3 x 5  (quads, glutes)\n…'}
        rows={10}
        style={{ ...input, width: '100%', fontFamily: 'ui-monospace, monospace', lineHeight: 1.5, whiteSpace: 'pre' }}
      />
      <div style={{ fontSize: 11, color: '#666', margin: '6px 0 10px', lineHeight: 1.5 }}>
        A short line like “Upper A”, “Lower B”, “Day 1” starts a new day; everything under it is kept exactly as pasted. You can tidy any day afterwards.
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          onClick={() => { if (text.trim()) { onImport(text); setText(''); setOpen(false) } }}
          style={{ ...smallBtn, borderColor: '#2a8c5a', color: '#2a8c5a' }}
        >
          Import
        </button>
        <button onClick={() => { setText(''); setOpen(false) }} style={smallBtn}>Cancel</button>
      </div>
    </div>
  )
}

// Import a program-transfer code created on another device.
function ImportCodeBox({ onImport }: { onImport: (code: string) => boolean }) {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [err, setErr] = useState(false)
  if (!open) {
    return (
      <button onClick={() => setOpen(true)} style={{ ...smallBtn, borderColor: '#a855f755', color: '#a855f7' }}>
        ⬇ Import code
      </button>
    )
  }
  return (
    <div style={{ width: '100%', marginTop: 10 }}>
      <textarea
        value={code}
        onChange={e => { setCode(e.target.value); setErr(false) }}
        placeholder="Paste the code you exported on your other device…"
        rows={4}
        style={{ ...input, width: '100%', fontFamily: 'ui-monospace, monospace', wordBreak: 'break-all' }}
      />
      {err && <div style={{ fontSize: 11, color: '#d63b2f', margin: '6px 0' }}>That code didn’t read as a program. Copy the whole thing and try again.</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button
          onClick={() => { if (onImport(code)) { setCode(''); setOpen(false) } else setErr(true) }}
          style={{ ...smallBtn, borderColor: '#2a8c5a', color: '#2a8c5a' }}
        >
          Load
        </button>
        <button onClick={() => { setCode(''); setErr(false); setOpen(false) }} style={smallBtn}>Cancel</button>
      </div>
    </div>
  )
}

// Reveal a transfer code for the current program, with copy-to-clipboard.
function ExportBox({ program }: { program: CustomProgram }) {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const code = encodeProgram(program)
  if (!open) {
    return <button onClick={() => setOpen(true)} style={{ ...smallBtn, borderColor: '#a855f755', color: '#a855f7' }}>⬆ Export code</button>
  }
  return (
    <div style={{ width: '100%', marginTop: 10 }}>
      <div style={{ fontSize: 11, color: '#666', marginBottom: 6 }}>Copy this and paste it via “Import code” on your other device.</div>
      <textarea readOnly value={code} rows={4} onFocus={e => e.currentTarget.select()}
        style={{ ...input, width: '100%', fontFamily: 'ui-monospace, monospace', wordBreak: 'break-all' }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button
          onClick={async () => { try { await navigator.clipboard.writeText(code); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* select-and-copy fallback */ } }}
          style={{ ...smallBtn, borderColor: '#2a8c5a', color: '#2a8c5a' }}
        >
          {copied ? '✓ Copied' : 'Copy code'}
        </button>
        <button onClick={() => setOpen(false)} style={smallBtn}>Done</button>
      </div>
    </div>
  )
}

function ActiveProgramEditor({ profile, onSetCustomProgram }: { profile: Profile; onSetCustomProgram: (program: CustomProgram | null) => void }) {
  const program = profile.customProgram
  const [openDay, setOpenDay] = useState<number | null>(null)

  const commit = (p: CustomProgram) => onSetCustomProgram(p)

  if (!program) {
    return (
      <div style={card}>
        <div style={sectionTitle}>Build or paste a program</div>
        <div style={{ fontSize: 12, color: '#666', marginBottom: 16, lineHeight: 1.6 }}>
          Load your own program (e.g. an Upper/Lower split). It saves only on this device — nothing is uploaded or shared.
          The fastest way is to <b style={{ color: '#4a9fd4' }}>paste it from your own copy</b>. Once added, select <b style={{ color: '#e8962a' }}>Custom Program</b> in Workout Mode and it cycles across your training days.
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
          <ImportBox label="Paste my program" onImport={t => commit(parseProgramText(t))} />
          <ImportCodeBox onImport={code => { const p = decodeProgram(code); if (p) { commit(p); return true } return false }} />
          <button
            onClick={() => commit(upperLowerTemplate())}
            style={{ ...smallBtn, borderColor: '#e8962a', color: '#e8962a' }}
          >
            + Upper/Lower template
          </button>
          <button
            onClick={() => commit({ name: 'My Program', days: [{ name: 'Day 1', exercises: [{ name: '', sets: '', reps: '', rest: '', notes: '' }] }] })}
            style={smallBtn}
          >
            + Start blank
          </button>
        </div>
      </div>
    )
  }

  const setName = (name: string) => commit({ ...program, name })

  const setDay = (di: number, day: CustomDay) =>
    commit({ ...program, days: program.days.map((d, i) => i === di ? day : d) })

  const addDay = () =>
    commit({ ...program, days: [...program.days, { name: `Day ${program.days.length + 1}`, exercises: [{ name: '', sets: '', reps: '', rest: '', notes: '' }] }] })

  const removeDay = (di: number) =>
    commit({ ...program, days: program.days.filter((_, i) => i !== di) })

  const setExercise = (di: number, ei: number, ex: CustomExercise) => {
    const day = program.days[di]
    setDay(di, { ...day, exercises: day.exercises.map((e, i) => i === ei ? ex : e) })
  }
  const addExercise = (di: number) => {
    const day = program.days[di]
    setDay(di, { ...day, exercises: [...day.exercises, { name: '', sets: '', reps: '', rest: '', notes: '' }] })
  }
  const removeExercise = (di: number, ei: number) => {
    const day = program.days[di]
    setDay(di, { ...day, exercises: day.exercises.filter((_, i) => i !== ei) })
  }

  return (
    <div style={card}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6, flexWrap: 'wrap', gap: 8 }}>
        <div style={sectionTitle}>Active program</div>
        <button
          onClick={() => { if (confirm('Delete this custom program? This cannot be undone.')) onSetCustomProgram(null) }}
          style={{ ...smallBtn, borderColor: '#d63b2f55', color: '#d63b2f' }}
        >
          Delete program
        </button>
      </div>
      <div style={{ fontSize: 12, color: '#666', marginBottom: 14, lineHeight: 1.6 }}>
        Saved only on this device. Days cycle across your training days (Mon/Tue/Thu/Sat/Sun). Select
        <b style={{ color: '#e8962a' }}> Custom Program</b> in Workout Mode to use it.
      </div>

      {/* Move between your own devices */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start', marginBottom: 18 }}>
        <ExportBox program={program} />
        <ImportCodeBox onImport={code => { const p = decodeProgram(code); if (p) { commit(p); return true } return false }} />
      </div>

      <label style={{ fontSize: 11, color: '#888', textTransform: 'uppercase', letterSpacing: '0.6px' }}>Program name</label>
      <input style={{ ...input, width: '100%', marginTop: 6, marginBottom: 18 }} value={program.name} onChange={e => setName(e.target.value)} placeholder="e.g. Upper / Lower" />

      {program.days.map((day, di) => (
        <div key={di} style={{ border: '1px solid #1e1e1e', borderRadius: 10, padding: openDay === di ? '14px' : '8px 10px', marginBottom: 8, background: '#0d0d0d' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: openDay === di ? 12 : 0 }}>
            <button
              onClick={() => setOpenDay(openDay === di ? null : di)}
              aria-label={openDay === di ? 'Collapse day' : 'Expand day'}
              style={{ background: 'none', border: 'none', color: '#777', cursor: 'pointer', fontSize: 12, padding: '0 2px', transform: openDay === di ? 'rotate(90deg)' : 'none' }}
            >▶</button>
            <input
              style={{ ...input, flex: 1, fontWeight: 700, color: '#e8962a' }}
              value={day.name}
              onChange={e => setDay(di, { ...day, name: e.target.value })}
              placeholder="Day name (e.g. Upper A)"
            />
            {openDay !== di && <span style={{ fontSize: 11, color: '#555', flexShrink: 0 }}>{day.raw !== undefined ? 'text' : `${day.exercises.length} ex`}</span>}
            <button onClick={() => removeDay(di)} style={{ ...smallBtn, borderColor: '#d63b2f44', color: '#d63b2f' }}>✕</button>
          </div>

          {openDay === di && (day.raw !== undefined ? (
            // Imported / free-text day — editable block, keeps all detail verbatim
            <textarea
              value={day.raw}
              onChange={e => setDay(di, { ...day, raw: e.target.value })}
              rows={Math.min(14, Math.max(4, day.raw.split('\n').length + 1))}
              style={{ ...input, width: '100%', fontFamily: 'ui-monospace, monospace', lineHeight: 1.6, whiteSpace: 'pre' }}
              placeholder="Exercises, muscles, sets, reps, cues…"
            />
          ) : (
            <>
              {/* Exercise header */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 48px 60px 60px 24px', gap: 6, fontSize: 10, color: '#555', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4, padding: '0 2px' }}>
                <span>Exercise</span><span>Sets</span><span>Reps</span><span>Rest</span><span />
              </div>

              {day.exercises.map((ex, ei) => (
                <div key={ei} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 48px 60px 60px 24px', gap: 6, alignItems: 'center' }}>
                    <input style={input} value={ex.name} onChange={e => setExercise(di, ei, { ...ex, name: e.target.value })} placeholder="Exercise" />
                    <input style={{ ...input, textAlign: 'center' }} value={ex.sets} onChange={e => setExercise(di, ei, { ...ex, sets: e.target.value })} placeholder="3" />
                    <input style={{ ...input, textAlign: 'center' }} value={ex.reps} onChange={e => setExercise(di, ei, { ...ex, reps: e.target.value })} placeholder="8-10" />
                    <input style={{ ...input, textAlign: 'center' }} value={ex.rest ?? ''} onChange={e => setExercise(di, ei, { ...ex, rest: e.target.value })} placeholder="2m" />
                    <button onClick={() => removeExercise(di, ei)} style={{ background: 'none', border: 'none', color: '#d63b2f', fontSize: 14, cursor: 'pointer', padding: 0 }}>✕</button>
                  </div>
                  <input
                    style={{ ...input, width: '100%', marginTop: 4, fontSize: 12, color: '#999' }}
                    value={ex.notes ?? ''}
                    onChange={e => setExercise(di, ei, { ...ex, notes: e.target.value })}
                    placeholder="Notes (optional) — tempo, cues, superset…"
                  />
                </div>
              ))}

              <button onClick={() => addExercise(di)} style={{ ...smallBtn, marginTop: 4 }}>+ Exercise</button>
            </>
          ))}
        </div>
      ))}

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <button onClick={addDay} style={{ ...smallBtn, borderColor: '#e8962a55', color: '#e8962a' }}>+ Add day</button>
        <ImportBox label="Paste more days" onImport={t => {
          const parsed = parseProgramText(t, program.name)
          commit({ ...program, days: [...program.days, ...parsed.days] })
        }} />
      </div>
    </div>
  )
}

interface Props {
  profile: Profile
  onSetCustomProgram: (program: CustomProgram | null) => void
  onSetProgramLibrary: (library: CustomProgram[], active?: CustomProgram | null) => void
}

// Gym Programs: import spreadsheets (parsed on this device), keep a library of
// programs, pick the active one, and edit it below.
export default function CustomProgramEditor({ profile, onSetCustomProgram, onSetProgramLibrary }: Props) {
  const library = profile.programLibrary ?? []
  const active = profile.customProgram
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  // Edits to the active program also update its saved copy in the library
  const setActive = (p: CustomProgram | null) => {
    if (!p) { onSetCustomProgram(null); return }
    const idx = active ? library.findIndex(l => l.name === active.name) : -1
    if (idx >= 0) { const lib = library.slice(); lib[idx] = p; onSetProgramLibrary(lib, p) }
    else onSetCustomProgram(p)
  }

  const onFiles = async (files: File[]) => {
    if (!files.length) return
    setBusy(true); setStatus('')
    try {
      const { importWorkbookFile } = await import('../data/workbookImport')
      const imported: CustomProgram[] = []
      for (const f of files) {
        const p = await importWorkbookFile(f)
        if (p.days.length) imported.push(p)
      }
      if (!imported.length) { setStatus('No program days found in that file.'); return }
      const names = new Set(imported.map(p => p.name))
      const lib = [...library.filter(l => !names.has(l.name)), ...imported]
      const refreshActive = active && names.has(active.name) ? imported.find(p => p.name === active.name)! : undefined
      onSetProgramLibrary(lib, refreshActive ?? (active ? undefined : imported[0]))
      setStatus(`Imported ${imported.map(p => `${p.name} (${p.days.length} days)`).join(', ')}`)
    } catch {
      setStatus('That file couldn’t be read — make sure it’s an .xlsx spreadsheet.')
    } finally {
      setBusy(false)
    }
  }

  const inLibrary = active ? library.some(l => l.name === active.name) : true
  const runningName = (active ?? BUILTIN_PROGRAMS[0])?.name

  return (
    <>
      <div style={card}>
        <div style={sectionTitle}>Gym Programs</div>
        <div style={{ fontSize: 12, color: '#666', marginBottom: 14, lineHeight: 1.6 }}>
          Import program spreadsheets you own (.xlsx — e.g. a 4x / 5x / 6x PPL). They’re read on this device only — nothing is uploaded.
          Pick one, then choose <b style={{ color: '#e8962a' }}>Gym Program</b> in Workout Mode (or 💪 Gym on the Today tab).
        </div>

        {/* Built-in programs — ready to go, no import needed */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
          {BUILTIN_PROGRAMS.map(p => {
            const isActive = runningName === p.name
            const exCount = p.days.reduce((n, d) => n + d.exercises.length, 0)
            return (
              <div key={p.name} style={{
                display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10,
                background: isActive ? '#e8962a14' : '#0d0d0d', border: `1px solid ${isActive ? '#e8962a66' : '#1e1e1e'}`,
              }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: isActive ? '#e8962a' : '#f0ede8' }}>
                    {p.name} <span style={{ fontSize: 9, fontWeight: 800, color: '#2a8c5a', border: '1px solid #2a8c5a55', borderRadius: 4, padding: '1px 5px', marginLeft: 4, verticalAlign: 'middle' }}>BUILT-IN</span>
                  </div>
                  <div style={{ fontSize: 11, color: '#666' }}>{p.days.length} days · {exCount} exercises</div>
                </div>
                {isActive
                  ? <span style={{ fontSize: 10, fontWeight: 800, color: '#e8962a', letterSpacing: '0.6px' }}>ACTIVE</span>
                  : <button onClick={() => onSetProgramLibrary(library, p)} style={{ ...smallBtn, borderColor: '#e8962a66', color: '#e8962a' }}>Use</button>}
              </div>
            )
          })}
        </div>

        <label style={{ ...smallBtn, display: 'inline-block', borderColor: '#2a8c5a', color: '#2a8c5a', opacity: busy ? 0.6 : 1 }}>
          {busy ? 'Importing…' : '📂 Import spreadsheet(s)'}
          <input
            type="file" multiple disabled={busy}
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            onChange={e => {
              // Copy first: clearing the input empties its live FileList
              const picked = Array.from(e.target.files ?? [])
              e.target.value = ''
              onFiles(picked)
            }}
            style={{ display: 'none' }}
          />
        </label>
        {status && <div style={{ fontSize: 12, color: status.startsWith('Imported') ? '#2a8c5a' : '#d63b2f', marginTop: 10, lineHeight: 1.5 }}>{status}</div>}

        {library.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16 }}>
            {library.map(p => {
              const isActive = active?.name === p.name
              const exCount = p.days.reduce((n, d) => n + d.exercises.length, 0)
              return (
                <div key={p.name} style={{
                  display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 10,
                  background: isActive ? '#e8962a14' : '#0d0d0d', border: `1px solid ${isActive ? '#e8962a66' : '#1e1e1e'}`,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: isActive ? '#e8962a' : '#f0ede8' }}>{p.name}</div>
                    <div style={{ fontSize: 11, color: '#666' }}>{p.days.length} days{exCount ? ` · ${exCount} exercises` : ''}</div>
                  </div>
                  {isActive
                    ? <span style={{ fontSize: 10, fontWeight: 800, color: '#e8962a', letterSpacing: '0.6px' }}>ACTIVE</span>
                    : <button onClick={() => onSetProgramLibrary(library, p)} style={{ ...smallBtn, borderColor: '#e8962a66', color: '#e8962a' }}>Use</button>}
                  <button
                    onClick={() => {
                      if (!confirm(`Remove “${p.name}” from this device?`)) return
                      const lib = library.filter(l => l !== p)
                      onSetProgramLibrary(lib, isActive ? (lib[0] ?? null) : undefined)
                    }}
                    aria-label={`Remove ${p.name}`}
                    style={{ ...smallBtn, borderColor: '#d63b2f44', color: '#d63b2f' }}
                  >✕</button>
                </div>
              )
            })}
          </div>
        )}

        {active && !inLibrary && (
          <button onClick={() => onSetProgramLibrary([...library, active], active)} style={{ ...smallBtn, marginTop: 12 }}>
            + Save “{active.name}” to library
          </button>
        )}
      </div>

      <ActiveProgramEditor profile={profile} onSetCustomProgram={setActive} />
    </>
  )
}
