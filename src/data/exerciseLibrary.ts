// Exercise pictures + how-to from the open Free Exercise DB
// (github.com/yuhonas/free-exercise-db — Unlicense / public domain).
// Loaded on demand at runtime and cached by the service worker, so it adds
// nothing to the app bundle and works offline after first use.

export interface ExDbEntry {
  id: string
  name: string
  equipment: string | null
  level: string
  category?: string
  primaryMuscles: string[]
  secondaryMuscles: string[]
  instructions: string[]
  images: string[]
}

const DB_URL = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json'
export const EX_IMG_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/'

export interface ExIndex {
  items: { entry: ExDbEntry; tokens: Set<string> }[]
  idf: Map<string, number>
  byName: Map<string, ExDbEntry>
}

export function buildIndex(list: ExDbEntry[]): ExIndex {
  const items = list.map(entry => ({ entry, tokens: new Set(tokenize(entry.name)) }))
  const df = new Map<string, number>()
  for (const { tokens } of items) for (const t of tokens) df.set(t, (df.get(t) ?? 0) + 1)
  const idf = new Map<string, number>()
  for (const [t, n] of df) idf.set(t, Math.log(1 + items.length / n))
  const byName = new Map(list.map(e => [e.name.toLowerCase(), e]))
  return { items, idf, byName }
}

let dbPromise: Promise<ExIndex> | null = null
export function loadExerciseDb(): Promise<ExIndex> {
  if (!dbPromise) {
    dbPromise = fetch(DB_URL)
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json() as Promise<ExDbEntry[]> })
      .then(buildIndex)
      .catch(err => { dbPromise = null; throw err })
  }
  return dbPromise
}

// Phrase-level rewrites applied before tokenising (order matters).
const PHRASES: [RegExp, string][] = [
  [/\b[a-d]\d\s*[:.]\s*/g, ' '],                  // superset labels "A1:" / "A1."
  [/\b[a-z]\d-style\b/g, ' '],                    // "N1-Style"
  [/\(.*?\)/g, ' '],                              // parentheticals
  [/\bstatic stretch\b/g, ' stretch '],
  [/\bwall[\s-]*balls?\b/g, ' wallball '],        // no DB entry → video fallback
  [/\bburpees?([\s-]*broad[\s-]*jumps?)?\b/g, ' burpeebj '],
  [/\bmachine (low )?rows?\b|\bchest[\s-]*supported (machine )?rows?\b/g, ' leverage iso row '],
  [/\balternating\b/g, ' alternate '],
  // gym slang → standard names
  [/\bhyper[\s-]*extensions?\b|\bhyper(s)?\b/g, ' hyperextension '],
  [/\bsides?\b(?!\s*(laterals?|delts?|bends?|planks?|steps?|lunges?|lying|jackknife))/g, ' side lateral raise '],
  [/\brears?\b(?!\s*(delts?|lunges?|lateral|foot|feet))/g, ' rear delt fly '],
  [/\bstiffs?\b(?![\s-]*leg)/g, ' stiff leg deadlift '],
  [/\bdeads\b/g, ' deadlift '],
  [/\bsumos\b/g, ' sumo deadlift '],
  [/\bskulls\b/g, ' skullcrusher '],
  [/\bfrench press\b/g, ' overhead tricep extension '],
  [/\bcoffin press\b/g, ' barbell bench press '],
  [/\bbus drivers?\b/g, ' car drivers '],
  [/\bmeadows row\b/g, ' one arm dumbbell row '],
  [/\bsis+y\b/g, ' sissy '],
  [/\bparital\b/g, ' partial '],
  [/\b(dead|towel|bar)\s*hangs?\b/g, ' deadhang '],          // no DB entry → video fallback
  [/\bv[\s-]*ups?\b/g, ' jackknife situp '],
  [/\bknees? to chest\b/g, ' exercise ball pull in '],
  [/\bpreacher\b(?!\s*curl)/g, ' preacher curl '],
  [/\binc\b/g, ' incline '],
  [/\bflat\s+(db|dumbbell)\s+press\b/g, ' dumbbell bench press '],
  [/\bpendlay\b/g, ' bent over barbell '],
  [/\bkroc\b/g, ' one arm dumbbell '],
  [/\blarsen\b/g, ' barbell bench '],
  [/\bpress[\s-]*arounds?\b/g, ' cable crossover '],
  [/\bpress[\s-]*downs?\b|\bpush[\s-]*downs?\b/g, ' pushdown '],
  [/\breverse pec deck\b/g, ' reverse machine fly '],
  [/\bpec\s*deck\b/g, ' butterfly '],
  [/\bbayesian\b/g, ' '],
  [/\bjm press\b/g, ' jm press '],
  [/\brdls?\b/g, ' romanian deadlift '],
  [/\bsldl\b/g, ' stiff leg deadlift '],
  [/\bohp\b/g, ' overhead press '],
  [/\bdbs?\b/g, ' dumbbell '],
  [/\bbb\b/g, ' barbell '],
  [/\bkbs?\b/g, ' kettlebell '],
  [/\bez[\s-]*bar\b/g, ' ez bar '],
  [/\bpull[\s-]*ups?\b|\bpullups?\b/g, ' pullup '],
  [/\bchin[\s-]*ups?\b|\bchinups?\b/g, ' chinup '],
  [/\bpush[\s-]*ups?\b|\bpushups?\b/g, ' pushup '],
  [/\bpull[\s-]*downs?\b|\bpulldowns?\b/g, ' pulldown '],
  [/\bstep[\s-]*ups?\b/g, ' step up '],
  [/\bsit[\s-]*ups?\b/g, ' situp '],
  [/\bskull[\s-]*crushers?\b/g, ' skullcrusher '],
  [/\bhip[\s-]*thrusts?\b/g, ' hip thrust '],
  [/\bgood[\s-]*mornings?\b/g, ' good morning '],
  [/\bflyes?\b|\bflys?\b/g, ' fly '],
  [/\bfacepulls?\b|\bface\s+pulls?\b/g, ' face pull '],
  [/\b1[\s-]*arm\b|\bsingle[\s-]*arm\b|\bone[\s-]*arm\b/g, ' one arm '],
  [/\b1[\s-]*leg\b|\bsingle[\s-]*leg\b|\bone[\s-]*leg\b/g, ' one leg '],
  [/\btriceps?\b/g, ' tricep '],
  [/\bbiceps?\b/g, ' bicep '],
  [/\bcalf|calves\b/g, ' calf '],
]

