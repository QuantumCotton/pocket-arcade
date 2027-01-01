STORM CHASER — SEQUENCE 01: "Reading in the rain"
rebuild/SEQUENCE.md — the readable companion to rebuild/sequence-01.timeline.json and rebuild/seq-sim.py
Miyamoto, 2027-01-01. Step 1 of the operating loop (capture and choose). Do not regenerate; this is the fixed reference.

WHAT THIS IS
One repeatable 12.0-second slice of a chase, captured from the reference simulation at a fixed seed. It is the moment the rebuild builds first. In order: the van steers right for a pickup, a funnel touches down ahead-right, the player pulls left, drops a probe behind the van and it locks with a cyan pulse, boosts through the escape lane, gets caught by the next funnel, and the run ends under a hailstone. Every sketch, capture, replay test and review frame of the first deliverable uses this sequence and nothing else. The mistake at 8.6 and the loss at 12.017 are kept on purpose: the Master Brief wants a mistake frame and an end frame, and the escape lane from one funnel turning out to be the path of the next is the lesson the image must teach.

SEED AND SCRIPT
  Seed        20261231 (mulberry32, 32-bit)
  Step        1/60 s fixed — 721 steps, t = 0.017 to 12.017
  Layout      independent: the same seed + script must give the same score and the same collision times in portrait 192x336 and wide 416x192

  Steer windows (sim seconds; x = -1..1 lateral, y = -1 throttle .. +1 brake; half-open [t0, t1)):
    1.50 – 2.05   x = +1   right, toward the token lane       → van settles at u = +0.38
    5.50 – 6.35   x = -1   left, away from the first funnels  → van glides to u = -0.21
    7.30 – 7.95   x = -1   left under boost, the escape lane  → van clamps at u = -0.77
   15.00 – 15.60  x = +1   never reached (run ends at 12.017); kept so the script file is unchanged

  Presses:
    6.90   A   DROP  probe #10 behind the van at u = -0.21
    7.30   B   BOOST at u = -0.21

