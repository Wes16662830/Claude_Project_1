// "Hybrid PPL" — an original Push / Pull / Legs strength & size program for
// the PPL workout mode. Six rotating sessions (A = strength-led, B = size-led)
// cycle across the plan's training days, progressing through four phases that
// line up with the Hyrox block (deload during the race taper).
// Exercise selection favours Hyrox carry-over: posterior chain, single-leg
// strength, lunges, grip and carries. The Hyrox plan itself is untouched.
// Returns TrainingSession-shaped objects so Today / Training Plan render them
// with no special-casing.

import type { TrainingSession } from './trainingPlan'
import type { FitnessLevel, CustomExercise, EquipmentId } from './profile'

export type PPLKey = 'push' | 'pull' | 'legs'

// The plan's 5 weekly workout days sit at these plan-day indexes (Mon,Tue,Thu,Sat,Sun).
export const PLAN_WORKOUT_DAYS = [0, 1, 3, 5, 6]

/** Which slot (0-4) a plan-day index occupies among the week's workout days; -1 for rest days. */
export function planWorkoutSlot(planDayIndex: number): number {
  return PLAN_WORKOUT_DAYS.indexOf(planDayIndex)
}

// ─── Phases ──────────────────────────────────────────────────────────────────
type Role = 'main' | 'secondary' | 'accessory' | 'finisher'
type PhaseKey = 'foundation' | 'strength' | 'peak' | 'deload'

interface Rx { warmup: string; sets: string; reps: string; rpe: string; rest: string; tip?: string }

const PHASES: Record<PhaseKey, { label: string; focus: string; rx: Record<Role, Rx> }> = {
  foundation: {
    label: 'Foundation',
    focus: 'Own the movements. Moderate loads, crisp reps, leave 2–3 in the tank.',
    rx: {
      main:      { warmup: '2-3', sets: '3', reps: '6-8',   rpe: '7-8', rest: '2-3 min' },
      secondary: { warmup: '1-2', sets: '3', reps: '8-10',  rpe: '8',   rest: '2 min' },
      accessory: { warmup: '1',   sets: '3', reps: '12-15', rpe: '8-9', rest: '60-90s' },
      finisher:  { warmup: '0',   sets: '2', reps: 'AMRAP', rpe: '9',   rest: '60s' },
    },
  },
  strength: {
    label: 'Strength',
    focus: 'One heavy top set, then back-off sets. Add a little load each week.',
    rx: {
      main:      { warmup: '3-4', sets: '1 + 2', reps: '4-6 then 8', rpe: '8-9', rest: '3 min',
                   tip: 'Top set of 4-6, then drop ~10% for 2 back-off sets of 8.' },
      secondary: { warmup: '2',   sets: '3', reps: '6-8',   rpe: '8-9', rest: '2-3 min' },
      accessory: { warmup: '1',   sets: '3', reps: '10-12', rpe: '9',   rest: '90s' },
      finisher:  { warmup: '0',   sets: '2', reps: 'AMRAP', rpe: '9-10', rest: '60s' },
    },
  },
  peak: {
    label: 'Peak',
    focus: 'Heaviest weeks. Hard top sets and rest-pause finishes on accessories.',
    rx: {
      main:      { warmup: '3-4', sets: '2', reps: '3-5',   rpe: '9',   rest: '3-4 min' },
      secondary: { warmup: '2',   sets: '3', reps: '5-7',   rpe: '9',   rest: '2-3 min' },
      accessory: { warmup: '1',   sets: '3', reps: '8-12',  rpe: '9-10', rest: '75s',
                   tip: 'Last set rest-pause: at failure, rest 15s and squeeze out 3-5 more.' },
      finisher:  { warmup: '0',   sets: '2', reps: 'AMRAP', rpe: '10',  rest: '60s' },
    },
  },
  deload: {
    label: 'Deload',
    focus: 'Race taper — keep the habit, drop the fatigue. Light, fast, no grinding.',
    rx: {
      main:      { warmup: '2',   sets: '2', reps: '5',     rpe: '6',   rest: '2 min' },
      secondary: { warmup: '1',   sets: '2', reps: '8',     rpe: '6-7', rest: '2 min' },
      accessory: { warmup: '0',   sets: '2', reps: '12',    rpe: '7',   rest: '60s' },
      finisher:  { warmup: '0',   sets: '1', reps: '50% of max', rpe: '6', rest: '60s' },
    },
  },
}

