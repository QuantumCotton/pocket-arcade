# REVIEW-01 — Independent cold review, Storm Chaser rebuild, Sequence 01

Reviewer had no access to the author's notes. Judged only the running builds and my own captures.
Old: `http://127.0.0.1:8766/storm-chaser/index.html` · New: `http://127.0.0.1:8766/storm-chaser/rebuild/game/index.html`
Captures: `rebuild/captures/review/` · Footage: `rebuild/captures/footage-touch.mp4`, `rebuild/captures/footage-pad.mp4`
Simulated headless Edge (CDP real input), not a physical phone. All "fps" numbers are headless and not evidence of phone performance.

---

## 1. Verdict in one paragraph

This is a real gameplay moment, not a stand-in: a chase-cam prairie road, an instrument van with roof gear, a cloud-connected funnel that touches down where the sim says it does, hail with a road telegraph, a tripod probe that locks and pays out, boost that changes spray and speed. At thumbnail size a fresh viewer still gets van, road, threat and controls — the old build loses the tornado entirely at that size. Input is the strongest layer: two-thumb, drag, pad-at-boot, pad mid-run, detach-while-paused, rotate twice, background/resume, three identical replays and audio-after-gesture all pass with zero page exceptions. What keeps it from "clean demo" is a handful of transition and layout defects that a player hits in the first two minutes — a leftover result-panel rectangle that covers the road after any restart from LOSE, a result panel whose spaces render as "A" keycaps stamped over the first letter of each line, a near tornado that loses its funnel silhouette, and a wide-phone layout that letterboxes the game smaller than on a narrower phone. None are engine problems. Distance to "clean demo": one focused fix pass (half a day). Distance to "first-party polished": the near-tornado silhouette, HUD/scenery separation at the horizon, the dev toolbar, and the unlabelled score/goal are the remaining art-direction items.

---

## 2. Captures (my own, under `captures/review/`)

| Purpose | New | Old |
|---|---|---|
| 390×844 portrait — load, clean road, touchdown, pickup, mistake, recovery, crowded, confirm, hail ring, LOSE, end panel | `new-390x844-00…11-*.png` | `old-390x844-00-load.png`, `old-390x844-play-00…07-*.png` |
| 360×800 portrait | `new-360x800-01…04-*.png`, `-end` | `old-360x800-00…03-*.png` |
| 844×390 landscape | `new-844x390-01…04-*.png`, `-end` | `old-844x390-00…03-*.png` |
| 915×412 wide landscape | `new-915x412-01…04-*.png`, `-end` | `old-915x412-00…03-*.png` |
| Pause (mid-action, live) | `new-390x844-12-PAUSE-live-midaction.png` | — |
| FX off, same sim moment | `new-390x844-13-CROWDED-FX-OFF-t7.25.png`, `-14-touchdown-FX-OFF-t3.6.png` | — |
| Actual phone size (1×) | `new-<size>-PHONE-SIZE-1x.png` | in the PAIR images |
| Thumbnail 117×253 | `new-390x844-THUMBNAIL-117x253.png`, `old-390x844-THUMBNAIL-117x253.png`, `PAIR-thumbnail-old-vs-new.png` | |
| Before/after pairs, identical size | `PAIR-old-vs-new-{390x844,360x800,844x390,915x412}.png` | |
| Bug evidence | `BUG-replay-from-LOSE-panel-rect-visible-t2.png`, `BUG-enter-from-LOSE-t1.5.png`, `BUG-panelrect-after-replay-390x844-*.png` (10 frames) | |
| Input tests | `TEST-two-thumb-right-hold-and-DROP.png`, `TEST-drag-dpad-left-to-right.png`, `TEST-pad-before-load-844x390.png`, `TEST-pad-connected-midrun-390x844.png`, `TEST-pad-paused.png`, `TEST-pad-detached-while-paused.png`, `TEST-rotate1-wide-844x390.png`, `TEST-rotate2-portrait-390x844.png`, `TEST-background-resume.png`, `TEST-third-run-end.png`, `TEST-muted.png`, `TEST-fullscreen-denied.png` | |
| Footage frames (8 fps, 100 each) | `frames-touch/`, `frames-pad/` | |

