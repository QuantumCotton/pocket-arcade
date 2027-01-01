"""Static composition sketch (design tool): composites the backdrop + hero at the projection's rest positions for both
layouts, so the art can be judged before the engine runs.  Writes tools/_sketch.png."""
import os, sys
from PIL import Image
from palette import *
import world as WD
import make_atlas as MA

F = MA.build_frames()
out = []
for key in ('p', 'w'):
    L = WD.LAY[key]
    W, H, hz, rh, rhw = L['W'], L['H'], L['horizon'], L['roadH'], L['rhw1']
    img = Image.new('RGBA', (W, H), P['sky0'])
    sky = F['sky_%s' % key].resize((W, hz), Image.NEAREST)
    img.alpha_composite(sky, (0, 0))
    far = F['cloud_far']
    for x in range(0, W, far.width):
        img.alpha_composite(far, (x, 6))
    img.alpha_composite(F['cloud_base_%s' % key], (0, hz - 39))
    img.alpha_composite(F['field_%s' % key], (0, hz))
    img.alpha_composite(F['road_%s' % key], (0, hz))
    # a fence line and poles at their depths
    def proj(u, d):
        return (W / 2 + u * rhw * d, hz + rh * d)
    for z in (30, 24, 18, 12, 8, 5):
        d = 16.0 / z
        for u in (-1.12, 1.12):
            x, y = proj(u, d)
            post = F['fence_post'].resize((max(1, int(4 * d)), max(1, int(12 * d))), Image.NEAREST)
            img.alpha_composite(post, (int(x), int(y) - post.height))
    for z in (40, 26):
        d = 16.0 / z
        x, y = proj(-1.45, d)
        pole = F['pole'].resize((max(1, int(10 * d * 1.0)), max(1, int(120 * d))), Image.NEAREST)
        img.alpha_composite(pole, (int(x), int(y) - pole.height))
    d = 16.0 / 34.0
    x, y = proj(-2.3, d)
    barn = F['barn'].resize((int(48 * d), int(34 * d)), Image.NEAREST)
    img.alpha_composite(barn, (int(x), int(y) - barn.height))
    # the funnel (tier 1) touching down ahead-right
    d = 0.62
    x, y = proj(0.55, d)
    fs = (1.0 if key == 'p' else 0.78) * d
    fn = F['funnel_t1_l0_0']
    fn = fn.resize((max(1, int(fn.width * fs)), max(1, int(fn.height * fs))), Image.NEAREST)
    img.alpha_composite(fn, (int(x - fn.width / 2), int(y - fn.height)))
    img.alpha_composite(F['dust_0'].resize((int(36 * fs), int(14 * fs)), Image.NEAREST), (int(x - 18 * fs), int(y - 7 * fs)))
    # the van at rest (d = 1)
    x, y = proj(0.0, 1.0)
    img.alpha_composite(F['van_shadow'], (int(x - 23), int(y - 5)))
    van = F['van_straight'].resize((48, 54), Image.NEAREST)
    img.alpha_composite(van, (int(x - 24), int(y - 54)))
    # a probe behind (d = 1.1)
    x, y = proj(0.3, 1.1)
    img.alpha_composite(F['probe_armed1'].resize((18, 16), Image.NEAREST), (int(x - 9), int(y - 15)))
    # a token ahead-left and a hail ring ahead-right
    x, y = proj(-0.3, 0.75)
    img.alpha_composite(F['sun0'].resize((11, 11), Image.NEAREST), (int(x - 5), int(y - 16)))
    x, y = proj(0.4, 0.55)
    img.alpha_composite(F['hail_ring'].resize((11, 5), Image.NEAREST), (int(x - 5), int(y - 3)))
    img.alpha_composite(F['hail0'].resize((4, 4), Image.NEAREST), (int(x - 2), int(y - 14)))
    out.append(img)

S = 3
sheet = Image.new('RGBA', (192 * S + 416 * S + 30, 276 * S + 20), P['deck0'])
sheet.alpha_composite(out[0].resize((192 * S, 276 * S), Image.NEAREST), (10, 10))
sheet.alpha_composite(out[1].resize((416 * S, 192 * S), Image.NEAREST), (192 * S + 20, 10))
sheet.save(os.path.join(os.path.dirname(__file__), '_sketch.png'))
# hero sheet at 6x
hs = Image.new('RGBA', (64 * 4 * 3 + 40, 72 * 4 + 20), P['deck1'])
for i, n in enumerate(('van_straight', 'van_left', 'van_right')):
    hs.alpha_composite(F[n].resize((64 * 4, 72 * 4), Image.NEAREST), (10 + i * (64 * 4 + 10), 10))
hs.save(os.path.join(os.path.dirname(__file__), '_van.png'))
fs = Image.new('RGBA', (140 * 2 * 4 + 50, 170 * 2 + 20), P['mint1'])
for i, n in enumerate(('funnel_t0_l0_0', 'funnel_t1_l0_0', 'funnel_t2_l0_0', 'funnel_t1_l0_3')):
    im = F[n].resize((F[n].width * 2, F[n].height * 2), Image.NEAREST)
    fs.alpha_composite(im, (10 + i * 290, 10))
fs.save(os.path.join(os.path.dirname(__file__), '_funnel.png'))
print('ok')