/** Plan week (1-16) → phase. Deload sits on the Hyrox race taper. */
function phaseFor(weekNum: number): PhaseKey {
  const w = ((weekNum - 1) % 16) + 1
  if (w <= 5) return 'foundation'
  if (w <= 10) return 'strength'
  if (w <= 14) return 'peak'
  return 'deload'
}

// ─── Sessions ────────────────────────────────────────────────────────────────
// Each lift is a list of variants in preference order, tagged with the kit it
// needs. The app picks the best one the athlete actually has; the next two
// available options become the on-screen substitutions. The final variant of
// every list needs no equipment, so there is always something to do.
interface Variant { name: string; needs: EquipmentId[] }
interface Lift { role: Role; cue: string; reps?: string; variants: Variant[] }
interface DayTemplate { key: PPLKey; label: string; focus: string; lifts: Lift[] }

const v = (name: string, ...needs: EquipmentId[]): Variant => ({ name, needs })

const DAYS: DayTemplate[] = [
  {
    key: 'push', label: 'Push A', focus: 'Chest & shoulders — strength',
    lifts: [
      { role: 'main', cue: 'Shoulder blades pinned back, feet driving into the floor. Touch low chest, press up and slightly back.',
        variants: [v('Barbell Bench Press', 'barbell', 'bench'), v('Dumbbell Bench Press', 'dumbbell', 'bench'),
          v('Smith Machine Bench Press', 'smith', 'bench'), v('Machine Chest Press', 'machine_press'), v('Push-Up')] },
      { role: 'secondary', cue: 'Squeeze glutes and brace so you don’t lean back. Push your head through once the bar passes your face.',
        variants: [v('Standing Overhead Press', 'barbell', 'rack'), v('Seated Dumbbell Shoulder Press', 'dumbbell', 'bench'),
          v('Machine Shoulder Press', 'machine_press'), v('Kettlebell Overhead Press', 'kettlebell'), v('Pike Push-Up')] },
      { role: 'accessory', cue: 'Bench around 30°. Lower slowly until you feel a deep stretch across the upper chest.',
        variants: [v('Incline Dumbbell Press', 'dumbbell', 'bench'), v('Incline Barbell Bench Press', 'barbell', 'bench', 'rack'),
          v('Smith Machine Incline Press', 'smith', 'bench'), v('Decline Push-Up')] },
      { role: 'accessory', cue: 'Lead with the elbow, not the hand. Stop at shoulder height and control the way down.',
        variants: [v('Cable Lateral Raise', 'cable'), v('Dumbbell Lateral Raise', 'dumbbell'),
          v('Band Lateral Raise', 'bands'), v('Lateral Raise Isometric Hold')] },
      { role: 'accessory', cue: 'Stay fairly upright to bias triceps. Go to about 90° at the elbow — no bouncing at the bottom.',
        variants: [v('Weighted Dip', 'dip_bars'), v('Dip', 'dip_bars'),
          v('Close-Grip Bench Press', 'barbell', 'bench'), v('Bench Dip')] },
      { role: 'accessory', cue: 'Keep elbows pointing forward and let the weight stretch the long head fully before extending.',
        variants: [v('Overhead Cable Triceps Extension', 'cable'), v('EZ-Bar Skullcrusher', 'ez_bar', 'bench'),
          v('Dumbbell Overhead Extension', 'dumbbell'), v('Band Overhead Extension', 'bands'), v('Diamond Push-Up')] },
    ],
  },
  {
    key: 'pull', label: 'Pull A', focus: 'Back thickness, grip & carries — strength',
    lifts: [
      { role: 'main', cue: 'Hinge to about 45°, brace hard and pull the bar to your belly button. No standing up to cheat the rep.',
        variants: [v('Bent Over Barbell Row', 'barbell'), v('Chest-Supported Dumbbell Row', 'dumbbell', 'bench'),
          v('Seated Cable Row', 'cable'), v('Chest-Supported Machine Row', 'machine_row'), v('Inverted Row')] },
      { role: 'secondary', cue: 'Start from a dead hang, drive elbows down to your ribs. Chest to the bar if you can.',
        variants: [v('Weighted Pull-Up', 'pullup_bar'), v('Pull-Up', 'pullup_bar'),
          v('Lat Pulldown', 'machine_row'), v('Cable Lat Pulldown', 'cable'), v('Band Pulldown', 'bands'), v('Inverted Row')] },
      { role: 'accessory', cue: 'Pull the dumbbell toward your hip, not your armpit. Full stretch at the bottom each rep.',
        variants: [v('One-Arm Dumbbell Row', 'dumbbell'), v('Single-Arm Cable Row', 'cable'),
          v('Kettlebell Row', 'kettlebell'), v('Towel Inverted Row')] },
      { role: 'accessory', cue: 'Rope to eye level, pull the ends apart and finish with thumbs pointing back. Great for shoulder health.',
        variants: [v('Face Pull', 'cable'), v('Reverse Pec Deck', 'machine_row'),
          v('Bent-Over Dumbbell Rear Delt Fly', 'dumbbell'), v('Band Pull-Apart', 'bands'), v('Prone Y-Raise')] },
      { role: 'accessory', cue: 'Elbows stay at your sides. Squeeze hard at the top and lower for a full two seconds.',
        variants: [v('Barbell Curl', 'barbell'), v('EZ-Bar Curl', 'ez_bar'), v('Dumbbell Curl', 'dumbbell'),
          v('Cable Curl', 'cable'), v('Band Curl', 'bands'), v('Towel Isometric Curl')] },
      { role: 'finisher', reps: '40m', cue: 'Heavy but upright: tall chest, short fast steps. Direct carry-over to the Hyrox farmers carry.',
        variants: [v('Farmer\'s Walk', 'dumbbell'), v('Trap-Bar Carry', 'trap_bar'),
          v('Kettlebell Suitcase Carry', 'kettlebell'), v('Sandbag Carry', 'sandbag'), v('Plank')] },
    ],
  },
  {
    key: 'legs', label: 'Legs A', focus: 'Squat strength & hamstrings',
    lifts: [
      { role: 'main', cue: 'Big breath and brace before each rep. Knees track over toes, hit at least parallel, drive up through mid-foot.',
        variants: [v('Back Squat', 'barbell', 'rack'), v('Hack Squat', 'machine_legs'), v('Smith Machine Squat', 'smith'),
          v('Goblet Squat', 'dumbbell'), v('Kettlebell Goblet Squat', 'kettlebell'), v('Bodyweight Squat')] },
      { role: 'secondary', cue: 'Soft knees, push hips back until the hamstrings are loaded. Bar stays against your legs the whole way.',
        variants: [v('Romanian Deadlift', 'barbell'), v('Dumbbell Romanian Deadlift', 'dumbbell'),
          v('Kettlebell Romanian Deadlift', 'kettlebell'), v('Single-Leg Romanian Deadlift')] },
      { role: 'accessory', reps: '10-12 / leg', cue: 'Long stride, back knee kisses the floor, torso tall. This builds exactly what the sandbag lunges demand.',
        variants: [v('Walking Lunge', 'dumbbell'), v('Barbell Walking Lunge', 'barbell'),
          v('Sandbag Lunge', 'sandbag'), v('Bodyweight Reverse Lunge')] },
      { role: 'accessory', cue: 'Hips pressed into the pad. Curl fast, lower slow, and don’t let the weight stack touch between reps.',
        variants: [v('Lying Leg Curl', 'machine_legs'), v('Seated Leg Curl', 'machine_legs'),
          v('Band Leg Curl', 'bands'), v('Nordic Ham Curl')] },
      { role: 'accessory', cue: 'Pause one second in the deep stretch at the bottom, then rise all the way onto your big toe.',
        variants: [v('Standing Calf Raise', 'machine_legs'), v('Smith Machine Calf Raise', 'smith'),
          v('Dumbbell Calf Raise', 'dumbbell'), v('Single-Leg Calf Raise')] },
      { role: 'finisher', cue: 'Curl your pelvis up rather than just swinging the legs. Slow and controlled on the way down.',
        variants: [v('Hanging Leg Raise', 'pullup_bar'), v('Cable Crunch', 'cable'),
          v('Ab Wheel Rollout', 'ab_wheel'), v('Reverse Crunch')] },
    ],
  },
  {
    key: 'push', label: 'Push B', focus: 'Upper chest & delts — size',
    lifts: [
      { role: 'main', cue: 'Low incline (about 30°). Bar touches just under the collarbone; keep the wrists stacked over elbows.',
        variants: [v('Incline Barbell Bench Press', 'barbell', 'bench', 'rack'), v('Incline Dumbbell Press', 'dumbbell', 'bench'),
          v('Smith Machine Incline Press', 'smith', 'bench'), v('Machine Chest Press', 'machine_press'), v('Decline Push-Up')] },
      { role: 'secondary', cue: 'Back against the pad, lower until the dumbbells are about ear height, press up without clanging them.',
        variants: [v('Seated Dumbbell Shoulder Press', 'dumbbell', 'bench'), v('Machine Shoulder Press', 'machine_press'),
          v('Standing Overhead Press', 'barbell'), v('Kettlebell Overhead Press', 'kettlebell'), v('Pike Push-Up')] },
      { role: 'accessory', cue: 'Slight bend in the elbows, hug a big tree. Pause and squeeze where the hands meet.',
        variants: [v('Cable Crossover', 'cable'), v('Pec Deck', 'machine_press'),
          v('Dumbbell Fly', 'dumbbell', 'bench'), v('Band Chest Fly', 'bands'), v('Wide Push-Up')] },
      { role: 'accessory', cue: 'Sit tall so you can’t swing. Raise out to the side, pinkies slightly up, and pause at the top.',
        variants: [v('Seated Dumbbell Lateral Raise', 'dumbbell', 'bench'), v('Cable Lateral Raise', 'cable'),
          v('Band Lateral Raise', 'bands'), v('Lateral Raise Isometric Hold')] },
      { role: 'accessory', cue: 'Pin your elbows, push all the way down and flex the triceps for a beat before letting it rise.',
        variants: [v('Triceps Pushdown', 'cable'), v('Band Triceps Pushdown', 'bands'),
          v('Dumbbell Triceps Kickback', 'dumbbell'), v('Close-Grip Push-Up')] },
      { role: 'finisher', cue: 'Rigid plank, chest to the floor every rep. Builds the pressing endurance burpees and wall balls need.',
        variants: [v('Deficit Push-Up', 'dumbbell'), v('Push-Up')] },
    ],
  },
  {
    key: 'pull', label: 'Pull B', focus: 'Lats, posterior chain & arms — size',
    lifts: [
      { role: 'main', cue: 'Stand in the middle, push the floor away and lock out with glutes. Powers your sled push and pull.',
        variants: [v('Trap-Bar Deadlift', 'trap_bar'), v('Conventional Deadlift', 'barbell'),
          v('Dumbbell Deadlift', 'dumbbell'), v('Kettlebell Deadlift', 'kettlebell'), v('Single-Leg Romanian Deadlift')] },
      { role: 'secondary', cue: 'Lean back slightly, pull to the top of the chest and think “elbows into back pockets”.',
        variants: [v('Lat Pulldown', 'machine_row'), v('Cable Lat Pulldown', 'cable'),
          v('Pull-Up', 'pullup_bar'), v('Band Pulldown', 'bands'), v('Inverted Row')] },
      { role: 'accessory', cue: 'Let the shoulders stretch forward, then row and squeeze the shoulder blades together. Torso stays still.',
        variants: [v('Seated Cable Row', 'cable'), v('Chest-Supported Machine Row', 'machine_row'),
          v('T-Bar Row', 'barbell'), v('One-Arm Dumbbell Row', 'dumbbell'), v('Inverted Row')] },
      { role: 'accessory', cue: 'Light weight, perfect form. Sweep the arms wide, not back, and keep the traps relaxed.',
        variants: [v('Reverse Pec Deck', 'machine_row'), v('Cable Rear Delt Fly', 'cable'),
          v('Bent-Over Dumbbell Rear Delt Fly', 'dumbbell'), v('Band Pull-Apart', 'bands'), v('Prone Y-Raise')] },
      { role: 'accessory', cue: 'Neutral grip, no swinging. Hits the forearms too — good for grip-heavy stations.',
        variants: [v('Hammer Curl', 'dumbbell'), v('Rope Cable Curl', 'cable'),
          v('Band Hammer Curl', 'bands'), v('Towel Isometric Curl')] },
      { role: 'finisher', reps: 'max time', cue: 'Hang from the bar with straight arms as long as you can. Grip endurance for farmers, sled and wall balls.',
        variants: [v('Dead Hang', 'pullup_bar'), v('Farmer\'s Hold', 'dumbbell'),
          v('Kettlebell Hold', 'kettlebell'), v('Plank')] },
    ],
  },
  {
    key: 'legs', label: 'Legs B', focus: 'Quads, glutes & single-leg — size',
    lifts: [
      { role: 'main', cue: 'Elbows high, chest up, sit straight down between your heels. Stay upright — same position as a wall ball.',
        variants: [v('Front Squat', 'barbell', 'rack'), v('Leg Press', 'machine_legs'),
          v('Goblet Squat', 'dumbbell'), v('Kettlebell Front Squat', 'kettlebell'), v('Bodyweight Squat')] },
      { role: 'secondary', reps: '8-10 / leg', cue: 'Rear foot on a bench, most of the weight in the front leg. Drop the back knee straight down.',
        variants: [v('Bulgarian Split Squat', 'dumbbell', 'bench'), v('Dumbbell Step-Up', 'dumbbell'),
          v('Barbell Split Squat', 'barbell'), v('Bodyweight Bulgarian Split Squat')] },
      { role: 'accessory', cue: 'Upper back on the bench, chin tucked. Drive through the heels and hold the squeeze for a second at the top.',
        variants: [v('Barbell Hip Thrust', 'barbell', 'bench'), v('Dumbbell Hip Thrust', 'dumbbell', 'bench'),
          v('Cable Pull-Through', 'cable'), v('Kettlebell Swing', 'kettlebell'), v('Glute Bridge')] },
      { role: 'accessory', cue: 'Point the toes up, kick to full lockout and hold, then lower slowly. Builds knee-friendly quad strength.',
        variants: [v('Leg Extension', 'machine_legs'), v('Reverse Sled Drag', 'sled'),
          v('Band Leg Extension', 'bands'), v('Sissy Squat')] },
      { role: 'accessory', cue: 'Full range: deep stretch, full squeeze. Calves take a beating on the 8 km — make them bulletproof.',
        variants: [v('Seated Calf Raise', 'machine_legs'), v('Smith Machine Calf Raise', 'smith'),
          v('Dumbbell Calf Raise', 'dumbbell'), v('Single-Leg Calf Raise')] },
      { role: 'finisher', cue: 'Squeeze glutes and keep the ribs down. Roll only as far as you can without your lower back sagging.',
        variants: [v('Ab Wheel Rollout', 'ab_wheel'), v('Cable Crunch', 'cable'),
          v('Hanging Knee Raise', 'pullup_bar'), v('Plank')] },
    ],
  },
]

