"""The hero model sheet: the vermilion instrument van from behind at 64x72 source px (the view scales it 0.75 -> 48x52
at the rest row, nearest-neighbour, so the roof gear stays crisp on a phone).  Rear view, backlit storm: the mint gap
sits behind the horizon right of centre -> rim light on the RIGHT/top edges, soft contact shadow drawn separately.
Features (Master Brief): vermilion body, cream roof, asymmetrical ladder (left rear door), white dish, amber beacon,
dark tires, two red tail lights.  Three drawings: straight / left-steer / right-steer (graded body roll + a side sliver)."""
from palette import *

VW, VH = 64, 72

def _grid(w, h):
    return [['.'] * w for _ in range(h)]

def _put(g, x, y, ch):
    if 0 <= x < len(g[0]) and 0 <= y < len(g):
        g[y][x] = ch

def _hr(g, x0, x1, y, ch):
    for x in range(x0, x1 + 1):
        _put(g, x, y, ch)

def _vr(g, x, y0, y1, ch):
    for y in range(y0, y1 + 1):
        _put(g, x, y, ch)

def van_straight():
    g = _grid(VW, VH)
    # ---------------- roof gear (rows 0-10) ----------------
    _put(g, 12, 0, 'L'); _vr(g, 12, 1, 10, 's')                      # whip antenna, red tip
    # dish seen from behind (we see its convex back), tilted: left flank shaded, right edge lit
    _hr(g, 40, 47, 0, 'w')
    _put(g, 39, 1, 'k'); _hr(g, 40, 42, 1, 'S'); _hr(g, 43, 46, 1, 's'); _put(g, 47, 1, 'w'); _put(g, 48, 1, 'W'); _put(g, 49, 1, 'k')
    _put(g, 38, 2, 'k'); _put(g, 39, 2, 'S'); _hr(g, 40, 41, 2, 'S'); _hr(g, 42, 45, 2, 's'); _hr(g, 46, 47, 2, 'w'); _put(g, 48, 2, 'W'); _put(g, 49, 2, 's'); _put(g, 50, 2, 'k')
    _put(g, 38, 3, 'k'); _put(g, 39, 3, 'S'); _hr(g, 40, 41, 3, 'S'); _hr(g, 42, 44, 3, 's'); _hr(g, 45, 47, 3, 'w'); _put(g, 48, 3, 'W'); _put(g, 49, 3, 'k')
    _put(g, 39, 4, 'k'); _put(g, 40, 4, 'S'); _hr(g, 41, 42, 4, 'S'); _hr(g, 43, 45, 4, 's'); _hr(g, 46, 47, 4, 'w'); _put(g, 48, 4, 'k')
    _put(g, 40, 5, 'k'); _hr(g, 41, 42, 5, 'S'); _hr(g, 43, 45, 5, 's'); _put(g, 46, 5, 'w'); _put(g, 47, 5, 'k')
    _hr(g, 42, 46, 6, 'k')                                            # bottom rim
    _hr(g, 44, 45, 7, 't'); _hr(g, 44, 45, 8, 'S'); _hr(g, 43, 46, 9, 'u')   # mast + foot
    # amber beacon (left of centre) with a lit dome
    _hr(g, 23, 25, 3, 'o')
    _hr(g, 22, 26, 4, 'o'); _put(g, 24, 4, 'a'); _put(g, 25, 4, 'a')
    _put(g, 21, 5, 'k'); _hr(g, 22, 23, 5, 'a'); _hr(g, 24, 26, 5, 'A'); _put(g, 27, 5, 'k')
    _put(g, 21, 6, 'k'); _hr(g, 22, 23, 6, 'a'); _hr(g, 24, 26, 6, 'A'); _put(g, 27, 6, 'k')
    _put(g, 21, 7, 'k'); _put(g, 22, 7, 'a'); _hr(g, 23, 26, 7, 'A'); _put(g, 27, 7, 'k')
    _hr(g, 20, 28, 8, 'S'); _hr(g, 20, 28, 9, 't')                   # beacon base
    # a small equipment box on the roof (right of the beacon)
    _hr(g, 31, 36, 8, 'k'); _hr(g, 32, 35, 9, 's'); _put(g, 33, 9, 'W'); _hr(g, 31, 36, 10, 't')
    # ---------------- cream roof with a rack (rows 11-21) ----------------
    _hr(g, 15, 48, 11, 'c')
    _hr(g, 9, 55, 12, 'c'); _put(g, 56, 12, 'w'); _put(g, 8, 12, 'C')
    for y in range(13, 21):
        _put(g, 4, y, 'k'); _put(g, 5, y, 'C'); _put(g, 6, y, 'C'); _hr(g, 7, 54, y, 'c'); _put(g, 55, y, 'w'); _put(g, 56, y, 'w'); _put(g, 57, y, 'k'); _put(g, 58, y, 'k')
        _put(g, 9, y, 'S'); _put(g, 53, y, 'S')
    _hr(g, 10, 52, 15, 'S'); _hr(g, 10, 52, 16, 't')                 # rack crossbars
    _hr(g, 10, 52, 18, 'S')
    _hr(g, 4, 59, 21, 'k')                                            # rain gutter
    # ---------------- rear doors (rows 22-45) ----------------
    _put(g, 4, 22, 'k'); _hr(g, 5, 58, 22, 'r'); _put(g, 59, 22, 'k')
    for y in range(23, 46):
        _put(g, 4, y, 'k'); _put(g, 5, y, 'd'); _hr(g, 6, 57, y, 'R'); _put(g, 58, y, 'r'); _put(g, 59, y, 'k')
    _hr(g, 6, 57, 42, 'd'); _hr(g, 6, 57, 43, 'd'); _hr(g, 6, 57, 44, 'd'); _hr(g, 6, 57, 45, 'd')
    # rear window: tall back glass, dark, mint reflections toward the gap
    _hr(g, 11, 52, 23, 'k')
    for y in range(24, 32):
        _put(g, 11, y, 'k'); _hr(g, 12, 51, y, 'n'); _put(g, 52, y, 'k')
    _hr(g, 40, 45, 25, 'N'); _hr(g, 41, 46, 26, 'N'); _hr(g, 42, 45, 27, 'N'); _hr(g, 43, 44, 28, 'N')
    _hr(g, 16, 18, 27, 'N'); _put(g, 17, 28, 'N')
    _hr(g, 12, 51, 32, 'k')
    _hr(g, 13, 50, 32, 'w'); _hr(g, 14, 49, 32, 'n')                 # sill glint
    # cream livery band across both doors
    _hr(g, 6, 57, 34, 'c'); _hr(g, 6, 57, 35, 'c'); _hr(g, 6, 57, 36, 'C')
    # door split + hinges + handles
    _vr(g, 32, 22, 45, 'k'); _vr(g, 33, 22, 45, 'd')
    for y in (26, 36, 44):
        _hr(g, 6, 8, y, 't'); _hr(g, 55, 57, y, 't')
    _hr(g, 27, 30, 37, 't'); _hr(g, 35, 38, 37, 't')                 # door handles
    # the asymmetrical ladder on the LEFT rear door, over the window
    for y in range(22, 46):
        _put(g, 17, y, 's'); _put(g, 24, y, 's'); _put(g, 25, y, 't')
    for y in (26, 30, 34, 38, 42, 45):
        _hr(g, 18, 23, y, 's')
    _put(g, 17, 21, 'S'); _put(g, 24, 21, 'S')                        # hooks over the gutter
    # tail-light clusters: red with a hot core, an amber indicator segment on the inner side
    for y in range(38, 46):
        _put(g, 7, y, 'k'); _put(g, 8, y, 'L'); _put(g, 9, y, 'l'); _put(g, 10, y, 'L'); _put(g, 11, y, 'A' if y < 42 else 'L'); _put(g, 12, y, 'k')
        _put(g, 51, y, 'k'); _put(g, 52, y, 'A' if y < 42 else 'L'); _put(g, 53, y, 'L'); _put(g, 54, y, 'l'); _put(g, 55, y, 'L'); _put(g, 56, y, 'k')
    # ---------------- bumper, plate, lower body (rows 46-52) ----------------
    _hr(g, 3, 60, 46, 'm'); _hr(g, 3, 60, 47, 'm'); _hr(g, 3, 60, 48, 'M')
    _hr(g, 28, 35, 47, 'c'); _put(g, 29, 47, 'C'); _put(g, 31, 47, 'C'); _put(g, 33, 47, 'C')
    _hr(g, 5, 58, 49, 'D'); _hr(g, 5, 58, 50, 'D'); _hr(g, 5, 58, 51, 'D')
    _hr(g, 5, 58, 52, 'D'); _hr(g, 8, 21, 52, 'd'); _hr(g, 42, 55, 52, 'd')   # fender arches over the tires
    _put(g, 21, 51, 'r'); _put(g, 55, 51, 'r'); _put(g, 8, 51, 'k'); _put(g, 42, 51, 'k')
    _hr(g, 22, 41, 53, 'x'); _hr(g, 22, 41, 54, 'x')                 # underbody shadow between the tires
    for x0 in (9, 50):
        for y in range(51, 55):
            _hr(g, x0, x0 + 4, y, 'k')                               # mud flaps
    # ---------------- tires (rows 54-71): tread face, rim light on the right, contact at row 71 ----------------
    for (l, r) in ((8, 21), (42, 55)):
        _hr(g, l + 1, r - 1, 54, 'k')
        for y in range(55, 71):
            _put(g, l, y, 'k'); _hr(g, l + 1, r - 2, y, 'T'); _put(g, r - 1, y, 'g'); _put(g, r, y, 'k')
            if y % 2 == 1:
                _put(g, l + 1, y, 'g')
            if y % 4 == 0:
                _put(g, l + 4, y, 'g'); _put(g, r - 5, y, 'g')       # tread grooves
        _hr(g, l, r, 71, 'k')
    # ---------------- mirrors on their arms ----------------
    _hr(g, 0, 3, 24, 'k'); _hr(g, 0, 3, 25, 'k'); _put(g, 1, 25, 's'); _put(g, 2, 25, 's'); _hr(g, 4, 4, 25, 't')
    _hr(g, 60, 63, 24, 'k'); _hr(g, 60, 63, 25, 'k'); _put(g, 61, 25, 's'); _put(g, 62, 25, 's'); _put(g, 59, 25, 't')
    _put(g, 1, 26, 'k'); _put(g, 2, 26, 'k'); _put(g, 61, 26, 'k'); _put(g, 62, 26, 'k')
    return g