Footage: `captures/footage-touch.mp4` (780×1688, 8 fps, 12.5 s, 1.9 MB) and `captures/footage-pad.mp4` (1688×780, 8 fps, 12.5 s, 2.3 MB), both driven live by real CDP touches / fake standard-pad buttons, both ending in LOSE.

Note: my first timed capture pass used the REPLAY chip from the LOSE state and every frame came back with a dark rectangle over the road. I kept those ten frames as `BUG-panelrect-after-replay-*` and re-captured clean frames from a fresh load. The rectangle is a real defect (§5, D1).

---

## 3. Cold read, per capture (fresh viewer, labels ignored unless stated)

**new-390x844-00-load (t≈0.8).** No title, no ready prompt: the replay is already running with the clock at 1:15. Player: red/cream van from behind, roof dish and beacon — identifiable. Goal: not stated anywhere; only the DROP button and radar blip imply "probe the storm". Threat: none on screen yet (first disturbance at 2.0 s). Consequence of last action: nothing to read. Recognisable detail: the mint horizon band under indigo cloud over a converging wet road — one second of ordinary play says "storm chase" without a label.

**new-390x844-03-touchdown-active (t=3.4).** Funnel right of the vanishing point, wide at the cloud base, narrow at the ground, connected to the deck, brown debris at the contact point, dither ribbons reading as rotation. Van in the right lane with red tail-light reflections and a left-rear spray trail. Orange star pickup on the road reads as "grab me". Horizon ≈36 % down the play area, tyres ≈80 %. HUD legible. Threat, player and safe lane all readable without labels.

**new-390x844-05-MISTAKE-hit1 (t=5.4).** Hail cube at ground level behind-left of the van inside an orange dashed landing ring — the landing spot is telegraphed. No directional warning for the next drop, so the dodge is reactive. Tornado readable. A fresh viewer can see where it landed; whether they knew to steer earlier is a timing question I can't settle from one frame.

**new-390x844-06-recovery (t=6.0).** Third heart is now an outline, score ticked to 00010, van back near centre. Consequence of the hit is visible only as the missing heart; no damage cue on the van itself.

**new-390x844-07-CROWDED (t=7.13).** Probe tripod directly behind the van with a drop puff, hail ring ahead-left, near tornado slab on the right, far funnel left, orange pickup right, debris on the left shoulder, DROP ring with a gap (cooldown), BOOST ring full. Novice steer lane (left-centre) is clear. Muddiest element: the near tornado (see D4).

**new-390x844-08-confirm (t=7.45).** Concentric cyan rings on the probe and a dashed cyan tether toward the cell; boost firing with exhaust plume, rear-wheel sparks and speed-line dots. No floating "+N" in this frame (confirm fires at 7.53); the live footage does show a "DIRECT +80" popup with a probe icon. Feedback chain is: drop → tripod → cyan rings → tether → popup.

**new-390x844-11-end-panel (t≈13.4).** Panel reads BLOWN AWAY! / DATA 00100 / BEST 00100 ! / TAP OR PRESS A TO REPLAY. Hearts all outlined, timer correctly 1:02, score 00100. Every line has a white "A" keycap stamped over its first letter (D2). Deck stays bright and active under the panel.

**FX off (same t=7.13).** Rain, spray, window glints, road sheen, vignette and pickup glints disappear; corridor (road edges, van, probe, hail ring, tornado, pickup) fully legible. Nothing gameplay-critical is FX-only. Art is noticeably flatter; depth is carried by perspective, scale gradient and dither alone — which is the brief's requirement.

**Pause (live, t=5.0).** PAUSED / TAP TO RESUME card centred, canvas dimmed, deck not dimmed, time frozen. Only a touch hint; no keyboard/pad hint. Pause icon does not flip to play.

