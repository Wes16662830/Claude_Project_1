// On-device import of a training-program spreadsheet (.xlsx) into a
// CustomProgram. Runs entirely in the browser — the file never leaves the
// user's device and nothing is bundled with the app.
//
// Expected layout (per sheet = one phase/block):
//   a "Week N" row, then rows of: [Day label?, Exercise, Warm-up sets,
//   Working sets, Reps, Load, RPE, Rest, Substitution 1, Substitution 2, Notes]
// The day label appears on the first exercise row of each day.

import type { CustomProgram, CustomDay, CustomExercise } from './profile'

export type Cell = string | number | boolean | Date | null | undefined
export type Row = Cell[]

// Spreadsheet apps often turn ranges like "2-3" or "8-10" into dates.
// Turn those back into the range the author typed.
function cellText(c: Cell): string {
  if (c === null || c === undefined) return ''
  if (c instanceof Date) return `${c.getUTCMonth() + 1}-${c.getUTCDate()}`
  if (typeof c === 'number') return Number.isInteger(c) ? String(c) : String(+c.toFixed(2))
  return String(c).trim()
}

// Same, for numeric columns where the date was saved as a raw Excel serial
// number (e.g. 44782 → 9 Aug 2022 → "8-9"). Only applied to range-style
// columns, and only to serials in a plausible date window (2000–2050).
function rangeText(c: Cell): string {
  if (typeof c === 'number' && Number.isInteger(c) && c >= 36526 && c <= 54789) {
    const d = new Date(Date.UTC(1899, 11, 30) + c * 86400000)
    return `${d.getUTCMonth() + 1}-${d.getUTCDate()}`
  }
  return cellText(c)
}

const WEEK_RE = /^week\s*(\d+)/i

// Column positions, read from the header row when present (layouts differ:
// some sheets have a Load column, some don't).
interface Cols { name: number; warmup: number; sets: number; reps: number; load: number; rpe: number; rest: number; subs: number[]; notes: number }
const DEFAULT_COLS: Cols = { name: 1, warmup: 2, sets: 3, reps: 4, load: 5, rpe: 6, rest: 7, subs: [8, 9], notes: 10 }

function colsFromHeader(row: Row): Cols | null {
  const h = row.map(c => cellText(c).toLowerCase())
  const find = (re: RegExp) => h.findIndex(t => re.test(t))
  const name = find(/^exercise/)
  if (name < 0) return null
  const subs = h.map((t, i) => (/^sub/.test(t) ? i : -1)).filter(i => i >= 0)
  return {
    name,
    warmup: find(/warm/),
    sets: find(/working|^sets?$/),
    reps: find(/^reps?/),
    load: find(/^load|weight/),
    rpe: find(/rpe|rir|intensity/),
    rest: find(/^rest/),
    subs,
    notes: find(/^notes?/),
  }
}

export function parseProgramSheets(
  sheets: { name: string; rows: Row[] }[],
  programName: string,
): CustomProgram {
  const days: CustomDay[] = []

  for (const sheet of sheets) {
    // "4x - Phase 2" → "Phase 2"; otherwise use the sheet name
    const raw = (sheet.name.split(' - ').pop() || sheet.name).trim()
    const phase = /^sheet\s*\d*$/i.test(raw) ? `Block ${sheets.indexOf(sheet) + 1}` : raw
    let week: string | null = null
    let current: CustomDay | null = null
    let cols: Cols = DEFAULT_COLS
    const at = (row: Row, i: number) => (i >= 0 ? row[i] : null)
    const clean = (t: string) => t.replace(/\s*\n\s*/g, ' ').trim()

    for (const row of sheet.rows) {
      const a = cellText(row[0])

      const wk = a.match(WEEK_RE)
      if (wk) { week = wk[1]; current = null; cols = colsFromHeader(row) ?? cols; continue }
      if (!week) continue                      // intro/notes before the first week
      const b = cellText(at(row, cols.name))
      if (!b || /^exercise$/i.test(b)) continue // header or note-only rows

      if (a) {
        current = { name: `${phase} · Wk ${week} · ${a}`, exercises: [] }
        days.push(current)
      }
      if (!current) continue

      const subs = cols.subs.map(i => clean(cellText(row[i]))).filter(s => s && s.toUpperCase() !== 'N/A')
      const ex: CustomExercise = {
        name: clean(b),
        sets: rangeText(at(row, cols.sets)),
        reps: rangeText(at(row, cols.reps)),
        rest: cellText(at(row, cols.rest)).replace(/^~\s*/, ''),
        notes: clean(cellText(at(row, cols.notes))),
        warmup: rangeText(at(row, cols.warmup)),
        load: cellText(at(row, cols.load)),
        rpe: rangeText(at(row, cols.rpe)),
        subs,
      }
      current.exercises.push(ex)
    }
  }

  return { name: programName, days }
}

