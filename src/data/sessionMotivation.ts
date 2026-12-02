// Quirky, session-specific motivation lines — keyed by `w${week}_d${dayIndex}`.
// dayIndex matches the position in week.days[] (0 = Mon, 1 = Tue, 3 = Thu, 5 = Sat, 6 = Sun).
// Rest days (d2 Wed, d4 Fri) are intentionally left without lines.

export const SESSION_MOTIVATION: Record<string, string> = {

  // ─── STRENGTH BLOCK ───────────────────────────────────────────────────────
  'w1_d0': 'Week one of the strength block. Move real weight on the squat — strength is the foundation everything else gets built on. Plyos are quality, not fatigue.',
  'w1_d1': 'Easy means easy. Base engine today — run it conversational or spin the bike like Schoonbee. Low impact, big aerobic payoff.',
  'w1_d3': 'Two heavy lifts a week, and this is the second. Own the bench and the pull-up. Med-ball throws build the power a wall ball loves.',
  'w1_d5': '8km, fully conversational. The base you lay in the strength block is what lets the Hyrox work land later. Bike swap is fair game.',
  'w1_d6': 'Easy run to recover, not to prove anything. Legs light, heart rate low.',

  'w2_d0': 'Add weight to the squat, switch to conventional pulls. Box jumps enter — step down every rep, never jump down. Build power, protect the joints.',
  'w2_d1': 'Hill sprints — pure power-speed with low impact. Max drive up, walk down, repeat. This is strength for your stride.',
  'w2_d3': 'Heavier push and pull. Broad jumps train horizontal power — exactly what a burpee broad jump needs. Stick every landing.',
  'w2_d5': 'Stay conversational. If you can’t talk, slow down. Base, base, base.',
  'w2_d6': 'Recovery only. The week becomes fitness while you jog easy and sleep.',

  'w3_d0': 'Top-end strength — heavy crisp triples and fours. Lateral bounds add the sideways power most runners never train. Stop when speed drops.',
  'w3_d1': 'One tempo run a week keeps the engine honest without stealing from the lifts. Comfortably hard, controlled.',
  'w3_d3': 'Push press drives from the legs — your explosive overhead. Chase the weighted pull-up; it’s a key strength marker.',
  'w3_d5': 'A touch longer today. The aerobic base is the quiet work that wins races in week 16.',
  'w3_d6': 'Six easy kilometres. Let three weeks of strength soak in.',

  'w4_d0': 'Fast bar speed on heavy triples. Depth jumps enter — the most advanced plyo: quick, stiff rebound, full recovery. Wall balls: chase unbroken.',
  'w4_d1': 'First proper speed day. The strength base makes these feel powerful. Hit the pace or take more rest.',
  'w4_d3': 'Power cleans headline — triple extension that fires wall balls and burpees. Plyo push-ups add reactive upper power. Log the burpee time.',
  'w4_d5': 'Surges wake the legs after a power week. Respond to feel, settle between.',
  'w4_d6': 'Recovery only. You’re getting strong — let it consolidate.',

  'w5_d0': 'The strongest you’ll lift all plan. Brace, drive, crisp. Depth jumps demand quality over everything — full recovery between sets.',
  'w5_d1': '800s off powerful legs. Longer reps, strong effort. Split every one.',
  'w5_d3': 'Heavy cleans and pull-ups, then your first Red Bull 100 — 100 wall balls off tired legs. Full depth, elastic bounce. Log the time.',
  'w5_d5': 'Longest run yet. Pure base — relaxed and conversational the whole way.',
  'w5_d6': 'Recovery only. Peak strength week done. Big foundation banked.',

  'w6_d0': 'Strength shifts from building to maintaining — move submaximal weight fast. From here the Hyrox-specific work ramps up.',
  'w6_d1': 'Sharp fast 400s. Protect the pace — this is your speed anchor as the block turns.',
  'w6_d3': 'First compromised brick. The strength block is done; now you learn to run on tired legs. This is the stimulus the whole back half is built on.',
  'w6_d5': 'Keep the base ticking as intensity shifts. Easy throughout.',
  'w6_d6': 'Recovery. Strength block complete — you’re stronger than you’ve ever been. Now we make it fast.',

  // ─── BUILD BLOCK ──────────────────────────────────────────────────────────
  'w7_d0': 'High-HR circuit with a reactive box jump each round. Pin the heart rate, then run. Convert that raw strength into engine.',
  'w7_d1': '1km repeats just under race pace. Memorise this effort — you’ll live here on race day.',
  'w7_d3': 'A contrast complex — heavy then explosive — then a wall-ball EMOM under fatigue. Strength meets specificity.',
  'w7_d5': '10km honest Zone 2. The tank you draw from on race day. Patient.',
  'w7_d6': 'Recovery only. The conversion from strong to fast is underway.',

  'w8_d0': 'Front squats hold the upright torso a wall ball loves. Depth and broad jumps keep the reactive power alive. Five weak-station rounds.',
  'w8_d1': 'Pyramid day. The 1200 in the middle is the grind. Even effort up and down.',
  'w8_d3': 'Race pace into race stations. Seamless changeovers — practise sub-30s transitions. Watch the drift in rounds 4–5.',
  'w8_d5': 'Tempo inside the long run — comfortably hard middle, controlled ends.',
  'w8_d6': 'Recovery only. Trust the easy days.',

  'w9_d0': 'The station rotates each round so nothing adapts. Run 1 sets the tone — don’t go out hot. The last two rounds are mental.',
  'w9_d1': 'Descending intervals — finish faster than you start. The 200s sharpen tired legs.',
  'w9_d3': 'Highest weak-station volume yet — 30 wall balls a round. Your limiter becoming a weapon.',
  'w9_d5': 'Half-race sim, first four stations, full loads. Burpees are your station — step-up, moderate jumps, sub-30s transitions.',
  'w9_d6': 'Post-sim flush. Easy only.',

  'w10_d0': '60s rest, high HR, broad jumps keeping horizontal power alive. If the runs slow, that’s the fatigue you’re training to beat.',
  'w10_d1': 'Six race-pace 800s off tired legs. Hold every split — no drifting after rep four.',
  'w10_d3': 'Race pace on every run, half race load. Seamless changeovers, hold pace to the end.',
  'w10_d5': 'Six-station sim. Hold pace on round 3. Rehearse the doubles splits and fast transitions.',
  'w10_d6': 'Recovery only. Peak build next.',

  'w11_d0': 'Keep the strength and reactive power topped up, then six weak-station rounds — your highest wall-ball, lunge and burpee volume.',
  'w11_d1': '8 × 1km at race pace — full Hyrox run volume. The landmark session. Split every rep, watch for drift after five.',
  'w11_d3': 'Your biggest deficits — sled pull and row — under compromised running. Log every split and build your station data.',
  'w11_d5': 'Back half of the race, full loads. Wall balls unbroken, lunges unbroken, sub-30s transitions. The exact late-race fatigue.',
  'w11_d6': 'Recovery only. Big week banked — sleep is the secret weapon.',

  // ─── PEAK ─────────────────────────────────────────────────────────────────
  'w12_d0': '45 minutes of continuous grind — the hardest engine session in the plan. The cliff hits at minute 30. Push through it together.',
  'w12_d1': 'Race-pace 800s then 100 wall balls on trashed legs — the best way to train wall balls under race fatigue. Grind them unbroken.',
  'w12_d3': 'The Red Bull 100 after a peak leg session. 100 unbroken wall balls is the exact skill you need at station 8. Prove it.',
  'w12_d5': 'Easy long run to absorb the peak. Zone 2, relaxed.',
  'w12_d6': 'Easy flush. The hardest week is done. Be proud, then recover hard.',

  'w13_d0': 'The sharpest brick — race pace, race stations, seamless changeovers. Hold pace to the last rep.',
  'w13_d1': 'Sharpening 400s at 3:50. Crisp turnover, full recovery. Let the speed come out.',
  'w13_d3': 'Volume down, speed up. Move the bar fast, keep the stations crisp. Quality over quantity now.',
  'w13_d5': 'Last longer run before the sim and taper. Easy — the fitness is banked.',
  'w13_d6': 'Recovery. The full simulation is next — save something for it.',

  'w14_d0': 'Sharp and race-paced, not exhausting. Leave feeling fast. Priming for Saturday’s full sim.',
  'w14_d1': 'Race-pace 800s, fresher legs. Controlled. The fitness is banked; this keeps it awake.',
  'w14_d3': 'Neural primer — short, snappy, spring-loaded. Wake the system without a drop of unnecessary fatigue.',
  'w14_d5': 'Full race simulation. Race protocol, race loads, time every transition. This tells you exactly where you stand — your target is in here.',
  'w14_d6': 'Very easy flush. Let the sim settle into fitness. Legs up tonight.',

  // ─── TAPER + RACE ─────────────────────────────────────────────────────────
  'w15_d0': 'Short sharp brick — race-ready feel, fresh legs. Like Schoonbee into Cape Town: cut the volume, keep the sharpness, feed the recovery.',
  'w15_d1': 'Four fast 400s. Just enough to stay sharp. Fast and clean, no grinding. The taper is working.',
  'w15_d3': 'Light primer — stop three reps short of everything. Keep the patterns sharp for race week.',
  'w15_d5': 'Last longer run before the race. Easy with strides. Protect the fitness, don’t chase it.',
  'w15_d6': 'Easy legs into race week. Everything now is about arriving fresh.',

  'w16_d0': 'Nothing hard this week. Let the legs freshen and the mind settle. Sixteen weeks of work is done.',
  'w16_d1': 'Not a workout — preparation. The pickups keep race-pace rhythm in the legs. Loose, easy, ready.',
  'w16_d3': 'Race preview — sharp, not worked. Prime the wall balls, lunges and burpees. Leave feeling fast.',
  'w16_d6': 'Sixteen weeks: six building raw strength, ten making it fast. Wall balls unbroken, lunges smooth, burpees relentless, sub-30s transitions, run 8 is your sprint. Bring it home.',
}
