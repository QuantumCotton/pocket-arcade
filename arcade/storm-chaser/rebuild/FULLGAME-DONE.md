# FULL GAME DONE - Storm Chaser, the complete 75-second chase on the sequence engine

Stage: THE FULL GAME (MASTER-BRIEF "THE FULL GAME" + "STORM CHASER"), built in place on the polished sequence-01 engine.
Entry: http://127.0.0.1:8766/storm-chaser/rebuild/game/index.html  (the title; `?seq=1` boots the sequence-01 self-test; `?seed=N` a fixed chase seed)
Not deployed. `arcade/storm-chaser/index.html` untouched. No file deleted. `stormchaser.hi` kept (same key, same format: a base-10 integer).

## What the game is now

- THE SHELL: title (the attract drive: the van arrives on the wet road under the supercell with its beacon lit and tail lights on,
  two funnels flanking the road, lightning, rain; STORM / CHASER in the HUD's bitmap type; TAP TO START -> TAP TO CONTINUE + BEST
  00000 once a save exists; PRESS A variants in pad mode; the small gear with mute / FX / debug / TITLE / REPLAY SEQUENCE)
  -> the 75-second chase -> the WIN payoff (1.6 s: the escape lane at the horizon blooms, the sky lightens, the rain stops, the
  road rushes, the storm recedes, SAFE! +100) or the LOSE roll-out (1.0 s) -> the results panel (DATA / BEST or NEW BEST! /
  PROBES LOCKED / SURVIVED; TAP OR ENTER TO PLAY AGAIN, a TITLE chip, B / T / ESC = title) -> again or title.
  The sequence 01 is reachable as the self-test (gear > REPLAY SEQUENCE, key 1, `?seq=1`): fixed script, live takeover, its own
  end panel; it never writes the save.
- THE RUN (sim mode 'full', fixed at construction; the director on its own rng stream so tuning never reshuffles the weather):
  funnels spawn left / right / ahead as disturbances that organise into a tier-1/2/3 funnel with a contact point, sway, pass
  or bite; hail singles and director waves (HAIL WAVE! banner at the bottom edge, rings on the road); paired funnels (the
  'pair' warn); the sun tokens (25) and the 22-percent balloons (80, cyan pop) never placed in a funnel's lane; the probe chain
  (drop, land, arm, LOCK window, DIRECT +50 / +80 read); the boost economy (1.4 s burst, 5 s cooldown, strobe on the beacon,
  denied clunk); the escape lane visible at the horizon from the first second, brightening with progress, light shafts in the
  second half, THE GAP! GO! at 71 s, nothing new spawns after that. 3 lives, hearts, the radar (sweep, red/amber blips for
  threats ahead, dim pickups, nothing for funnels already behind), the 75-s timer with a progress bar to the gap, MPH,
  the stormchaser.hi save (written live on a confirm and at the results; malformed -> 0, zero-padded -> parsed).
- DIFFICULTY (deterministic bots over 20 seeds: 20261231 7 99 12345 555 4242 31337 8 77 1001 11 22 33 44 55 66 777 888 999 1010):
  no input 0/20 reach 30 s (avg 18.0 s); novice 20/20 reach 30 s (avg 59.4 s, 4 wins); skilled 20/20 (avg 66.0 s, 10 wins,
  avg score 807); busy events per 15 s: 19 / 27 / 29 / 33 / 22 across the five buckets (busy all 75 s).
- ART: the same palette, light direction, projection and atlas as the sequence. Added to the atlas (tools/make_atlas.py, rebuilt
  with tools/van.py): `van_title` (lights on), `beacon_glow` (amber halo), `lane_glow` (a WIDE LOW dome of light over the
  vanishing point + its glow on the road's far end; a vertical column was authored first and read as a funnel silhouette in
  review, so it was reshaped). Results panel = the end panel's geometry with a bezel; banners use the HUD type with outlines.

## Verified with real input (CDP key events, real CDP touches, a mocked standard pad via navigator.getGamepads + gamepadconnected)

All at 390x844, 844x390, 915x412 unless noted; zero JS exceptions in every run (`window.__errors` + `SCSeq.errors` empty), 60 fps.

- boot -> title (demo drive, HUD hidden, van_title frame, beacon halo, two demo funnels); with a save: TAP TO CONTINUE / BEST.
- a real tap on the canvas starts; the pad's A starts; START / Enter start from the title; key A-hint variants in pad mode.
- a 64-s real-key run (skilled policy -> real ArrowLeft/Right/Z/X events) through 4 hail waves, 3 pairs, 6 probes locked and read,
  boosts, LOSE at 63.967 with 610 -> results (BLOWN AWAY!, DATA 00610, NEW BEST!, PROBES LOCKED 6, SURVIVED 1:04).
