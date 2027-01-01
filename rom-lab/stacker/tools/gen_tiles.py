#!/usr/bin/env python3
"""
STACKER asset generator for PVSnesLib (SNES, BG mode 1, 16-color BG1).

Generates src/tiles_data.c with:
  - const u8  stacker_tiles[6144]   192 tiles x 32 bytes, 4bpp planar (SNES BG format)
  - const u16 stacker_palette[128]  8 BG palettes x 16 colors (RGB5 / BGR555)
  - const u8  big_lut[26]           'A'..'Z' -> big-glyph index (0xFF = none)
  - const u8  shape_cells[7][4][8]  piece id -> rotation -> 4 cells (x,y)

Also writes preview PNGs (tileset + mocked title/play screens) into tools/preview/
so the art can be checked before flashing a ROM.
"""
import os, struct, zlib

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_C = os.path.join(HERE, '..', 'src', 'tiles_data.c')
PREV = os.path.join(HERE, 'preview')

# ----------------------------------------------------------------------------- font (5x7)
FONT = {
 'A': [".###.","#...#","#...#","#####","#...#","#...#","#...#"],
 'B': ["####.","#...#","#...#","####.","#...#","#...#","####."],
 'C': [".####","#....","#....","#....","#....","#....",".####"],
 'D': ["####.","#...#","#...#","#...#","#...#","#...#","####."],
 'E': ["#####","#....","#....","####.","#....","#....","#####"],
 'F': ["#####","#....","#....","####.","#....","#....","#...."],
 'G': [".####","#....","#....","#.###","#...#","#...#",".####"],
 'H': ["#...#","#...#","#...#","#####","#...#","#...#","#...#"],
 'I': ["#####","..#..","..#..","..#..","..#..","..#..","#####"],
 'J': ["..###","...#.","...#.","...#.","...#.","#..#.",".##.."],
 'K': ["#...#","#..#.","#.#..","##...","#.#..","#..#.","#...#"],
 'L': ["#....","#....","#....","#....","#....","#....","#####"],
 'M': ["#...#","##.##","#.#.#","#.#.#","#...#","#...#","#...#"],
 'N': ["#...#","##..#","#.#.#","#..##","#...#","#...#","#...#"],
 'O': [".###.","#...#","#...#","#...#","#...#","#...#",".###."],
 'P': ["####.","#...#","#...#","####.","#....","#....","#...."],
 'Q': [".###.","#...#","#...#","#...#","#.#.#","#..#.",".##.#"],
 'R': ["####.","#...#","#...#","####.","#.#..","#..#.","#...#"],
 'S': [".####","#....","#....",".###.","....#","....#","####."],
 'T': ["#####","..#..","..#..","..#..","..#..","..#..","..#.."],
 'U': ["#...#","#...#","#...#","#...#","#...#","#...#",".###."],
 'V': ["#...#","#...#","#...#","#...#","#...#",".#.#.","..#.."],
 'W': ["#...#","#...#","#...#","#.#.#","#.#.#","##.##","#...#"],
 'X': ["#...#","#...#",".#.#.","..#..",".#.#.","#...#","#...#"],
 'Y': ["#...#","#...#",".#.#.","..#..","..#..","..#..","..#.."],
 'Z': ["#####","....#","...#.","..#..",".#...","#....","#####"],
 '0': [".###.","#...#","#..##","#.#.#","##..#","#...#",".###."],
 '1': ["..#..",".##..","..#..","..#..","..#..","..#..",".###."],
 '2': [".###.","#...#","....#","...#.","..#..",".#...","#####"],
 '3': ["#####","...#.","..#..","...#.","....#","#...#",".###."],
 '4': ["...#.","..##.",".#.#.","#..#.","#####","...#.","...#."],
 '5': ["#####","#....","####.","....#","....#","#...#",".###."],
 '6': ["..##..",".#....","#....","####.","#...#","#...#",".###."],
 '7': ["#####","....#","...#.","..#..",".#...",".#...",".#..."],
 '8': [".###.","#...#","#...#",".###.","#...#","#...#",".###."],
 '9': [".###.","#...#","#...#",".####","....#","...#.",".##.."],
 ':': [".....",".##..",".##..",".....",".##..",".##..","....."],
 '-': [".....",".....",".....","#####",".....",".....","....."],
 '.': [".....",".....",".....",".....",".....",".##..",".##.."],
 '!': ["..#..","..#..","..#..","..#..","..#..",".....","..#.."],
 '/': ["....#","...#.","..#..","..#..",".#...","#....","....."],
 '?': [".###.","#...#","....#","...#.","..#..",".....","..#.."],
 ' ': [".....",".....",".....",".....",".....",".....","....."],
}
def fix(s):  # pad rows to 5 chars
    return [r.ljust(5, '.')[:5] for r in s]
