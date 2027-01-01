"""Small pixel-map sprites: probe, hail, pickups, HUD glyphs, tiles (the van lives in van.py).
Light: backlit storm (mint gap right of centre) -> rim on the RIGHT/top edges, contact shadow beneath.
Everything is authored at 1x for a 192-wide play area."""
from palette import *

from van import van_images, VW, VH, grid_to_image

# ---------------------------------------------------------------- small pixel-map sprites
PROBE_FALL_0 = [          # tumbling out of the back: legs folded, head first
    '......kk..........',
    '.....kyyk.........',
    '....kkkkkk........',
    '...kpPzzPpk.......',
    '....kPPPPk........',
    '...kkk..kkk.......',
    '..kPp....pPk......',
    '..kk......kk......',
]
PROBE_FALL_1 = [
    '..................',
    '..........kk......',
    '.........kyyk.....',
    '......kkkkkkk.....',
    '.....kpPzzPpk.....',
    '....kkPPPPkk......',
    '...kPp...kk.......',
    '...kk.............',
]
PROBE_LAND = [             # squat orange tripod: a boxy sensor head on a short mast, three legs biting the road
    '..................',
    '.......kk.........',
    '......kyyk........',
    '.......kk.........',
    '.....kkkkkk.......',
    '....kPPppPPk......',
    '....kpPzzPpk......',
    '.....kkkkkk.......',
    '.......kk.........',
    '......kkkkk.......',
    '.....kPp.pPk......',
    '....kPp...pPk.....',
    '...kPp.....pPk....',
    '..kPP.......PPk...',
    '..kkk.......kkk...',
    '..................',
]
HAIL_RING = [  # 28x12 ground telegraph ring: a bright dashed ellipse with a pale core, drawn ABOVE the van layer in play
    '............................',
    '........iIIIIIIi............',
    '......iI.......IIi..........',
    '....iI...........Ii.........',
    '...iI.............Ii........',
    '...I...............I........',
    '...I...............I........',
    '...iI.............Ii........',
    '....iI...........Ii.........',
    '......iI.......IIi..........',
    '........iIIIIIIi............',
    '............................',
]
SPLASH_0 = [
    '............',
    '............',
    '.I...I..I...',
    '..I..I...I..',
    '...iiIi.ii..',
    '............',
]
SPLASH_1 = [
    '............',
    '.I.....I..I.',
    '...I.I....I.',
    '..I....I.I..',
    '............',
    '............',
]
SPLASH_2 = [
    '............',
    '............',
    '............',
    '.I.....I....',
    '...I......I.',
    '............',
]
SUN_0 = [
    '.......f.......',
    '......fEf......',
    '......fEf......',
    '.f...fEEEf...f.',
    '..f.fEEEEEf.f..',
    '...fEEEEEEEf...',
    'fEEEFEeEeEFEEEf',
    'fEEEFeEeEeFEEEf',
    'fEEEFEeEeEFEEEf',
    '...fEEEEEEEf...',
    '..f.fEEEEEf.f..',
    '.f...fEEEf...f.',
    '......fEf......',
    '......fEf......',
    '.......f.......',
]
BALLOON_0 = [
    '...VVVV...',
    '..VvvvvV..',
    '.VvvUvvvV.',
    '.VvvUvvvvV',
    'VvvvvvvvvV',
    'VvvvvvvvvV',
    '.VvvvvvvV.',
    '..VvvvvV..',
    '...VvvV...',
    '....Kk....',
    '....k.....',
    '....k.....',
    '...kKk....',
    '...kKKk...',
    '...kKKk...',
    '...kkkk...',
]
BALLOON_1 = [
    '...VVVV...',
    '..VvvvvV..',
    '.VvvUvvvV.',
    '.VvvUvvvvV',
    'VvvvvvvvvV',
    'VvvvvvvvvV',
    '.VvvvvvvV.',
    '..VvvvvV..',
    '...VvvV...',
    '.....k....',
    '....k.....',
    '....k.....',
    '....kKk...',
    '...kKKk...',
    '...kKKk...',
    '...kkkk...',
]
HEART = [
    '.kk..kk.',
    'kHHkkHHk',
    'kH3HHHHk',
    'kHHHHH6k',
    '.kHHHHk.',
    '..kHHk..',
    '...kk...',
]
HEART_OFF = [  # POLISH: an EMPTY heart - the HEART silhouette as a rose rim with a hollow interior (the sky shows through),
    '.kk..kk.',  # so the slot reads as a heart that has been spent, not as a faint shield; the shine pixel echoes the full heart
    'k3QkkQQk',
    'kQ....Qk',
    'kQ....Qk',
    '.kQ..Qk.',
    '..kQQk..',
    '...kk...',
]
HEART_OFF_TABLE = {'k': 'ink', 'Q': 'hrtE', '3': 'hrtE3'}
HAIL_0 = [  # 7x9: a jagged, asymmetric ice shard falling (bright top-left facet, dark underside, ink outline so it reads
    '..i.i..',  # over a grey funnel) with the trailing streaks of its motion above it (the view adds three slanted dashes)
    '...i...',
    '.kIIIk.',
    'kIIiiik',
    'kIiijjk',
    '.kijjk.',
    '..kjjk.',
    '...kk..',
]
HAIL_1 = [
    '.i...i.',
    '....i..',
    '..kIIk.',
    '.kjiIik',
    'kjjiijk',
    '.kjjjjk',
    '..kjjk.',
    '...kk..',
]
DASH = [  # centre-line dash, 6 wide at the van's row (the last row is the shaded end)
    'dddddd',
    'dddddd',
    'ddddd0',
]
STREAK = [  # reflection streak on wet asphalt, fades with a checkerboard
    '#',
] * 24
FENCE_POST = [
    'g3.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg.',
    'Gg2',
]
TUFT_0 = [
    '..1..1',
    '.1.1.1',
    '11.11.',
]
TUFT_1 = [
    '.1..1.',
    '1.11.1',
    '111.11',
]
BALE = [
    '...111...',
    '..11111..',
    '.1122111.',
    '112211112',
    '112211112',
    '.1122111.',
    '..11111..',
    '...111...',
]
DEBRIS_0 = ['kk.', 'k.k', '.k.']
DEBRIS_1 = ['.kk', 'k.k', '.k.']
PULSE_DOT = ['.zzz.', 'zzYzz', 'zzYzz', 'zzYzz', '.zzz.']
SPRAY_PX = ['##']
RAIN_PX = ['#', '#', '#', '#', '#', '#']
BLIP = ['###', '###', '###']
PAUSE_ICON = [
    'k.k',
    'k.k',
    'k.k',
    'k.k',
    'k.k',
    'k.k',
]
DROP_ICON = [  # 16x16 deck glyph: a squat tripod with one cyan arc over the sensor head
    '................',
    '................',
    '......zz........',
    '....zz..zz......',
    '...z......z.....',
    '...z......z.....',
    '....zz..zz......',
    '......zz........',
    '.....kkkk.......',
    '....kPPPPk......',
    '....kpzzpk......',
    '.....kkkk.......',
    '......kk........',
    '.....kkkk.......',
    '....kP..Pk......',
    '...kkk..kkk.....',
]
BOOST_ICON = [  # 16x16 deck glyph: three speed chevrons
    '................',
    '................',
    '....a.....a.....',
    '...aa....aa..a..',
    '..aaa...aa..aa..',
    '.aaaa..aa...aaa.',
    'aaaaa.aa...aaaaa',
    'aaaa.aa....aaaaa',
    'aaa.aa.....aaaaa',
    'aa.a......aaaaa.',
    'a.........aaaa..',
    '...........aa...',
    '................',
    '................',
    '................',
    '................',
]
def sun_token(alt=False):
    """same token, rays turned 22.5 degrees: the diagonal rays lengthen, the cardinal ones shorten"""
    rows = [list(r) for r in SUN_0]
    if alt:
        for (x, y) in [(7, 0), (0, 7), (14, 7), (7, 14), (7, 1), (1, 7), (13, 7), (7, 13)]:
            rows[y][x] = '.'
        for (x, y) in [(2, 2), (12, 2), (2, 12), (12, 12), (1, 1), (13, 1), (1, 13), (13, 13)]:
            rows[y][x] = 'f'
    return from_rows([''.join(r) for r in rows])
