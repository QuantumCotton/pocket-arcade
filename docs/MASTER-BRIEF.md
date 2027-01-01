POCKET ARCADE   /   MASTER PRODUCTION BRIEF
For Prometheus and the Pocket Arcade team
https://github.com/QuantumCotton/pocket-arcade

Build one game that makes me want to put the phone in someone else's hands and say, “You have to try this.” Start with Storm Chaser. When that works, carry the process into Pocket Pals and then the remaining nine games. Keep each game's identity, rules, saves, slug and credits. Design its entire visual presentation again from a blank page.

My target is a modern handheld with the craftsmanship of excellent 16-bit games. Give me a game world I can recognize from one second of ordinary play, a character I can pick out immediately, and controls that feel connected to what happens on screen. Give me the same quality with touch and with a gamepad.

WHAT CHANGES TODAY

1. Read the current checkout, README, docs/CHRIS-WORDS.md, docs/OVERHAUL-BRIEF.md, docs/STUDIO-LEAD-CHARACTER.md and your actual agent instructions. Record the revision. Reconcile the active production instructions with this brief. Retire the mandatory stock kit, eight-tool-call deadline, 25-minute completion rule, generic logo panel and automatic DONE line. Treat a one-hour budget as a milestone. If all you can finish well is one playable sequence, deliver that sequence with the remaining work identified. Do not run a batch of eleven reskins.

2. Use the included 01-Touch.png and 02-Controller.png as visual direction when available. They are concept illustrations. Extract the camera, color, proportions, lighting, visual hierarchy and sense of place. Rebuild them from separate, editable, animated assets. Never put the entire reference under a transparent gameplay layer. Real UI, current values, hitboxes and moving actors must come from the running game. If the images are unavailable, the scene directions below stand alone.

3. Keep the local Phaser 3.90 build for the first proof. It can already draw the required layers, atlases, particles, cameras and input. Keep sound gameplay code from the Canvas titles where useful. Keep the homebrew/emulator work separate. Defer an engine migration until a named limitation is reproduced and the same scene performs better in a controlled comparison on the target phone. No ROM conversion, bulk asset downloads or new monetization features in this pass.

4. Work in a reversible branch or local copy. Preserve existing classic.html archives. Save the current build in version control before replacing it. Retain existing save keys, including stormchaser.hi and pocketpals_save_v2, or provide tested migrations. No deployment or release without my instruction.

THE FIRST DELIVERABLE IS A REAL GAMEPLAY MOMENT

Before touching the menu, capture the old game in play. Select one repeatable 12–20 second sequence and a fixed seed. Make two small composition sketches for that same moment. Choose the one where the player, action and consequence are easiest to see. Then build it in the engine at final art quality, with real input, collisions, HUD and sound. Start with the most difficult seconds. A title screen, mood board, screenshot of the concept, or a running build full of stand-ins cannot pass this milestone.

Have one art director own all visual decisions. Give the art maker one model sheet, palette, scale and light direction. Have the gameplay engineer own simulation and the input engineer own the shell. Let a reviewer who did not implement the scene see the capture without the author's explanation first. Roles can be sequential. If work is parallel, integrate the same game against the same approved frame. Reject disconnected art from separate agents.

GAME 01   /   STORM CHASER   /   arcade/storm-chaser

The promise is getting close enough to measure a tornado, then slipping away with the reading. Preserve the 75-second chase, three lives, movement, radar, probe, boost, scoring, hazards, pickups and end states. Teach the risk and reward through the image.

Camera and staging
- Use an elevated chase view behind a recognizable vermilion-red instrument van heading up-screen. Cream roof, asymmetrical ladder, white dish, amber beacon, dark tires and two red reflected tail lights. Let the player see the back and roof. Use straight, left-steer and right-steer drawings. Match wheel contact to the pavement and turn the spray with the tires. A good starting size for the near van is 48×52 source pixels at a 192-pixel playfield width. Scale by projected road width, with an upper bound that keeps the escape lane visible.
- Converge the wet asphalt, yellow dashes, telegraph poles and fences toward one vanishing point. Group the indigo clouds into large shapes over a luminous mint-green horizon, with straw fields and one red barn or grain silo to establish scale. The road stays calm and dark enough to read the van, probe and hail. Vary the shoulder and fence rhythm. Keep the play corridor legible with particles disabled.
- Begin with the horizon about 35–42% down the playable area and the van's rear tires about 78–82% down. Tune to preserve reaction time and room behind the van for a deployed probe. On wide screens extend the prairie outward. Never stretch the van or turn the game into a narrow portrait strip.
- Keep lateral position, forward distance, speed, cooldowns and collisions in simulation units. Use one projection for all ground anchors. For example, with u between −1 and 1 across the road and depth d from 0 at the far edge to 1 near the camera, choose a monotonic perspective curve q(d). Set screenY = horizon + q * roadHeight and screenX = roadCenter(q) + u * roadHalfWidth(q). Scale the sprite with that same width. Project the hit footprint for a debug overlay. Test with the same replay in both layouts. Equivalent inputs must produce the same score and collision times.