const STOP = new Set(['the', 'a', 'an', 'with', 'to', 'and', 'or', 'on', 'of', 'in', 'for', 'slow', 'paused', 'pause',
  'heavy', 'light', 'tempo', 'controlled', 'constant', 'tension', 'top', 'set', 'back', 'off', 'sets', 'x', 'amrap',
  'eccentric', 'accentuated', 'squeeze', 'only', 'bottom', 'half', 'lean', 'feeder', 'failure', 'omni', 'grip',
  'direction', 'myorep', 'medium', 'version', 'up', 'down', 'style', 'modified', 'ladder', 'cheat', 'stretch',
  'drop', 'dropset', 'rest', 'rp', 'run', 'rack', 'ascending', 'descending', 'decending', 'desending', 'century',
  'count', 'neg', 'po', 'hold', 'second', 'sec', 'partial', 'high', 'low', 'rep', 'way', 'full', 'middle',
  'strong', 'focus', 'weight', 'total', 'each', 'giant', 'superset', 'switch', 'same', 'start', 'pick',
  'failure', 'then', 'keep', 'going', 'shoot', 'regular', 'reg', 'lifted', 'overload', 'tibia', 'heavy', 'slow',
  'mid', 'short', 'range', 'only'])

// Words that identify the movement — a match must share at least one.
const MOVES = new Set(['squat', 'deadlift', 'press', 'row', 'curl', 'extension', 'raise', 'fly', 'pulldown', 'pullup',
  'chinup', 'pushup', 'lunge', 'crunch', 'shrug', 'dip', 'thrust', 'bridge', 'plank', 'pullover', 'kickback',
  'skullcrusher', 'pull', 'swing', 'clean', 'snatch', 'jerk', 'step', 'situp', 'rollout', 'twist', 'carry',
  'walk', 'jump', 'butterfly', 'crossover', 'morning', 'hyperextension', 'abduction', 'adduction', 'calf', 'pushdown'])

// Modifiers that change the movement — penalise entries that have them when the query doesn't
const CONFLICT = ['upright', 'lying', 'behind', 'reverse', 'rear', 'legged', 'decline', 'incline', 'band', 'kneeling']

const EQUIP: Record<string, string> = {
  dumbbell: 'dumbbell', barbell: 'barbell', cable: 'cable', machine: 'machine', smith: 'machine',
  band: 'bands', kettlebell: 'kettlebells', ez: 'e-z curl bar',
}

// Canonical picks when the name is just the bare lift
const CANON: Record<string, string> = {
  'deadlift': 'Barbell Deadlift',
  'squat': 'Barbell Squat',
  'back squat': 'Barbell Squat',
  'bench press': 'Barbell Bench Press - Medium Grip',
  'barbell bench press': 'Barbell Bench Press - Medium Grip',
  'barbell bench': 'Barbell Bench Press - Medium Grip',
  'bent over barbell row': 'Bent Over Barbell Row',
  'barbell row': 'Bent Over Barbell Row',
  'one arm dumbbell row': 'One-Arm Dumbbell Row',
  'dumbbell row': 'One-Arm Dumbbell Row',
  'tricep pushdown': 'Triceps Pushdown',
  'reverse machine fly': 'Reverse Machine Flyes',
  'dip': 'Dips - Triceps Version',
  'weighted dip': 'Dips - Triceps Version',
  'lateral raise': 'Side Lateral Raise',
  'dumbbell lateral raise': 'Side Lateral Raise',
  'dumbbell walking lunge': 'Dumbbell Lunges',
  'dumbbell lunge': 'Dumbbell Lunges',
  'romanian deadlift': 'Romanian Deadlift',
  'barbell romanian deadlift': 'Romanian Deadlift',
  'dumbbell romanian deadlift': 'Romanian Deadlift',
  'roman chair leg raise': 'Hanging Leg Raise',
  'leg raise': 'Hanging Leg Raise',
  'pullup': 'Pullups',
  'overhead press': 'Standing Military Press',
  'pushup': 'Pushups',
  'machine fly': 'Butterfly',
  'fly machine': 'Butterfly',
  'sumo deadlift': 'Sumo Deadlift',
  'hyperextension': 'Hyperextensions (Back Extensions)',
  'reverse hyperextension': 'Reverse Hyperextension',
  'incline dumbbell press': 'Incline Dumbbell Press',
  'dumbbell bench press': 'Dumbbell Bench Press',
  'incline bench': 'Barbell Incline Bench Press - Medium Grip',
  'incline barbell': 'Barbell Incline Bench Press - Medium Grip',
  'smith bench': 'Smith Machine Bench Press',
  'sissy squat': 'Weighted Sissy Squat',
  'calf raise': 'Standing Calf Raises',
  'bar squat': 'Barbell Squat',
  'standing overhead press': 'Standing Military Press',
  'machine pulldown': 'Wide-Grip Lat Pulldown',
  'trap bar carry': "Farmer's Walk",
  'suitcase carry': "Farmer's Walk",
  'dumbbell suitcase carry': "Farmer's Walk",
  'reverse smith': 'Smith Machine Bench Press',
}