**Thumbnail (117×253).** Van, road, tornado and controls all still read. Lost: empty heart, timer/score digits, radar blips, deck contrast (purple cross on indigo merges), roadside props. The funnel's upper half merges with the sky at this size; the dust at its base saves the read.

**Old vs new, same moment, differences that matter:** (1) camera — flat top-down lane-runner vs behind-the-van perspective with a vanishing point; (2) threat — a squat grey swirl with cartoon eyes at the roadside vs a cloud-connected funnel with a debris skirt and rotation shading; (3) van — a boxy rear with a driver sprite standing on the roof vs a cream-roofed instrument van with dish, beacon, ladder and tail-light reflections; (4) controls — four gapped blue squares on a white panel vs one continuous cross with a thumb nub and two labelled round buttons with cooldown rings; (5) HUD — labelled DATA bar and MPH readout vs an unlabelled score and no speed readout (a regression in goal clarity); (6) wide screens — a 211 px pillarboxed strip vs a full-width layout (touch) or full-bleed (pad).

Labels carrying the answer? Player and threat: no. Goal: partly — without the DROP label and radar blip nothing says "measure the tornado". The old "DATA" label made the score self-explanatory; the new "00020" does not.

---

## 4. Input tests (real CDP input; fake standard pad via `navigator.getGamepads` + `gamepadconnected`)

| # | Test | Result | Observed |
|---|---|---|---|
| 1 | Two-thumb: hold D-pad right, press DROP with a second finger | **PASS** | u 0 → 0.20 (hold) → 0.33 while finger 2 pressed; probe spawned (u 0.22, z 13.5, `fall`), probeCool 0.85; nub on the right arm, DROP ring shows a gap. |
| 2 | Drag across the D-pad (left → centre → right) | **PASS** | hold left: u 0.43 → 0.38; centre: 0.32; slid right: 0.52. Continuous surface, direction follows the thumb. |
| 3 | Keyboard: ← → symmetric, z drop, x boost, ↑ ↓ | **PASS** | Δu −0.385 / +0.373 over 0.6 s; z → probe; x → boostT 1.1, v 4 → 6.4; ↑ v → 8, ↓ v → 4. |
| 4 | Enter pauses | **FAIL (spec)** | Enter never pauses. During the replay it flips `live=true`; at LOSE it restarts. Pause is the on-screen button, `P` or `Esc` (time frozen 1.5 s verified). |
| 5 | Pad present before load → wide layout | **PASS** | mode `pad`, layout `w` 422×192 at zoom 2 (integer 4 device px), canvas 844×384 full-bleed, deck hidden, DROP/BOOST meters moved into the HUD, GO FULLSCREEN chip shown. Held A on connect ignored. |
| 6 | Pad connected mid-run (portrait touch) | **PASS** | mode `pad`, layout `pp` 384×672, deck removed; t 2.22 → 2.63, lives/score unchanged, no restart, no exception. |
| 7 | Start pauses / detaches while paused / reconnects | **PASS** | paused at t=2.733; after `gamepaddisconnected`: mode touch, layout `p`, deck back, paused=true, t=2.733, score 0, lives 3 (identical); still frozen 1.5 s later; reconnect → `pp`, still paused; Start resumes, t advances. |
| 8 | Rotate twice (390×844 → 844×390 → 390×844) | **PASS** | layout p → wt → p; t 2.37 → 2.97 → 3.67 monotonic, lives same, u preserved, no restart. |
| 9 | Background the tab and resume | **PASS** | Real tab hide fired `phaser-blur → blur → visibilitychange(hidden)`; the game auto-paused at t=1.783 and stayed frozen while hidden; on return still paused with the same t/score/lives; did not auto-resume; P resumed. (Opening a new tab without activating it does *not* background the page in this harness — first attempt was invalid.) |
| 10 | Two consecutive replays, same outcome | **PASS** | Three runs (fresh → REPLAY chip from LOSE → Enter from LOSE): t=12.017, score 100, lives 0, LOSE, u=−0.77, 2 tornadoes, 1 token — identical all three times. |
| 11 | Restart after two consecutive endings | **PASS** | Third run started cleanly (t 0.35, lives 3), but see D1: the panel background stays on screen. |
| 12 | Mute on/off | **PASS** | chip → `muted:true`, class `on`; chip again → false; `M` key toggles. |
| 13 | Sound events actually start after a gesture | **PASS** | Before any gesture: ctx `none`, nothing played. After first key: ctx `running`, cached 2; by the third run `played` = warn 15, touchdown 12, pickup 6, thunder 3, probeLand 12, hailHit 6, drop/boost/probeArm/lock/confirm/hit/lose/resume 3 each. (Cannot verify audible output headlessly.) |
| 14 | Fullscreen denied | **NOT EXERCISED** | In this harness the CDP click was accepted as a gesture and fullscreen was *granted* (`fullscreenElement` set, "FULLSCREEN ON" chip). The GO FULLSCREEN chip path was observed in pad mode. Denial handling is unverified. |
| 15 | No JS exceptions in any transition | **PASS** | `window.__errors` stayed 0 across every transition above (the only errors in the session were from my own collector script). |

