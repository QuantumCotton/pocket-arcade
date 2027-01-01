"""STORM CHASER rebuild - the ONE palette (art director's sheet).  Every asset samples from here.
Light direction: the storm is BACKLIT - a luminous mint gap sits behind the horizon right of centre,
so every hero gets a rim on its RIGHT/top edge and sits in a soft contact shadow directly beneath (overcast, no hard cast).
Warm (vermilion / amber / gold) belongs to the player and to interactive UI. Cool (indigo / teal / mint) belongs to the sky, the funnel and the road.
"""
from PIL import Image

def hx(s):
    s = s.lstrip('#')
    return (int(s[0:2], 16), int(s[2:4], 16), int(s[4:6], 16), 255)

P = {  # name -> rgba
    # ink + storm sky
    'ink':      hx('1A1626'),
    'sky0':     hx('161828'), 'sky1': hx('1F283E'), 'sky2': hx('26324A'), 'sky3': hx('34384F'),   # ART-SPEC section 3
    'cloudS':   hx('1A1F33'), 'cloudM': hx('2B3350'), 'cloudL': hx('3D4F6A'),   # ART-SPEC: cloudDark / cloud / the row under the lit line
    'rimV':     hx('6B7F98'), 'rimV2':   hx('8FA3B8'), 'rimV3': hx('B9C8D6'),   # the lit underside (cloudLit)
    'mint0':     hx('8FD0B4'), 'mint1':     hx('91D5BD'), 'mint2':     hx('A6E3CA'), 'mint3':     hx('B9ECD6'),
    # funnel
    'fn0':      hx('2C4048'), 'fn1': hx('35505F'), 'fn2': hx('46687A'), 'fn3': hx('5F8794'), 'fn4': hx('7FA3AD'), 'fn5': hx('B9ECD6'),   # grey-teal funnel ramp (ART-SPEC)
    'fnE':      hx('10161C'),                                                                                   # funnel edge (the dark side)
    'dust0':    hx('4A3C36'), 'dust1': hx('6E5A4C'), 'dust2': hx('9C8468'), 'dust3': hx('C6AE8A'),
    # fields
    'olive':    hx('7C8F45'), 'straw3': hx('9CB86A'), 'straw2': hx('B99A48'), 'straw1': hx('CFAE52'), 'straw0': hx('DDBE62'),
    'furrow':   hx('8E7A36'), 'furrow2': hx('A68E3E'),
    # road (wet, calm, dark)
    'rd0':      hx('1C202A'), 'rd1': hx('222733'), 'rd2': hx('2A2F3C'), 'rd3': hx('343A48'), 'puddle': hx('3A4454'),
    'edge':     hx('D5DBE2'), 'edgeD': hx('9FB2C8'), 'dash': hx('E9C34D'), 'dashD': hx('B8952E'), 'shoulder': hx('5E5230'),
    # van (vermilion)
    'vR':       hx('D23A2A'), 'vr': hx('F0583F'), 'vd': hx('8E2420'), 'vD': hx('6B1A18'),
    'cr':       hx('F4EEDC'), 'cc': hx('E8E2D0'), 'cC': hx('CFC7B2'), 'cb': hx('A89F8A'),
    'st0':      hx('D6DCE6'), 'st1': hx('B8BFCB'), 'st2': hx('8A93A5'), 'st3': hx('5C6478'), 'st4': hx('3E4454'),
    'amber':    hx('FFB14E'), 'amberD': hx('FF7A1A'), 'amberL': hx('FFD98A'),
    'tire':     hx('16161E'), 'tireL': hx('2E2E3A'), 'hub': hx('5C6478'),
    'tail':     hx('FF6E4A'), 'tailC': hx('FFE4DC'), 'tailG': hx('C04040'),
    'win':      hx('1E2240'), 'winR': hx('3F8C7A'),
    'bmp':      hx('7A8294'), 'bmpD': hx('4A5060'),
    # probe (orange tripod + cyan arcs)
    'pb0':      hx('B86A1E'), 'pb1': hx('E08A2E'), 'pb2': hx('FFB25A'),
    'cy0':      hx('1FA89C'), 'cy1': hx('35E0D0'), 'cy2': hx('9FFFF2'),
    # hail + pickup
    'hail0':    hx('7FA8D0'), 'hail1': hx('B8D4F0'), 'hail2': hx('EAF4FF'),
    'sun0':     hx('B3541E'), 'sun1': hx('FFA62B'), 'sun2': hx('FFD23F'), 'sun3': hx('FFF3B0'),
    'bal0':     hx('1F5F7A'), 'bal1': hx('38B6E0'), 'bal2': hx('D8F4FF'), 'sonde': hx('7E6B4F'),
    # hud + deck
    'hrt':      hx('E84855'), 'hrtD': hx('A32A38'), 'hrtL': hx('FFA0A8'),    'hrtOff': hx('3A2A3A'), 'hrtOff2': hx('2A1E2E'),
    'hrtE':    hx('B84A56'), 'hrtE2':  hx('241620'), 'hrtE3': hx('E08890'),          # POLISH: the empty heart's rim / hollow / shine
    'wood3':    hx('3A2A1E'),
    'txt':      hx('F4F6F8'), 'txtD': hx('0F0D18'), 'tim': hx('BFE8FF'), 'timHot': hx('FF6A5A'),
    'rad0':     hx('0D1F14'), 'rad1': hx('1B3A26'), 'rad2': hx('2E8B57'), 'rad3': hx('38DF6D'), 'rad4': hx('7CFFB0'),
    'deck0':    hx('1A1D3A'), 'deck1': hx('262A4E'), 'deck2': hx('3A3D6E'), 'deck3': hx('4A4E86'), 'deck4': hx('6E6A9E'), 'deck5': hx('8C86C4'),
    'white':    hx('FFFFFF'), 'black':   hx('000000'),
    'barn0':    hx('6B241C'), 'barn1': hx('A53C2C'), 'barn2': hx('C7553F'), 'trim': hx('F0E8D8'), 'roof0': hx('3A3448'), 'roof1': hx('4E4858'),
    'silo0':    hx('6B7480'), 'silo1': hx('A7B0B6'), 'silo2': hx('D6DCE6'),
    'wood0':    hx('4A3626'), 'wood1': hx('7B5A3C'), 'wood2': hx('A07850'),
    'wire':     hx('2A2A3A'),
}