SECOND BY SECOND  (u = lateral position in road half-widths, -1 left edge .. +1 right edge; z = metres ahead of the camera's ground point; score shown as the HUD prints it)

  0.0 – 1.0   Van centred (u 0.00), cruising 4.0 m/s, van-to-camera gap 16.0 m (rear tires 80% down). 0.317: sun token #1 spawns far ahead at u -0.51. Hearts 3, score 00000, clock 75.0. Both cooldowns idle. The road is empty and pretty: this is the calm the brief asks the busy frame to be checked against.

  1.0 – 2.0   1.50: stick RIGHT. 1.68: sun token #2 spawns at u -0.05. By 2.02 the van is at u +0.32, sliding right at 0.70 u/s. Spray fans to the right with the tires.

  2.0 – 3.0   2.02: DISTURBANCE #3 (tier 0) ahead-RIGHT at u +0.67, 40 m out — a dust whirl on the shoulder and wheat leaning, no funnel yet. 2.05: stick released, the van settles at u +0.38. 2.93: sun token #4 at u +0.22.

  3.0 – 4.0   3.02: the scripted first storm — disturbance #5 (tier 1, the big one) at u +0.50, 40 m out. 3.20: #3 TOUCHES DOWN at z 35.3 (the funnel unzips from the cloud base). 3.62: #3 goes ACTIVE — dangerous at its contact point. 3.87: PICKUP token #4, +10 → 00010. 3.92: hail-ring #6 appears at u +0.30, aimed at the van's row, 1.6 s of fall.

  4.0 – 5.0   4.20: #5 touches down at z 35.3. 4.62: #5 ACTIVE. The van is still parked at u +0.38 — in the right lane, under two funnels, with a hailstone falling on it. 4.82: sun token #7 at u +0.11. Everything the novice must read at once is on screen: two funnels right, a ring under the van, a token left of centre.

  5.0 – 6.0   5.07: LIGHTNING, local, inside the cloud mass ahead-right. 5.30: HIT — tornado #3's contact point reaches the van's row on the right (lives 3→2, 1.6 s invulnerable). 5.50: the player pulls LEFT. 5.52: hail #6 lands at u +0.30, z 18.4 — on the van's old row (hit = true, absorbed by the invulnerability window). 5.73: PICKUP token #7, +10 → 00020. 5.82: DISTURBANCE #8 (tier 0) ahead-LEFT at u -0.58. By 6.02 the van is at u +0.07, moving left at 0.70 u/s.

  6.0 – 7.0   6.35: stick released, the van glides to u -0.21. 6.45: sun token #9 at u +0.66. 6.90: A — PROBE #10 DROPPED at u -0.21, 1.5 m behind the rear axle, falling; probe cooldown 1.1 s starts. 7.00: #8 TOUCHES DOWN at z 35.3, ahead-left. 7.02: hail-ring #11 at u -0.17 — in the van's lane. 7.17: probe LANDS at z 15.9 (just behind the van's row), the tripod unfolding and biting the wet road.

  7.0 – 8.0   THE HERO SECOND. 7.30: B — BOOST (4.0 → 6.4 m/s for 1.4 s, cooldown 5.0 s) and the stick goes LEFT; spray flattens, scenery speeds up, engine pitch rises. 7.37: probe ARMED, cyan pulse sweeping. 7.38: LOCK — tornado #5's contact passes 4.4 m from the probe; because the contact has already passed the probe's depth, CONFIRM lands on the same tick: +50 → 00070, the probe reads "read" and pulses cyan to the radar. (The view staggers the lock pulse and the chirp by 0.12 s for legibility; the sim does not.) 7.42: #8 ACTIVE. 7.50 — THE SKETCH FRAME (snapshot "7.5"): van at u -0.35 sliding left under boost at 6.4 m/s; probe #10 behind it at z 14.5, reading; funnel #5 (tier 1) at u +0.50, z 12.1 — just passed on the right, close and huge; funnel #8 (tier 0) at u -0.74, z 31.9 ahead-left, the next threat; hail #11 falling at u -0.17, z 22.8, 31% down; sun token #9 at u +0.59, z 19.9; probe cooldown 0.5 s, boost 1.2 s left, boost cooldown 4.8 s. 7.95: stick released, the van clamps at u -0.77 (the left edge of the road). 8.17: sun token #12 at u +0.29.

  8.0 – 9.0   8.60: HIT — tornado #8, ahead-left a second ago, catches the van at the left shoulder (lives 2→1). The escape lane from #5 was #8's path. 8.62: hail #11 lands at u -0.17, z 16.6 — a MISS (hit = false) because the van swerved left. 8.73: DISTURBANCE #13 (tier 0) at u -0.43. Boost ends at 8.70, speed back to 4.0.

  9.0 – 10.0  9.92: #13 touches down at z 34.2. 9.98: sun token #14 at u +0.71. The van sits at u -0.77, invulnerable until 10.2.

 10.0 – 11.0  10.33: #13 ACTIVE. 10.42: hail-ring #15 at u -0.85 — directly over the van's parked row. 1.6 s to move. The script does not.

 11.0 – 12.017  11.53: disturbance #16 (tier 1) at u +0.42. 11.73: sun token #17 at u -0.20. 12.017: hail #15 lands at u -0.85, z 18.4, hit = true → HIT (lives 1→0) → LOSE. Final score 00070, 63.0 s left on the clock.

THE SCORE OF THE RUN
  00010 at 3.87 (sun) · 00020 at 5.73 (sun) · 00070 at 7.38 (probe read, 50) · lives 3 → 2 at 5.30 (tornado #3) → 1 at 8.60 (tornado #8) → 0 at 12.017 (hail #15) · LOSE, score 00070.
  40 events in the log. Collision times to match in both layouts: 5.300, 8.600, 12.017.

THE SKETCH MOMENT AND WHY
  t = 7.5 s. It holds the probe (behind, reading), an approaching hazard (#8 ahead-left), a just-passed hazard (#5 right, huge), a falling hailstone, a pickup (token #9 right) and two live cooldowns — the Master Brief's busy moment — while the van is mid-swerve under boost, so steering has a visible consequence: left of the van is the open escape lane toward the shoulder, right of it is the funnel that just passed and the token the player chose not to take.

SIMULATION VALUES  (from seq-sim.py; the JS port in rebuild/game must match every number)
  Units        u in road half-widths (-1 = left edge, +1 = right edge, 1 u = 5 m); z in metres ahead of the camera's ground point; t in seconds at 60 Hz
  Chase        75.0 s · 3 lives · invulnerability 1.6 s after a hit
  Cooldowns    probe 1.1 s · boost lasts 1.4 s, cooldown 5.0 s
  Projection   ZC = 16.0; d = ZC / z_rel. The van's rest row is z_rel 16 → d 1.0 → rear tires 80% down the play area
  Speeds       cruise 4.0 · throttle 5.0 (y < -0.3) · brake 2.5 (y > +0.3) m/s · boost ×1.6 (cruise 4.0 → 6.4)
  Lateral      0.70 u/s at full stick · ease rate 12/s toward the stick · ×1.4 under boost (0.98 u/s) · snap to 0 under 0.05 stick and 0.02 u/s
  Van          half-width 0.21 u · half-length 2.25 m · u clamp ±0.77 (= 1 − 0.21 − 0.02)
  Van row      throttle z_rel 15.24 (d 1.05 → 82% down) · rest 16.0 (d 1.0 → 80%) · brake 16.84 (d 0.95 → 78%); the gap eases to its target at 1.6/s
  Tornado      tier 0: contact radius 0.22 u, 2.5 m/s, sway ±0.20 u over 2.0 s · tier 1: 0.30 u, 3.0 m/s, ±0.20 u, 2.0 s · tier 2: 0.42 u, 3.6 m/s, ±0.25 u, 1.6 s
               disturbance 1.2 s → unzip 0.4 s → active · spawns world-fixed 40 m ahead of the camera · culled at z_rel < 2
               HIT when |u − tn.u| < r + 0.21 AND |gap − z_rel| < 2.25 + 5·r (the contact point's footprint against the van's)
  Hail         falls 1.6 s · radius 0.06 u · ring drawn at u = van.u + udot×1.6 ± 0.10 jitter, clamped ±0.85 · lands at x = van.x + v×1.6 · HIT when |Δu| < 0.27 AND |Δz| < 2.75
  Tokens       spawn 30 m ahead · carried toward the van at v + 1.0 m/s · sway ±0.08 u · 22% balloons (25 pts), else suns (10 pts) · pickup box |Δu| < 0.36 AND |Δz| < 3.25
  Probe        dropped 1.5 m behind the rear axle at the van's u · falls 0.25 s · arms 0.20 s later · reading window 1.5 s · LOCK at closest approach ≤ 6.0 m · DIRECT read (80 pts) if dmin ≤ 3.5 m else READ (50) · QUIET on a miss · stops reading at z_rel < 4 · distance uses 1 u = 5 m
  Lightning    first at 4–7 s, then every 6–10 s (view event only; never damages)
  Spawners     tokens every 1.2–1.9 s · hazards every (1.6 → 0.6 s by progress) × (0.75–1.25) · 42% hail, else a tornado of tier 0/1/2 at 55/30/15% at u −0.7..+0.7 · the first storm is scripted at t 3.0: tier 1 at u +0.5, ahead-right, every run
  RNG order    boltT at init; then per spawn: tornado phase · hail u jitter · token kind, u, phase · hazard interval, hail roll, tier roll, tornado u. No other draws.
  View-only    BOTTOM_D 1.474 (portrait touch play area, 276 px tall). Never read by the sim.

HOW A REPLAY REPRODUCES IT EXACTLY
  1. Boot the sim with seed 20261231 and the script above. Step at exactly 1/60 s behind an accumulator; never a variable dt, never a skipped step. Render interpolation is allowed; the simulation never reads the clock.
  2. Inputs come from the script by SIM time: steer windows half-open [t0, t1), a press on the step that crosses its time. Not from wall-clock, not from the input layer.
  3. Every random number comes from the one mulberry32 stream in the order listed above. Math.random is banned from sim code. The JS must print the same first five values as the Python (run seq-sim.py to see them).
  4. Sim state is plain data with no Phaser objects in it: t, xv, xcam, gap, u, udot, v, score, lives, invuln, probeCool, boostT, boostCool, the four actor arrays, the spawner timers, the RNG state. A save is this object as JSON; a replay starts from the seed, not from a save.
  5. Layout, viewport, scale mode, safe-area insets and BOTTOM_D are read only by the view. Rotating the phone or going fullscreen changes the projection's pixel size, never a sim value.
  6. Acceptance: the JS replay prints the same 40 events (type, t, id and the values at the rounding shown in the JSON), the same 13 per-second rows and the same 7.5 snapshot, in portrait and in wide, for the same final score (70) and collision times (5.300, 8.600, 12.017). A one-tick drift is a failure.
  7. Capture harness: drive the replay headless and save frames at 3.87 (mid-action pickup), 7.5 (crowded), 5.30 / 8.60 / 12.017 (mistake and end), 6.9–7.4 (recovery: drop, boost, lock), pause, and the whole set again with effects off.

PRESENTATION RULES THE VIEW MAY ADD (never the sim)
  Lock pulse 0.12 s before the confirm chirp (7.37 → 7.38 above) · hit-stop 60 ms on a hit, 0 on a pickup · a 1.6 s blink during invulnerability · camera shake only on a hit or nearby lightning, never constant · every one of these must leave the event log untouched.