Hit areas (CSS px, from `GAME.hud()`): 390×844 — D-pad 176, DROP 80, BOOST 72, pause 48; 360×800 — D-pad 176 (deck 356 px = 44 % of the screen); 844×390 — D-pad 65, A/B 48, pause 48, deck 77; 915×412 — D-pad **56**, A/B 48, deck 66. All meet the 48 px floor; the wide D-pad is small for a thumb and shrinks on the bigger phone.

---

## 5. Top defects I see (mine, not the author's)

**D1 — Result-panel background survives a restart from LOSE (transition bug; highest priority).** After the run ends, REPLAY (chip) or Enter hides the four text lines but leaves the 150×70 navy `Rectangle` (depth 6001) visible for the whole next run, covering the mid-distance road from game-px y 104–173. Confirmed via display list and by pixel edges in ten frames (`BUG-*`). Every replay after a loss looks broken.

**D2 — Result panel renders every space as an "A" keycap at x=0 of its line (end state).** Display-list positions show one extra image at x=0 per space (line 1: 11 images, one at x=0 where the space belongs at x=52; line 3: two at x=0). Pixels confirm a 16×24 white glyph at x 174–189 over the "B" at x=182. The first thing a new player sees after losing looks corrupted. Also: the sim keeps stepping after LOSE, so ~63 s later the timer behind the panel reads 0:00 while the panel says BLOWN AWAY.

**D3 — Wide-phone layout shrinks the game on the bigger phone (layout).** 915×412: canvas 720×222 (zoom 1.5), 98 px empty margins each side, 94 px top gap, deck 66, D-pad 56. 844×390 gets 840×259. The prairie does extend outward in the wide art, but the canvas does not fill the device. 844×390 also uses zoom 1.75 → 3.5 device px per game pixel (non-integer; shimmer risk). In landscape a telegraph pole/wire draws through the hearts/score corner.

**D4 — Near tornado loses its funnel silhouette (art).** Tornado id 3 at u≈0.47, z≈10 (t≈7.1) renders as a full-height dithered slab on the right with no taper and its base off-frame; three separate reads called it a wall/curtain, not a funnel, and the kill line on the road is unreadable. Distant funnels are correct. The dangerous area should be where the funnel meets the road; for a near tornado the player sees a curtain instead.

**D5 — Goal is under-labelled (readability).** Nothing in the play frame says what the score is for. The old build's DATA label and MPH readout are gone; "00020" is opaque, and the recognisable detail (the van's dish) does not connect to the DROP action in the image. A first-time player can drive, dodge and press DROP without knowing that a probe near the funnel is the point.