# pixel-map character table used by the sprite strings
CH = {
    '.': None, 'k': 'ink',
    # van
    'R': 'vR', 'r': 'vr', 'd': 'vd', 'D': 'vD',
    'c': 'cc', 'C': 'cC', 'b': 'cb', 'w': 'cr',
    's': 'st1', 'S': 'st2', 't': 'st3', 'u': 'st4', 'W': 'st0',
    'a': 'amber', 'A': 'amberD', 'o': 'amberL',
    'T': 'tire', 'g': 'tireL', 'h': 'hub',
    'L': 'tail', 'l': 'tailC',
    'n': 'win', 'N': 'winR',
    'm': 'bmp', 'M': 'bmpD',
    'x': 'vD',
    # probe
    'p': 'pb1', 'P': 'pb0', 'q': 'pb2',
    'y': 'cy1', 'Y': 'cy0', 'z': 'cy2',
    # hail / pickup
    'i': 'hail1', 'I': 'hail2', 'j': 'hail0',
    'e': 'sun1', 'E': 'sun2', 'f': 'sun0', 'F': 'sun3',
    'v': 'bal1', 'V': 'bal0', 'U': 'bal2', 'K': 'sonde',
    # hud
    'H': 'hrt', '3': 'hrtL', '6': 'hrtD', '7': 'deck5', '8': 'deck0', '9': 'ink',
    # world
    'B': 'barn1', 'b2': 'barn0', 'b3': 'barn2', 'X': 'trim', 'O': 'roof0', 'o2': 'roof1',
    'Z': 'silo1', 'z2': 'silo0', 'z3': 'silo2',
    'G': 'wood1', 'g2': 'wood0', 'g3': 'wood2',
    '#': 'white', '_': 'black',
    '1': 'straw1', '2': 'straw2', '4': 'olive', '5': 'furrow', '0': 'dashD',
}

def col(ch):
    """rgba for a pixel-map character."""
    name = CH.get(ch)
    return P[name] if name else None

def new(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))

def blit(img, rows, x0=0, y0=0, table=None):
    """Draw pixel-map strings onto img at (x0, y0). table overrides CH."""
    tb = table or CH
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.':
                continue
            name = tb.get(ch)
            if name is None:
                continue
            img.putpixel((x0 + x, y0 + y), P[name])
    return img

def from_rows(rows, table=None):
    w = max(len(r) for r in rows)
    return blit(new(w, len(rows)), rows, 0, 0, table)

def rect(img, x0, y0, x1, y1, c):          # inclusive
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            img.putpixel((x, y), P[c])

def hline(img, x0, x1, y, c):
    for x in range(min(x0, x1), max(x0, x1) + 1):
        img.putpixel((x, y), P[c])

def vline(img, x, y0, y1, c):
    for y in range(min(y0, y1), max(y0, y1) + 1):
        img.putpixel((x, y), P[c])

def shade(c, k):
    """multiply an rgba colour by k (clamped) - for per-pixel ramps."""
    return (min(255, int(c[0] * k)), min(255, int(c[1] * k)), min(255, int(c[2] * k)), c[3])

def mix(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(4))

def ellipse_fill(img, cx, cy, rx, ry, c, alpha_fn=None):
    for y in range(int(cy - ry), int(cy + ry) + 1):
        for x in range(int(cx - rx), int(cx + rx) + 1):
            if rx <= 0 or ry <= 0:
                continue
            dx = (x + 0.5 - cx) / rx
            dy = (y + 0.5 - cy) / ry
            d = dx * dx + dy * dy
            if d <= 1.0:
                px = P[c]
                if alpha_fn:
                    a = alpha_fn(d)
                    if a <= 0:
                        continue
                    px = (px[0], px[1], px[2], int(a))
                if 0 <= x < img.width and 0 <= y < img.height:
                    img.putpixel((x, y), px)

def shadow_ellipse(w, h, rgb=(10, 8, 20)):
    """a soft contact shadow: 3 alpha steps, no hard edge"""
    img = new(w, h)
    cx, cy = w / 2.0, h / 2.0
    for y in range(h):
        for x in range(w):
            dx = (x + 0.5 - cx) / (w / 2.0)
            dy = (y + 0.5 - cy) / (h / 2.0)
            d = dx * dx + dy * dy
            if d <= 1.0:
                a = 150 if d < 0.55 else (110 if d < 0.85 else 60)
                img.putpixel((x, y), rgb + (a,))
    return img

def flip_h(img):
    return img.transpose(Image.FLIP_LEFT_RIGHT)
