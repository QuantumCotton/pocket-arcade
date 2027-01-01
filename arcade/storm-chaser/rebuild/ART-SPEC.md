# STORM CHASER — ART SPECIFICATION
rebuild/ART-SPEC.md — Miyamoto, art director. 2027-01-01. The art specification for the rebuild per MASTER-BRIEF.md ("MAKE THE ART REUSABLE") and the chosen composition, rebuild/CHOSEN.md (SKETCH-B).

Reference sentence: a 16-bit first-party chase — an elevated rear view of a vermilion instrument van on wet black asphalt under indigo cloud masses, a luminous mint horizon ahead, the storm drawn as one sweeping funnel from the cloud base to a bright contact point on the road. Crisp authored pixels at 192 px wide, nearest-neighbour, warm for the player, cool for the storm.

Every asset in this game samples from section 3, is drawn at the scale in section 5, and is lit by the one direction in section 3. The art maker receives ONE model sheet: rebuild/art/MODEL-SHEET.png (source rebuild/art/make_model_sheet.py and MODEL-SHEET.map.txt). Every pose is conditioned on it.

---

## 0. Sources, and three reconciliations you must know before building

Sources, in order of authority: this file for the look; rebuild/CHOSEN.md and SKETCH-B.png for the composition; rebuild/sequence-01.timeline.current.json for the sim numbers; rebuild/SEQUENCE.md as the readable companion; MASTER-BRIEF.md for the standard; studio-kit/01-Touch.png and 02-Controller.png as concept direction (camera, colour, proportions, light, hierarchy — never placed under the game).

Three places where the existing documents disagree. ART-SPEC carries the resolution; do not re-derive it.