FONT = {k: fix(v) for k, v in FONT.items()}

# ----------------------------------------------------------------------------- palettes (r,g,b)
PAL0 = [
    (6, 6, 18),        # 0 backdrop (transparent)
    (60, 60, 75),      # 1 dark gray (bottom/right shading)
    (235, 235, 235),   # 2 white (text body)
    (255, 255, 255),   # 3 light (top/left highlight)
    (210, 150, 50),    # 4 border main (amber)
    (255, 228, 140),   # 5 border light
    (120, 75, 20),     # 6 border dark
    (14, 16, 36),      # 7 well interior
] + [(0, 0, 0)] * 8
PIECES = [  # (name, dark, main, light)
    ("PIPE",   (0, 100, 130),   (0, 200, 230),   (150, 245, 255)),
    ("BOX",    (160, 120, 0),   (250, 210, 40),  (255, 245, 150)),
    ("TIP",    (100, 30, 130),  (190, 90, 230),  (235, 175, 255)),
    ("SNAKE",  (20, 110, 20),   (80, 210, 70),   (180, 250, 160)),
    ("ZIG",    (140, 20, 20),   (235, 70, 70),   (255, 170, 160)),
    ("HOOK",   (20, 50, 140),   (70, 120, 240),  (170, 200, 255)),
    ("ELBOW",  (150, 70, 0),    (245, 140, 40),  (255, 210, 150)),
]
PALETTES = [PAL0] + [[(0, 0, 0), d, m, l] + [(0, 0, 0)] * 12 for (_, d, m, l) in PIECES]

def rgb5(c):
    r, g, b = c
    return (r >> 3) | ((g >> 3) << 5) | ((b >> 3) << 10)

# ----------------------------------------------------------------------------- tiles
NTILES = 192
T_EMPTY, T_FLOOR, T_BLOCK, T_GHOST, T_FLASH = 0x00, 0x01, 0x02, 0x03, 0x04
T_TL, T_TR, T_T, T_L = 0x08, 0x09, 0x0A, 0x0B
FONT_BASE = 0x20          # tile id == ASCII code for 0x20..0x7F
BIG_BASE = 0x80           # big glyphs, 4 tiles each

tiles = [[0] * 64 for _ in range(NTILES)]  # 64 nibbles per tile (8 rows x 8)

def set_px(t, x, y, c):
    tiles[t][y * 8 + x] = c

def from_art(t, art):
    for y in range(8):
        for x in range(8):
            v = art[y][x]
            set_px(t, x, y, int(v, 16) if isinstance(v, str) else v)

def solid(t, c):
    for y in range(8):
        for x in range(8):
            set_px(t, x, y, c)

BLOCK_ART = [
    "33333333",
    "32222221",
    "32233221",
    "32233221",
    "32222221",
    "32222221",
    "32222221",
    "11111111",
]
GHOST_ART = [
    "22222222",
    "21111112",
    "21111112",
    "21111112",
    "21111112",
    "21111112",
    "21111112",
    "22222222",
]
solid(T_FLOOR, 7)
from_art(T_BLOCK, BLOCK_ART)
from_art(T_GHOST, GHOST_ART)
from_art(T_FLASH, BLOCK_ART)

