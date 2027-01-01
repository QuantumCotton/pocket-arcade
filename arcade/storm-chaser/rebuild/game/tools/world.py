"""World backdrop + scenery tiles + HUD parts.  Projection constants are mirrored in the game's JS (see LAY below).
   q(d) = d (true pinhole: screenY = horizon + d*roadH, screenX = W/2 + u*rhw1*d)."""
import math, random
from palette import *

# CHOSEN (rebuild/CHOSEN.md): portrait play area 192x276 - horizon 37% (102), tires 81% at rest (224 -> roadH 122),
# road half-width at the van's row 100 art px; wide 416x192 - the same fractions of the 192 px play height
# (horizon 71, tires 156 -> roadH 85), road half-width 70 (tied to the play height), extra width = prairie.
# ART-SPEC section 1: the same pixel scale per sim unit in both layouts (1 u = 100 px at the rest row); the wide art is
# authored at 480 px (the widest viewport the spec allows before letterboxing) and the view crops it centred to the canvas.
LAY = {'p': dict(W=240, H=276, horizon=102, roadH=122, rhw1=100, gapx=174),   # POLISH (D3/D6): authored 240 wide (the design is the centred 192; the extra 24 px a side is prairie) so a
                                                                                 # 360-wide phone fills edge to edge at an integer zoom; the key light's gap keeps its 54 px offset from centre (96+54 -> 120+54)
       'w': dict(W=480, H=192, horizon=71, roadH=85, rhw1=100, gapx=374)}

def sky_grad(L):
    """indigo deck: dark up top, lifting toward the storm base; ordered dither between steps so no banding shows"""
    h = L['horizon']
    img = new(1, h)
    for y in range(h):
        t = y / max(1, h - 1)
        c = mix(P['sky0'], P['sky2'], t ** 0.8)
        # quantize to 5 steps with a checkerboard carry (the pixel-art way to a smooth ramp)
        q = round(t ** 0.8 * 5) / 5
        frac = t ** 0.8 * 5 - math.floor(t ** 0.8 * 5)
        c = mix(P['sky0'], P['sky2'], (math.floor(t ** 0.8 * 5) + (1 if frac > 0.5 else 0)) / 5)
        img.putpixel((0, y), c)
    return img

def cloud_far(w=192, h=40, seed=3):
    """tileable far cloud deck: rounded billows (not peaks), dark tops, lighter undersides lit by the gap below."""
    rnd = random.Random(seed)
    img = new(w, h)
    def lobes(x):
        v = 0.0
        for k, a, ph in ((1, 7, 0.0), (2, 5, 1.1), (3, 4, 2.3), (5, 2, 0.4), (8, 1.2, 2.9)):
            v += a * (0.5 + 0.5 * math.sin(2 * math.pi * k * x / w + ph)) ** 1.6
        return v
    tops = []
    for x in range(w):
        tops.append(int(h * 0.55 - lobes(x) * 0.55))
    # round the profile with a small kernel
    sm = [sum(tops[(x + k) % w] for k in range(-3, 4)) / 7.0 for x in range(w)]
    for x in range(w):
        top = max(1, int(sm[x]))
        bot = int(h - 3 + 2 * math.sin(2 * math.pi * 2 * x / w + 1.0))
        for y in range(h):
            if top <= y <= bot:
                d = (y - top) / max(1, bot - top)
                if d > 0.86:
                    c = 'rimV' if (x + y) % 2 else 'cloudL'
                elif d > 0.7:
                    c = 'cloudL' if (x + y) % 2 else 'cloudM'
                elif d > 0.45:
                    c = 'cloudM'
                else:
                    c = 'cloudS'
                if y == top and (x % 3):
                    c = 'cloudM'
                img.putpixel((x, y), P[c])
    return img