/** Best variant the athlete's kit allows, plus the next two as substitutions. */
function resolveLift(lift: Lift, owned: EquipmentId[]): { name: string; subs: string[] } {
  const available = lift.variants.filter(variant => variant.needs.every(n => owned.includes(n)))
  const chosen = available[0] ?? lift.variants[lift.variants.length - 1]
  const subs = available.filter(variant => variant !== chosen).slice(0, 2).map(variant => variant.name)
  return { name: chosen.name, subs }
}

const LOAD_GUIDANCE: Record<FitnessLevel, string> = {
  beginner:     'Beginner: use the lower end of each rep range and keep the RPE a point lower. Technique first.',
  intermediate: 'Intermediate: run it as written. Add weight once you hit the top of a rep range on every set.',
  advanced:     'Advanced: run it as written and push the top sets. Add load weekly while reps and form hold.',
  elite:        'Elite: as written, plus an extra back-off set on the main lift in the Strength and Peak phases.',
}

/**
 * Build the PPL session for a plan week + workout slot. The six sessions
 * (Push A, Pull A, Legs A, Push B, Pull B, Legs B) run continuously across
 * the plan's training days, so every session comes round evenly.
 */
export function getStrengthSession(
  weekNum: number,
  slot: number,
  fitness: FitnessLevel,
  equipment: EquipmentId[] = [],
): TrainingSession {
  const globalIndex = (weekNum - 1) * 5 + Math.max(0, slot)
  const day = DAYS[globalIndex % DAYS.length]
  const phaseKey = phaseFor(weekNum)
  const phase = PHASES[phaseKey]

  // How many lifts had to drop to the no-equipment fallback
  let scaled = 0
  const exercises: CustomExercise[] = day.lifts.map(l => {
    const rx = phase.rx[l.role]
    const { name, subs } = resolveLift(l, equipment)
    if (name === l.variants[l.variants.length - 1].name && l.variants.length > 1) scaled++
    return {
      name,
      warmup: rx.warmup,
      sets: rx.sets,
      reps: l.reps ?? rx.reps,
      rpe: rx.rpe,
      rest: rx.rest,
      subs,
      notes: rx.tip ? `${l.cue} ${rx.tip}` : l.cue,
    }
  })

  const kitNote = scaled >= 4
    ? '\n\nEvery lift is scaled to bodyweight — add your kit in Settings → My Equipment for the full programme.'
    : '\n\nExercises are matched to the equipment set in Settings → My Equipment.'

  return {
    type: 'strength',
    workoutType: 'power',
    format: `Hybrid PPL · ${phase.label} phase`,
    title: `${day.label} — ${day.focus}`,
    duration: phaseKey === 'deload' ? '35-45 min' : '55-70 min',
    detail: exercises.map(e => `${e.name}: ${e.sets} × ${e.reps} @ RPE ${e.rpe}`).join('\n'),
    notes: `${phase.focus}\n\n${LOAD_GUIDANCE[fitness]}${kitNote}`,
    stations: [],
    exercises,
  }
}