def border_tile(light_rows=(), light_cols=(), dark_rows=(), dark_cols=()):
    art = [[4] * 8 for _ in range(8)]
    for y in dark_rows:
        for x in range(8):
            art[y][x] = 6
    for x in dark_cols:
        for y in range(8):
            art[y][x] = 6
    for y in light_rows:
        for x in range(8):
            art[y][x] = 5
    for x in light_cols:
        for y in range(8):
            art[y][x] = 5
    return art

from_art(T_T,  border_tile(light_rows=(0, 1), dark_rows=(6, 7)))
from_art(T_L,  border_tile(light_cols=(0, 1), dark_cols=(6, 7)))
from_art(T_TL, border_tile(light_rows=(0, 1), light_cols=(0, 1), dark_rows=(6, 7), dark_cols=(6, 7)))
from_art(T_TR, border_tile(light_rows=(0, 1), light_cols=(6, 7), dark_rows=(6, 7), dark_cols=(0, 1)))

# --- small font tiles (single color index 2 == white in palette 0)
for code in range(0x20, 0x80):
    ch = chr(code)
    rows = FONT.get(ch, FONT[' '])
    t = FONT_BASE + (code - 0x20)
    for y in range(7):
        for x in range(5):
            if rows[y][x] == '#':
                set_px(t, x, y, 2)

# --- big glyphs (16x16 = 2x2 tiles), doubled 5x7 font with bevel shading
BIG_LETTERS = "STACKE RPGMOUVU"  # dedupe below, keeps intent readable
BIG_LETTERS = []
for ch in "STACKER" + "PRESSSTART" + "GAMEOVER" + "PAUSE":
    if ch not in BIG_LETTERS:
        BIG_LETTERS.append(ch)
big_lut = [0xFF] * 26
for idx, ch in enumerate(sorted(BIG_LETTERS)):
    big_lut[ord(ch) - 65] = idx
    rows = FONT[ch]
    base = BIG_BASE + 4 * idx
    ox, oy = 3, 1
    for fy in range(7):
        for fx in range(5):
            if rows[fy][fx] != '#':
                continue
            above = fy > 0 and rows[fy - 1][fx] == '#'
            below = fy < 6 and rows[fy + 1][fx] == '#'
            col = 3 if not above else (1 if not below else 2)  # top edge light, bottom edge dark
            for dy in range(2):
                for dx in range(2):
                    px, py = ox + fx * 2 + dx, oy + fy * 2 + dy
                    tx, ty = px // 8, py // 8
                    set_px(base + ty * 2 + tx, px % 8, py % 8, col)

# --- piece shapes: id -> rotation -> 4 cells (x,y) inside the piece box
SHAPES = [  # (box size, cells in rotation 0)
    (4, [(0, 1), (1, 1), (2, 1), (3, 1)]),          # PIPE (I)
    (3, [(1, 0), (2, 0), (1, 1), (2, 1)]),          # BOX (O) - rotation ignored
    (3, [(0, 0), (1, 0), (2, 0), (1, 1)]),          # TIP (T)
    (3, [(1, 0), (2, 0), (0, 1), (1, 1)]),          # SNAKE (S)
    (3, [(0, 0), (1, 0), (1, 1), (2, 1)]),          # ZIG (Z)
    (3, [(0, 0), (0, 1), (1, 1), (2, 1)]),          # HOOK (J)
    (3, [(2, 0), (0, 1), (1, 1), (2, 1)]),          # ELBOW (L)
]
shape_cells = []
for size, cells in SHAPES:
    rots = []
    cur = cells
    for r in range(4):
        rots.append(cur)
        cur = [(size - 1 - y, x) for (x, y) in cur]  # clockwise
        cur.sort()
    shape_cells.append(rots)

