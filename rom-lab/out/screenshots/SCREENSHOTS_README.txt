STACKER screenshots - captured from EmulatorJS (snes9x core) running STACKER.sfc in Chrome
on the rig, 2026-12-31. The page is 800x780; the emulator canvas is the 768x720 area.

Vision-verified (title + gameplay readable):
  01_title.png             title screen: multicolour STACKER logo, "A FALLING BLOCK PUZZLE",
                           blinking "PRESS START", "ARROWS MOVE  A ROTATE  B DROP", block strip.
  07_after_harddrop_B.png  gameplay after a hard drop: amber well frame, navy interior, falling
                           piece, landed stack, NEXT box, SCORE 000035 / LEVEL 01 / LINES 000.

Further real frames from the same scripted run (each taken right after the input in its name):
  03_after_left.png        piece moved left with D-pad
  04_after_right_x2.png    piece moved right twice
  05_after_rotate_A.png    piece rotated with A
  07d_unpaused.png         after START (pause) then START again (resume)
  08_line_clear_flash.png  taken right after the 7th bot-placed piece completed a row
  08b_after_line_clear.png after the clear: SCORE 000313, LINES 001

run_log.txt has, for every capture, the live SNES RAM values read from the running emulator
(state, piece, position, score, lines, level, frame counter). It shows the complete flow:
start -> move/rotate/soft drop/hard drop -> pause (state 3) -> resume -> line clear
(flash state 2, LINES 0->1, +100) -> 60 s soak with the frame counter advancing continuously
(2003 -> 5772) -> GAME OVER (state 4) -> START restarts (score 0, empty board).

Honest caveat: the rig's headless Chrome compositor only emitted a fresh WebGL frame now and
then, so captures of the brief PAUSE panel, the white line-clear flash and the GAME OVER panel
came out as stale copies of an earlier frame and were deleted rather than shipped. Those states
are proven by the RAM trace in run_log.txt, not by a picture.
