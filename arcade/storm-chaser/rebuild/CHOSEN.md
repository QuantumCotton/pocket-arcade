CHOSEN — Storm Chaser composition, sequence 01 at t = 7.5 s
rebuild/CHOSEN.md — Miyamoto, 2027-01-01. Step 1 of the operating loop, the choice.

THE TWO SKETCHES (same frame, same projection, same sim state: sequence-01.timeline.current.json snapshots["7.5"])
  SKETCH-A.png  horizon low: 42% down the play area · van large: 60 px wide at the rest row (31% of the 192 px playfield) · tires 82% down
  SKETCH-B.png  horizon 37% down · van 48 px wide (25% of the playfield) · tires 81% down · more prairie, more road behind the van
  Both rendered from rebuild/sketch/sketch.html (?which=A | B) at 192x336 native, saved at 3x nearest-neighbour (576x1008). Play area 192x276, touch deck 192x60.
  The frame holds everything the Master Brief asks to see at once: the van steering left under boost, the probe behind it LOCKED with a cyan pulse (confirm lands 0.03 s later), funnel #8 ahead-left (the one the van is steering into), funnel #5 just passed on the right, funnel #3 passing beside the camera at the right edge, a hailstone 31% down in the centre lane, a sun token in the right lane, and two live cooldowns on the deck.

CHOSEN: SKETCH-B

Why B — player, action and consequence are easiest to see
  1. The consequence is visible. In B the approaching funnel's contact sits on the road about 8–10 native px above the van's roof, with the dust skirt clear of the roof gear. In A the van's roof line reaches the funnel's base and an independent read of the picture found the contact "barely separated" from the roof rack — the threat you are steering into reads as part of your own van.
  2. The second threat survives. In B the hail telegraph (ring plus stone) is drawn in a layer above the van and reads crisp and separate. In A the ring at u −0.17 falls behind the van's right shoulder and the independent read could not find the hailstone at all. A hazard the player cannot see is a hit they cannot avoid.
  3. Room behind the van. With the tires at 81% and a 48 px van, the probe sits 44 px below the rear axle's row with its tripod, cyan ring and pulse fully visible. A's bigger body eats that room and pushes the probe to the bottom edge.
  4. The prairie does its job. The 37% horizon gives 63% ground: the barn, silo and windmill at the horizon have room to establish scale, and the wheat/sage bands converge to one vanishing point. A spends 42% on sky and leaves the ground cues as slivers.
  5. Reaction time. B keeps the whole road from the horizon to the tires (about 118 px) as readable depth: disturbances appear at 40 m about 42 px above the van's roof and travel down to it over 1.2 + 0.4 s. A shortens that travel to about 100 px and puts the van's body over the last 60 of them.
  6. It is inside the brief's numbers: horizon 35–42% (37%), tires 78–82% (81%), van 12–25% of width (25%), 48x52 source pixels at a 192 playfield.

What A taught (keep, do not discard)
  - A's larger van reads better as a character: the ladder, dish and beacon are legible at 60 px and mushy at 48. The art maker draws the van at 64x72 source pixels and the view scales it to 48x52 at the rest row (nearest-neighbour, integer source pixels), so the roof gear stays crisp at phone scale. The upper scale bound (1.15x under brake) is where A's legibility is allowed to come back.
  - A's lower horizon makes the cloud masses feel heavier. B keeps large masses but puts them higher: the lit undersides are the drama, not the square footage.

Rules the choice fixes for the build (carried into ART-SPEC.md)
  - Portrait: horizon 37% of the play area height, tires 81% at rest (78% throttle, 82% brake), road half-width at the van's row 100 art px, van 48x52 at the rest row, scale = RH(q)/RH_van clamped to 1.15.
  - Wide: same fractions of the 192 px play height; the extra width is prairie; the road's pixel width is tied to the play height, never stretched.
  - The hail ring is a telegraph and draws above the van. A funnel's contact point hidden by the van's body for z between 16 and 28 m is covered by the HUD-layer threat tick (ART-SPEC section 6) and by the funnel column, which is always wider than the van above the roof.
  - The sun token is redesigned as an unmistakable sun (solid disc, orange rim, eight triangular rays, no spark-like glow dots) — the independent read called the sketch's version "an explosion or hit-spark".
  - Dust skirts get a lit rim so the contact point reads on dark asphalt.