def cloud_base(L, h=40):
    """the storm wall resting on the horizon: a heavy shelf with big rounded lobes, dark cores, VIOLET LIT UNDERSIDES
    (backlit by the gap) and the luminous mint band under it, brightest right of centre (the scene's key light)."""
    W, cx = L['W'], L['gapx']
    img = new(W, h)
    bottoms = []
    for x in range(W):
        g = math.exp(-((x - cx) / 70.0) ** 2) ** 0.8
        bottoms.append(26 + 5 * math.sin(x * 0.045 + 0.7) + 4 * math.sin(x * 0.11 + 2.1) + 3 * math.sin(x * 0.021) - 10 * g)
    sm = [sum(bottoms[(x + k) % W] for k in range(-6, 7)) / 13.0 for x in range(W)]
    for x in range(W):
        g = math.exp(-((x - cx) / 70.0) ** 2) ** 0.8
        base = max(7, sm[x])
        # the lobes' vertical extent: thick at the lobe centres, thin in the saddles
        lobe = 0.5 + 0.5 * math.sin(x * 0.11 + 2.1)
        for y in range(h):
            if y < base - 3:
                d = y / max(1, base)
                # body: mid indigo with dark cores and lighter billows
                n = math.sin(x * 0.07 + y * 0.21) * math.sin(x * 0.023 - y * 0.13 + 1.0)
                c = 'cloudM'
                if n > 0.45:
                    c = 'cloudL'
                elif n < -0.5:
                    c = 'cloudS'
                if d > 0.6 and n > 0.1:
                    c = 'cloudL' if (x + y) % 2 else 'cloudM'
                if y < 6:                                     # feather the top into the sky (no seam)
                    sky = mix(P['sky1'], P['sky2'], 0.55)
                    if y < 2 or (x + y) % 2 == 0:
                        img.putpixel((x, y), sky); continue
                img.putpixel((x, y), P[c])
            elif y < base:
                # the lit underside: violet rim on the lobe edges, brightest toward the gap
                lit = 0.35 + 0.65 * g
                if y == int(base) - 1:
                    img.putpixel((x, y), P['rimV2'] if lit > 0.55 and (x % 3) else P['rimV'])
                else:
                    img.putpixel((x, y), P['rimV'] if (x + y) % 2 else P['cloudL'])
        # the glow under the wall: a luminous BAND along the whole horizon, brightest at the gap; 6 steps, a 2x2 Bayer carry
        BAYER = ((0, 2), (3, 1))
        for y in range(int(base), h):
            t = (y - base) / max(1, h - 1 - base)
            a = min(1.0, (0.42 + 0.58 * g) * (0.15 + 0.85 * t * t) * (0.9 + 0.5 * g))
            if y == h - 1:
                a = max(a, 0.55)
            lv = a * 6.0
            lo = int(math.floor(lv)); frac = lv - lo
            thresh = (BAYER[y % 2][x % 2] + 0.5) / 4.0
            lo = lo + (1 if frac > thresh else 0)
            lo = max(0, min(6, lo))
            c0, c1, c2, c3 = P['sky2'], P['mint0'], P['mint1'], P['mint3']
            if lo <= 2: col_ = mix(c0, c1, lo / 2.0)
            elif lo <= 4: col_ = mix(c1, c2, (lo - 2) / 2.0)
            else: col_ = mix(c2, c3, (lo - 4) / 2.0)
            img.putpixel((x, y), col_)
        # the gap light licks the underside of the lobes above it: 1-2 mint-tinted rows
        if g > 0.45 and int(base) - 2 >= 0:
            for yy in (int(base) - 1, int(base) - 2):
                if (x + yy) % 2 == 0 or yy == int(base) - 1:
                    k = 0.5 if yy == int(base) - 1 else 0.3
                    cur = img.getpixel((x, yy))
                    img.putpixel((x, yy), mix(cur, P['mint1'], k * g))
    return img

