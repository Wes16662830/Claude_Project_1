// "Hybrid PPL" — an original Push / Pull / Legs strength & size program for
// the PPL workout mode. Six rotating sessions (A = strength-led, B = size-led)
// cycle across the plan's training days, progressing through four phases that
// line up with the Hyrox block (deload during the race taper).
// Exercise selection favours Hyrox carry-over: posterior chain, single-leg
// strength, lunges, grip and carries. The Hyrox plan itself is untouched.
// Returns TrainingSession-shaped objects so Today / Training Plan render them
// with no special-casing.

import type { TrainingSession } from './trainingPlan'
import type { FitnessLevel, CustomExercise } from './profile'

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
interface Lift { name: string; role: Role; subs: [string, string]; cue: string; reps?: string }
interface DayTemplate { key: PPLKey; label: string; focus: string; lifts: Lift[] }

const DAYS: DayTemplate[] = [
  {
    key: 'push', label: 'Push A', focus: 'Chest & shoulders — strength',
    lifts: [
      { name: 'Barbell Bench Press', role: 'main', subs: ['Dumbbell Bench Press', 'Machine Chest Press'],
        cue: 'Shoulder blades pinned back, feet driving into the floor. Touch low chest, press up and slightly back.' },
      { name: 'Standing Overhead Press', role: 'secondary', subs: ['Seated Dumbbell Shoulder Press', 'Landmine Press'],
        cue: 'Squeeze glutes and brace so you don’t lean back. Push your head through once the bar passes your face.' },
      { name: 'Incline Dumbbell Press', role: 'accessory', subs: ['Incline Machine Press', 'Low-Incline Smith Press'],
        cue: 'Bench around 30°. Lower slowly until you feel a deep stretch across the upper chest.' },
      { name: 'Cable Lateral Raise', role: 'accessory', subs: ['Dumbbell Lateral Raise', 'Machine Lateral Raise'],
        cue: 'Lead with the elbow, not the hand. Stop at shoulder height and control the way down.' },
      { name: 'Weighted Dip', role: 'accessory', subs: ['Close-Grip Bench Press', 'Bench Dip'],
        cue: 'Stay fairly upright to bias triceps. Go to about 90° at the elbow — no bouncing at the bottom.' },
      { name: 'Overhead Cable Triceps Extension', role: 'accessory', subs: ['Dumbbell Overhead Extension', 'EZ-Bar Skullcrusher'],
        cue: 'Keep elbows pointing forward and let the weight stretch the long head fully before extending.' },
    ],
  },
  {
    key: 'pull', label: 'Pull A', focus: 'Back thickness, grip & carries — strength',
    lifts: [
      { name: 'Bent Over Barbell Row', role: 'main', subs: ['Chest-Supported Dumbbell Row', 'Seated Cable Row'],
        cue: 'Hinge to about 45°, brace hard and pull the bar to your belly button. No standing up to cheat the rep.' },
      { name: 'Weighted Pull-Up', role: 'secondary', subs: ['Lat Pulldown', 'Assisted Pull-Up'],
        cue: 'Start from a dead hang, drive elbows down to your ribs. Chest to the bar if you can.' },
      { name: 'One-Arm Dumbbell Row', role: 'accessory', subs: ['Single-Arm Cable Row', 'Meadows-Style Landmine Row'],
        cue: 'Pull the dumbbell toward your hip, not your armpit. Full stretch at the bottom each rep.' },
      { name: 'Face Pull', role: 'accessory', subs: ['Reverse Pec Deck', 'Band Pull-Apart'],
        cue: 'Rope to eye level, pull the ends apart and finish with thumbs pointing back. Great for shoulder health.' },
      { name: 'Barbell Curl', role: 'accessory', subs: ['EZ-Bar Curl', 'Cable Curl'],
        cue: 'Elbows stay at your sides. Squeeze hard at the top and lower for a full two seconds.' },
      { name: "Farmer's Walk", role: 'finisher', subs: ['Trap-Bar Carry', 'Dumbbell Suitcase Carry'], reps: '40m',
        cue: 'Heavy but upright: tall chest, short fast steps. Direct carry-over to the Hyrox farmers carry.' },
    ],
  },
  {
    key: 'legs', label: 'Legs A', focus: 'Squat strength & hamstrings',
    lifts: [
      { name: 'Back Squat', role: 'main', subs: ['Hack Squat', 'Smith Machine Squat'],
        cue: 'Big breath and brace before each rep. Knees track over toes, hit at least parallel, drive up through mid-foot.' },
      { name: 'Romanian Deadlift', role: 'secondary', subs: ['Dumbbell Romanian Deadlift', 'Good Morning'],
        cue: 'Soft knees, push hips back until the hamstrings are loaded. Bar stays against your legs the whole way.' },
      { name: 'Walking Lunge', role: 'accessory', subs: ['Reverse Lunge', 'Dumbbell Split Squat'], reps: '10-12 / leg',
        cue: 'Long stride, back knee kisses the floor, torso tall. This builds exactly what the sandbag lunges demand.' },
      { name: 'Lying Leg Curl', role: 'accessory', subs: ['Seated Leg Curl', 'Nordic Ham Curl'],
        cue: 'Hips pressed into the pad. Curl fast, lower slow, and don’t let the weight stack touch between reps.' },
      { name: 'Standing Calf Raise', role: 'accessory', subs: ['Leg Press Calf Raise', 'Single-Leg Calf Raise'],
        cue: 'Pause one second in the deep stretch at the bottom, then rise all the way onto your big toe.' },
      { name: 'Hanging Leg Raise', role: 'finisher', subs: ['Hanging Knee Raise', 'Reverse Crunch'],
        cue: 'Curl your pelvis up rather than just swinging the legs. Slow and controlled on the way down.' },
    ],
  },
  {
    key: 'push', label: 'Push B', focus: 'Upper chest & delts — size',
    lifts: [
      { name: 'Incline Barbell Bench Press', role: 'main', subs: ['Incline Dumbbell Press', 'Incline Smith Press'],
        cue: 'Low incline (about 30°). Bar touches just under the collarbone; keep the wrists stacked over elbows.' },
      { name: 'Seated Dumbbell Shoulder Press', role: 'secondary', subs: ['Machine Shoulder Press', 'Arnold Press'],
        cue: 'Back against the pad, lower until the dumbbells are about ear height, press up without clanging them.' },
      { name: 'Cable Crossover', role: 'accessory', subs: ['Pec Deck', 'Dumbbell Fly'],
        cue: 'Slight bend in the elbows, hug a big tree. Pause and squeeze where the hands meet.' },
      { name: 'Seated Dumbbell Lateral Raise', role: 'accessory', subs: ['Cable Lateral Raise', 'Machine Lateral Raise'],
        cue: 'Sit tall so you can’t swing. Raise out to the side, pinkies slightly up, and pause at the top.' },
      { name: 'Triceps Pushdown', role: 'accessory', subs: ['Rope Pushdown', 'Close-Grip Push-Up'],
        cue: 'Pin your elbows, push all the way down and flex the triceps for a beat before letting it rise.' },
      { name: 'Push-Up', role: 'finisher', subs: ['Deficit Push-Up', 'Kneeling Push-Up'],
        cue: 'Rigid plank, chest to the floor every rep. Builds the pressing endurance burpees and wall balls need.' },
    ],
  },
  {
    key: 'pull', label: 'Pull B', focus: 'Lats, posterior chain & arms — size',
    lifts: [
      { name: 'Trap-Bar Deadlift', role: 'main', subs: ['Conventional Deadlift', 'Rack Pull'],
        cue: 'Stand in the middle, push the floor away and lock out with glutes. Powers your sled push and pull.' },
      { name: 'Lat Pulldown', role: 'secondary', subs: ['Pull-Up', 'Machine Pulldown'],
        cue: 'Lean back slightly, pull to the top of the chest and think “elbows into back pockets”.' },
      { name: 'Seated Cable Row', role: 'accessory', subs: ['Chest-Supported Machine Row', 'T-Bar Row'],
        cue: 'Let the shoulders stretch forward, then row and squeeze the shoulder blades together. Torso stays still.' },
      { name: 'Rear Delt Fly', role: 'accessory', subs: ['Reverse Pec Deck', 'Cable Rear Delt Fly'],
        cue: 'Light weight, perfect form. Sweep the arms wide, not back, and keep the traps relaxed.' },
      { name: 'Hammer Curl', role: 'accessory', subs: ['Rope Cable Curl', 'Cross-Body Dumbbell Curl'],
        cue: 'Neutral grip, no swinging. Hits the forearms too — good for grip-heavy stations.' },
      { name: 'Dead Hang', role: 'finisher', subs: ['Plate Pinch Hold', 'Towel Hang'], reps: 'max time',
        cue: 'Hang from the bar with straight arms as long as you can. Grip endurance for farmers, sled and wall balls.' },
    ],
  },
  {
    key: 'legs', label: 'Legs B', focus: 'Quads, glutes & single-leg — size',
    lifts: [
      { name: 'Front Squat', role: 'main', subs: ['Goblet Squat', 'Leg Press'],
        cue: 'Elbows high, chest up, sit straight down between your heels. Stay upright — same position as a wall ball.' },
      { name: 'Bulgarian Split Squat', role: 'secondary', subs: ['Dumbbell Step-Up', 'Reverse Lunge'], reps: '8-10 / leg',
        cue: 'Rear foot on a bench, most of the weight in the front leg. Drop the back knee straight down.' },
      { name: 'Barbell Hip Thrust', role: 'accessory', subs: ['Glute Bridge', 'Cable Pull-Through'],
        cue: 'Upper back on the bench, chin tucked. Drive through the heels and hold the squeeze for a second at the top.' },
      { name: 'Leg Extension', role: 'accessory', subs: ['Sissy Squat', 'Reverse Sled Drag'],
        cue: 'Point the toes up, kick to full lockout and hold, then lower slowly. Builds knee-friendly quad strength.' },
      { name: 'Seated Calf Raise', role: 'accessory', subs: ['Standing Calf Raise', 'Leg Press Calf Raise'],
        cue: 'Full range: deep stretch, full squeeze. Calves take a beating on the 8 km — make them bulletproof.' },
      { name: 'Ab Wheel Rollout', role: 'finisher', subs: ['Plank', 'Dead Bug'],
        cue: 'Squeeze glutes and keep the ribs down. Roll only as far as you can without your lower back sagging.' },
    ],
  },
]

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
): TrainingSession {
  const globalIndex = (weekNum - 1) * 5 + Math.max(0, slot)
  const day = DAYS[globalIndex % DAYS.length]
  const phaseKey = phaseFor(weekNum)
  const phase = PHASES[phaseKey]

  const exercises: CustomExercise[] = day.lifts.map(l => {
    const rx = phase.rx[l.role]
    const reps = l.reps ?? rx.reps
    return {
      name: l.name,
      warmup: rx.warmup,
      sets: rx.sets,
      reps,
      rpe: rx.rpe,
      rest: rx.rest,
      subs: [...l.subs],
      notes: rx.tip ? `${l.cue} ${rx.tip}` : l.cue,
    }
  })

  return {
    type: 'strength',
    workoutType: 'power',
    format: `Hybrid PPL · ${phase.label} phase`,
    title: `${day.label} — ${day.focus}`,
    duration: phaseKey === 'deload' ? '35-45 min' : '55-70 min',
    detail: exercises.map(e => `${e.name}: ${e.sets} × ${e.reps} @ RPE ${e.rpe}`).join('\n'),
    notes: `${phase.focus}\n\n${LOAD_GUIDANCE[fitness]}`,
    stations: [],
    exercises,
  }
}
