# OVERHAUL BRIEF — superseded by docs/MASTER-BRIEF.md (Chris's Master Production Brief, 2026-12-31)

**Read `MASTER-BRIEF.md` first; it governs.** This file keeps only the standing rules it does not repeat (controller = widescreen mapping, AVIF, testing quirks). Retired by the Master Brief: the mandatory stock kit (stock packs are scaffolding only), the eight-tool-call deadline, the 25-minute rule, the generic logo panel, the automatic DONE line. A one-hour budget is a milestone, never a limit. The first deliverable of any game is a real 12–20 second gameplay moment at final art quality under one art director, shown to Chris before the approach rolls anywhere. No deployment without his instruction.

## Art direction first (Chris's verdict, 2026-12-31: "every one of them looks like shit — a million times better, same concept, whatever it takes")
The stock-kit look (clean CC0 tiles, googly-eye sprites) reads as a demo. No game is built on it again. **Before any gameplay code**, each game gets a *style frame*: one reference sentence, a palette, the lighting model, the UI design, and a title-and-gameplay mock — judged against Game Boy Color / SNES / 16-bit first-party standards, shown to Chris as pictures, and only then built. Art is bespoke and cohesive per game: commissioned/generated sprite sets in one style (SpriteForge), premium cohesive packs, hand-tuned palettes, parallax layers, weather and light effects, post-processing (CRT/scanline or bloom where the style calls for it), designed UI — never mixed stock packs. "N times better" means a blank-page rendition, never a revision. If a different engine reaches the look faster (Godot 4 HTML5 with shaders), use it.

## Engine (required)
**Phaser 3** from CDN: `<script src="https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.min.js"></script>`. Use it properly:
- Scenes: Preload → Title → Play → UI overlay; fade transitions between them.
- Sprites with animation frames (or tween-based motion with easing — `ease: 'Cubic.easeOut'`, `'Back.easeOut'`; never linear pops).
- Particles for pickups, hits, dust; camera shake and flash on impacts; hit-stop on big moments; score pop-ups.
- Tilemap or layered background from the kit's tilesets — not flat rectangles.
- `pixelArt: true`, `roundPixels: true`, `Scale.FIT` — design at a base resolution (landscape 320×180 or portrait 180×320, or 480×270 for busy scenes) and let Phaser scale it crisp to the phone.
- Keyboard mirrors for desktop testing (arrows + Z/X or A/B) alongside the on-screen controls.

## The kit (required)
Real CC0 game assets are on the rig at `C:\Users\rigagent\.hermes\games\kit\` — see `KIT.md` there for the exact folders. Kenney packs: **Tiny Dungeon** (16×16 pixel characters, monsters, items, dungeon tiles), **Pixel Platformer** (tiles), **Generic Items** (pixel icons), **Animal Pack** (vector animals), **UI Pack – Pixel** (panels, buttons), **Input Prompts – Pixel** (D-pad, A/B button glyphs), **Digital Audio / Impact Sounds** (sound effects).
- Copy the files you use into the game's own `assets\` folder (sibling files are fine; the hub copies whole folders). **Convert them to AVIF** (Chris's standard — his family photo library is AVIF): lossless AVIF for sprites, tiles and UI (identical pixels, smaller than PNG; Pillow 11+ on the rig encodes AVIF), AVIF quality ~60 for photo-style backgrounds (about half the size of WebP). Phaser loads AVIF natively. WebP lossless is the fallback only where a tool cannot write AVIF. Never ship PNG/JPG where AVIF will do.
- One tileset and one pixel size per game. Do not mix 16×16 pixel art with vector art in the same scene.
- Every action has a sound: use the kit's audio files (Phaser `this.sound.play`); WebAudio synthesis only where no sample fits.
- Input Prompts glyphs for the on-screen D-pad and A/B buttons (scaled up, crisp) — or a kit-styled control deck. Large touch targets (≥ 48 px on the phone).

## What stays
Same title, same core loop, same controls, same `game.json` slug and category. The original author keeps credit: in the game's title/credits screen write "by <original author> · rebuilt by Wozniak", and set `maker` in game.json to `"<original author> · rebuilt by Wozniak"`. Before overwriting `index.html`, copy the current one to `classic.html` in the same folder (never delete).

## Game feel (the point of the overhaul)
- Animated title screen: logo on a kit panel, the hero sprite idle-animating, a blinking PRESS A TO START, one line of instructions.
- Everything that moves eases. Everything you collect pops, sparkles and plays a sound. Mistakes shake the screen and flash. Winning celebrates.
- Pause, win and lose screens with restart. Progress saved in localStorage where it was before.

## Controller = widescreen (required in EVERY game)
Xbox controller over Bluetooth (HTML5 Gamepad API, works in Android Chrome). Build ONE shared part and reuse it: `C:\Users\rigagent\.hermes\games\kit\engine\gamepad.js` (Pocket Pals builds it first; every later game copies it).
- Mapping: left stick and D-pad = move / cursor; bottom face button (button 0) = A; right face button (button 1) = B; Start (button 9) = start/pause. Keyboard stays for desktop testing.
- **Controller mode = widescreen:** on `gamepadconnected` hide the on-screen control deck, switch the game to its landscape layout and fill the whole phone screen in landscape (request fullscreen + `screen.orientation.lock('landscape')`; if the browser refuses because it needs a gesture, show a one-tap GO FULLSCREEN chip once). On `gamepaddisconnected` return to touch mode with the deck.
- Tap-style games (Pocket Pals): in controller mode show a pointer cursor driven by the stick; A taps what it hovers; B backs out of sheets.
- Design both layouts up front: portrait base for touch (e.g. 390×760) and landscape base for controller (e.g. 844×390), Scale.FIT + autoCenter, so neither mode letterboxes badly.

## No budgets (Chris's law, 2026-12-31: "I said no shortcuts ever. Fully robust. They can take 8 hours and do 500 calls each")
No time limit and no call limit per game or per round. A build runs until the style frame is matched and the gates pass — eight hours and 500 calls is fine. Never stop a build to fit a clock or shrink it to save tokens. Long runs go through delegation or detached jobs (they run for hours), not a 30-minute shell; a job that outlives its shell resumes from the files on disk. Write the game file early so nothing is lost, then keep polishing.

## Quality gates (prove it before DONE)
Load the skills `gamedev-art-direction`, `gamedev-vfx-impact`, `gamedev-visual-iteration`, `gamedev-verification` first. Then:
1. Zero console errors in a real browser at a 390px-wide phone viewport.
2. Screenshot the title and mid-gameplay; run `vision_analyze` on each asking for anything that reads as a programmer placeholder, overlapping, clipped, garbled, static or stiff. Fix everything it reports.
3. One-line reference at the top of the file as a comment: the look you are aiming at (e.g. "reference: Game Boy Color era first-party puzzle game — crisp 16px tiles, 4-color palette, bouncy tweens"). Judge your screenshot against it and iterate until it matches.
4. A separate critic grades the build against the style frame and Chris's words; fix and re-grade until A+. Then deploy to the shelf and push to the GitHub repo, and finish with: `DONE <slug> — <title> — OVERHAULED`.