def field_base(L):
    """straw fields with perspective: olive at the horizon, warm straw near the camera; noise that scales with depth
    (1 px far, 2 px mid, 3 px near) so the ground reads as moving texture."""
    W, H, rh = L['W'], L['H'] - L['horizon'], L['roadH']
    img = new(W, H)
    rnd = random.Random(11)
    for y in range(H):
        d = y / rh
        t = min(1.0, d / 1.1)
        if t < 0.22:
            c = mix(P['olive'], P['straw3'], t / 0.22)
        elif t < 0.55:
            c = mix(P['straw3'], P['straw2'], (t - 0.22) / 0.33)
        else:
            c = mix(P['straw2'], P['straw1'], (t - 0.55) / 0.45)
        for x in range(W):
            px = c
            r = rnd.random()
            if r < 0.05 + 0.1 * d:
                px = mix(c, P['furrow2'], 0.55)
            elif r < 0.12 + 0.2 * d:
                px = mix(c, P['straw0'], 0.75)
            img.putpixel((x, y), px)
    # clumps: 2x2 (mid) and 3x2 (near) patches of slightly darker straw, like wheat rows
    for (sz, dmin, count) in ((2, 0.45, 220), (3, 0.95, 120)):
        for _ in range(count):
            x = rnd.randrange(W); y = int(rnd.uniform(dmin, 1.5) * rh)
            if y >= H:
                continue
            for dy in range(sz):
                for dx in range(sz + 1):
                    if 0 <= x + dx < W and 0 <= y + dy < H:
                        cur = img.getpixel((x + dx, y + dy))
                        img.putpixel((x + dx, y + dy), mix(cur, P['straw0'] if (x + y) % 2 else P['furrow2'], 0.5))
    for x in range(W):
        img.putpixel((x, 0), mix(P['olive'], P['mint1'], 0.35))
    return img

def road_base(L):
    """wet asphalt trapezoid: calm and dark, two worn lane bands, longitudinal wet streaks, elongated puddle sheen
    (perspective-aligned), edge lines and a muddy shoulder."""
    W, H, rh, rhw = L['W'], L['H'] - L['horizon'], L['roadH'], L['rhw1']
    img = new(W, H)
    rnd = random.Random(5)
    cx = W / 2.0
    patches = [(rnd.uniform(-0.8, 0.8), rnd.uniform(0.35, 1.4), rnd.uniform(0.05, 0.12)) for _ in range(14)]
    for y in range(H):
        d = (y + 1) / rh
        hw = rhw * d
        for x in range(W):
            u = (x + 0.5 - cx) / hw if hw > 0.5 else 0
            au = abs(u)
            if au > 1.0:
                continue
            c = P['rd1']
            if abs(au - 0.5) < 0.2:
                c = P['rd2']
            if au < 0.05:
                c = P['rd0']
            s = math.sin(u * 41.0 + math.sin(u * 7.0) * 2.0)
            if s > 0.86:
                c = P['rd2'] if c != P['rd2'] else P['rd3']
            elif s < -0.9:
                c = P['rd0']
            for (pu, pd, pr) in patches:
                if abs(u - pu) < pr and abs(d - pd) < pr * 3.0:
                    c = P['puddle'] if (x + y) % 2 == 0 else P['rd3']
            if 0.955 <= au <= 0.985:
                c = P['edge'] if (x + y) % 4 else P['edgeD']
            elif au > 0.985:
                c = P['shoulder'] if (x + y) % 2 else P['rd0']
            img.putpixel((x, y), c)
    return img