The storm is the star
- Replace drawTornado's stack of brown oval bands. Its widest main band is currently at the pavement. Paint a cloud-connected, sweeping funnel, wide at the top, narrow at the ground. Animate rotating ribbons of shadow and rim light, a distinct moving contact point and a small orbit of debris. Draw a directional disturbance before touchdown. The dangerous area is where the funnel contacts the road. A distant cloud should never hit the van.
- The radar and the van share the same world state. Telegraph one threat on the right, leave a clearly readable escape lane and let the player drop a probe behind the van. Show a squat orange tripod unfolding, biting into the wet road and sending a cyan pulse to the radar on a successful reading. Sync the locking sound to contact, then the electronic chirp and points to confirmation. Let a miss visibly go quiet. Boost should change the spray, speed of nearby scenery and engine pitch. Keep the HUD stable. Use localized lightning and short impact feedback sparingly.
- Show a busy moment as well as the pretty empty road. Include a probe, approaching hazard, pickup and active cooldown at once. Check that a novice can still tell where to steer. Use an indigo instrument panel in touch mode. Make the D-pad a continuous surface and give DROP and BOOST distinctive buttons with readable labels. Show cooldown at the button edge. Display the timer, lives, score and radar clearly. In controller mode remove the touch panel and move essential cooldown information into the HUD.

GAME 02   /   POCKET PALS   /   arcade/tamagotchi

The promise is that the pet notices me. First prove one complete interaction with Mochi. Preserve Pip, Banjo, Kiwi, the closet, coins, tricks, needs, offline progress and all saved items in the complete build.

- Paint a sunlit wooden treehouse. An arched window to the left reveals soft green branches, a sun patch crosses a braided teal rug, a cushion and books suggest a lived-in room. Quiet areas around the face and feet matter. Keep contact shadows attached to the rug. Extend the room sides for wide play.
- Design Mochi as one complete, expressive panda with cream fur, charcoal ears and paws, a small teal scarf and a clearly readable face. Keep paws, eyes, head proportions and costume anchors consistent. The current pet uses a static pack face on a separate code-drawn body. Replace it with authored poses. Plan a blink, head tilt, shifting weight, a step with planted feet, reaching, eating, delighted recovery, sleep and a ball swat. Let expressions and anticipation carry the reward. Start with a 96×104 source-pixel character box in the 192-wide room. Use 6–8 distinct feeding poses with longer holds for eye contact and the smile. Expect to revise timing after watching it at game speed.
- For FEED, show the apple, have Mochi look toward it, move into reach, lift it with both paws, take a visible bite, chew and smile. Change the food meter at contact and time a tiny crunch to the bite. A face pulsing in size cannot tell that story. Fix the busy flag that blocks the walk requested by feed(). Keep deliberate scripted movement separate from player input lockout.
- Use five unmistakable icons drawn together. Apple, striped ball, crescent moon, bubble tub and hanger. Keep labels available and test recognition with them hidden. On a pad, use snapping focus with a clear selection outline, A to activate, B to return and Start to pause. Keep the optional free cursor for pointing in the room. A player must be able to feed, play, dress and resume without touching the glass.

MAKE THE ART REUSABLE

Write one short art specification per title. Include a native scene grid, character size, silhouettes, palette swatches, light direction, shadow colors, camera angle, depth order, type sample and a real HUD example. Start around 192×336 for a portrait playfield and 416×192 for wide play, adapting the visible margins to the device. These are art coordinates. Measure touch targets in final CSS pixels. Keep the control hit areas independent of the sprite resolution. Keep simulation positions precise and snap final pixel art placement. Use nearest-neighbor scaling and integer device-pixel multiples where practical. Reject shimmer, squashed circles, atlas seams, clipped letters and mismatched pixel scales.