// ---------------------------------------------------------------------------
// Simple "day block" layout: a header row [ , SETS, REPS, SET #1 …], then per
// day a heading row ("PUSH DAY 1", "Leg Day 2") followed by exercise rows of
// [Exercise, Sets, Reps]. A row containing only "&" joins the exercises either
// side into a superset; a "GIANT SET:" row starts a giant set; blank rows
// separate exercises. One sheet per week.
// ---------------------------------------------------------------------------
const DAY_RE = /^(push|pull|legs?|upper|lower|full[\s-]*body|arms?|chest|back|shoulders?)\b.*\bday\b/i

export function isSimpleLayout(sheets: { rows: Row[] }[]): boolean {
  return sheets.some(s => s.rows.slice(0, 5).some(r =>
    /^sets$/i.test(cellText(r[1])) && /^reps$/i.test(cellText(r[2]))))
}

// Plain-English hints for common shorthand in the reps column
function repHints(reps: string): string {
  const hints: string[] = []
  if (/\brp\b|\d\s*rp\b|rest[\s-]*pause/i.test(reps)) hints.push('RP = rest-pause: hit the reps, rest 10–15s, keep going')
  if (/\+{2,}\s*-{2,}|\+{2,}-+/.test(reps)) hints.push('+++--- = ascending then descending weight')
  else if (/\+{3,}/.test(reps)) hints.push('+++ = add weight each set/round')
  if (/drop/i.test(reps)) hints.push('Drops = drop set: strip ~20–30% and go again with no rest')
  if (/failure/i.test(reps)) hints.push('Go to technical failure')
  return hints.join(' · ')
}

const titleCase = (s: string) => s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase())

export function parseSimpleSheets(
  sheets: { name: string; rows: Row[] }[],
  programName: string,
): CustomProgram {
  const days: CustomDay[] = []
  for (const sheet of sheets) {
    const wk = sheet.name.match(/week\s*(\d+)/i)
    const weekLabel = wk ? `Wk ${wk[1]}` : sheet.name.trim()
    let day: CustomDay | null = null
    let group: CustomExercise[] = []
    let groupLabel = ''

    const closeGroup = () => {
      if (group.length >= 2) {
        const names = group.map(e => e.name)
        const label = groupLabel || (group.length === 2 ? 'Superset' : 'Giant set')
        group.forEach(e => {
          const others = names.filter(n => n !== e.name)
          const tag = `${label} with ${others.join(' → ')} — no rest between`
          e.notes = e.notes ? `${tag}. ${e.notes}` : tag
        })
      }
      group = []; groupLabel = ''
    }

    let lastWasJoin = false
    for (const row of sheet.rows) {
      const a = cellText(row[0])
      const b = cellText(row[1])
      const c = cellText(row[2])

      if (!a && !b && !c) {                                             // blank row ends a group
        if (groupLabel || !lastWasJoin) { closeGroup(); lastWasJoin = false }
        continue
      }
      if (/^sets$/i.test(b) && /^reps$/i.test(c)) continue                // column header
      if (a && !b && DAY_RE.test(a)) {
        closeGroup(); lastWasJoin = false
        day = { name: `${weekLabel} · ${titleCase(a)}`, exercises: [] }
        days.push(day)
        continue
      }
      if (!day) continue
      if (a === '&') { lastWasJoin = true; continue }                     // superset join
      if (/^giant\s*set/i.test(a) && !b) { closeGroup(); groupLabel = 'Giant set'; lastWasJoin = true; continue }
      if (!a) continue

      const ex: CustomExercise = { name: a.replace(/\s+/g, ' ').trim(), sets: b, reps: c, notes: repHints(c) }
      day.exercises.push(ex)
      // Consecutive exercise rows (no blank) or an "&" keep the group going
      if (!lastWasJoin && group.length && !groupLabel) closeGroup()
      group.push(ex)
      lastWasJoin = !!groupLabel   // inside a giant set every row continues it
    }
    closeGroup()
  }
  return { name: programName, days }
}

// Browser entry point: read every sheet of an .xlsx File and parse it.
export async function importWorkbookFile(file: File): Promise<CustomProgram> {
  const mod = await import('read-excel-file')
  const readXlsxFile = mod.default
  const names = await mod.readSheetNames(file)
  const sheets: { name: string; rows: Row[] }[] = []
  for (const name of names) {
    const rows = (await readXlsxFile(file, { sheet: name })) as unknown as Row[]
    sheets.push({ name, rows })
  }
  const base = file.name.replace(/\.xlsx?$/i, '').replace(/^[0-9a-f]{8}-/i, '').replace(/[_]+/g, ' ').trim()
  return isSimpleLayout(sheets)
    ? parseSimpleSheets(sheets, base || 'Imported Program')
    : parseProgramSheets(sheets, base || 'Imported Program')
}