1. THE REFERENCE TIMELINE IS sequence-01.timeline.current.json. The copy currently at rebuild/game/assets/sequence-01.timeline.json is the superseded 00:52 run (final score 70, gap 18.8 at t 7.5, hits at 5.300 / 8.600 / 12.017). The current file (seed 20261231, the 01:01 seq-sim.py revision, "gap eases to 16.0 m at cruise, no ramp lag") is what SKETCH-B and CHOSEN.md were built on and what the port must match: 40 events, final score 100, hits at 5.517 (hail #6) / 8.950 (tornado #8) / 12.017 (hail #15 → LOSE), lock 7.383, DIRECT confirm 7.533 (+80), RNG first five 0.352563 0.47039 0.159132 0.603207 0.22439. SEQUENCE.md's second-by-second narrative is the old run; where it differs from the current file, the file wins. The builder replaces its copy with a byte-identical copy of the current file.
2. THROTTLE AND BRAKE LABELS. CHOSEN.md line 25 says "78% throttle, 82% brake". The sim is the opposite and the sim wins: throttle closes the gap to 15.24 m → d 1.05 → the van is NEARER (lower on screen, 83%) and LARGER (1.05×); brake opens the gap to 16.84 m → d 0.95 → FURTHER (79%) and smaller (0.95×). Rest 16.0 m → d 1.0 → 81%, 1.0×. The 1.15 upper bound is a clamp the current sim never reaches (its band is 0.95–1.05); it exists so the escape lane is never covered if the band is ever widened.
3. WIDE ROAD WIDTH. CHOSEN.md line 26 ties the road's pixel width to the play height. 02-Controller.png draws the landscape van at ≈0.26 of the play height (≈50 px at 416×192, ≈0.13 of the width). A 0.70× van (34×37) would decimate the 64×72 source at 0.53 and lose the roof gear — exactly the mush CHOSEN.md named at 48 px. Decision: the pixel scale per simulation unit is the SAME in both layouts (1 u = 100 px at the rest row), the van stays 48×52 at the rest row in both, the horizon and tire rows keep their fractions of the play height, and the extra width is prairie. "Never stretched" still holds: the road is never derived from the play WIDTH.

---

## 1. Native scene grids

Art coordinates. Touch targets are measured in CSS px (section 9); the sim never reads any number on this page.

| Layout | Grid (art px) | Play area | Deck | Horizon y | Tire row y | Road height | qVan | BOTTOM_D | RH at van row | Road centre x |
|---|---|---|---|---|---|---|---|---|---|---|
| PORTRAIT touch (reference) | 192×336 | 192×276 (y 0–275) | 192×60 (y 276–335) | 102 (37.0%) | 224 (81.2%) | 174 | 0.7011 | 1.4262 | 100 | 96 |
| WIDE controller | 416×192 | 416×192 (no deck) | — | 71 (37.0%) | 156 (81.2%) | 121 | 0.7025 | 1.4235 | 100 | 208 |
| WIDE touch (fallback: pad unplugged, rotation unavailable) | 416×192 | 416×148 (y 0–147) | 416×44 (y 148–191) | 55 | 120 | 65 | 0.70 | 1.43 | 100 | 208 |
| PORTRAIT pad (fallback: pad present, rotation unavailable) | 192×336 | 192×336 (no deck) | — | 102 + 18 | 224 + 18 | 174 | 0.7011 | 1.4262 | 100 | 96 |

Reference frames: SKETCH-B.png (portrait, t = 7.5 s) and the studio-kit 02-Controller.png (wide direction). All four layouts share the one projection in section 2; only the constants above change.

Device adaptation (the visible margins): scale = min(viewportW / gridW, viewportH / gridH), Scale.FIT, autoCentre, nearest-neighbour, roundPixels. On a taller portrait viewport (390×844 → 415 art px tall), the extra height splits 50/50 between the sky (the cloud masses extend upward; the top band of the gradient grows) and the near road (the deck stays 60 px; the bottom edge's d grows; the same projection simply continues) — the horizon stays within 35–42% and the tire row within 70–82% of the play area. On a wider landscape viewport (915×412), the extra width is prairie, up to 480 art px; wider than that, letterbox and centre. On a shorter portrait viewport the near road gives back height first, down to the 276 reference, then the sky. The wide-touch fallback deck is 44 px: D-pad well 40×40 at the left, DROP and BOOST r = 10 at the right, hit areas ≥ 48 CSS px regardless.

Integer device-pixel multiples where practical: the canvas is sized so one art px is a whole number of device px whenever the viewport allows (2.03 CSS px per art px at 390 wide → ×3 DPR = 6.09 device px; snap the canvas to 6 device px per art px = 387 CSS px, centred, with ≤ 2 CSS px bars). Reject shimmer, squashed circles, atlas seams, clipped letters and mismatched pixel scales.

---

## 2. Camera and the one projection rule

Camera: elevated chase view, directly behind the van, about a roof-and-a-half above the road (≈ 20° down), looking up-screen toward the horizon. Horizon 37% down the play area. The van's rear tires 81% down at rest.

Simulation units (the sim owns them; the view only projects):
- u ∈ [−1, 1]: lateral, in road half-widths; −1 = left edge, +1 = right edge; 1 u = 5 m.
- z_rel in metres: ahead of the camera's ground point. The camera sits ZC = 16.0 m behind the van's rest row.
- d = ZC / z_rel: 0 at infinity, 1.0 at the rest row, > 1 nearer than the rest row. The brief's "d from 0 to 1" is our d up to the rest row; the probe and the road behind the van live at d 1.0–1.43.

The view's projection (one rule for every ground anchor):
- q(d) = clamp(d / BOTTOM_D, 0, 1) — monotonic, linear in d (the standard perspective), 0 at the horizon and 1 at the play area's bottom edge. Portrait BOTTOM_D = 1.4262 (qVan 0.7011 = (224 − 102) / 174); wide 1.4235.
- screenY = horizon + q × roadHeight
- roadHalfWidth(q) = RHvan × q / qVan  (RHvan = 100 px in both layouts)
- screenX = roadCentre + u × roadHalfWidth(q)
- spriteScale = roadHalfWidth(q) / RHvan  → 1.0 at the rest row. The van's scale is clamped to [0.90, 1.15].
- Anchors: upright objects (van, probe, token, balloon, poles, fence posts, tufts, barn, silo, windmill) sit with their bottom-centre on (screenX, round(screenY)). The funnel's contact point, the hail's landing ring and every shadow ellipse centre on it. The hail stone rises above its landing point. Round every final screen position to whole art px; the sim stays float.
- Behind the bottom edge: a contact with z_rel < 11.2 m (portrait) projects below y = 275; the object is drawn clipped, rising from the bottom edge, only if its x-range crosses the play area; otherwise the radar and sound carry it (at t 7.5, tornado #3 at u +0.576, z 6.84 projects to x 231 — off the right edge; its roar and radar blip are what the player gets). The sim culls at z_rel < 2 m.

Worked table (portrait; the same q in wide with roadHeight 121):

| d | z_rel (m) | q | y | road half-width | van scale | van drawn |
|---|---|---|---|---|---|---|
| 0.30 | 53.3 | 0.210 | 139 | 30 | 0.30 | 14×16 |
| 0.40 | 40.0 (disturbance spawn) | 0.281 | 151 | 40 | 0.40 | 19×21 |
| 0.50 | 32.0 | 0.351 | 163 | 50 | 0.50 | 24×26 |
| 0.571 | 28.0 | 0.401 | 172 | 57 | 0.57 | 27×30 |
| 0.70 | 22.9 | 0.491 | 187 | 70 | 0.70 | 34×36 |
| 0.80 | 20.0 | 0.561 | 200 | 80 | 0.80 | 38×42 |
| 0.95 | 16.84 (brake) | 0.666 | 218 | 95 | 0.95 | 46×49 |
| 1.00 | 16.00 (rest) | 0.701 | 224 | 100 | 1.00 | 48×52 |
| 1.05 | 15.24 (throttle) | 0.736 | 230 | 105 | 1.05 | 50×55 |
| 1.15 | 13.91 (clamp) | 0.806 | 242 | 115 | 1.15 | 55×60 |
| 1.377 | 11.62 (probe at 7.5) | 0.966 | 270 | 138 | 1.38 | — |
| 1.426 | 11.22 (bottom edge) | 1.000 | 276 | 143 | — | — |

Consequences the spec relies on: the road is 200 px wide at the van's row and 285 px at the bottom edge (it fills the bottom of the portrait frame; the prairie shows beside it from about y 190 upward). A hazard spawning at 40 m sits 21 px above the van's roof line (y 172) at the van's u and travels down to it; it disappears behind the body at 28 m. Behind the van there are 52 px of road (224 → 276) = 4.8 m, enough for the probe at 11.6 m with 6 px to spare.

Projected hit footprint (debug overlay, section 12): the van's footprint is the trapezoid P(u ± 0.21, d(z_rel + 2.25)) … P(u ± 0.21, d(z_rel − 2.25)) — 42 px wide at the rest row, y 209 → 244; a tornado's is a circle of radius r × roadHalfWidth(q) (tier 0/1/2: r = 0.22 / 0.30 / 0.42 u → 22 / 30 / 42 px at the rest row) drawn as a ground ellipse (ry = 0.45 rx); a hailstone's is 0.06 u (6 px); a pickup's is |Δu| < 0.36, |Δz| < 3.25 m (a 72-px-wide trapezoid). The drawn van (48 px over its tyres) and its footprint (42 px) agree within 3 px per side — the player is hit where the van looks hit.

---

## 3. Light, shadow, and the palette

LIGHT — one direction for everything. Key: the luminous horizon gap, dead ahead and a little to the right of centre (the bright break in the clouds sits at x ≈ 150 of 192 in portrait, x ≈ 330 of 416 in wide), elevation just above the horizon line. It is backlight: every hero gets a rim on its TOP edge and its RIGHT edge — the roof's top row, the dish's upper-right, the funnel's right edge, the right tyre's outer sidewall, the fence posts' right column, the wheat tops. The LEFT edges are the dark side. Fill: the indigo sky dome from above, cool and dim (no second shadow direction). Self-emissive, the only warm light on the road: the two tail lamps, the amber beacon, the token, the probe's cyan eye, the radar. The beacon and the tail lamps spill onto the wet asphalt as broken vertical reflections (section 5).

SHADOWS: overcast, backlit — contact shadows only, no long cast shadows. Every grounded object sits in a soft ellipse directly beneath its anchor, 1 px longer toward the camera (down-screen), never pure black. Three-step alpha: 150 / 110 / 60 over the road.

Shadow colours: contact shadow #0a0c14 (at 150/110/60 alpha); the van's own dark side #88402f, lit side #b3302a, deepest seam #6b1a18; the cream's shade #d9c79a; the funnel's dark edge #10161c; asphalt shadow #161a2a; the cloud's dark body #1a1f33; the heart's empty outline #677074. Nothing in the scene is #000000.

PALETTE. Two columns: the concept art (what Chris drew — Studio Kit 01-Touch / 02-Controller, sampled by median-cut and by eye) and the build (what every asset samples — the SKETCH-B `pal`). Where the two differ the build value is the target; the concept value is the reason.

| Role | Concept art | Build swatch (use these) |
|---|---|---|
| Sky, top → horizon | #2B2F52 → #333761 (01) · #2E3450 (02) | sky0 #161828 · sky1 #1f283e · sky2 #26324a · sky3 #34384f |
| Cloud mass body / dark / lit underside | #6B7B7C #7E918D · #3E4659 · #9FB5AC | cloud #2b3350 · cloudDark #1a1f33 · cloudLit #6b7f98 (with #3d4f6a one row under the lit line) |
| Horizon glow / mint band / highlight | #C7DEC9 → #9FC6AF (01) · #8FDDB0 (02) | glow #8fd0b4 · mint #91d5bd · mintHi #b9ecd6 |
| Wheat (3 depths) / sage | #C89B44 #A87F2F · #D9A94E | wheat1 #eab06b · wheat2 #d5774c · wheat3 #a5633c · sage #769d8e · sage2 #416671 |
| Barn / barn roof / trim / silo | red barn, grey roof, cream trim | barn #a33f2c · barnDark #5e2a22 · barnTrim #f8eab1 · silo #9aa3a8 |
| Road far / mid / near / wet sheen | #2E323B · #262B40 · #454B57 sheen | roadFar #2a3450 · road #1f283e · roadNear #161a2a (sheen = roadFar dither) |
| Shoulder / lit shoulder / dashes | — | shoulder #416671 · shoulderLit #677074 · dash #f8eab1 · dashDim #eab06b |
| Van body / lit side / dark side / seam | #C13A32 · #C43B2E · #8E2A26 #6E211E | van #d8402f · vanHi #f0583f · vanShade #b3302a · vanDark #88402f · vD #6b1a18 |
| Cream roof / highlight / shade | #DAD6CC · #E9E5DA | cream #f8eab1 · creamHi #fff8dc · creamSh #d9c79a |
| Steel / dark metal / bumper | #9AA0A8 ladder | st #9aa3a8 · st2 #6b7480 · metalDark #4a5560 · bmp #9aa3a8 · bmpD #4a5560 |
| Glass / glass reflection | dark rear window | glass #1f283e · glassLit #5b7f99 |
| Beacon amber / glow | #FFB04A | amber #eab06b · amberL #fff2c8 · amberD #d5774c |
| Tyre / lit sidewall / hub | #212226 #33343A | tire #0e1018 · tireL #2e2e3a · hub #6b7480 |
| Tail lamp / core / rim / glow / road reflection | #FFD98A core · #FFB04A · #A33B3B reflection | tail #ff3b3b · tailC #ffd0c0 · tailG #c04040 · tailGlow #ff8a6a · tailRefl #7a2a3a |
| Funnel dark / mid / lit / rim / edge | #3A3A4A · #6A6A78 · #9A9AA8 (02) grey-green (01) | funnelDark #243640 · funnelMid #46687a · funnelLit #7fa3ad · funnelRim #b9ecd6 · funnelEdge #10161c |
| Dust skirt / grey dust / lit rim | debris burst | dust #c08a55 · dust2 #8a8f94 · dustRim #d9a77a |
| Hail stone / core / ring / inner ring | — | hail #eaf3f7 · hailCore #677074 · hailRing #f2f2e8 · hailRing2 #efa93c |
| Sun token disc / ray / rim / glint | gold coin-like pickup | token #f8eab1 · tokenRay #eab06b · tokenRim #d5774c · tokenGlow #fff2c8 (glint only) |
| Balloon / sonde | — | balloon1 #38b6e0 · balloon2 #d8f4ff · sonde #7e6b4f · sondeD #4a3626 |
| Probe / dark / cyan / dim cyan | orange tripod, cyan pulse | probe #eab06b · probeDark #d5774c · cyan #5fd3d8 · cyanDim #2f8a94 |
| HUD text / shadow / timer | #F5F5F0 score | hudText #f2f2e8 · hudShadow #161828 · timer = token (#f8eab1) · timHot #ff6a5a |
| Heart / lit / empty | #F0454D + glints | heart #e83b4a · heartLit #ff8a8a · heartEmpty #677074 |
| Radar face / rings / sweep / crosshair | #17321F · #2E6B3F · #3ADF6E #B7F7C0 | radarBg #173726 · radarRing #35e07a · sweep #7df0a8 · crosshair #1f5a3a · amber blip #efa93c |
| Deck panel / edge / dark / well / surface / marks | #34374A · #4A4E62 · #262936 · #5C606E | deck #2a2f4a · deckEdge #454b65 · deckDark #161828 · padWell #1f283e · padSurface #34384f · padMark #8a93a0 |
| DROP / BOOST buttons / cooldown arc / lit glint | A #DC5050 · B #E5B33C | btnA #e85540 · btnB #efa93c · cool #f2f2e8 · glint #fff0d8 |
| Spray (3 steps) | #C9D2D8 | sprayA #a9c8cc · sprayB #d5e6e6 · sprayC #f2f2e8 |
| Rain streak | thin white-grey diagonal | hudText at 25% alpha, 1 px, −15° |

Rules: warm (vermilion, amber, cream, gold) belongs to the player and to interactive UI; cool (indigo, teal, mint, slate) belongs to the sky, the funnel and the road. Cyan belongs to the probe's reading alone; green to the radar alone; amber to warnings (hail ring, threat tick, radar disturbance blip) alone. No colour outside this table without the art director.

Reconciliation with rebuild/game/tools/palette.py (the builder's sheet) — keep its ramps where the mid-tone lands on the target; re-point these: the funnel ramp is violet there (fn0 #26223E … fn5 #B9C3E6) and must become the grey-teal of the concept and the sketch (fn0 #243640, fn1 #46687a, fn2 #7fa3ad, rim #b9ecd6, edge #10161c); the sky top is #1E2240 there and must be #161828 (the masses must outweigh the mint); the cream and van ramps already match within a step.

---

## 4. The world: sky, horizon, prairie, road, lines, scale cues

SKY (y 0 → horizon). Four bands with dithered edges: #161828 (top) → #1f283e → #26324a → #34384f at the horizon. Large indigo cloud masses — ellipses, portrait layout: (10,−6,46×22) (62,−8,40×20) (118,−6,52×24) (172,−4,34×18) across the top, (36,12,34×14) (96,14,30×12) (150,16,36×14) lower; body #2b3350 with the dark body #1a1f33 offset (−4,+4). THE DRAMA IS THE LIT UNDERSIDE: the bottom row of every mass, where it lies above the horizon band, is #6b7f98 with #3d4f6a one row under it. Masses drift at 0.3 px/s (far scud at 0.1); never scroll with the road. A faint green glow (#3f6a63 / #6fb0a0) sits inside the right-hand mass — where lightning will strike. In wide, the same masses spread across 416 px, same sizes, two more of them; never stretched.

HORIZON LINE (y 102). A 1-px #8fd0b4 glow line at y 98 (dithered into the sky at y 96–97), the 2-px mint band #91d5bd at y 100–101, the 1-px highlight #b9ecd6 at y 102 itself, and the ground's first rows dithered mint so the prairie emerges from the glow. A 1–2 px far treeline strip (#416671) breaks the line at intervals, world-fixed so it travels with the scenery.

PRAIRIE. Depth bands alternate wheat and sage in groups of four (band index = floor(q × 16) + side offset): wheat1 #eab06b, wheat2 #d5774c, wheat3 #a5633c, sage #769d8e, sage2 #416671 — they converge to the one vanishing point at (96, 102). Tufts (tuft0/tuft1, 2 frames at 3 fps, scaled by q) scatter at |u| > 1.1 and bend with the wind; near a disturbance they lean AWAY from its u (the directional read, section 6). Bales (bale, 1 frame) at |u| 1.4–2.2 every ~40 m.

SCALE CUES (world-fixed, travelling with the road, placed by a scenery RNG stream separate from the sim's): ONE red barn (barn #a33f2c, 18×8 body with a gambrel roof barnDark #5e2a22 — eave 20×1, 16×2, 10×2 — cream trim line barnTrim, a 4×5 door, two 2×2 windows) with a silo beside it (silo #9aa3a8, 4×13, lit left edge shoulderLit, domed cap) at u −2.0 / −2.6, one per ~120 m alternating sides; and a windmill (1×10 dark post, 7-px blade bar, 3 blades in 2 frames at 4 fps when q > 0.3) at u +1.9, offset by ~60 m from the barn. At q 0.125 (90 m) the barn is 18 px wide; it scales by q like everything else.

ROAD. Calm and dark enough to read the van, probe and hail. Row colour by q: roadFar #2a3450 for q < 0.15, road #1f283e to 0.55, roadNear #161a2a below. Wet sheen: a sparse dither of roadFar in the lane centre, fading out by q 0.30 — the horizon's glow mirrored in the asphalt. A few puddles (puddle #3a4454, 1-px mint shimmer at 2 Hz) on the near rows only; the one dynamic reflection overlay. Shoulders 3 px each side (shoulder #416671, every 4th row shoulderLit).

DASHES. Yellow centre line: a 2.5 m dash every 4 m, width max(1, round(q × 5)) px, dash #f8eab1 (dashDim #eab06b for q < 0.2), converging with the road.

POLES AND FENCES. Telegraph poles on the left shoulder at u −1.25 every 12 m: height round(6 + 40 q²) px, colour hudShadow #161828, a crossarm 2 × round(6 q) + 1 wide, two wires (#2a3450) sagging 2 px between consecutive poles. Post-and-rail fences both sides at u ±1.08, posts every 3 m, height max(1, round(5 q)), rails metalDark between consecutive posts in the same depth pass. Vary the rhythm: a missing post every 5th on the right; the left fence stops at the barn. Poles and fences are drawn in two depth passes split at each funnel's contact so funnels occlude them correctly (section 8).

---

## 5. The van — the hero (model sheet: rebuild/art/MODEL-SHEET.png)

Draw at 64×72 source px; the view draws it 48×52 at the rest row (nearest-neighbour: 0.75×, every fourth source column dropped — so no feature is 1 px wide in BOTH axes; rails and seams are 1 px wide but run the full length, rungs are 1 px but sit 3 px apart). Pivot (32, 71) = the tyre contact row, placed on P(u, d). Upper bound 1.15× (55×60), lower 0.90×; the sim's real band is 0.95 (brake) to 1.05 (throttle).

Rear view, roof visible, three drawings: straight, left-steer, right-steer.

van_straight, half resolution (each character = 2×2 source px; full-resolution map in rebuild/art/MODEL-SHEET.map.txt):
```
...............aa.......MMMWM...
..............MaaM.....Mossso...
...MMwwwwwwwwwwwwwwwwwwwssssM...
...wwwwwwwwwwwwwwwwwwwwwwwMww...
...wwlllllllllllwwwwwwwwwwwww...
...wwMMMMMMMMMMMwwwwwwwwwwwww...
...ssssssssssssssssssssssssss...
..dssssssssssssssssssssssssssS..
..dRRRnnnnnnnnnRRnnnnnnnnnRRRS..
..dRRnNNNNNNNNNddNNNNNNNNNnRRS..
..dRRnnnnnnnnnndnnnnnnnnnnnRRS..
..dRRnnnnnnnnnndnnnnnnnnnnnRRS..
..dRRnnnnnnnnnndnnnnnnnnnnnRRS..
..dRRRnnnnnnnnnRRnnnnnnnnnRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRRRRRRRdRRRRRRRRRRdRRRRRRRS..
..dRggRRRRdRRRRRRRRRRdRRRRggRS..
..dRccRRRRdRRRddddRRRdRRRRccRS..
utdRTTRRRRdRRRssssRRRdRRRRTTRStU
utdDDDDRRRDRRRddddRRRDRRRDDDDStU
utddddddddddddddddddddddddddddtU
ut..dddddddddddddddddddddddd..tU
ut..dddddddddddddddddddddddd..tU
ut..MMMMMMMMMMMMMMMMMMMMMMMM..tU
ut............................tU
ut............................tU
```
Legend: `.` transparent · R vermilion body #d8402f · r lit top edge (row 15) #f0583f · d dark side / seams / lower band #88402f · D lower-band seam #6b1a18 · S lit right side #b3302a · w cream roof #f8eab1 · W roof top highlight #fff8dc · s roof rear shade / dish underside / plate #d9c79a · M dark metal (ladder rails, brackets, dish rim and mast, beacon base, bumper underside) #4a5560 · l ladder rung #6b7480 · m bumper steel #9aa3a8 · o white dish #ffffff · a amber beacon #eab06b · A beacon glow #fff2c8 · n rear window glass #1f283e · N glass reflection #5b7f99 · T red tail lamp #ff3b3b · G tail rim #c04040 · c tail core #ffd0c0 · g glow row #ff8a6a · t tyre #1c1e28 · U sidewall (left dim #2a2c38 / right lit #3a3c4a) · v tread face. Rows 32–34 of the map show the wheel arches: the body's lower corners are cut so each tyre stands clear of the bumper.

Model-sheet legibility log (independent reads of rebuild/art/VAN-AT-REST-ROW.png, the three poses at their true 48×52): read 1 — "ladder reads as a hatch, dish a shapeless blob, tyres merge into the bumper". Fixed: dark rails and rungs every 2 px, the full-width rack rails reduced to corner brackets, an outlined bowl of a dish, wheel-arch notches, a light steel bumper, sidewall bands. Read 2 — ladder 8/10, tail lights 9, beacon 8, dish 6 ("a flag" — the feed arm), tyres 4 ("nubs"). Fixed: arm removed, bowl enlarged to 11×7, arches cut. Read 3 — all five features present; what remains is scale-inherent at the rest row (a 4-px beacon is a dot; the yaw cue is 3 px) and is carried in play by motion: the beacon strobes at 3 Hz (8 Hz under boost), the dish is the bump on the roof line, the tyres meet the road through the contact shadow, the reflections and the spray roots. The art maker re-checks every feature on the contact sheet at 48×52 and at 1.15×; anything that still reads as a blob is redrawn, never explained.

Parts, where they are, why:
- Body: vermilion #d8402f, rows 15–58, x 4–59 (56 wide). Left two columns dark #88402f (the dark side), right two lit #b3302a, the row under the roof #f0583f. Two rear doors with seams at x 21 and 42 (#88402f) and steel handles at x 25–26 and 37–38, row 33. Plate (bordered: a #88402f frame 8×5 with a #d9c79a / #f8eab1 face) centre, rows 54–58.
- Rear window: rows 17–26, x 11–52, glass #1f283e with the sky's reflection as a 2-row band #5b7f99 at the top and a 1-px centre divider.
- Roof: cream #f8eab1, rows 4–14, a trapezoid (x 9–54 at the top row, x 6–57 by row 7), top row #fff8dc (the rim light), rear two rows #d9c79a. Tie-down brackets (dark metal, 3 px) at the four corners only — no full-width rack rails, so nothing competes with the ladder.
- THE LADDER, asymmetrical: laid along the LEFT half of the roof, rows 7–11, x 9–32 — two DARK rails (#4a5560, 1 px) with rungs (#6b7480) every 2 px. Dark on cream is what makes it read at 48 px. Nothing mirrors it on the right.
- THE DISH: an outlined bowl on the right — a #4a5560 rim 11×7 centred (52, 3), a white #ffffff cap, a shaded underside #d9c79a, a #fff8dc top row — rising four rows above the roof line on a dark mast to row 11, tilted up-forward so we see its back. No feed arm (an arm read as "a flag").
- THE BEACON: amber lamp 4×2 at x 30–33, rows 1–2, a #fff2c8 glow row above, on a dark base at row 3. Centre-rear. Two frames: lit / lit with a 1-px brighter core, 3 Hz. Under boost it strobes 8 Hz.
- TAIL LIGHTS: two red lamps 6×6 at x 7–12 and 51–56, rows 53–58 — rim #c04040, body #ff3b3b, core #ffd0c0, a glow row #ff8a6a above each. Self-emissive, the one warm light on the road.
- TYRES: #1c1e28, rows 56–71, 4 px visible each side beyond the body (x 0–3, 60–63), a #2e303c tread-top line at row 56, a sidewall band (left #2a2c38 dim — the dark side; right #3a3c4a lit — light from the right), hub glints at row 64. The body's lower corners are NOTCHED (rows 62–67, 4 px each side) so each tyre stands clear of the bumper as a wheel; the bumper is light steel (#9aa3a8 at row 65, #4a5560 rows 66–67) and ends four rows above the contact — dark tyre against light steel and road. Row 71 is the contact row — tyres only, transparent between them; the road shows under the van and the view draws van_shadow (a 3-step ellipse, 64×6) one row under it, the tail and beacon reflections below, and the spray roots at each tyre. THE WHEEL CONTACT READS through all of these together.
- Wet-road reflections: tail_refl (2 columns × 7 rows, #ff3b3b and #7a2a3a alternating, fading) under each lamp from row 72, shimmering 1 px horizontally at 3 Hz — the brief's one dynamic overlay. The beacon's amber is mirrored the same way, 1 column, 3 rows.

Left-steer / right-steer — the highlights stay WORLD-FIXED, only the form moves: the roof block (roof, ladder, dish, beacon) swings 3 px toward the turn; the window divider shifts 2 px and the door seams 1 px; the tyre on the turning side (the side that recedes from the camera) narrows to 3 px and the far tyre widens to 6 px showing its lit tread face; the left dark column grows by 1 px when steering left, the right lit column by 1 px when steering right. van_right is NOT a mirror of van_left — the ladder stays left, the dish right, the beacon centre. All three keep the contact row at 71.

SPRAY turns with the tyres: thrown backward and OPPOSITE the steer (left-steer → spray fans right). Per tyre, anchored at the tyre contact, 20×10 (5 dabs, 2 frames at 12 fps) in sprayA/B/C; under boost 24×12 (7 dabs, flatter, longer, brighter). From 0 to full stick the spray direction eases with udot, not the stick. Spray draws over the road and the reflections, under the body's bottom edge. Engine pitch rises with v; the scenery's speed follows the sim's v (×1.6 under boost).

Invulnerability: the whole van blinks alpha 1.0 / 0.4 at 8 Hz for 1.6 s after a hit. Hit-stop 60 ms. Camera shake ±2 px for 120 ms, decaying, only on a hit or nearby lightning.

---

## 6. The storm: funnel, disturbance, dust, debris, lightning, the threat tick

The storm is the star. Replace the old stack of brown ovals entirely.

A tornado is three things on screen, in this order of importance: the CONTACT POINT (where it touches the road — the only place it can hurt you), the COLUMN (cloud base → contact), and the DISTURBANCE that warns you 1.2 s before it exists.

Disturbance (1.2 s, state `disturb`): no funnel. At P(u, d): a dust whirl on the ground (whirl_0–3, 8 fps) as wide as the danger radius 2r × roadHalfWidth(q); the wheat around it leans away; a darker scud shadow in the cloud mass directly above (the cloud "points" at the spot); the radar shows an amber blinking blip. DIRECTIONAL: the whirl drifts along the tornado's sway direction (sign of the sine at spawn) so the eye is led to where the funnel will land. Sound: a low rising whoosh.

Unzip (0.4 s, state `unzip`): the funnel drops from the cloud base to the ground — the column's tip travels from the cloud base (y 4 + 3 × tier) to the contact with ease-in (tipY = lerp(cloudBase, contactY, (tt / 0.4)²)); the column above the tip is already drawn. Touchdown sound: a heavy thud synced to the tip landing (the sim's `touchdown` event).

Active funnel, per tier T (0 / 1 / 2: r = 0.22 / 0.30 / 0.42 u; sway ±0.20 / 0.20 / 0.25 u over 2.0 / 2.0 / 1.6 s; forward 2.5 / 3.0 / 3.6 m/s):
- WIDE AT THE CLOUD BASE, NARROW AT THE GROUND. Ground width gw = max(2, round((6 + 4T) × s)) px (s = spriteScale at the contact); top width tw = (60 + 16T) px (×1.5 when the contact is below the bottom edge — a funnel passing beside the camera). The top sits at the cloud base, y = 4 + 3T, and does NOT scale with s: the cloud is far for everyone; the base is at the contact's distance. The taper follows width(y) = gw + (tw − gw) × t^1.7 with t = (contactY − y) / (contactY − topY) — slender near the ground, sweeping at the top.
- The centre line bends: cx(y) = gx + lean × t^1.7 + sin(t × 5 + phase) × 2.5 × (1 − t) × (1 + 0.3T), where lean = round(6 × sin(t_sim × 0.9 + tn.ph)) (+26 px when beside the camera). The foot wanders with the sim's u (the moving contact point).
- ROTATING RIBBONS OF SHADOW AND RIM LIGHT: per pixel, band = sin(t × 24 − phase × 2.2 + (x / w − 0.5) × 4); band > 0.45 → funnelLit #7fa3ad, band < −0.45 → funnelMid #46687a, else funnelDark #243640. phase advances at 1.6 × (1 + 0.2T) rad/s — bigger storms rotate slower and heavier. Left edge 1 px funnelEdge #10161c (the dark side); right edge 1 px funnelRim #b9ecd6 and 1 px funnelMid inside it (the horizon's rim light). Baked frames are allowed (the builder's funnel_t{tier}_l{band}_{0..7}): 8 frames per tier per depth band (far q < 0.45, mid 0.45–0.8, near > 0.8), 12 / 10 / 8 fps, re-anchored so the base sits on P(u, d) and the top on the cloud base; the ribbons must visibly rotate.
- Cloud collar: where the column meets the cloud base, a rotating wall-cloud collar 1.6 × tw wide, 10 px tall, dark #1a1f33 with a lit underside #6b7f98 (cloud_base_p / cloud_base_w, 4 frames at 6 fps).
- THE CONTACT POINT: a bright "bite" — 3×3 px #f8eab1 with 1-px sparks at ±2 — the single most important pixel group on screen when a funnel is near; it pulses (2 frames) at 6 Hz. THE DANGEROUS AREA IS THE CONTACT POINT: its radius r × roadHalfWidth(q) px is what the sim tests (|u − tn.u| < r + 0.21), and the dust skirt draws exactly that radius.
- Dust skirt with a lit rim: an ellipse at the contact — outer half-width = r × roadHalfWidth(q) px in dust2 #8a8f94, then 0.72 × that in dust #c08a55, then gw + 2 in dustRim #d9a77a; the bottom-right arc of the outer ellipse gets 1 px of #d9a77a so the contact reads on dark asphalt. The skirt grows a touch during the first 0.3 s of `active`.
- A small debris orbit: six 2×2 pieces (alternating dust / dust2), orbit radius 1.6 × gw + 4 + ((i × 5) mod 7), angle a = phase × 2.6 + i × 1.05, flattened to 0.45 (ground perspective), centred 5 px above the contact; pieces with sin a < 0 draw behind the column, the rest in front. debris0/debris1 for larger tier-2 pieces.
- Occlusion and the tick: a funnel is drawn at its contact's depth (section 8). A contact that projects INSIDE the van's drawn rectangle (portrait: y 172–224, the van's x ± 26) is hidden by the body — the HUD threat tick covers it: a 3×2 amber #efa93c chevron on the van's roof top edge at the contact's x (clamped to the roof span), blinking at 4 Hz. At the van's own u that is z 16–28 m; the test is the occlusion, not a fixed band, so it is right in every layout. The funnel's column above the roof is always wider than the van, so "funnel over me" reads before the tick does.
- Sound: a layered roar whose volume follows 1 / z_rel; the lock and confirm chirps belong to the probe (section 7).
- A distant cloud never hits the van: the view draws the contact at exactly P(u, d(z_rel)) and nothing else; the sim's hit test uses z_rel. The debug footprint (section 12) proves it.

Lightning: local, inside one cloud mass — a 2-frame pale mint flash #b9ecd6 in the mass (flash), a 1-frame thin bolt #f2f2e8 (streak), a short camera shake only when the bolt is in the right-hand mass (nearby). First at 4–7 s then every 6–10 s (view event from the sim's `lightning`; never damages). Never a full-screen flash.

---

## 7. Interactables: probe, sun token, balloon, hail telegraph

PROBE (the reading). A squat orange tripod: 16×22 source (MODEL-SHEET). States and frames: fall (0.25 s, probe_fall0–1 tumbling), land (probe_land, legs splayed, 0.1 s), arming (0.2 s: probe_armed0 → 1 → 2, legs biting the wet road, the mast rising), armed (the mast's cyan eye blinks 2 Hz), lock (probe_lock0–1, the cyan eye solid, 8 fps), read (solid cyan, a +50/+80 score pop in #5fd3d8 rising 6 px over 0.5 s), quiet (the eye dim #2f8a94, nothing else — "a miss visibly goes quiet"). The legs are #d5774c with 1-px feet, the body #eab06b with a dark face, a #fff2c8 top edge (rim light), the mast dark. The pulse: pulse_ring 25×13, 2 frames, expanding cyan rings (r 6 → 11) from the mast top every 0.4 s while armed; on confirm three cyan dots travel from the probe toward the radar over 0.4 s and the radar blips cyan — "sending a cyan pulse to the radar". Sync (view-only stagger, the sim untouched): the lock pulse 0.12 s before the confirm chirp; the lock sound to contact, the electronic chirp and the points to confirmation.

SUN TOKEN (78% of pickups, 10 pts). 17×17 (MODEL-SHEET): a SOLID disc — #f8eab1 core, #eab06b rim — and EIGHT TRIANGULAR RAYS: four cardinal triangles 4 px long tapering from a 3-px base, four diagonal 2-px dabs, all #eab06b with #d5774c on their upper-left (shadow) side. One white glint. No glow dots, no sparkles — the independent read called the sketch's version "an explosion or hit-spark", and that is the failure this design exists to prevent. Bob ±1 px at 1.5 Hz (sun0 / sun1), a 1-px ground shadow, sway ±0.08 u from the sim. 1.5 frames of scale pop and a 2-note chime on pickup.

BALLOON (22%, 25 pts). 11×16 (MODEL-SHEET): a sky-blue sonde balloon #38b6e0 with a #d8f4ff glint on a tether to a small #7e6b4f sonde box with a cyan LED. Bobs ±2 px.

HAIL TELEGRAPH, DRAWN ABOVE THE VAN. The sim aims a hailstone at the van's row with 1.6 s of fall (ring at u = van.u + udot × 1.6 ± 0.10). On screen: the landing ring on the road at P(u_h, d(z_h)) — a perspective ellipse 7×2 #f2f2e8 with a 5×1 #efa93c inner, 2 frames breathing 1 px at 4 Hz (hail_ring); the stone's shadow on the road grows from 1 to 4 px half-width with fall; the STONE — 5×5 #eaf3f7 with a #677074 core and a white glint — hangs (1 − fall) × 46 px above the landing point with a 1-px #a9c8cc motion streak above it. All of it draws in the HUD layer: above the van, above every funnel, under the HUD text — a stone falling in the van's lane is never hidden by the body (in SKETCH-B, hail #11's ring lands on the van's right shoulder at (82, 200) and must read). On landing: a 3-frame splash (splash0–2), the ring collapses to 1 px, a crack sound; hit → the hit-stop and shake.

---

## 8. Depth order (painter's list, back to front)

1. Sky gradient → cloud masses (far scud first) → lit undersides → the lightning glow/flash → cloud collars.
2. Horizon glow band → far treeline strip.
3. Prairie bands (both sides) → tufts (far) → bales.
4. Road rows far → near → wet sheen → puddles → shoulders → dashes.
5. Everything grounded, sorted by q (far first): barn/silo/windmill, fences (far pass), poles, tufts (near), tokens and balloons with q < qVan, funnels by contact q < qVan, the van's shadow → tail/beacon reflections → spray → the van, funnels with q ≥ qVan (nearer than the van), probes (q > qVan), funnels beside the camera (contact below the bottom edge, column clipped), debris in front.
6. Rain (1-px streaks, −15°, 25% alpha, 2 frames at 10 fps) over the play area — the only full-screen effect; off under reduced motion; the scene must read with it off.
7. HUD layer: hail telegraph (ring, shadow, stone) → threat tick → score pops → HUD row → the deck (touch mode).
8. Debug overlay (off).

---

## 9. Type, HUD, and the indigo instrument deck

TYPE. Two bitmap fonts, authored, 1 px drop shadow #161828 at (+1, +1). HUD digits 5×7 (f_0–f_9, f_:, f_/), 2 px gap → the score is a ZERO-PADDED 5-DIGIT field, 33 px wide ("00020", "00100"); the timer "M:SS" 4 glyphs, 26 px wide. Labels 3×5 (f_A–f_Z), 4 px advance, for DROP / BOOST / LINK / PAUSED. No system fonts anywhere in the canvas.

HEARTS 7×6 (heart / heart_off): full = #e83b4a with two #ff8a8a glints top-left; empty = a clean 1-px outline #677074 (never a grey blob). One px apart.

HUD EXAMPLE — the chosen frame, t = 7.5 s of sequence-01.timeline.current.json, portrait (wide: the same row with the timer centred on x 208 and the radar at 402):
- Top-left: hearts at (4, 4): two full, one empty (lives 2). Score at (31, 3): `00020` (the +80 confirm lands at 7.533).
- Top-centre: timer at (83, 3): `1:07` in #f8eab1 (67.5 s left, floored). Turns #ff6a5a under 10 s with a 2 Hz blink.
- Top-right: radar centred (178, 13), r 9: face #173726, rings #35e07a at r 9 / 8 / 5, crosshair #1f5a3a, the van a 2×1 #f2f2e8 mark at (−1, +7), blips 2×2 — tornado #3 right-near (sweeping out), #5 right-mid, #8 left-far in #35e07a; hail #11 in #efa93c; token #9 a dim 1-px #f8eab1; probe #10 cyan #5fd3d8 at the bottom edge. Blips brighten for 0.3 s when the sweep passes them, 60% otherwise. The sweep: a 40° wedge #7df0a8 fading to #2f8a5a, clockwise at 1.2 rev/s. The radar maps the sim directly: x = u × 7, y = 7 − 14 × q (the van at the bottom, the horizon at the top) — the radar and the van share one world state.
- The hail ring on the van's right shoulder, the stone 32 px above it (section 7). No threat tick in this frame (funnel #8's contact at (58, 164) is 8 px above the roof line and fully visible — the point of choosing SKETCH-B).

THE DECK (touch mode, 192×60 at y 276) — an indigo instrument panel:
- Panel #2a2f4a, top edge 1 px #454b65 then 1 px #3a4060, bottom 3 rows dithered #161828. Fills down to the safe-area inset (the panel grows; the controls keep their 60-px band above the inset).
- Continuous D-pad: ONE recessed surface, no separate buttons — well x 6–51, y 283–328 (46×46), rim #161828, well #1f283e, surface #34384f with four #8a93a0 chevrons; a cap — 9-px disc #f8eab1 with a #fff8dc glint — follows the finger up to ±9 px and springs back to centre on release (ease-out, 120 ms). The stick value = cap offset / 9, dead 0.05. The hit area is the whole well plus a 4-px margin, tracked by pointer id; sliding across it steers continuously.
- Mini status screen x 62–120, y 282–304: dark #0f1420 face in a #161828 bezel; "LINK" in 3×5 #2f8a94, four signal bars (two lit #7df0a8), a #7df0a8 waveform scrolling with the sweep. Its hit area (≥ 48 CSS px) is the touch PAUSE: the face shows "PAUSED" and the game halts; tap again to resume.
- DROP: round button r 11 at (128, 300), rim 2 px #161828, body #e85540, a #fff0d8 glint upper-left, the letter "A" 3×5 on its face (#f2f2e8), the label "DROP" 3×5 under it at y 315. BOOST: the same at (170, 300) in #efa93c with "B" (#3a2a10 on gold) and "BOOST" under.
- COOLDOWN AT THE BUTTON EDGE: a 1-px arc at radius r + 1, clockwise from 12 o'clock, #f2f2e8, its length = the remaining cooldown (probe 1.1 s, boost 5.0 s), shrinking as it recharges; the body dims to #3a3450 while cooling and flashes a #fff0d8 ring for 80 ms on ready (with a click). While the boost is BURNING (1.4 s) the button is lit with its rim pulsing 8 Hz; the cooldown arc starts when the burn ends. Pressed: the button sinks 1 px.
- At 390 CSS px wide (scale 2.03) the D-pad well is 93 CSS px and the buttons 53 CSS px across — above 48. At 320 wide the buttons' HIT areas (independent of the sprite) grow to 48 CSS px toward the mini screen, never overlapping each other or the D-pad.

CONTROLLER MODE (wide, no deck): the HUD row carries the cooldown information: two mini-buttons r 6 at (366, 13) DROP and (382, 13) BOOST with the same edge arcs and dim/lit states, left of the radar at (402, 13). Pause is Start only; the paused overlay reads "START TO RESUME". Nothing else changes.

Score pops: "+10" / "+25" / "+50" / "+80" in 5×7, rising 6 px over 0.5 s — cream for pickups, cyan for readings. Hit feedback: the 60 ms hit-stop, the shake, a 1-frame red vignette at the play area's edge (never a full-screen flash), the heart breaking (2 frames).

---

## 10. Feel — presentation rules the VIEW may add (the sim never changes)

Lock pulse 0.12 s before the confirm chirp · hit-stop 60 ms on a hit, 0 on a pickup · the 1.6 s blink during invulnerability · camera shake only on a hit or nearby lightning, never constant · boost changes the spray (longer, flatter), the scenery speed (the sim's v) and the engine pitch, and strobes the beacon · the beacon idles at 3 Hz · the rain falls at 10 fps · every one of these leaves the event log untouched.

Readability gate: with every effect off (rain, shake, flashes, pops, particles), a novice must still identify the player, the goal (probe reading), the threat (funnel contact, hail ring) and the consequence of the last action. Reduced motion: no shake, no strobe, rain static; mute respected; no forced flashes.

---

## 11. Asset delivery (the art maker's list; names follow the atlas in rebuild/game/assets/atlas.json where they exist)

Van: van_straight, van_left, van_right (64×72; the view scales), van_shadow (64×6), tail_refl (2×7), spray_S0–1 (20×10), spray_L0–1, spray_R0–1, spray_boost0–2 (24×12).
World: sky_p / sky_w (gradients), cloud_far (scud_0–3), cloud_base_p / cloud_base_w (collars, 4 frames), field_p / field_w (band textures), road_p / road_w (row ramps), dash, puddle, fence_post, pole, wire, tuft0–1, bale, barn, silo, windmill0–1, treeline.
Storm: whirl_0–3 (disturbance), funnel_t{0,1,2}_l{0,1,2}_{0..7} (tier × depth band × rotation), dust_0–2 (skirts by tier), debris0–1, contact_bite0–1 (the bright contact), flash, streak, rain (2 frames).
Interactables: sun0–1 (17×17), balloon0–1 (11×16), hail0–1 (5×5), hail_ring0–1 (17×7), probe_fall0–1, probe_land, probe_armed0–2, probe_lock0–1, probe_quiet, pulse0–1, splash0–2.
HUD: heart, heart_off, f_0–9, f_:, f_/, f_A–Z, f_+, f_-1, pause_icon, radar_face, sweep (4 frames), blip (tornado / amber / cyan / token), threat_tick, cool_arc, score pops are text.
Deck: deck_panel, pad_well, pad_surface, pad_cap, drop_btn (3 states), boost_btn (3 states), link_screen (3 states: link, paused, ready).
Formats: lossless AVIF for every sprite, tile and UI frame (Pillow 11+: `Image.open('x.png').save('x.avif', lossless=True)`), PNG only where a tool cannot write AVIF; the atlas is one AVIF (or PNG) + JSON (frames, pivots, sizes) in the Texture Packer hash format Phaser 3.90 loads; quality-60 AVIF for the sky gradients and the field textures. Keep the lossless PNG masters.
Contact sheet: rebuild/captures/CONTACT-SHEET.png — every rendered asset at 4× nearest-neighbour on #161828, each paired with its action name (the frame name and what it does in play: "van_left — steering left, spray throws right"), the van also shown at its true 48×52 rest-row size and at 1.15×.

---

## 12. Debug overlay (off by default; `?debug=1`)

Drawn over everything in 1 px: the van's hit trapezoid (section 2) in #35e07a; each tornado's danger circle r × roadHalfWidth(q) at its contact in #efa93c; hail footprints in #efa93c; pickup boxes in #5fd3d8; the projection rows at d 0.25 / 0.5 / 0.75 / 1.0 / 1.25 as horizontal lines with the road edges at u ±1; the probe's READ_R (6.0 m) and DIRECT_R (3.5 m) circles; the text row (3×5): t, u, z_rel of the van, gap, v, score, lives, cooldowns, layout name and scale. Used by the reviewer to confirm that the drawn contact and the sim's contact coincide and that "a distant cloud never hits the van".