# ----------------------------------------------------------------------------- encode 4bpp
def encode_tile(nibs):
    # SNES 4bpp: bytes 0-15 = bitplanes 0/1 interleaved per row, bytes 16-31 = bitplanes 2/3
    out = bytearray(32)
    for y in range(8):
        p0 = p1 = p2 = p3 = 0
        for x in range(8):
            c = nibs[y * 8 + x]
            bit = 0x80 >> x
            if c & 1:
                p0 |= bit
            if c & 2:
                p1 |= bit
            if c & 4:
                p2 |= bit
            if c & 8:
                p3 |= bit
        out[y * 2] = p0
        out[y * 2 + 1] = p1
        out[16 + y * 2] = p2
        out[16 + y * 2 + 1] = p3
    return bytes(out)

TILEBYTES = b''.join(encode_tile(t) for t in tiles)

# ----------------------------------------------------------------------------- C output
def c_array(name, typ, data, per_line=16):
    lines = [f"const {typ} {name}[{len(data)}] = {{"]
    for i in range(0, len(data), per_line):
        lines.append("    " + ", ".join(f"0x{b:02X}" if typ == 'u8' else f"0x{b:04X}" for b in data[i:i + per_line]) + ",")
    lines.append("};")
    return "\n".join(lines)

pal_words = [rgb5(c) for p in PALETTES for c in p]
sc = ",\n".join("    {" + ", ".join("{" + ", ".join(str(v) for v in cell) + "}" for cell in rot) + "}" for rots in shape_cells for rot in [rots])  # placeholder, rebuilt below
# shapes as [7][4][8] (flat pairs)
shape_flat = []
for rots in shape_cells:
    for rot in rots:
        for cell in rot:
            shape_flat.extend(cell)

hdr = f"""/* Generated by tools/gen_tiles.py - do not edit by hand.
   STACKER original assets: {NTILES} tiles (4bpp), 8 BG palettes, big-glyph LUT, piece shapes. */
#include <snes.h>

{T_EMPTY} {T_FLOOR}
"""
body = "/* Generated by tools/gen_tiles.py - do not edit by hand. */\n#include <snes.h>\n\n"
body += c_array("stacker_tiles", "u8", TILEBYTES, 16) + "\n\n"
body += c_array("stacker_palette", "u16", pal_words, 16) + "\n\n"
body += c_array("big_lut", "u8", big_lut, 26) + "\n\n"
body += c_array("shape_cells_flat", "u8", shape_flat, 16) + "\n"
os.makedirs(os.path.join(HERE, '..', 'src'), exist_ok=True)
with open(OUT_C, 'w', newline='\n') as f:
    f.write(body)

# ----------------------------------------------------------------------------- preview PNGs
def png_write(path, w, h, pix):  # pix: list of rows of (r,g,b)
    raw = b''.join(b'\x00' + bytes(v for px in row for v in px) for row in pix)
    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0))
    data += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
    with open(path, 'wb') as f:
        f.write(data)

def tile_rgb(t, pal, x, y):
    c = tiles[t][y * 8 + x]
    return PALETTES[pal][c] if c else (0, 0, 0)

