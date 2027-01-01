"""Packs every authored asset into assets/atlas.png + atlas.json (Phaser JSON-hash) and draws the contact sheet.
Run:  python tools/make_atlas.py     (from rebuild/game)"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont
from palette import *
import sprites as S
import world as WD
import funnel as FN
import van as VN

HERE = os.path.dirname(os.path.abspath(__file__))
GAME = os.path.dirname(HERE)
ASSETS = os.path.join(GAME, 'assets')
PAD = 2

def build_frames():
    F = {}
    # ---- the hero ----
    v, vl, vr = S.van_images()
    F['van_straight'], F['van_left'], F['van_right'] = v, vl, vr
    # POLISH: the hit flash - the van's silhouette in HOT WHITE, swapped in for 2 frames when a hailstone / funnel connects
    # (the first pass used the tail-light cream, which the damage tint then turned salmon: it read as paint, not as a flash)
    hit = new(v.width, v.height)
    vp = v.load()
    for y in range(v.height):
        for x in range(v.width):
            if vp[x, y][3] > 0:
                hit.putpixel((x, y), P['white'])
    F['van_hit'] = hit
    # POLISH: the dish glow - a soft mint bloom added over the roof dish when DROP is ready (the dish is the probe's launcher)
    glow = new(20, 14)
    for y in range(14):
        for x in range(20):
            dd = ((x + 0.5 - 10) / 10.0) ** 2 + ((y + 0.5 - 7) / 7.0) ** 2
            if dd <= 1.0:
                glow.putpixel((x, y), P['cy1'][:3] + (int(235 * (1 - dd) ** 1.2),))
    F['dish_glow'] = glow
    # FULL GAME: the title state of the van - lights ON: the beacon dome's top rows go hot white, the tail-light cores widen to
    # three lit pixels (the chase begins from this state); a separate additive halo (beacon_glow) blinks over the dome
    g = VN.van_straight()
    VN._hr(g, 23, 25, 3, 'W'); VN._hr(g, 22, 26, 4, 'W'); VN._put(g, 24, 5, 'o'); VN._put(g, 25, 5, 'o')
    for y in range(38, 46):
        g[y][8] = 'l'; g[y][10] = 'l'; g[y][53] = 'l'; g[y][55] = 'l'
    F['van_title'] = VN.grid_to_image(g)
    beacon = new(12, 10)
    for y in range(10):
        for x in range(12):
            dd = ((x + 0.5 - 6) / 6.0) ** 2 + ((y + 0.5 - 5) / 5.0) ** 2
            if dd <= 1.0:
                k = (1 - dd) ** 1.5
                c = mix(P['amber'], P['amberL'], k)
                beacon.putpixel((x, y), c[:3] + (int(230 * k),))
    F['beacon_glow'] = beacon
    # FULL GAME: the escape lane at the horizon - a break in the storm wall over the road's vanishing point: a soft vertical
    # wedge of cream-mint light (narrow at the top, wide where it meets the horizon) that spills into a glow on the road's far
    # end.  Drawn additively with its origin on the horizon row; the view scales its alpha with the chase's progress.
    # A WIDE LOW DOME (never a column: a vertical wedge read as a funnel silhouette in review): a half-ellipse of light that
    # rises 14 px above the horizon row and spreads 64 px wide, cream at the horizon into mint above; below it a flat glow
    # on the road's far end.  The view scales it wider (not taller) as the chase closes on the gap.
    LW, LH, HY = 64, 26, 14
    lane = new(LW, LH)
    for y in range(LH):
        for x in range(LW):
            dx = x + 0.5 - LW / 2.0
            if y < HY:
                k = y / float(HY - 1)                                   # 0 at the top of the dome, 1 at the horizon
                hw = max(0.5, (LW / 2.0) * (1 - (1 - k) ** 2) ** 0.55)
                if abs(dx) < hw:
                    f = (1 - (abs(dx) / hw) ** 2) ** 1.2 * (0.12 + 0.88 * k ** 0.8)
                    c = mix(P['mint1'], P['cr'], k ** 0.6)
                    lane.putpixel((x, y), c[:3] + (int(205 * f),))
            else:
                k = (y - HY) / float(LH - HY)
                dd = (dx / (LW / 2.0 - 1)) ** 2 + ((y + 0.5 - HY) / 7.0) ** 2
                if dd <= 1.0:
                    f = (1 - dd) ** 1.3 * (1 - k * 0.6)
                    c = mix(P['cr'], P['mint2'], k)
                    lane.putpixel((x, y), c[:3] + (int(175 * f),))
    F['lane_glow'] = lane
    F['van_shadow'] = shadow_ellipse(46, 10)
    F['shadow_s'] = shadow_ellipse(12, 4)
    F['shadow_m'] = shadow_ellipse(22, 6)
    # ---- probe: the tripod lands, then concentric cyan signal arcs grow from its sensor head ----
    import math as _m
    F['probe_fall0'], F['probe_fall1'] = from_rows(S.PROBE_FALL_0), from_rows(S.PROBE_FALL_1)
    land = from_rows(S.PROBE_LAND)
    F['probe_land'] = land
    AW, AH, cx, cy = 36, 34, 17, 15
    def arcs(radii):
        img = new(AW, AH)
        for (r, colr) in radii:
            for k in range(0, 360, 2):
                if 200 < k < 340:                      # nothing straight down through the road
                    continue
                a = _m.radians(k)
                x = int(round(cx + _m.cos(a) * r)); y = int(round(cy - _m.sin(a) * r * 0.78))
                if 0 <= x < AW and 0 <= y < AH:
                    img.putpixel((x, y), P[colr])
        base = new(AW, AH)
        base.alpha_composite(land, (cx - 9, cy - 6))
        base.alpha_composite(img, (0, 0))
        return base
    F['probe_armed0'] = arcs([(6, 'cy0')])
    F['probe_armed1'] = arcs([(6, 'cy1')])
    F['probe_armed2'] = arcs([(6, 'cy1'), (10, 'cy0')])
    F['probe_lock0'] = arcs([(6, 'cy2'), (10, 'cy1')])
    F['probe_lock1'] = arcs([(6, 'cy2'), (10, 'cy2'), (13, 'cy1')])
    for k in ('probe_lock0', 'probe_lock1'):          # the sensor head flashes white-cyan on lock
        for x in range(cx - 2, cx + 3):
            for y in range(cy - 1, cy + 1):
                F[k].putpixel((x, y), P['cy2'])
    body = new(AW, AH); body.alpha_composite(land, (cx - 9, cy - 6))      # the tripod alone, eye lit: the view draws crisp arcs over it
    for x in range(cx - 2, cx + 3):
        for y in range(cy - 1, cy + 1):
            body.putpixel((x, y), P['cy2'])
    F['probe_body'] = body
    quiet = new(AW, AH); quiet.alpha_composite(land, (cx - 9, cy - 6))
    for x in range(cx - 2, cx + 3):
        for y in range(cy - 1, cy + 1):
            quiet.putpixel((x, y), P['pb0'])           # the head goes dark: a miss visibly goes quiet
    F['probe_quiet'] = quiet
    F['pulse_dot'] = from_rows(S.PULSE_DOT)
    # ---- hail ----
    F['hail0'], F['hail1'] = from_rows(S.HAIL_0), from_rows(S.HAIL_1)
    ring = from_rows(S.HAIL_RING)
    F['hail_ring'] = ring
    F['splash0'], F['splash1'], F['splash2'] = from_rows(S.SPLASH_0), from_rows(S.SPLASH_1), from_rows(S.SPLASH_2)
    # ---- pickups ----
    F['sun0'], F['sun1'] = S.sun_token(False), S.sun_token(True)
    F['balloon0'], F['balloon1'] = from_rows(S.BALLOON_0), from_rows(S.BALLOON_1)
    # ---- road / fx ----
    F['dash'] = from_rows(S.DASH)
    streak = new(3, 24)
    for y in range(24):
        a = int(255 * (1 - y / 24.0) ** 1.2)
        for x in range(3):
            if (x + y) % 2 == 0 or y < 4:
                streak.putpixel((x, y), (255, 255, 255, a))
    F['streak'] = streak
    F['spray'] = from_rows(['##', '##'])
    F['rain'] = from_rows(['#', '#', '#', '#', '#', '#'])
    F['debris0'], F['debris1'] = from_rows(S.DEBRIS_0), from_rows(S.DEBRIS_1)
    flash = new(40, 24)
    for y in range(24):
        for x in range(40):
            d = ((x - 20) / 20.0) ** 2 + ((y - 12) / 12.0) ** 2
            if d <= 1:
                flash.putpixel((x, y), (200, 220, 255, int(200 * (1 - d) ** 1.5)))
    F['flash'] = flash
    # ---- scenery ----
    F['fence_post'] = from_rows(S.FENCE_POST)
    F['tuft0'], F['tuft1'] = from_rows(S.TUFT_0), from_rows(S.TUFT_1)
    F['bale'] = from_rows(S.BALE)
    F['barn'] = WD.barn()
    F['silo'] = WD.silo()
    F['pole'] = WD.pole()
    # ---- backdrop ----
    Lp, Lw = WD.LAY['p'], WD.LAY['w']
    F['sky_p'], F['sky_w'] = WD.sky_grad(Lp), WD.sky_grad(Lw)
    F['cloud_far'] = WD.cloud_far()
    F['cloud_base_p'] = WD.cloud_base(Lp)
    F['cloud_base_w'] = WD.cloud_base(Lw)
    F['field_p'], F['field_w'] = WD.field_base(Lp), WD.field_base(Lw)
    F['road_p'], F['road_w'] = WD.road_base(Lp), WD.road_base(Lw)
    F['road_near_p'] = F['road_p'].crop((0, F['road_p'].height - 8, F['road_p'].width, F['road_p'].height))   # the nearest rows, tiled under the portrait-pad ground
    # ---- funnel family ----
    # POLISH: a fifth LOD (l4) authored at 1.25x for the NEAR range (a funnel filling the frame height), so it is drawn at
    # ~1:1 instead of an upscaled l0; the view picks it when the drawn scale exceeds 1.05 (see lodFor)
    for tier in range(3):
        for lod, s in enumerate((1.0, 0.75, 0.5, 0.35, 1.25)):
            for f in range(8):
                F['funnel_t%d_l%d_%d' % (tier, lod, f)] = FN.funnel_frame(tier, f, 8, s)
    for f in range(4):
        F['scud_%d' % f] = FN.scud_frame(f, 4)
        F['whirl_%d' % f] = FN.whirl_frame(f, 4)
    for f in range(3):
        F['dust_%d' % f] = FN.dust_frame(f, 3)
    # ---- HUD ----
    F['heart'] = from_rows(S.HEART)
    F['heart_off'] = from_rows(S.HEART_OFF, S.HEART_OFF_TABLE)
    F['radar_face'] = WD.radar_face(22)
    F['sweep'] = WD.sweep(20)
    F['blip'] = from_rows(S.BLIP)
    F['pause_icon'] = from_rows(S.PAUSE_ICON)
    F['drop_icon'] = from_rows(S.DROP_ICON)
    F['boost_icon'] = from_rows(S.BOOST_ICON)
    for ch in WD.FONT:
        F['f_' + ch] = WD.font_glyph(ch)
    return F

def pack(F, W=2048, H=1280):          # POLISH: 1280 rows - the near-LOD funnel set (24 frames at 200 px) needs the room
    items = sorted(F.items(), key=lambda kv: (-kv[1].height, -kv[1].width, kv[0]))
    canvas = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    frames = {}
    x, y, rowh = PAD, PAD, 0
    for name, img in items:
        w, h = img.size
        if x + w + PAD > W:
            x = PAD; y += rowh + PAD; rowh = 0
        if y + h + PAD > H:
            raise SystemExit('atlas overflow at %s (%dx%d)' % (name, w, h))
        # extrude the edges by PAD pixels so scaled sprites never sample a neighbour
        ext = img.resize((w + 2 * PAD, h + 2 * PAD), Image.NEAREST)
        for dy in range(-PAD, h + PAD):
            for dx in range(-PAD, w + PAD):
                ext.putpixel((dx + PAD, dy + PAD), img.getpixel((min(w - 1, max(0, dx)), min(h - 1, max(0, dy)))))
        canvas.alpha_composite(ext, (x - PAD, y - PAD))
        frames[name] = dict(frame=dict(x=x, y=y, w=w, h=h), rotated=False, trimmed=False,
                            spriteSourceSize=dict(x=0, y=0, w=w, h=h), sourceSize=dict(w=w, h=h))
        x += w + PAD; rowh = max(rowh, h)
    meta = dict(image='atlas.png', format='RGBA8888', size=dict(w=W, h=H), scale='1',
                appName='storm-chaser rebuild - tools/make_atlas.py (Pillow, authored pixel maps)')
    return canvas, dict(frames=frames, meta=meta)

def contact_sheet(F, path):
    groups = [
        ('VAN - model sheet (48x52 source px, rear view; straight / left-steer / right-steer) + hit flash, the TITLE state (lights on), dish glow, beacon halo, contact shadow',
         ['van_straight', 'van_left', 'van_right', 'van_hit', 'van_title', 'dish_glow', 'beacon_glow', 'van_shadow'], 8),
        ('PROBE - orange tripod: tumble out the back > land > armed (cyan arcs pulse) > LOCK (contact within 6 m) > quiet miss; pulse dot flies to the radar',
         ['probe_fall0', 'probe_fall1', 'probe_land', 'probe_armed0', 'probe_armed1', 'probe_armed2', 'probe_lock0', 'probe_lock1', 'probe_quiet', 'pulse_dot'], 5),
        ('FUNNEL - tier 0 rope / 1 classic / 2 wedge, 8 rotating ribbon frames (LOD 1 shown), the NEAR LOD (l4, authored 1.25x), scud pendant, pre-touchdown whirl, dust cloud, debris',
         ['funnel_t0_l0_0', 'funnel_t0_l0_2', 'funnel_t0_l0_4', 'funnel_t0_l0_6', 'funnel_t1_l0_0', 'funnel_t1_l0_1', 'funnel_t1_l0_2', 'funnel_t1_l0_3',
          'funnel_t1_l0_4', 'funnel_t1_l0_5', 'funnel_t1_l0_6', 'funnel_t1_l0_7', 'funnel_t2_l0_0', 'funnel_t2_l0_2', 'funnel_t2_l0_4', 'funnel_t2_l0_6',
          'funnel_t0_l4_0', 'funnel_t1_l4_0', 'funnel_t2_l4_0',
          'scud_0', 'scud_1', 'scud_2', 'scud_3', 'whirl_0', 'whirl_1', 'whirl_2', 'whirl_3', 'dust_0', 'dust_1', 'dust_2', 'debris0', 'debris1'], 8),
        ('HAIL - stone tumbles, ground ring grows as it falls, splash on impact',
         ['hail0', 'hail1', 'hail_ring', 'splash0', 'splash1', 'splash2'], 6),
        ('PICKUPS - sun data token (10) and weather balloon (25), two frames each',
         ['sun0', 'sun1', 'balloon0', 'balloon1'], 4),
        ('ROAD + FX - centre dash, wet reflection streak, spray, rain, lightning glow',
         ['dash', 'streak', 'spray', 'rain', 'flash', 'shadow_s', 'shadow_m'], 7),
        ('SCENERY - fence post, grass tufts, hay bale, red barn, grain silo, telegraph pole',
         ['fence_post', 'tuft0', 'tuft1', 'bale', 'barn', 'silo', 'pole'], 7),
        ('BACKDROP - sky gradient (p/w), far cloud deck (tileable), storm wall + mint gap (p/w), straw field (p/w), wet road (p/w), the ESCAPE LANE glow (full game)',
         ['sky_p', 'sky_w', 'cloud_far', 'cloud_base_p', 'cloud_base_w', 'field_p', 'field_w', 'road_p', 'road_w', 'lane_glow'], 3),
        ('HUD - hearts, radar face, sweep, blip, pause, DROP / BOOST deck glyphs, 4x6 pixel font',
         ['heart', 'heart_off', 'radar_face', 'sweep', 'blip', 'pause_icon', 'drop_icon', 'boost_icon'] + ['f_' + c for c in WD.FONT], 16),
    ]
    font = ImageFont.load_default(size=13)
    small = ImageFont.load_default(size=11)
    SCALE = 2
    pad = 14
    widths = []
    for title, names, cols in groups:
        cell_w = max(F[n].width for n in names) * SCALE + 10
        widths.append(min(1500, cols * cell_w + 2 * pad))
    W = max(widths) + 20
    # measure heights
    def row_heights(names, cols, cw):
        hh = 0
        for i in range(0, len(names), cols):
            hh += max(F[n].height for n in names[i:i + cols]) * SCALE + 26
        return hh
    total_h = 60
    for (title, names, cols) in groups:
        cw = max(F[n].width for n in names) * SCALE + 10
        total_h += 34 + row_heights(names, cols, cw) + pad
    sheet = Image.new('RGBA', (W, total_h), P['deck1'])
    d = ImageDraw.Draw(sheet)
    title_f = ImageFont.load_default(size=22)
    d.text((20, 14), 'STORM CHASER rebuild - ASSET CONTACT SHEET (every atlas frame with its action name, drawn at 2x nearest)', fill=P['txt'], font=title_f)
    y = 60
    for (title, names, cols) in groups:
        cw = max(F[n].width for n in names) * SCALE + 10
        d.text((20, y), title, fill=P['mint2'], font=font)
        y += 22
        x = 20; rh = 0
        for n in names:
            img = F[n]
            bw, bh = img.width * SCALE, img.height * SCALE
            if x + bw + 10 > W:
                x = 20; y += rh + 26; rh = 0
            # a dark well so light sprites read, with a checker for transparency
            d.rectangle([x - 3, y - 3, x + bw + 3, y + bh + 3], fill=(40, 44, 78, 255), outline=(58, 61, 110, 255))
            for yy in range(0, bh, 4):
                for xx in range(0, bw, 4):
                    if ((xx // 4) + (yy // 4)) % 2 == 0:
                        d.point((x + xx, y + yy), fill=(48, 52, 90, 255))
            big = img.resize((bw, bh), Image.NEAREST)
            sheet.alpha_composite(big, (x, y))
            d.text((x, y + bh + 4), n, fill=P['txt'], font=small)
            x += cw; rh = max(rh, bh + 20)
        y += rh + 26 + pad
    sheet.save(path)
    return sheet

if __name__ == '__main__':
    F = build_frames()
    canvas, atlas = pack(F)
    canvas.save(os.path.join(ASSETS, 'atlas.png'), optimize=True)
    with open(os.path.join(ASSETS, 'atlas.json'), 'w') as fh:
        json.dump(atlas, fh, indent=0)
    cs = contact_sheet(F, os.path.join(ASSETS, 'contact-sheet.png'))
    print('frames:', len(F), 'atlas bytes:', os.path.getsize(os.path.join(ASSETS, 'atlas.png')), 'sheet:', cs.size)
