STACKER - an original falling-block puzzle for the Super Nintendo (SNES)
Built 2026-12-31 with PVSnesLib 4.8.0 (tcc 65816 + wlalink). ROM: STACKER.sfc
262,144 bytes, LoROM, NTSC header, no battery save. SHA-256:
9dbeba0c8c2b8747ea1708751451c87b4df69fd5a01c23658cf11be753ddb6ed

HOW TO PLAY IT ON YOUR ANDROID PHONE
1. Copy STACKER.sfc to the phone (Downloads is fine): USB cable, or send it to
   yourself by email / chat / Drive and download it on the phone.
2. Install an SNES emulator from Google Play. Free and known-good:
   - "Snes9x EX+" (free, no ads), or
   - "RetroArch" with the Snes9x core.
   No BIOS or system files are needed for SNES ROMs.
3. Open the emulator, browse to the folder where you put STACKER.sfc, tap it.
4. Controls (on-screen touch pad):
   D-PAD LEFT / RIGHT : move the piece
   D-PAD DOWN         : soft drop (faster fall, +1 point per cell)
   A button           : rotate clockwise
   B button           : hard drop (slams the piece down, +2 points per cell)
   START              : title -> play; in game -> pause / unpause; game over -> restart
   If your emulator app labels A/B the other way round, use its "Swap A/B"
   setting: in STACKER the right-hand button (A) rotates and B hard-drops,
   exactly as the title screen says: "ARROWS MOVE  A ROTATE  B DROP".
5. For a sharper picture turn the emulator's filter to "nearest neighbour" /
   "no filter" (the game is 256x224 pixel art) and enable landscape mode.

RULES
- Seven original pieces with their own names and colours: PIPE, BOX, TIP, SNAKE,
  ZIG, HOOK, ELBOW. A 7-bag shuffler deals them, NEXT shows the upcoming piece,
  and a dim outline shows where the current piece will land.
- Fill a whole row of 10 cells: it flashes white, then clears.
  Points: 1 line 100, 2 lines 300, 3 lines 500, 4 lines 800 (times the level).
- Every 10 cleared lines raises the level (1..15); gravity gets faster each level.
- When a new piece cannot fit at the top: GAME OVER. START begins a fresh game.

SOURCE / REBUILD
  source: ..\stacker\src\stacker.c (game), ..\stacker\src\tiles_data.c (generated
  by ..\stacker\tools\gen_tiles.py: font, tiles, palettes, piece shapes).
  Build (git-bash):  cd ..\stacker && export PVSNESLIB_HOME=<pvsneslib dir> &&
                     export PATH=<make dir>:$PATH && make
  Needs PVSnesLib 4.8.0+ (..\pvsneslib) and GNU make.

TESTING
  Booted and played in the EmulatorJS (snes9x core) emulator; see screenshots\.