def barn():
    W, H = 60, 42
    img = new(W, H)
    # gambrel roof silhouette
    for y in range(0, 17):
        half = int(2 + (y / 16.0) ** 0.8 * 28)
        for x in range(30 - half, 30 + half):
            img.putpixel((x, y), P['roof1' if x > 30 else 'roof0'])
        img.putpixel((30 - half, y), P['ink']); img.putpixel((30 + half - 1, y), P['ink'])
    hline(img, 1, 58, 16, 'ink')
    rect(img, 1, 17, 58, 40, 'barn1')
    for y in range(17, 41):
        vline(img, 1, y, y, 'barn0'); vline(img, 2, y, y, 'barn0'); vline(img, 3, y, y, 'barn0'); vline(img, 57, y, y, 'barn2'); vline(img, 58, y, y, 'barn2')
    # board lines
    for y in range(20, 41, 3):
        for x in range(4, 56, 2):
            img.putpixel((x, y), P['barn0'])
    # big door with the white X trim
    rect(img, 21, 24, 38, 40, 'trim')
    rect(img, 22, 25, 37, 40, 'barn0')
    for i in range(14):
        x = 22 + i
        img.putpixel((x, min(40, 25 + i)), P['trim']); img.putpixel((x, max(25, 38 - i)), P['trim'])
    vline(img, 21, 24, 40, 'trim'); vline(img, 38, 24, 40, 'trim'); hline(img, 21, 38, 24, 'trim')
    # hayloft window + the rim light on the right wall
    rect(img, 26, 17, 33, 21, 'ink'); rect(img, 27, 18, 32, 20, 'win'); hline(img, 27, 32, 18, 'winR')
    vline(img, 58, 16, 40, 'barn2')
    hline(img, 0, 59, 41, 'ink')
    return img

def silo():
    W, H = 20, 46
    img = new(W, H)
    for y in range(6, H - 1):
        for x in range(3, 17):
            c = 'silo1'
            if x < 6:
                c = 'silo0'
            elif x > 13:
                c = 'silo2'
            if (y % 6) == 0 and 6 <= x <= 13:
                c = 'silo0'
            img.putpixel((x, y), P[c])
        img.putpixel((2, y), P['ink']); img.putpixel((17, y), P['ink'])
    ellipse_fill(img, 10, 7, 8, 6, 'silo1')
    for x in range(3, 17):
        for y in range(1, 7):
            if img.getpixel((x, y))[3] and x > 12:
                img.putpixel((x, y), P['silo2'])
            elif img.getpixel((x, y))[3] and x < 6:
                img.putpixel((x, y), P['silo0'])
    for x in range(2, 18):
        for y in range(0, 8):
            if img.getpixel((x, y))[3] == 0 and img.getpixel((min(x + 1, 17), y))[3] and img.getpixel((max(x - 1, 0), y))[3]:
                img.putpixel((x, y), P['ink'])
    hline(img, 2, 17, H - 1, 'ink')
    return img

def pole():
    W, H = 10, 120
    img = new(W, H)
    for y in range(0, H):
        vline(img, 4, y, y, 'wood1'); vline(img, 5, y, y, 'wood2'); vline(img, 3, y, y, 'wood0')
    hline(img, 0, 9, 9, 'wood0'); hline(img, 0, 9, 10, 'wood1'); hline(img, 0, 9, 11, 'wood1'); hline(img, 0, 9, 12, 'wood0')
    for x in (1, 8):
        img.putpixel((x, 7), P['st0']); img.putpixel((x, 8), P['st3'])
    img.putpixel((4, 0), P['ink']); img.putpixel((5, 0), P['ink'])
    return img

def radar_face(r=22):
    W = 2 * r
    img = new(W, W)
    c = r
    for y in range(W):
        for x in range(W):
            d = math.hypot(x + 0.5 - c, y + 0.5 - c)
            if d <= r - 1:
                colr = 'rad0'
                if d > r - 2.5:
                    colr = 'rad2'
                elif abs(d - (r - 1) * 0.66) < 0.5 or abs(d - (r - 1) * 0.33) < 0.5:
                    colr = 'rad1'
                elif abs(x + 0.5 - c) < 0.5 or abs(y + 0.5 - c) < 0.5:
                    colr = 'rad1'
                img.putpixel((x, y), P[colr])
    return img

def sweep(length=20):
    img = new(length, 2)
    for x in range(length):
        a = int(255 * (1 - x / length) ** 1.4)
        for y in range(2):
            img.putpixel((x, y), P['rad4'][:3] + (a,))
    return img