- a real-key WIN (seed 77 from t=55, 3 lives): payoff captured at 0.3 / 0.8 / 1.2 s, STORM CHASED!, 00965, 1:15, lives 3, 7 locked.
- die -> results -> tap again -> R mid-run restart -> die -> TITLE chip tap -> title (CONTINUE, BEST kept) -> gear -> REPLAY SEQUENCE
  -> LOSE 12.017 -> SEQ 01 panel -> T -> title; key 1 -> seq; M mute / unmute (SCAudio.state muted true/false).
- three identical-seed no-input runs: event logs identical (sha1 3d4b66c87e56 x3), LOSE 13.233 / 55 / 0 each (fg-identical-seed-runs.json).
- pause: P / ESC / Start / the pause button; frozen (t identical after 0.7-1.0 s); Enter / tap / Start resume; hint per mode.
- rotate 390x844 -> 844x390 -> 390x844 mid-run: layout p -> wt -> p, t and lives continuous, no restart (and pp -> w with a pad).
- background: another tab activated -> document.hidden -> auto-paused, frozen while hidden, no auto-resume on return, P resumes.
- two-finger: finger 1 holds the D-pad (u 0.331 -> 0.596, udot 0.62) while finger 2 taps DROP (probe dropped); a drag across the
  D-pad to the left edge (u -> 0.13, udot -0.62, nub -37 px); BOOST with finger 2 while steering left (boostT 0.78, v 6.4); release -> 0.
- pad: pad present at boot -> wide 'w' layout on the first frame (no deck, PRESS A TO START); stick steers; A drops; B boosts;
  START pauses (PRESS START TO RESUME); detach while paused -> touch 'wt' with the deck back, still paused, t/lives identical;
  reconnect -> 'w'; START resumes; portrait -> 'pp'; a full pad-driven WIN (stick + A + B) -> PRESS A TO PLAY AGAIN -> A again,
  B -> title (PRESS A TO CONTINUE), START on the title plays, detach in play -> touch portrait with t continuous.
- sequence-01 parity after every change: `GAME.verifyReplay` = 721 steps, LOSE 12.017, score 100, lives 0, 40 events,
  hits 5.517 / 8.95 / 12.017 (green in the browser and in `node tools/bots.js`).
- vision review (vision_analyze on each capture until clean): title x3 viewports (with and without a save), mid-run, crowded
  (hail wave), mistake, recovery, paused, results (LOSE and WIN), payoff, pad title/paused/detached, two-finger, seq results,
  settings open. Fixed from review: the glow read as a funnel (reshaped to a wide dome), the MPH outline copies stayed lit when
  the HUD hid on the title (BmText.setVisible syncs outlines), the parked radar ping pool was lit by setHudVisible (removed),
  the gear covered the credit line (block moved up), the wide prompt plate covered the van (moved below it), the empty deck
  divot on the title (hidden), HAIL WAVE! over the horizon threats (banner moved to the bottom edge), pickups beside funnels
  (nudged), a stale banner under the results dim (fx cleared), the payoff blew out (flash 150 ms, sky 0.30, lane cap 0.80),
  funnels standing at the WIN (fade during the payoff), the MPH/timer during the payoff (90 MPH, gold 0:00).

## Files

- game/assets/sim.js - rewritten: two modes ('seq' bit-identical reference / 'full' the chase), director, escape-lane guarantee,
  demo mode, probe-lock counters, BOTS (none/novice/skilled), runBot, token placement; game/assets/seq.js - the shell (states,
  title, results, payoff, banners, HUD visibility, lane glow, beacon, progress bar, radar rule, input routing, seekRun);
  game/index.html - title/over CSS, settings routes, GAME hooks (snap fields, start/title/seq/seekRun/bot/eventLog);
  game/tools/make_atlas.py (+ van_title, beacon_glow, lane_glow); game/tools/bots.js (new: parity gate + bot sweep);
  game/assets/atlas.png|json|contact-sheet.png rebuilt (241 frames).
- captures/fullgame/: 60+ captures per state and viewport, CONTACT-SHEET-fullgame.png, fg-identical-seed-runs.json.

## Residuals (honest)

- Physical phone (touch latency, 60 fps on hardware, audible output) unmeasured - headless rig only; the pad is the mocked
  standard pad (the kit's real-pad path is unchanged).
- Carried from POLISH: the near funnel's top clips at the pass (by design of the clamped contact); the GO FULLSCREEN chip shows in
  pad mode until tapped (kit); the 3x5 face's S/5 and Y/1 ambiguities at scale 1 (texts were chosen to avoid them where possible);
  two funnels can overlap right at a pass.
- The results' SURVIVED (elapsed) and the HUD timer (remaining) are two different clocks - labelled, not a bug.
- The seed tag on the results panel is deliberate (the fixed-seed identity of a run).

## Harness notes

tools/bots.js: `node tools/bots.js [seeds...]` prints PARITY + per-bot results; `V=1` for traces. In the browser: GAME.snap(),
GAME.start(), GAME.title(), GAME.seq(), GAME.seekRun(t, bot, seed), GAME.bot(name, seed, seconds), GAME.eventLog(), GAME.verifyReplay().