**D6 — 360×800 gives 44 % of the screen to the deck (layout).** Play area 414 px tall (of which ~100 px is sky) against a 356 px deck whose D-pad is 176 px. Reaction distance is short at the smallest portrait size.

**D7 — Deck and HUD polish.** Pause button does not flip to a play icon; pause hint is touch-only; DROP button is dark red on indigo with a tiny caption; empty heart is a faint purple outline that reads as "shield?" at phone size; the REPLAY/DEBUG/FX/MUTE/FULLSCREEN bar and the "REPLAY 7.2s / LIVE 5.0s" readout are dev chrome (fine for review, not for a demo).

**D8 — Hit consequence is thin (motion).** A hit costs a heart and nothing on the van changes; recovery reads only as the missing heart. The brief asks for short impact feedback — there is an orange spark, no readable knock or flash in the frames I took.

---

## 6. What passed / failed / missing evidence

**Passed:** real gameplay moment with input, collisions, HUD and sound events · horizon 36–38 % / tyres ~80 % in both portrait and wide · one projection (same replay in both layouts produced identical outcomes) · funnel wide-at-top connected to cloud with debris skirt and rotation shading (distant/mid) · hail landing telegraph · probe tripod → cyan rings → tether → "DIRECT +80" · boost changes spray, sparks, speed-lines, v 4 → 6.4 · DROP/BOOST cooldown rings at the button edge · pad mode removes the deck and moves cooldown meters into the HUD · corridor legible with FX off · every input test in §4 except #4 and #14 · zero page exceptions.

**Failed:** D1, D2 (visible transition/end-state bugs) · Enter does not pause (spec) · D3/D6 layout on wide and small portrait · D4 near-tornado art · D5 goal labelling.

**Missing evidence:** physical-phone performance (frame-time, memory, load time) — not measured · audible output — only event counts · fullscreen *denial* path · the author's sprite/layer contact sheet was out of scope for this review · "mistake" frames show the landing ring but not the exact impact frame (the hit registers between my 5.4 and 6.0 captures).

---

## 7. Regression probe (studio-kit `check-arcade.mjs`)

Ran against the OLD build with Edge as Chromium (`CHROME_PATH=msedge.exe`): **5 passed, 10 failed.** Storm failures: two-finger DROP drops nothing (`right:true, probes:0`); BOOST sound never starts; pad attach throws `TypeError: Cannot read properties of null (reading 'scale')` at `Play.updatePlay:870` and resets score/lives/elapsed; pad detach likewise; pad-at-boot canvas 200×390 with `vanX 422 > worldWidth 390`; replay after the second loss fails. Passed: static paths, replay after loss 1, no exceptions in pad-at-boot and replay scenarios.

New build, same assertions by hand: two-finger steer + DROP **pass**; sound starts after gesture **pass** (14 event types); pad attach/detach preserve score, lives, time and pause **pass** (identical values, no exception); pad at boot gives a wide playfield **pass** (844×384, van on-world); restart after two consecutive endings **pass** on state (three identical runs) — but with the D1 visual leak.

---

## 8. Distance from "clean demo" to "first-party polished"

Clean demo: fix D1 and D2 (one transition, one glyph-position bug), hide the dev toolbar behind a flag, decide whether Enter pauses. Half a day. After that the sequence is showable without an explanation.

First-party polished: redraw the near-tornado sprite so it keeps its taper and a visible ground contact when it fills the right third (D4); make the wide layout fill the device and pick an integer zoom (D3); give the score a word or an icon and connect the dish to the DROP action in the image (D5); take 60–80 px back from the deck at 360×800 (D6); add a readable knock/flash on hit and a damage state on the van (D8); pause icon flip, heart contrast, button contrast (D7). That is art-direction time, not engineering — days, not hours — and it is the difference between "I can see what this is" and "I want to put the phone in someone's hands".

REVIEW COMPLETE — Real sequence, strong input layer, readable at thumbnail; two visible transition bugs and a near-tornado silhouette keep it at "clean demo minus one fix pass", not yet first-party polished.