# ---------------------------------------------------------------- 4x6 pixel font (proportional widths)
FONT = {
    '0': ('.##.', '#..#', '#..#', '#..#', '#..#', '.##.'),
    '1': ('..#.', '.##.', '..#.', '..#.', '..#.', '.###'),
    '2': ('.###', '#...', '...#', '..#.', '.#..', '####'),
    '3': ('###.', '...#', '.##.', '...#', '...#', '###.'),
    '4': ('#..#', '#..#', '#..#', '####', '...#', '...#'),
    '5': ('####', '#...', '###.', '...#', '...#', '###.'),
    '6': ('.##.', '#...', '#...', '###.', '#..#', '.##.'),
    '7': ('####', '...#', '..#.', '.#..', '.#..', '.#..'),
    '8': ('.##.', '#..#', '.##.', '#..#', '#..#', '.##.'),
    '9': ('.##.', '#..#', '.##.', '...#', '...#', '.##.'),
    'A': ('.##.', '#..#', '#..#', '####', '#..#', '#..#'),
    'B': ('###.', '#..#', '###.', '#..#', '#..#', '###.'),
    'C': ('.###', '#...', '#...', '#...', '#...', '.###'),
    'D': ('###.', '#..#', '#..#', '#..#', '#..#', '###.'),
    'E': ('####', '#...', '###.', '#...', '#...', '####'),
    'F': ('####', '#...', '###.', '#...', '#...', '#...'),
    'G': ('.###', '#...', '#...', '#.##', '#..#', '.##.'),
    'H': ('#..#', '#..#', '#..#', '####', '#..#', '#..#'),
    'I': ('###.', '.#..', '.#..', '.#..', '.#..', '###.'),
    'J': ('..##', '...#', '...#', '...#', '#..#', '.##.'),
    'K': ('#..#', '#.#.', '##..', '##..', '#.#.', '#..#'),
    'L': ('#...', '#...', '#...', '#...', '#...', '####'),
    'M': ('#...#', '##.##', '#.#.#', '#...#', '#...#', '#...#'),
    'N': ('#..#', '##.#', '##.#', '#.##', '#.##', '#..#'),
    'O': ('.##.', '#..#', '#..#', '#..#', '#..#', '.##.'),
    'P': ('###.', '#..#', '###.', '#...', '#...', '#...'),
    'Q': ('.##.', '#..#', '#..#', '#..#', '.##.', '..#.'),
    'R': ('###.', '#..#', '###.', '#.#.', '#..#', '#..#'),
    'S': ('.###', '#...', '.##.', '...#', '...#', '###.'),
    'T': ('#####', '..#..', '..#..', '..#..', '..#..', '..#..'),
    'U': ('#..#', '#..#', '#..#', '#..#', '#..#', '.##.'),
    'V': ('#..#', '#..#', '#..#', '.##.', '.##.', '..#.'),
    'W': ('#...#', '#...#', '#...#', '#.#.#', '##.##', '#...#'),
    'X': ('#..#', '#..#', '.##.', '.##.', '#..#', '#..#'),
    'Y': ('#..#', '#..#', '.##.', '..#.', '..#.', '..#.'),
    'Z': ('####', '...#', '..#.', '.#..', '#...', '####'),
    ':': ('.', '#', '.', '.', '#', '.'),
    '+': ('....', '.#..', '###.', '.#..', '....', '....'),
    '-': ('....', '....', '###.', '....', '....', '....'),
    '.': ('.', '.', '.', '.', '.', '#'),
    '!': ('#', '#', '#', '.', '#', '#'),
    '/': ('...#', '..#.', '..#.', '.#..', '.#..', '#...'),
    "'": ('#', '#', '.', '.', '.', '.'),
    ' ': ('..', '..', '..', '..', '..', '..'),
    '>': ('#...', '.#..', '..#.', '.#..', '#...', '....'),
    '<': ('...#', '..#.', '.#..', '..#.', '...#', '....'),
}

def font_glyph(ch):
    rows = FONT[ch]
    return from_rows(rows, {'#': 'white', '.': None})