Build original art or use a compatible licensed collection as a foundation. Keep a source and license list. Stock packs can serve as temporary scaffolding. Draw the signature hero, hazards, interactable objects and important UI to the same specification. If you use an image model, start with a style frame, then a clean canonical character sheet. Condition each pose on that sheet. Produce transparent assets, compare silhouettes side by side at native resolution, correct off-model details and redraw inconsistent edges. Keep the same foot pivot, light direction and palette across frames. If you lack an art tool, report the specific missing asset and continue work you can verify. Never pass off a placeholder as finished art.

Use Aseprite or an equivalent for source layers, named animation tags, timing and pivots. Export a tested atlas and JSON. Use Tiled for authored rooms or maps where it helps. Make a contact sheet pairing each actual rendered asset with its action name. Keep lossless editable masters. Prefer AVIF where it preserves required pixel colors and alpha and measures well on target phones. Allow PNG or lossless WebP for crisp sprites when appropriate. Changing file formats cannot improve a silhouette.

Build depth with authored layers, value separation, contact shadows, local highlights and movement at different speeds. Bake fixed light into scenery. Start with one inexpensive dynamic overlay for moving light or reflections. Profile on a phone before adding full-screen effects. Keep critical gameplay readable with every effect disabled. Respect reduced motion and mute. No constant shake, forced scanlines, mandatory flashes or identical confetti for every event.

ONE HANDHELD, ELEVEN DISTINCT WORLDS

Share input, save handling, settings, audio unlock, pause, safe areas, loading, error reporting and return-to-shelf behavior. Keep a consistent family of focus outlines, button geometry and navigation across the library. Let the artwork, materials, palette, animation and camera belong to each game. Design each cartridge label from its actual hero and environment. Hide empty shelves. Make a selected cartridge show a real gameplay preview. Restore focus and scroll position when I leave a game.

Treat 03-Cartridge-Ideas.png, if supplied, as nine composition ideas in reading order. It is an illustration. The wheel lettering, office station count and other details are approximate. Use the rules to generate accurate numbers, letters, puzzles, grids and controls in-game. The proof moment for each title follows.

1. atlas-pick  /  Atlas Command
Turn numbered circles into island forts on a cobalt sea. Keep troop counts unobstructed. Give factions different flags and silhouettes. Drag or select a route, see a fleet leave, watch the source count fall, the defenders react and the flag change when captured. Keep the map topology and timings.

2. deduce  /  Sherlock Jr.
Stage The Missing Cookie in a warm, lived-in kitchen with a jar tipped on its side. A crumb trail, an open cupboard and impressions in flour should tell a story. Give the detective a walk, crouch and magnifier pose. A discovery becomes a sketch in the notebook, which helps eliminate a suspect. Keep all three cases.

3. chisels-pick  /  Chisel's Pick-N-Pull
Use a cutaway robot workshop. The hauler lifts a specific part from a moving belt toward a matching empty socket. Focus light on the requested silhouette. Show the mast bearing weight, the part clicking home and a progressively assembled robot powering up.

4. steves-pick  /  Answer the Phone!
Make a tactile 3×3 switchboard. The ringing handset rattles in its cradle. A customer has a friendly portrait and a robot has an angular grille, so color is secondary. Show the actual handoff, receiver lift or slam, then a receipt. Preserve direct taps and make focus obvious on a controller.

5. rooks-pick  /  RING RING!
Give the running game a full office-building cutaway with four distinct floors, desk clutter around the edges, a sunset skyline and an expressive sprinting operator. Keep the 12 stations readable. Make vertical movement and ringing destinations obvious. In wide play, use the width for the building. The original landscape canvas measured only about 142×178 on an 844×390 viewport.

6. peters-pick  /  Crate Sort
Stage a wooden shape sorter in a toymaker's shop. Make the chute anticipate release, leave the fall path quiet and match block silhouettes to carved sockets. The right fit drops inside, compresses the cart springs and rocks the wheels. A mismatch bumps away. Let children slide the cart directly. Keep the pad option.

7. glitch-pick  /  Glitch Pick
Design tiny aquarium creatures in neatly aligned cells. Animate identical fish in sync. Introduce exactly the intended difference and verify the odd one remains distinguishable without relying on hue alone. Keep bubbles at the edges. Preserve timed play and X-ray. Disable visual interference that adds accidental clues.

