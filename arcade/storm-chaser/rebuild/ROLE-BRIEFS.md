# STORM CHASER — ROLE BRIEFS
rebuild/ROLE-BRIEFS.md — Miyamoto, art director. 2027-01-01. The last file of the art direction: the four briefs that turn SEQUENCE.md, CHOSEN.md (SKETCH-B) and ART-SPEC.md into work. Derived from those three and from MASTER-BRIEF.md — the roles paragraphs in THE FIRST DELIVERABLE and MAKE THE ART REUSABLE, the platform fixes, and the review list. Nothing here re-derives the three; where this file and ART-SPEC disagree, ART-SPEC wins; where ART-SPEC and the reference timeline disagree on a sim number, the timeline wins.

All paths are under C:\Users\rigagent\.hermes\games\ (written games/ below). Phaser loads over http only: serve rebuild/game with `python -m http.server 8766 --bind 127.0.0.1`, never file://. Background tabs pause Phaser — bring the tab to front before any capture.

---

## 0. The contract all four share

Authority, in order: ART-SPEC.md (the look) → CHOSEN.md + SKETCH-B.png (the composition) → rebuild/sequence-01.timeline.current.json (the sim numbers — a byte-identical copy must replace the superseded 00:52 file now sitting at rebuild/game/assets/sequence-01.timeline.json) → SEQUENCE.md (the readable companion; its narrative is the old run — its 8.600 hit is the file's 8.950, and the file wins) → MASTER-BRIEF.md (the standard) → studio-kit 01-Touch.png / 02-Controller.png (concept direction only; never placed under the game).

The frame: SKETCH-B — sequence 01 at t = 7.5 s. Portrait 192×336 (play area 192×276, deck 192×60); wide 416×192. Reference sentence: a 16-bit first-party chase — an elevated rear view of a vermilion instrument van on wet black asphalt under indigo cloud masses, a luminous mint horizon ahead, the storm drawn as one sweeping funnel from the cloud base to a bright contact point on the road.

The boundary. The sim owns u, z_rel, d, v, cooldowns and collisions in simulation units and is plain data. The view owns every pixel and projects through the ONE projection (ART-SPEC §2). The input shell owns the deck, the pad, the keyboard, fullscreen and safe areas, and feeds the sim only the input object below. Art numbers never enter the sim. The view never writes a sim value. A relayout changes the projection's pixel size, never a sim value.

Laws. Originals only — no stock-kit look, nothing from kit/ ships. One palette (ART-SPEC §3 build column), one light direction, one foot pivot. AVIF lossless for every sprite, tile and UI frame (PNG only where a tool cannot write AVIF); lossless PNG masters kept. Zero console errors. Phaser 3.90 served locally. classic.html stays; the previous author's credit stays ("by <previous author> · rebuilt by Miyamoto"); stormchaser.hi stays or is migrated. No deployment without Chris. Never pass a placeholder off as finished art.

Order. The art maker and the gameplay engineer may run in parallel against SKETCH-B and the model sheet; the lead integrates them against the same approved frame and rejects disconnected art from separate agents. The input engineer builds against the gameplay engineer's scene API (below). The reviewer goes last and alone. Roles can be sequential on one pair of hands.

The scene API the input engineer calls (the gameplay engineer provides):

    sim.input      = { x: −1..1, y: −1..1, a: bool, b: bool }   held states, by SIM time;
                     the sim edge-detects a press (true this step, false last) — the replay script feeds the same shape
    scene.setLayout(name)   name ∈ portrait-touch | wide-controller | wide-touch | portrait-pad — reflows, never restarts
    scene.pause() / scene.resume() / scene.isPaused()
    scene.inputMode         'touch' | 'pad' — which deck and HUD variant are drawn
    the HUD reads score, lives, time left and both cooldowns from sim state every frame

---

## 1. ART MAKER

Owns every pixel. Reports to Miyamoto. Receives ONE model sheet, the palette, the scale and the light direction — and nothing else to condition on.

### Inputs

- rebuild/art/MODEL-SHEET.png, MODEL-SHEET.map.txt, make_model_sheet.py — the canonical character sheet. The van's three poses at 64×72 source; the half-resolution map in ART-SPEC §5, the full-resolution map in the .map.txt. Every pose is conditioned on it.
- rebuild/art/VAN-AT-REST-ROW.png — the three poses at their true 48×52: the legibility reference and the record of three independent reads.
- ART-SPEC.md §3 (palette — the BUILD swatch column; light; shadow colours), §4 (the world), §5 (the van), §6 (the storm), §7 (interactables), §9 (type, HUD, deck), §11 (the delivery list).
- rebuild/game/tools/ — the existing pixel-map sources: sprites.py, van.py, world.py, funnel.py, make_atlas.py, palette.py. Re-point palette.py per ART-SPEC §3's reconciliation: the funnel ramp violet → grey-teal (fn0 #243640, fn1 #46687a, fn2 #7fa3ad, rim #b9ecd6, edge #10161c); the sky top #1E2240 → #161828.
- SKETCH-B.png and CHOSEN.md — what the finished frame must look like, and the five reasons B was chosen.
- kit/ (CC0 packs) — reference and prototypes only. Nothing from it ships.

### The work

Authored pixel art, written as pixel-map strings and colour ramps in Python and rendered with Pillow 11+. No stock tiles, no googly-eye sprites, no mixed packs, no image-model output without a style frame and a canonical sheet. Every colour samples from ART-SPEC §3's build column; no colour outside that table without the art director.

Scale. 1 u = 100 px at the rest row. The van is drawn at 64×72 source and shown 48×52 at the rest row (0.75× nearest-neighbour — every fourth source column dropped — so no feature may be 1 px wide in both axes; rails and seams 1 px wide but full-length, rungs 1 px but 3 px apart). Every other object is sized by ART-SPEC §11.

Light — one direction for everything. Key: the luminous horizon gap, dead ahead and slightly right. It is backlight: a rim on the TOP edge and the RIGHT edge of every hero — the roof's top row, the dish's upper-right, the funnel's right edge, the right tyre's outer sidewall, the fence posts' right column, the wheat tops. LEFT edges are the dark side. Fill: the indigo sky dome from above, cool and dim — no second shadow direction. Self-emissive, the only warm light on the road: the tail lamps, the amber beacon, the token, the probe's cyan eye, the radar. Shadows: overcast, backlit — contact shadows only; a soft ellipse directly under every grounded object, 1 px longer toward the camera, three-step alpha 150 / 110 / 60, never pure black. Nothing in the scene is #000000.

Pivot. Every upright object's pivot is its bottom-centre — the van's is (32, 71), the tyre contact row. The same pivot, the same light direction and the same palette in every frame of every animation.

The van — three drawings: straight, left-steer, right-steer. The highlights stay WORLD-FIXED; only the form moves (the roof block swings 3 px toward the turn, the window divider 2 px, the door seams 1 px; the tyre on the turning side narrows to 3 px, the far tyre widens to 6 px showing its lit tread face). van_right is NOT a mirror of van_left — the ladder stays on the left, the dish on the right, the beacon centre; all three keep the contact row at 71. Draw to ART-SPEC §5's parts list; re-run the legibility log at 48×52 and at 1.15×.

The storm. The funnel is wide at the cloud base and narrow at the ground, with rotating ribbons of shadow and rim light — 8 frames per tier per depth band, and the ribbons must visibly rotate. The bright 3×3 contact bite with its sparks. The dust skirt with its lit rim. The debris orbit. The directional whirl of the disturbance. Replace the old stack of brown ovals entirely.

The sun token: a SOLID disc with EIGHT TRIANGULAR RAYS — no glow dots, no sparkles. It must read as a sun; "an explosion or hit-spark" is the failure this design exists to prevent.

Type: two authored bitmap fonts — 5×7 digits, 3×5 labels — with a 1 px drop shadow #161828 at (+1, +1). No system font anywhere in the canvas.

The deck: the indigo instrument panel per ART-SPEC §9 — panel, the continuous D-pad (well, surface, cap), the mini status screen (3 states), DROP and BOOST (3 states each), their labels, the cooldown arc.

### Outputs

- rebuild/game/tools/*.py — the sources (pixel maps + renderers), kept and runnable.
- rebuild/art/masters/ — lossless PNG masters of every frame.
- rebuild/game/assets/atlas.avif (atlas.png only if the writer cannot produce AVIF) + atlas.json — one atlas in the Texture Packer hash format Phaser 3.90 loads: every frame name, pivot and size of ART-SPEC §11.
- rebuild/game/assets/sky_p.avif, sky_w.avif, field_p.avif, field_w.avif — quality-60 (the gradients and band textures). Everything else lossless.
- rebuild/captures/CONTACT-SHEET.png — every rendered asset at 4× nearest-neighbour on #161828, each paired with its action name (the frame name and what it does in play: "van_left — steering left, spray throws right"); the van also at its true 48×52 and at 1.15×.
- rebuild/art/LICENSES.md — the source and license list (all originals: Pocket Arcade, authored 2027; any tool fallback noted).

### Acceptance checks

Each one is run; a fail is fixed or reported, never explained away.

1. Palette: a script reads every frame's pixels; every RGB is in ART-SPEC §3's build table. Alpha ∈ {0, 60, 110, 150, 255} — binary for sprites, the three shadow steps for shadow and reflection frames. No #000000 anywhere.
2. Sizes: every frame's dimensions match §11 — van 64×72, van_shadow 64×6, tail_refl 2×7, spray_S/L/R 20×10, spray_boost 24×12, sun 17×17, balloon 11×16, hail 5×5, hail_ring 17×7, pulse 25×13, fonts 5×7 / 3×5, hearts 7×6, and the rest of the list. A missing frame is listed by name.
3. Pivots: all three van poses carry pivot (32, 71) with the contact row at 71; every upright object's pivot is bottom-centre in the JSON. Proven by drawing the pivot cross on the contact sheet.
4. Light: on every hero (van poses, probe, token, barn, silo, pole, fence post, tuft) the rightmost opaque column and the top opaque row are lighter than the leftmost column and the bottom row respectively (scripted per asset). A failure is redrawn.
5. Asymmetry: van_left mirrored ≠ van_right (pixel diff > 0); the ladder rails (#4a5560, x 9–32, rows 7–11) and the dish (x ≥ 44, rows 0–7) sit on the same side in all three poses.
6. Funnel: per tier, top width = 60 + 16T px at y = 4 + 3T and ground width = max(2, round((6 + 4T) × s)); across the 8 rotation frames the ribbon pattern shifts (frame-to-frame pixel diff > 5 % of the funnel's area); the base pixel row is identical in all 8 frames (re-anchored).
7. Sun token: a solid disc (no hole), 8 rays (4 long, 4 short), 1 glint, 0 isolated glow dots. An independent reader shown the 4× crop names it "sun"; if they say explosion or spark, it is redrawn.
8. Fonts: f_0–9, f_:, f_/, f_A–Z, f_+, f_-1 all present; every glyph has at least one transparent row above and below inside its frame (no clipped letters); "00020" renders 33 px wide at the 2 px gap and "1:07" 26 px.
9. Deck: well x 6–51 / y 283–328 (46×46); mini screen x 62–120 / y 282–304; DROP r 11 at (128, 300); BOOST r 11 at (170, 300); "DROP" / "BOOST" / "LINK" / "PAUSED" in 3×5; three states each for the buttons and the link screen.
10. Atlas: loads in Phaser 3.90 with zero console errors; every §11 name resolves; each frame rendered at 4× over #161828 is pixel-identical to its PNG master — no seams, no bleed (spacing/extrude in the JSON proves it).
11. AVIF: decode each lossless AVIF and compare pixel-for-pixel with its PNG master — identical. File sizes logged.
12. Legibility log: the three van poses at 48×52 and at 1.15× read — ladder, dish, beacon, tail lights, tyres as wheels — to an independent reader with no author explanation. Anything still a blob is redrawn.
13. The contact sheet exists, is labelled, and is complete against §11, with the van at 48×52 and 1.15× on it.

Never: a placeholder signed off as finished; a colour outside the table; a mirrored steer pose; a stock-kit tile anywhere in the atlas.

Hands off: the atlas + JSON, the masters, the contact sheet and the licences — to the gameplay engineer (who loads the atlas and draws in ART-SPEC §8's depth order) and to the reviewer (the contact sheet is the first thing they see).

---

## 2. GAMEPLAY ENGINEER

Owns the simulation and the scene: positions, speeds, cooldowns and collisions in simulation units; the view that projects them; the HUD; the sound wiring; the feel. Reports to Miyamoto.

### Inputs

- rebuild/sequence-01.timeline.current.json — THE reference. Seed 20261231, 721 steps, 40 events. Copy it byte-identical over rebuild/game/assets/sequence-01.timeline.json.
- rebuild/seq-sim.py — the Python reference sim. The JS port must match every number; run it to see the RNG's first five.
- SEQUENCE.md — the readable companion: the script, the steer windows, every sim value, the replay method. Its second-by-second narrative is the old run; where it differs from the current file, the file wins.
- ART-SPEC.md §2 (units, the one projection, the worked table, the hit footprint), §6–§7 (probe, pickup, hail — the events the sim must emit for the view), §8 (depth order), §9 (HUD values), §10 (the feel the view may add), §12 (the debug overlay).
- rebuild/game/assets/sim.js, seq.js, audio.js, atlas.json — the existing port, the replay driver and the sfx helper; the atlas from the art maker.
- kit/engine/phaser.min.js (3.90) → rebuild/game/assets/phaser.min.js. MASTER-BRIEF.md "FIX THE PLATFORM", bullets 4–5 (the four fixes below).

### The work

Simulation. Plain data — no Phaser object, no DOM, no clock: t, xv, xcam, gap, u, udot, v, score, lives, invuln, probeCool, boostT, boostCool, the four actor arrays (tornadoes, hails, tokens, probes), the spawner timers and the RNG state. Units: u ∈ [−1, 1] in road half-widths (1 u = 5 m), z_rel in metres ahead of the camera's ground point, d = 16.0 / z_rel, v in m/s, cooldowns in seconds; a fixed step of 1/60 s behind an accumulator, never a variable dt, never a skipped step. Every random number comes from the one mulberry32 stream in SEQUENCE.md's draw order; Math.random is banned from sim code. A save is this object as JSON; a replay starts from the seed, never from a save.

The numbers (SEQUENCE.md "SIMULATION VALUES", unchanged): chase 75.0 s · 3 lives · invulnerability 1.6 s · probe cooldown 1.1 s · boost 1.4 s, cooldown 5.0 s · cruise 4.0, throttle 5.0 (y < −0.3), brake 2.5 (y > +0.3) m/s, boost ×1.6 · lateral 0.70 u/s at full stick, ease 12/s, ×1.4 under boost, snap under 0.05 stick and 0.02 u/s · van half-width 0.21 u, half-length 2.25 m, u clamp ±0.77 · van row throttle z 15.24 / rest 16.0 / brake 16.84, the gap easing at 1.6/s · tornado tiers 0/1/2: r 0.22 / 0.30 / 0.42 u, 2.5 / 3.0 / 3.6 m/s, sway ±0.20 / 0.20 / 0.25 u over 2.0 / 2.0 / 1.6 s; disturb 1.2 s → unzip 0.4 s → active; spawn 40 m ahead, world-fixed; culled at z_rel < 2; HIT when |u − tn.u| < r + 0.21 AND |gap − z_rel| < 2.25 + 5r · hail falls 1.6 s, r 0.06 u, ring at u = van.u + udot × 1.6 ± 0.10 clamped ±0.85, lands at x = van.x + v × 1.6, HIT when |Δu| < 0.27 AND |Δz| < 2.75 · tokens spawn 30 m ahead, carried toward the van at v + 1.0 m/s, sway ±0.08 u, 22 % balloons (25 pts) else suns (10 pts), pickup when |Δu| < 0.36 AND |Δz| < 3.25 · probe dropped 1.5 m behind the rear axle at the van's u, falls 0.25 s, arms 0.20 s later, reading window 1.5 s, LOCK at closest approach ≤ 6.0 m, DIRECT (80) if dmin ≤ 3.5 m else READ (50), QUIET on a miss, stops reading at z_rel < 4 · lightning first at 4–7 s then every 6–10 s, a view event that never damages · spawners: tokens every 1.2–1.9 s, hazards every (1.6 → 0.6 s by progress) × (0.75–1.25), 42 % hail else a tornado of tier 0/1/2 at 55/30/15 % at u −0.7..+0.7; the first storm scripted at t 3.0 — tier 1 at u +0.5, ahead-right, every run.

The dangerous area is the contact point. A tornado's hit test uses its contact's z_rel; a distant cloud never hits the van.

The one projection (view only; every ground anchor goes through it): q(d) = clamp(d / BOTTOM_D, 0, 1); screenY = horizon + q × roadHeight; roadHalfWidth(q) = RHvan × q / qVan; screenX = roadCentre + u × roadHalfWidth(q); spriteScale = roadHalfWidth(q) / RHvan, the van clamped to [0.90, 1.15]. Constants per layout from ART-SPEC §1 — portrait: BOTTOM_D 1.4262, qVan 0.7011, horizon 102, tire row 224, road height 174, RHvan 100, centre 96; wide: BOTTOM_D 1.4235, qVan 0.7025, horizon 71, tire row 156, road height 121, RHvan 100, centre 208. Upright objects sit bottom-centre on (screenX, round(screenY)); the funnel's contact, the hail's landing ring and every shadow ellipse centre on it; the hail stone rises above its landing point. Final screen positions are rounded to whole art px; the sim stays float. Reproduce the worked table in §2 to the pixel.

Fixed-seed replay. Boot with seed 20261231 and SEQUENCE.md's script — steer windows 1.50–2.05 right, 5.50–6.35 left, 7.30–7.95 left; A at 6.90, B at 7.30; inputs by SIM time, windows half-open [t0, t1), a press on the step that crosses its time. 721 steps, t 0.017 → 12.017. The beats that must stay, from the current file: 40 events; drop 6.917, probe-land 7.167, boost 7.317, armed 7.367, LOCK 7.383 (tornado #5, d 3.95), #8 active 7.417, DIRECT CONFIRM 7.533 (+80 → 100); the hail near-miss at 8.617 and the MISTAKE — tornado #8's hit — at 8.950 (lives → 1); the END at 12.017 (hail #15 → LOSE, score 100, 63.0 s left); the earlier hit at 5.517 (hail #6); RNG first five 0.352563 0.47039 0.159132 0.603207 0.22439. (SEQUENCE.md's 8.600 is the superseded run; the file wins.) The same in portrait and in wide.

Probe lock near the contact point. The probe reads the funnel's CONTACT — its u and z_rel at closest approach: LOCK at ≤ 6.0 m, DIRECT at ≤ 3.5 m. In the view: the lock pulse 0.12 s before the confirm chirp (a view-only stagger — the sim's 7.383 and 7.533 are untouched); the lock sound to contact, the electronic chirp and the points to confirmation; three cyan dots travel from the probe to the radar on confirm; a miss goes visibly QUIET — the eye dim, nothing else.

Boost changes three things at once: the spray (spray_boost 24×12 — longer, flatter, brighter), the scenery speed (the sim's v, 4.0 → 6.4 m/s) and the engine pitch (rises with v). It also strobes the beacon at 8 Hz and multiplies lateral speed by 1.4. The burn ends at 1.4 s; the 5.0 s cooldown arc starts when the burn ends.

Hail hazard. The sim aims the ring at the van's row with 1.6 s of fall (the formula above). The view draws the telegraph in the HUD layer — above the van, above every funnel, under the HUD text: the ring breathing at 4 Hz, the stone's shadow growing 1 → 4 px, the stone hanging (1 − fall) × 46 px above the landing point with its 1-px streak. On landing: the 3-frame splash, the crack, and on a hit the hit-stop and shake. A stone falling in the van's lane is never hidden by the body.

Pickup. Suns 10 / balloons 25; the pop (+10 / +25 in cream) rising 6 px over 0.5 s, the 2-note chime, the 1.5-frame scale pop; tokens sway ±0.08 u from the sim and bob in the view.

Score, lives, the 75-second timer. Score is a ZERO-PADDED 5-digit field (00020 at 7.5 s); pops +10 / +25 cream, +50 / +80 cyan. Hearts 7×6 — full #e83b4a with two glints, empty a clean 1-px outline; three lives; 1.6 s invulnerability after a hit (the van blinks 1.0 / 0.4 at 8 Hz). Timer "M:SS" floored in #f8eab1 (1:07 at 7.5 s), #ff6a5a under 10 s with a 2 Hz blink. WIN = survive 75.0 s with lives > 0; LOSE = lives 0 (the 12.017 end). End sheet: score, best (stormchaser.hi — kept or migrated), retry. The radar maps the sim directly — x = u × 7, y = 7 − 14 × q; the van a 2×1 mark at (−1, +7); tornado blips green, hail amber, the probe cyan, the token a dim 1 px; the sweep 1.2 rev/s; blips brighten 0.3 s as the sweep passes.

Feel — the view may add, the sim never changes: hit-stop 60 ms on a hit and 0 on a pickup; shake ±2 px for 120 ms decaying, only on a hit or nearby lightning; the 1-frame red vignette at the play area's edge; the heart breaking (2 frames); the tail and beacon reflections shimmering at 3 Hz; rain 2 frames at 10 fps. Reduced motion: no shake, no strobe, rain static. Mute respected.

Depth order: ART-SPEC §8's painter's list — including the two depth passes for poles and fences split at each funnel's contact, and the HUD threat tick (3×2 amber chevron, 4 Hz) for a contact hidden by the van's body.

Game states: title → play → pause → win / lose → retry. The milestone is the moment; a title screen cannot pass it, but the states exist and saves work.

The four Verification fixes (MASTER-BRIEF "FIX THE PLATFORM"):

a. Phaser config carries input: { activePointers: 3 }. Three simultaneous touches, each finger tracked independently — the deck's pointer-id tracking is the input engineer's; the config and the scene's handler wiring are yours.
b. The sfx helper checks for an existing sound before the first play: sc.cache.audio.exists(key) with the FULL PREFIXED key, then sc.sound.play(key, options) after unlock — or create and reuse sound instances. Missing sounds are logged during development; a full replay logs none.
c. Reset the restarting flag in Play.create(), on every deliberate new run (the old build's restart path left it set).
d. Relayout without restart: setLandscape() / setPortrait() reflow the camera, the deck and the HUD and never restart Play; no stale touch control references a null layout (the old build's ~line 870). Sim state, pause and open sheets survive. The input engineer's scene.setLayout(name) calls yours.

Debug overlay (?debug=1), ART-SPEC §12: the van's hit trapezoid, each tornado's danger circle, hail and pickup footprints, the projection rows at d 0.25 / 0.5 / 0.75 / 1.0 / 1.25 with the road edges at u ±1, the READ_R (6.0 m) and DIRECT_R (3.5 m) circles, and the text row (t, u, z_rel, gap, v, score, lives, cooldowns, layout, scale). It is how the reviewer proves the drawn contact and the sim's contact coincide.

### Outputs

- rebuild/game/index.html; assets/sim.js (sim only — no Phaser), seq.js (the replay driver), audio.js (the sfx helper, fixed), the scene with its HUD, deck rendering, depth order and debug overlay; assets/sequence-01.timeline.json (the byte-identical current file).
- rebuild/game/replay/ — a node-runnable replay that prints the event list, the per-second rows and the 7.5 snapshot for portrait and wide, and exits non-zero on any diff against the reference.
- rebuild/captures/replay/ — frames in both layouts at 4.133 (mid-action pickup), 7.5 (crowded — the SKETCH-B frame), 5.517 (first hit), 8.617 / 8.950 (hail near-miss / the mistake), 6.917 → 7.533 (recovery: drop, land, boost, armed, lock, confirm), pause, 12.017 (end); the whole set again with effects off.

### Acceptance checks

1. Replay parity: `node replay` prints the same 40 events (type, t, id and values at the JSON's rounding), the same per-second rows and the same 7.5 snapshot, in portrait AND wide — diffed against sequence-01.timeline.current.json by script, the event list byte-identical. A one-tick drift is a failure. RNG first five equal 0.352563 0.47039 0.159132 0.603207 0.22439. Final: score 100, lives 0, t 12.017, LOSE.
2. Sim purity: sim.js references no Phaser, DOM or window object (grep); no Math.random (grep); JSON round-trip — serialise mid-run, restore, step both 300 steps, identical.
3. Projection: unit tests reproduce the §2 worked table (d → q, y, half-width, scale) to the pixel in both layouts; the debug overlay screenshot shows each funnel's drawn contact inside its own danger circle and the van's drawn 48 px within 3 px per side of its 42-px footprint.
4. The distant-cloud rule: a hit registers only with |gap − z_rel| < 2.25 + 5r; the replay's three hits (5.517 hail, 8.950 tornado, 12.017 hail) are the only hits; no funnel whose contact sits above the van's row scores one (asserted from the replay log).
5. Probe: lock at 7.383 and DIRECT +80 at 7.533 in the replay; in the view the lock pulse precedes the chirp (the 0.12 s stagger on the view timeline); a scripted miss (a drop with no funnel within 6 m) ends QUIET with the eye dim.
6. Boost: at 7.317 the spray switches to spray_boost, v = 6.4 until 8.717, scenery speed follows v, the engine-pitch parameter at boost ≠ at cruise (log both values), beacon 8 Hz, lateral 0.98 u/s.
7. Hail: the ring formula reproduced (u = van.u + udot × 1.6 ± 0.10, clamp ±0.85); at 7.5 hail #11's ring sits at (82, 200) and is drawn above the van (screenshot: the ring's pixels unobstructed); the hit test proven by the 5.517 / 12.017 hits and the 8.617 miss.
8. HUD at 7.5: `00020`, `1:07`, two hearts full and one empty, the radar blips per ART-SPEC §9, the probe cooldown arc at ~0.5 s, boost burning with 1.2 s left (rim pulsing). In wide: mini-buttons at (366, 13) / (382, 13) carry the arcs, the radar at (402, 13).
9. Timer and ends: a 75 s run with no hits ends WIN at t 75.0; lives 0 ends LOSE (12.017 in the replay); the timer red + 2 Hz blink under 10 s; the score five digits, zero-padded.
10. Fix a: the config carries input: { activePointers: 3 }; three CDP touch points at once are all delivered (one sliding on the D-pad, one on A, one on B) — run with the input engineer.
11. Fix b: the sfx helper — calling sfx('lock') twice creates one sound instance; the exists() key is the full prefixed key (print it); the replay's console logs zero missing sounds; audio events actually start after unlock (assert isPlaying on the lock, the chirp, the chime and the hit).
12. Fix c: the restarting flag resets in Play.create(); two consecutive replays both run from the seed to 12.017 with identical event lists.
13. Fix d: relayout mid-run (portrait ↔ wide, twice) — sim state byte-identical before and after, the same scene instance (no create() call), pause and the end sheet survive, zero console errors.
14. Depth and feel: the §8 order holds in the crowded frame (the hail telegraph over the van, "funnel over me" wider than the van, the threat tick when the contact is hidden); hit-stop 60 ms; shake only on a hit or nearby lightning; with every effect off (a single flag: rain, shake, flashes, pops, particles) the scene still reads — screenshot pair.
15. Zero console errors over: the full replay, both layouts, relayout ×2, pause/resume, end, restart, mute.
16. Performance: frame-time distribution logged headless (simulated, labelled); steady 60 fps target; controls responsive before any effect is added.
17. Credits and saves: "by <previous author> · rebuilt by Miyamoto" on the title (read the name from the old build); stormchaser.hi read and written — a reload shows the best.

Never: a stand-in sprite in the milestone build; a sim value written by the view; a variable dt; a hit from a distant cloud; a restart on relayout.

Hands off: the running build at rebuild/game/, the replay tool and its log, the capture set — to the input engineer (the scene API) and the reviewer (everything).

---

## 3. INPUT ENGINEER

Owns the shell: the touch deck, the gamepad, the keyboard, fullscreen, safe areas, relayout and the layout choice. Reports to Miyamoto. Feeds the sim {x, y, a, b} and Start — and nothing else.

### Inputs

- kit/engine/gamepad.js — the ONE versioned controller implementation, shared with the hub. Copy to rebuild/game/assets/gamepad.js with its version header intact.
- ART-SPEC.md §1 (the four layouts and their constants; device adaptation; integer device-pixel multiples; safe-area behaviour; the wide-touch and portrait-pad fallbacks), §9 (the deck and the controller-mode HUD as designed), §10 (reduced motion, mute).
- MASTER-BRIEF.md "FIX THE PLATFORM", bullets 3–4, and the "REVIEW THE RUNNING GAME" test list. studio-kit 01-Touch.png / 02-Controller.png — direction only.
- The gameplay engineer's scene API (§0 above) and the deck frames from the art maker's atlas.
- The old build (arcade/storm-chaser/index.html — the setLandscape near line 870) — read for the save keys and the hub handoff, not for its bugs.

### The work

Layouts (ART-SPEC §1): portrait-touch 192×336 (play 276 + deck 60) — the reference; wide-controller 416×192, no deck; wide-touch 416×192 (play 148 + deck 44: pad unplugged and rotation unavailable); portrait-pad 192×336 with the +18 offsets (pad present, rotation unavailable). Scale = min(viewportW / gridW, viewportH / gridH), Scale.FIT, autoCentre, nearest-neighbour, roundPixels. A taller portrait splits the extra height 50/50 between sky and near road (horizon stays within 35–42 %, the tire row within 70–82 %); a wider landscape is prairie up to 480 art px, then letterbox and centre. Snap the canvas to whole device px per art px where the viewport allows (390 CSS wide → 6 device px per art px = 387 CSS px centred, ≤ 2 CSS px bars). Reject shimmer, squashed circles, atlas seams, clipped letters and mismatched pixel scales.

Pad present before boot chooses the wide layout. Poll navigator.getGamepads() after Phaser boot and before the first frame — reconcile preconnected pads; the old build missed them.

The touch deck (ART-SPEC §9, drawn from the atlas). The indigo panel grows down to the safe-area inset while the controls keep their 60-px band above it. ONE continuous D-pad: the well x 6–51 / y 283–328, a 9-px cap that follows the finger up to ±9 px and springs back to centre in 120 ms ease-out; stick value = cap offset / 9, dead 0.05; the hit area is the whole well plus a 4-px margin, tracked by pointer id. The mini status screen's hit area (≥ 48 CSS px) is the touch PAUSE — "PAUSED" on its face, tap again to resume. DROP: round button r 11 at (128, 300), "A" on its face, "DROP" under it. BOOST: the same at (170, 300) with "B" and "BOOST". Pressed sinks 1 px. The cooldown arc at the button edge: 1 px at r + 1, clockwise from 12 o'clock, #f2f2e8, length = the remaining cooldown; the body dims to #3a3450 while cooling and flashes a #fff0d8 ring for 80 ms on ready with a click; while the boost burns the rim pulses at 8 Hz.

Targets: at least 48 CSS px each after scaling. At 390 CSS wide (scale 2.03) the D-pad well is 93 CSS px and the buttons 53; at 320 wide the hit areas grow to 48 CSS px toward the mini screen — never overlapping each other or the D-pad. Hit areas are independent of the sprite resolution.

Two thumbs. Sliding across the D-pad while another finger presses A or B: input.activePointers: 3; each pointer tracked by its id; no pointer ever captures another's control; lifting one finger leaves the others live.

The pad (kit gamepad.js, standard mapping). Left stick and D-pad → x / y (the stick with a dead zone, the D-pad at full deflection); bottom face = A DROP; right face = B BOOST; Start = pause / resume; remapping for unknown layouts — a non-standard mapping gets a button-assignment step on connect, saved under the game's save-key family. One press never does two things: the shell is the single input owner at a time, so the press that leaves the hub cannot fire the game's first action.

Ignore held buttons on connect. A button already down at gamepadconnected produces no press until it is released and pressed again.

Clear held inputs on cancel, blur and device changes. pointercancel, window blur, visibilitychange, gamepadconnected / disconnected → stick 0, a and b false, within one frame; the sim sees neutral input. Never depend on a new touch to recover after a disconnect.

Attach and detach relayout the running scene without a restart. scene.setLayout(name) reflows the camera, the deck and the HUD; sim state, pause and open sheets survive. Touch mode returns on disconnect (portrait-touch, or wide-touch when rotation is unavailable). Portrait with a pad and landscape with touch are both supported.

Controller-mode HUD (wide, no deck). Two mini-buttons r 6 at (366, 13) DROP and (382, 13) BOOST with the same edge arcs and dim/lit states; the radar at (402, 13). Pause is Start only; the paused overlay reads "START TO RESUME".

Fullscreen on a user gesture. requestFullscreen() inside a pointerdown / keydown handler (and the hub's GO FULLSCREEN chip); denial is caught — the chip stays, nothing throws, zero console errors. viewport-fit = cover and env(safe-area-inset-*) honored: the panel grows into the inset, the controls stay above it.

Keyboard equivalents. Arrows / WASD = stick (up = throttle, down = brake); Space or Z = A; Shift or X = B; Enter / P / Esc = Start; preventDefault so the page never scrolls. Keyboard, pad and touch are live at once and agree.

Reduced motion and mute. The shell exposes the toggles the view honours — no shake, no strobe, static rain; mute respected.

### Outputs

- rebuild/game/ — the shell: deck rendering from the atlas, pointer tracking, gamepad wiring through kit gamepad.js, the keyboard map, fullscreen, safe areas, the layout chooser and relayout; rebuild/game/assets/gamepad.js (the kit copy, version header intact).
- rebuild/captures/shell/ — touch (two-thumb), pad (wide), the wide-touch fallback, the portrait-pad fallback, safe area, fullscreen denied — each at 360×800 / 390×844 / 844×390 / 915×412 as applicable.
- rebuild/game/tools/shell-test.mjs (or the CDP harness of your choice) — the checks below, runnable.

### Acceptance checks

1. Target sizes: at 360×800, 390×844 and 320×568 (DPR 2 and 3), measure the rendered hit areas in CSS px — D-pad, mini screen, DROP and BOOST each ≥ 48; their boxes pairwise disjoint; the sprite may be smaller than its hit area (print both).
2. Two-thumb slide: CDP Input.dispatchTouchEvent with three points — finger 1 slides from the well's centre to its left edge (sim x reaches −1 and stays) while finger 2 taps DROP (the probe drops) and finger 3 taps BOOST (the boost fires); releasing finger 1 alone leaves 2 and 3 tracked; the cap springs back over 120 ms on release; sliding out of the well into the 4-px margin keeps tracking, beyond it releases.
3. Pad before boot: navigator.getGamepads mocked to a standard pad before load → boots in wide-controller, no deck drawn, mini-buttons and radar in the HUD; no touch needed.
4. Pad during movement: fake-pad axis x = −1 steers left; buttons[0] drops the probe; buttons[1] boosts; buttons[9] pauses ("START TO RESUME") and resumes; D-pad buttons 12–15 steer; a non-standard mapping prompts the remap and the saved map works after a reload.
5. Unplug while paused: gamepaddisconnected during pause → relayout to touch (portrait-touch or wide-touch), still paused, "PAUSED" on the mini screen; touch PAUSE resumes; the scene instance is the same and sim state is byte-identical across the switch; no new touch is needed to recover steering (the stick reads 0 until touched, then follows).
6. Plug in mid-run: relayout to wide without a restart; state and any open sheet survive; the frame-time spike is at most one frame.
7. Held on connect: connect with buttons[0].pressed = true → no A press; release and press → exactly one.
8. Clear on cancel / blur / device change: hold stick right + A; dispatch pointercancel, then blur, then gamepadconnected → within one frame sim x = 0 and a = false (log the sim input object); backgrounding the tab leaves the game pausable and the state intact on resume.
9. Fullscreen denied: requestFullscreen stubbed to reject → the chip stays, zero console errors; the granted path exercised with a real gesture in a non-headless run and labelled physical.
10. Safe areas: emulate a bottom inset (CDP Emulation.setSafeAreaInsetsOverride, or a CSS variable override) → the panel fills to it, the controls keep their 60-px band above it, no control under the inset; display cutouts honored.
11. Relayout ×2: rotate portrait → landscape → portrait mid-run (CDP emulation) → the same scene instance, no create() call, sim state identical, pause and end sheets survive, no null-layout reference in the console; round-tripping twice leaves the canvas at the same CSS size.
12. Keyboard: real CDP keys — ArrowLeft steers, Space drops, Shift boosts, Enter pauses and resumes; the page does not scroll; keys and pad agree when both are used.
13. Pixel crispness: the canvas snapped to whole device px per art px at 390 wide (6 device px = 387 CSS px centred, ≤ 2 CSS px bars); screenshots at DPR 2 and 3 show no shimmer (two consecutive frames identical while static), no squashed circles, no atlas seams.
14. The deck as designed: screenshot against ART-SPEC §9 — colours, labels, cap, arcs, and the states idle / cooling / ready-flash / burning / pressed.
15. Zero console errors across all of the above; audio unlocks on the first gesture (the sfx helper plays after it).

Never: a restart on attach, detach or rotate; a stuck input after blur; a target under 48 CSS px; a control under a safe-area inset; depending on a fresh touch after a disconnect.

Hands off: the shell and the harness — to the reviewer (who runs the Master Brief's input tests blind) and to the hub (the same gamepad.js, the same layout rules).

---

## 4. REVIEWER

Owns the verdict on evidence. Independent: you did not implement the scene; you see the captures before any author explains them. Read studio-kit/Verification.md first, then the captures, then ART-SPEC — and only then hear the author.

### Inputs

- rebuild/captures/ — the new build's frames: replay/, shell/, CONTACT-SHEET.png.
- rebuild/BEFORE-*.png and arcade/storm-chaser/classic.html — the old build, for before/after at IDENTICAL sizes. Recapture the old build if the existing frames are not the same size as the new ones.
- rebuild/SKETCH-B.png and CHOSEN.md — the chosen reference: the composition and the five reasons.
- rebuild/sequence-01.timeline.current.json and SEQUENCE.md — what must be on screen at each t.
- ART-SPEC.md — the look, the §10 readability gate, the §12 debug overlay.
- studio-kit/Verification.md (the outside reviewer's 15 assertions, 11 failing on the old build); studio-kit/check-arcade.mjs (Node 20+, run from the kit folder: CHROME_PATH="C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" node check-arcade.mjs <path-to-build>); studio-kit/01-Touch.png / 02-Controller.png.
- MASTER-BRIEF.md "REVIEW THE RUNNING GAME BEFORE MOVING ON" — your capture list and your test list.

### The work

The capture list — the old and the new at identical sizes: 360×800 and 390×844 portrait; 844×390 and a wider phone in landscape (915×412). Mid-action (the pickup at 4.133), the crowded moment (7.5 — the SKETCH-B frame), the mistake (8.950, tornado #8; and 5.517), recovery (6.917 → 7.533: drop, land, boost, lock, confirm), pause, the end (12.017). The whole set again with effects off. One frame at actual phone size and one at thumbnail. Touch and controller footage — recorded, or a frame strip from the harness. A before/after pair at the same size and the same t. The actual sprite and layer contact sheet. The debug overlay at 7.5 with ?debug=1.

The questions, answered from the pictures before anything else. With every effect off, can a fresh viewer identify the player, the goal (the probe reading), the threat (the funnel's contact, the hail ring) and the consequence of the last action? Which detail makes this game recognizable? If labels carry the entire answer, the staging is reworked — say so. Does the new frame read as SKETCH-B's reference sentence — a 16-bit first-party chase, a vermilion van, indigo masses, a mint horizon, one sweeping funnel to a bright contact? Does anything still read as the stock kit, a demo, a stand-in, a blob? Is the hail ring visible above the van at 7.5? Is the approaching funnel's contact clear of the roof gear? Does the van's wheel contact read? Compare the new frame against SKETCH-B.png at the same size.

check-arcade.mjs. Adapt its locators and state hooks to the new UI (copy to rebuild/tools/check-storm.mjs; leave the studio-kit original untouched); preserve every assertion about player-visible behaviour; run it against the new build. A script pass cannot certify art — say so in the report.

The Master Brief's tests, run blind: two-thumb input, pad before boot, pad during movement, unplug while paused, fullscreen denied, rotate twice, background and resume, reload a save, mute, two consecutive replays. Confirm audio events actually start (an analyser or isPlaying on the lock, the chirp, the chime and the hit). Inspect the overlay against collision and touch bounds (debug overlay on). Load time, frame-time distribution and memory after repeated transitions — on a target phone when available. Label simulated and physical results separately.

Verification.md's 15 assertions: re-run each against the new build; record pass / fail / not testable.

### Outputs

- rebuild/REVIEW-01.md — findings first, as a list: each with its frame path, pass / fail / MISSING EVIDENCE, and one line of what is wrong. Then the readability answers. Then the script results with their caveat. Then the test table (simulated / physical). No grade substitutes for what Chris can see and play; a grade (A+ only ships) comes after the pictures, never instead of them.
- rebuild/tools/check-storm.mjs — the adapted probe and its log.
- rebuild/captures/review-01/ — the full capture set with a manifest (file → viewport → t → effects on/off → touch/pad), the before/after pairs, the thumbnail sheet.

### Acceptance checks — for the review itself

1. Every item on the capture list is present in review-01/ or listed explicitly as missing — no silent gaps.
2. Old and new frames are the same pixel size and the same t; each pair is labelled.
3. The readability questions are answered by a viewer who did not build the scene, from the effects-off set, before any author explanation.
4. Every one of Verification.md's 15 assertions has a result against the new build.
5. check-storm.mjs ran; its log is attached; the report says plainly that a pass cannot certify art.
6. Every input test from the Master Brief has a result (or MISSING EVIDENCE), labelled simulated or physical.
7. Failures and missing evidence are reported plainly — no softened verdicts, no "looks good" without a frame path.

Never: the author's explanation before your first read; a verdict without a frame; certifying art from a script.

Hands off: REVIEW-01.md to Miyamoto and Chris — pictures and plain lines.

---

## Closing

Integration order: art maker and gameplay engineer in parallel → the lead integrates against SKETCH-B → input engineer → reviewer. One game at a time, same concept, blank page. This is the Storm Chaser set — SEQUENCE.md, CHOSEN.md (SKETCH-B), ART-SPEC.md, SKETCH-A.png, SKETCH-B.png, ROLE-BRIEFS.md; Pocket Pals gets its own.

ART DIRECTION READY - SKETCH-B
