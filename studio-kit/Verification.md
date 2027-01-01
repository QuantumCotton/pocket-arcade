# Pocket Arcade verification notes

Review target [551a122](https://github.com/QuantumCotton/pocket-arcade/tree/551a12210d183956caab672fade983ef2e7fc1e1). The checkout contains eleven web games. I opened all eleven directly, examined the shelf and its manifest, and exercised the two Phaser builds more deeply. Browser checks used desktop Chromium with phone-sized viewports, synthetic touch input and simulated standard gamepads. They do not establish Bluetooth pairing, physical-device speed, audio quality at the speaker, device cutout behavior or compatibility with a private staging process.

The three PNGs in this bundle are new art-direction references. They illustrate desired composition and action. They are neither captured builds nor production sprite sheets. Build accurate glyphs, HUD numbers and puzzle layouts from game state.

## Run the local check

Use Node 20 or later. Unpack this kit separately from the checkout. Run the following in the unpacked kit folder, replacing the quoted path with the repository root. The first two commands install the test dependency and browser locally. Skip them if Playwright and Chromium are already available.

```sh
npm install --no-save playwright
npx playwright install chromium
node check-arcade.mjs "/path/to/pocket-arcade"
node check-arcade.mjs "/path/to/pocket-arcade" --try-fixes
```

Alternatively set CHROME_PATH to an installed Chrome or Chromium executable. The script serves the local files to its browser through request interception. It leaves the checkout unchanged and uses fresh browser storage. External assets are blocked. The second run previews four targeted source changes in memory on the reviewed revision. It is not a patch installer. Both runs intentionally return a nonzero exit code while tests fail. When scripting a comparison, run them independently so failures in the first do not suppress the second.

The provided probe uses the baseline page structure, touch coordinates, game hooks and sound keys. It stages a hit, score and pause for the connection test, uses the game's damage hook for fast replay tests and reads Phaser texture pixels. Adapt these points when the UI, art or test hooks change. For a staged deployment run a separate navigation test on the built site. The static path test checks files on disk.

## What the two runs establish

| Check | Original | Temporary preview |
| --- | --- | --- |
| Steer and drop with two separate fingers | Held direction, zero probes | Held direction, one probe |
| Storm Chaser boost and Pocket Pals feed samples | Both loaded and unlocked, neither started | Both started |
| Restart after two consecutive losses | Second restart failed | Both passed |
| Sampled center of heart and coin | Both black | Pink #FF5FA2 and gold #FFD23F |
| Summary across 15 assertions | 4 passed, 11 failed | 9 passed, 6 failed |

The counts describe a targeted regression probe. Several checks exercise the same problem. They are not a rating of all eleven games. Raw console output is included in baseline.log and preview.log.

### Four changes demonstrated in memory

1. Set Phaser input.activePointers to 3. In the original, holding right and pressing DROP failed, then releasing and pressing DROP by itself worked. The extra pointers allow movement and an action simultaneously. Also test drag and cancellation.
2. In both sfx helpers, use the full prefixed key to check the audio cache before playing a one-shot. Storm Chaser cached 16 effects and Pocket Pals cached 19. Both looked for an already created sound object first. The test checks the manager's play return value and does not count the separate synthesized engine.
3. In Storm Chaser, reset this.restarting in Play.create(). A scene restart can reuse the same scene object. The guard was set in restart() and remained set in the next run.
4. In Pocket Pals, convert CSS-style hex color strings to numbers at the pat() boundary. Preserve valid numeric black. The original Phaser heart and coin textures returned RGBA [0,0,0,255] at the sampled pixels. The preview returned [255,95,162,255] and [255,210,63,255]. Review the contrast of the speaker and other glyphs on their actual backgrounds after conversion.

### Six remaining failing assertions

| Scenario | Observation | Repair direction |
| --- | --- | --- |
| Plain static launch | All 11 hub paths missed their files. Clicking Storm Chaser returned 404. | Resolve from hub/ to ../arcade/ or add a repeatable build that creates hub/games/. Test the real output. |
| Pad attached while paused | Storm lost a staged 375 points, restored a life, reset the timer and resumed. | Relayout the running scene. Separate saved session state from screen objects. |
| Pad detached | The previous paused run did not survive the round trip. | Check the same run ID, score, lives, clock, controls and pause after both transitions. |
| Touch-to-pad exception | A stale button reference survived the restart. Play.updatePlay read a null layout's scale at line 870. | Dispose old UI references and condition deck updates on the current layout. A null guard alone leaves the reset bug. |
| Pad already present | An 844×390 viewport showed a 200×390 canvas. The van's x was 422 in a 390-unit world. | Choose the correct size at boot and reconcile input and viewport on readiness, resize and fullscreen events. |
| Open pet closet | Connecting the pad closed the active sheet. | Preserve the active modal, tab, scroll and focused item while rebuilding the view. |

## Other findings to check visually

- [Storm Chaser](https://github.com/QuantumCotton/pocket-arcade/blob/551a12210d183956caab672fade983ef2e7fc1e1/arcade/storm-chaser/index.html) draws the van from the side, the road from above and the horizon from the front. In drawTornado the main band half-width is 1.10r at ground level and 0.26r at the upper end. The touch D-pad and pause button measured 43 and 36 CSS pixels at 390×844, below the project's own 48-pixel target.
- [Pocket Pals](https://github.com/QuantumCotton/pocket-arcade/blob/551a12210d183956caab672fade983ef2e7fc1e1/arcade/tamagotchi/index.html) has a fly-buzz frame animation. Its hero uses an enlarged face and separate torso with transform tweens. The PLAY button shows a capsule. Inspect the actual icon atlas instead of trusting the comments. feed() queues a walk while busy, and update() gates walking on !busy.
- The [shelf](https://github.com/QuantumCotton/pocket-arcade/blob/551a12210d183956caab672fade983ef2e7fc1e1/hub/index.html) reserves its first two rows for empty categories. It grants gamepad permission to an iframe but has no gamepad navigation loop of its own. Simulated direction and A did not launch a cartridge. Nine Canvas games lack direct Gamepad API integration. External mappings or an unpublished wrapper may behave differently.
- Some original screenshots in shots/ are older than the current code. Recheck current builds directly at 390×844 and 844×390. In landscape touch mode the outer RING RING! canvas covered 7.7% of the viewport and Brain Gym's covered about 12%. These are canvas rectangle measurements, excluding controls, not ratings of the artwork.

## Implementation references

- [Phaser 3.90 sound manager](https://docs.phaser.io/api-documentation/3.90.0/class/sound-basesoundmanager) and [pointer configuration](https://docs.phaser.io/phaser/concepts/input)
- [Phaser animation import](https://docs.phaser.io/api-documentation/3.90.0/class/animations-animationmanager), [Aseprite tags and export](https://aseprite.org/docs/cli/) and [Tiled layers](https://doc.mapeditor.org/en/stable/manual/layers/)
- [Gamepad mapping](https://developer.mozilla.org/en-US/docs/Web/API/Gamepad/mapping), [fullscreen activation](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen) and [orientation lock](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)
