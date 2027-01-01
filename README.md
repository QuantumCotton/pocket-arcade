# Pocket Arcade — phone-first games, built by an agent crew

**Owner:** Chris Cotton (KMJK). **Crew:** Prometheus orchestrates; Wozniak, Miyamoto and ten other agent seats build. **Stack today:** HTML5 canvas and Phaser 3, served from a private Atlas box and (soon) Netlify; one real SNES ROM (.sfc) built with PVSnesLib.

## What we are trying to do
A huge, polished, phone-first game library that runs in the browser (and in emulators for ROM formats):

1. **Original games** by the crew — kids' games, arcade games, learning games — each one **polished to first-party quality**: Game Boy Color / SNES / 16-bit-era standards. Real art direction per game, real game feel (tweens, particles, shake, sound), title / play / pause / win / lose, saves.
2. **Controller = widescreen.** Every game supports an Xbox controller over Bluetooth (HTML5 Gamepad API): when the pad connects the on-screen deck disappears and the game fills the phone in landscape; stick/D-pad move, A = bottom face, B = right face, Start = pause. Touch mode keeps an on-screen deck.
3. **A 500-game library to narrow down:** our originals + the legal public-domain/homebrew ROM libraries (NES, SNES, GB, GBA, N64, PS1 cores via EmulatorJS in the browser). The owner's own commercial ROM collections run only on a private, PIN-gated shelf — never public, never redistributed.
4. **Recreations of the classics as originals:** same genres and mechanics we love (Bubble Bobble, Yoshi's Island, Zelda, Lost Levels, Paperboy, Crash…) with our own art, names, stories and added levels. We study the classics' tile and animation craft (in Aseprite) and then draw our own. Mechanics are free; their pixels, names and characters are not ours to ship.
5. **ROM format as well as web:** we proved we can write a real SNES cartridge (`rom-lab/out/STACKER.sfc`) that boots and plays in an emulator on the owner's phone. More to come.

## The standard every game must meet
See `docs/OVERHAUL-BRIEF.md`. In one line: engine + bespoke art kit + game feel + controller/widescreen + zero console errors + a screenshot review against a one-line visual reference, graded A+ by a separate critic before it ships. Art ships as AVIF (lossless sprites/tiles, quality-60 backgrounds). Originals only.

## Where it stands (2026-12-31) — honest
- 11 first-pass crew games exist (raw canvas, code-drawn art) and are live on the private shelf. **They look like demos.** The owner's verdict: *"Every one of them looks like shit. They gotta be a million times better. Same concept, they gotta look better, the art has to be better, different game engine, whatever it takes, it has to look better."*
- Two games were rebuilt on Phaser 3 with a CC0 asset kit (Kenney): **Pocket Pals** (virtual pet) and **Storm Chaser** (van, radar, tornadoes, probes). Functionally complete, controller-ready — **but the stock-kit look still reads as a demo**, not first-party. See `shots/`.
- **The problem is art direction, not mechanics or engine.** The Kenney packs are clean but generic (cute vector-pixel, googly-eye tornadoes). A polished game needs its own cohesive premium art, lighting, parallax, weather, shaders, UI design — judged on a style frame before gameplay code is written. If a different engine gets there faster (Godot 4 HTML5 export, shaders), use it.
- The next pass is a blank-page rendition of each game: same concept, new art direction, no creative limits.

## What we want from you (the reader)
Look at `shots/` and tell us, concretely, how to get from "clean demo" to "first-party polished": art direction systems, asset sources that are cohesive and premium (or how to generate bespoke sprite sets consistently), lighting/post-processing on the web, the right engine choice for phone browsers with a controller, and how you would structure a crew of agents to produce that at scale (one game at a time, ~an hour of model time per game, screenshot-gated).

## Repository map
- `arcade/<slug>/` — each game: `index.html` (current build), `classic.html` (the first pass, archived), `game.json` (manifest), `assets/` (engine + art + audio).
- `hub/` — the shelf page (cartridge list by category, controller-navigable).
- `rom-lab/` — the SNES homebrew lane: `out/STACKER.sfc`, source, test harness, screenshots.
- `docs/` — the standard (`OVERHAUL-BRIEF.md`), the kit index (`KIT.md`), the studio-lead character brief, and the owner's exact words (`CHRIS-WORDS.md`).
- `shots/` — screenshots of the current builds (the problem, visible).

## Licenses
Code: MIT. Phaser 3: MIT (bundled per game). Kenney assets: CC0. The SNES toolchain PVSnesLib is not included (see its repo); STACKER's source and ROM are ours, MIT.