def _steer(g, direction):
    """Turnaround from the master drawing.  direction -1 = steering LEFT: the body rolls right in a graded lean
    (roof gear +6, roof +5, doors +2, bumper planted) and the dark LEFT flank shows; +1 = steering RIGHT (lit right side).
    POLISH: the lean is 2-3 px deeper at every tier (was roof +3 / doors +2), the exposed flank and the roof shoulder are
    filled as graded side panels, and the widened far tyre shows a rubber tread face - so the pose reads at the 48 px view size."""
    out = [row[:] for row in g]
    dx = -direction
    for y in range(0, 46):
        k = 6 if y < 11 else (5 if y < 22 else 2)     # roof gear leans 6, the roof 5, the doors 2; the bumper stays planted
        for x in range(VW):
            sx = x - dx * k
            out[y][x] = g[y][sx] if 0 <= sx < VW else '.'
    if dx > 0:
        # steering LEFT: the dark left flank shows.  The body keeps its footprint (outline where it was), the roof's
        # shaded shoulder fills the gap out to the body edge, and the clipped right-mirror fragments are cleared
        for y in range(22, 46):
            out[y][4] = 'k'; out[y][5] = 'D' if y > 30 else 'd'
        for y in range(13, 21):
            out[y][4] = 'k'; out[y][5] = 'C'; out[y][6] = 'C'; out[y][7] = 'C'; out[y][8] = 'C'; out[y][9] = 'c'
        out[12][4] = 'k'
        for x in range(5, 9):
            out[12][x] = 'C'
        out[12][9] = 'c'
        for x in range(4, 9):
            out[21][x] = 'k'
        for y in (24, 25):
            out[y][62] = '.'; out[y][63] = '.'
    else:
        # steering RIGHT: the lit right flank shows, the roof's lit shoulder fills the gap, the roof outline moves to the body edge
        for y in range(22, 46):
            out[y][59] = 'k'; out[y][58] = 'r' if y < 30 else 'd'
        for y in range(13, 21):
            out[y][53] = 'c'; out[y][54] = 'w'; out[y][55] = 'w'; out[y][56] = 'w'; out[y][57] = 'k'
        for x in range(54, 57):
            out[12][x] = 'w'
        out[12][57] = 'k'
        for x in range(54, 60):
            out[21][x] = 'k'
        for y in (24, 25):
            out[y][0] = '.'
    # the tires pivot a little about their contact patch: their top rows shift 1 px toward the turn
    for (l, r) in ((8, 21), (42, 55)):
        for y in range(54, 63):
            row = out[y][:]
            for x in range(l, r + 1):
                out[y][x] = row[x + direction] if l <= x + direction <= r else ('k' if x in (l, r) else row[x])
    # ART-SPEC: the tyre on the turning side (the side that recedes) NARROWS; the far tyre WIDENS, showing its lit tread face
    # (POLISH: the widened face is rubber with its lit rim, not the balloon blue the first pass used)
    if direction < 0:
        for y in range(54, 72):
            for x in (8, 9, 10):
                out[y][x] = '.'
            out[y][11] = 'k'
            for x in (55, 56):
                out[y][x] = 'T' if y % 4 else 'g'
            out[y][57] = 'g'; out[y][58] = 'k'
    else:
        for y in range(54, 72):
            for x in (53, 54, 55):
                out[y][x] = '.'
            out[y][52] = 'k'
            for x in (6, 7):
                out[y][x] = 'T' if y % 4 else 'g'
            out[y][5] = 'g'; out[y][4] = 'k'
    return out

def grid_to_image(g):
    img = new(len(g[0]), len(g))
    for y, row in enumerate(g):
        for x, ch in enumerate(row):
            if ch != '.' and ch in CH:
                img.putpixel((x, y), P[CH[ch]])
    return img

def van_images():
    g = van_straight()
    return grid_to_image(g), grid_to_image(_steer(g, -1)), grid_to_image(_steer(g, 1))