8. brain-gym  /  Brain Gym
Build a tabletop memory toy with four jeweled arrow keys that physically travel when pressed. Echo uses visual rhythm and distinct tones. Math Rush uses an odometer and large answer tabs. Odd One uses clear matching tiles. Preserve Marathon and short modes. Make the active play surface fill the usable height.

9. cipher-crack  /  Cipher Crack
Present a brass alphabet instrument on a night desk. Make the outer and inner letters legible at phone size. Show an engraved pointer, mechanical detents and a paper strip that updates as the player turns the dial. Keep the wheel operable by touch, D-pad and stick. Test all puzzle letters and wraparound in code.

FIX THE PLATFORM WHILE BUILDING THE FIRST GAME

- Generate the hub manifest from the cartridge manifests or document the staging step that produces hub/games/. In a plain checkout, hub/games.json points to games/<slug>/index.html while the games live under arcade/. Test every actual launch and return from the hub. Keep the library usable with just a controller, including pause, resume, retry and exit. Use a single input owner at a time so one press cannot launch a game and fire its first action.
- Reuse one versioned controller implementation across the shelf and games. Support a standard mapped gamepad, directions from stick or D-pad, bottom face for A, right face for B, Start for pause, keyboard equivalents and remapping for unknown layouts. Test a pad present before load and a pad added or removed during a run. Ignore held buttons on connect. Clear held inputs on cancel, blur and device changes. Never depend on a new touch to recover after disconnect.
- Make controller connection request wide play and hide the touch deck when appropriate. Measure the actual viewport independently of the input method. Support portrait with a pad and landscape with touch when rotation is unavailable. Offer an explicit fullscreen action on a user gesture, handle denial and honor display cutouts. Reflow the camera, controls and HUD without restarting gameplay. Store time, positions, hazards, RNG state, pause, focus and open sheets independently of view objects.
- In Storm Chaser, setLandscape() currently restarts Play. It resets the chase and stale touch controls still reference a null landscape layout near line 870. Reconcile preconnected pads after Phaser boot. Reset the restarting flag on every deliberate new run. Configure enough simultaneous touches, for example input: { activePointers: 3 }. Independently track each finger. Support sliding across the D-pad while another finger activates A or B. Aim for at least 48 CSS px per target after scaling. Enlarge hit areas without overlaps.
- In both Phaser games, the sfx helper checks for an existing sound instance before the first play. Check sc.cache.audio.exists(key) with the full prefixed key and call sc.sound.play(key, options) after unlock, or create and reuse sound instances. Log missing sounds during development. In Pocket Pals, pass numeric 0xRRGGBB colors into Graphics.fillStyle inside pat(). Confirm the coin is gold, the heart is pink and the play icon is an actual ball.
- If provided, run check-arcade.mjs against the original build and read Verification.md. Adapt its locators and state hooks to the new game as part of the rebuild. Preserve the assertions about player-visible behavior. A script pass cannot certify art quality.

REVIEW THE RUNNING GAME BEFORE MOVING ON

Show the reviewer the old and new builds at identical sizes, the chosen reference and an unedited capture of the same action. Include 360×800 and 390×844 portrait, 844×390 and a wider phone in landscape. Include mid-action, a crowded moment, a mistake, recovery, pause and the end state where applicable. Repeat with effects off. Show one frame at actual phone size and one at thumbnail size. Can a fresh viewer identify the player, the goal, the threat or desired object, and the consequence of the last action? Which detail makes this game recognizable? If labels are carrying the entire answer, rework the staging.

Test two-thumb input, pad before boot, pad during movement, unplug while paused, fullscreen denied, rotate twice, background and resume, reload a save, mute, and two consecutive replays. Confirm audio events actually start. Inspect the overlay against collision and touch bounds. Capture load time, frame-time distribution and memory after repeated transitions on a target phone when available. Target steady 60 fps, keeping controls responsive before adding effects. Label simulated and physical results separately. Report failures and missing evidence plainly.

For the first review deliver Storm Chaser's playable build, touch and controller footage, a before/after frame pair, the actual sprite and layer contact sheet, changed files and a short list of failed checks. Show me that first in-engine sequence before rolling the approach across the library. Continue the engineering and playtesting on Storm Chaser while I review it. A critic's grade cannot substitute for what I can see and play. Finish that game end to end before starting Pocket Pals.