os.makedirs(PREV, exist_ok=True)
# tileset sheet: 16 tiles per row, each tile drawn with palette 0 (row of block tiles with 1..7 appended)
W, H = 16 * 8, 12 * 8 + 8
sheet = [[(20, 20, 20)] * W for _ in range(H)]
for t in range(NTILES):
    tx, ty = (t % 16) * 8, (t // 16) * 8
    for y in range(8):
        for x in range(8):
            sheet[ty + y][tx + x] = tile_rgb(t, 0, x, y)
for i in range(7):
    for y in range(8):
        for x in range(8):
            sheet[12 * 8 + y][i * 8 + x] = tile_rgb(T_BLOCK, i + 1, x, y)
            sheet[12 * 8 + y][56 + i * 8 + x] = tile_rgb(T_GHOST, i + 1, x, y)
png_write(os.path.join(PREV, 'tileset.png'), W, H, sheet)

# screen mock using the game's map semantics: entry = tile | pal<<10 | flipx<<14 | flipy<<15
def render_map(entries, path, scale=2):
    pix = [[(0, 0, 0)] * 256 for _ in range(224)]
    for my in range(28):
        for mx in range(32):
            e = entries[my * 32 + mx]
            t, pal = e & 0x3FF, (e >> 10) & 7
            for y in range(8):
                sy = y ^ 7 if e & 0x8000 else y
                for x in range(8):
                    sx = x ^ 7 if e & 0x4000 else x
                    c = tiles[t][sy * 8 + sx]
                    if c:
                        pix[my * 8 + y][mx * 8 + x] = PALETTES[pal][c] if pal else (PALETTES[0][c] if (my * 8 + y) else PALETTES[0][0])
                    else:
                        pix[my * 8 + y][mx * 8 + x] = PALETTES[0][0]
    big = [[pix[y // scale][x // scale] for x in range(256 * scale)] for y in range(224 * scale)]
    png_write(path, 256 * scale, 224 * scale, big)

def big_index(ch):
    return big_lut[ord(ch) - 65] if 'A' <= ch <= 'Z' else 0xFF

def mock(text_big_rows, small_rows, blocks):
    m = [0] * (32 * 32)
    for (s, y, pal) in text_big_rows:
        x = (32 - 2 * len(s)) // 2
        for ch in s:
            bi = big_index(ch)
            if bi != 0xFF:
                for r in range(2):
                    for c in range(2):
                        m[(y + r) * 32 + x + c] = (BIG_BASE + 4 * bi + r * 2 + c) | (pal << 10)
            x += 2
    for (s, x, y, pal) in small_rows:
        for ch in s:
            m[y * 32 + x] = (ord(ch) if 0x20 <= ord(ch) < 0x80 else 0x20) | (pal << 10)
            x += 1
    for (x, y, pal) in blocks:
        m[y * 32 + x] = T_BLOCK | (pal << 10)
    return m

title = mock([("STACKER", 4, 0)], [], [])
# colour each letter differently
x = 9
for i, ch in enumerate("STACKER"):
    bi = big_index(ch)
    for r in range(2):
        for c in range(2):
            title[(4 + r) * 32 + x + c] = (BIG_BASE + 4 * bi + r * 2 + c) | ((i + 1) << 10)
    x += 2
small = [("A FALLING BLOCK PUZZLE", 4, 8, 0), ("ARROWS MOVE   A ROTATE   B DROP", 1, 17, 0), ("STACKER", 1, 0, 0)]
blocks = [(i, 27, (i % 7) + 1) for i in range(32)] + [(i, 26, (i % 7) + 1) for i in range(0, 32, 2)]
# big PRESS START
x = (32 - 22) // 2
for ch in "PRESS START":
    bi = big_index(ch)
    if bi != 0xFF:
        for r in range(2):
            for c in range(2):
                title[(12 + r) * 32 + x + c] = (BIG_BASE + 4 * bi + r * 2 + c) | (0 << 10)
    x += 2
render_map(mock([], small, blocks) if False else title, os.path.join(PREV, 'mock_title.png'))
# fix: merge small text into title
for (s, sx, sy, pal) in small:
    for ch in s:
        title[sy * 32 + sx] = (ord(ch)) | (pal << 10)
        sx += 1
for (bx, by, pal) in blocks:
    title[by * 32 + bx] = T_BLOCK | (pal << 10)
render_map(title, os.path.join(PREV, 'mock_title.png'))

print("wrote", os.path.normpath(OUT_C), len(TILEBYTES), "bytes of tiles;", len(BIG_LETTERS), "big glyphs:", ''.join(BIG_LETTERS))
print("previews in", os.path.normpath(PREV))