function singular(t: string) {
  if (t.length > 4 && t.endsWith('es') && !t.endsWith('ses')) return t.slice(0, -2)
  if (t.length > 3 && t.endsWith('s') && !t.endsWith('ss')) return t.slice(0, -1)
  return t
}

export function tokenize(name: string): string[] {
  let s = ` ${name.toLowerCase()} `
  for (const [re, rep] of PHRASES) s = s.replace(re, rep)
  return s.replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/)
    .filter(Boolean).map(singular).filter(t => !STOP.has(t) && !/^\d+$/.test(t))
}

// Which muscles belong to each day type — used to settle ambiguous names
// (e.g. "Smith Pause Sets" on Push day is a bench press, not a squat).
export type DayBias = 'push' | 'pull' | 'legs' | undefined
const GROUP: Record<'push' | 'pull' | 'legs', string[]> = {
  push: ['chest', 'shoulders', 'triceps'],
  pull: ['lats', 'middle back', 'lower back', 'traps', 'biceps', 'forearms', 'shoulders'],
  legs: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors', 'lower back'],
}
export function biasFromTitle(title = ''): DayBias {
  const t = title.toLowerCase()
  if (/\bpush\b|chest|shoulder|tricep/.test(t)) return 'push'
  if (/\bpull\b|\bback\b|bicep/.test(t)) return 'pull'
  if (/\blegs?\b|lower|quad|hamstring|glute/.test(t)) return 'legs'
  return undefined
}

/** Best Free Exercise DB entry for a programme's exercise name, or null. */
export function findExercise(name: string, db: ExIndex, bias?: DayBias): ExDbEntry | null {
  const q = tokenize(name)
  if (!q.length) return null
  // A stretch only when no lift movement is named (e.g. "Pec Static Stretch",
  // but not "Triceps Pressdown + Stretch")
  const wantsStretch = /stretch/i.test(name) && !q.some(t => MOVES.has(t))

  // Canonical pick: exact phrase, or phrase once equipment-less words are dropped
  const canon = CANON[q.join(' ')] ?? CANON[q.filter(t => !['machine', 'weighted'].includes(t)).join(' ')]
  if (canon) { const hit = db.byName.get(canon.toLowerCase()); if (hit) return hit }

  const qSet = new Set(q)
  const qMoves = q.filter(t => MOVES.has(t))
  const qEquip = q.map(t => EQUIP[t]).filter(Boolean)
  const w = (t: string) => db.idf.get(t) ?? 1
  const qWeight = [...qSet].reduce((s, t) => s + w(t), 0)

  let best: { e: ExDbEntry; s: number } | null = null
  for (const { entry, tokens } of db.items) {
    if (wantsStretch !== (entry.category === 'stretching')) continue
    let interW = 0
    for (const t of qSet) if (tokens.has(t)) interW += w(t)
    if (!interW) continue
    if (qMoves.length && !qMoves.some(m => tokens.has(m))) continue
    const entryWeight = [...tokens].reduce((s, t) => s + w(t), 0)
    let s = (interW / qWeight) * 0.7 + (interW / entryWeight) * 0.3
    for (const c of CONFLICT) if (tokens.has(c) && !qSet.has(c)) s -= 0.1
    if (bias && entry.primaryMuscles.length) {
      const fits = entry.primaryMuscles.some(m => GROUP[bias].includes(m) || m === 'abdominals')
      s += fits ? 0.06 : -0.25
    }
    const eq = entry.equipment ?? ''
    if (qEquip.length) s += qEquip.includes(eq) ? 0.08 : -0.08
    else if (['bands', 'kettlebells', 'other', 'exercise ball', 'foam roll'].includes(eq)) s -= 0.05
    if (!best || s > best.s) best = { e: entry, s }
  }
  return best && best.s >= 0.42 ? best.e : null
}
