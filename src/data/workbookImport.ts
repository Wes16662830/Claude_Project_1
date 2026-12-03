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

const WEEK_RE = /^week\s*(\d+)/i

export function parseProgramSheets(
  sheets: { name: string; rows: Row[] }[],
  programName: string,
): CustomProgram {
  const days: CustomDay[] = []

  for (const sheet of sheets) {
    // "4x - Phase 2" → "Phase 2"; otherwise use the sheet name
    const phase = (sheet.name.split(' - ').pop() || sheet.name).trim()
    let week: string | null = null
    let current: CustomDay | null = null

    for (const row of sheet.rows) {
      const a = cellText(row[0])
      const b = cellText(row[1])

      const wk = a.match(WEEK_RE)
      if (wk) { week = wk[1]; current = null; continue }
      if (!week) continue                      // intro/notes before the first week
      if (!b || /^exercise$/i.test(b)) continue // header or note-only rows

      if (a) {
        current = { name: `${phase} · Wk ${week} · ${a}`, exercises: [] }
        days.push(current)
      }
      if (!current) continue

      const subs = [cellText(row[8]), cellText(row[9])].filter(s => s && s.toUpperCase() !== 'N/A')
      const ex: CustomExercise = {
        name: b,
        sets: cellText(row[3]),
        reps: cellText(row[4]),
        rest: cellText(row[7]).replace(/^~\s*/, ''),
        notes: cellText(row[10]),
        warmup: cellText(row[2]),
        load: cellText(row[5]),
        rpe: cellText(row[6]),
        subs,
      }
      current.exercises.push(ex)
    }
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
  return parseProgramSheets(sheets, base || 'Imported Program')
}
