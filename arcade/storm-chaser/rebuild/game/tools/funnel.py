"""The funnel: cloud-connected, wide at the cloud base, narrow at the ground.  Rotating ribbons of shadow and rim light
(helical bands turned by the frame index), a backlit rim on the right (the mint gap), a distinct moving contact point
(an asymmetric dust dome billowing downwind + debris flecks) and a living silhouette (per-frame wobble, S-kink).
Three tiers with three OUTLINES (rope 6:1 / classic concave / wedge fat at the ground) x 8 frames x 3 LODs.
Also the pre-touchdown 'scud' pendant at the cloud base, the ground 'whirl' that telegraphs the contact point,
and the dust cloud an active funnel stands in."""
import math, random
from palette import *

# (top width, ground width) at d=1 in the portrait layout; ground width ~= the hit footprint (2*r*64 px)
# POLISH: the cloud-wide tops are slimmer than the first pass (72/124/160 -> 60/96/128) so a funnel that fills the
# height of the frame keeps a taper (the view also caps the drawn top at 58% of the canvas width - see funnelGeom).
TIERS = [dict(top=60, bot=20, kink=2.2, twist=5.0, conc=1.5), dict(top=96, bot=36, kink=1.0, twist=6.5, conc=2.2), dict(top=128, bot=56, kink=0.7, twist=7.5, conc=1.9)]   # rope 3:1 / classic 2.7:1 / wedge 2.3:1
HEIGHT = 160          # at d=1 in the portrait layout: contact row 224, top 64 -> 38 px above the horizon, inside the cloud wall (lobes 13-25 px up)
RAMP = ['fn0', 'fn1', 'fn2', 'fn3', 'fn4', 'fn5']
THRESH = [-0.8, -0.35, 0.1, 0.5, 0.9]      # more of the body in the lit bands so the funnel reads over road and field
NEAR_GAIN = 1.45      # POLISH: at the near LODs (s >= 0.9) the ribbon term is amplified so the rotation bands read at 1:1 on a phone

def half_width(t, topW, botW, conc=2.2):
    a = botW + (topW - botW) * (1 - t) ** conc                # concave taper
    pinch = 1 - 0.22 * math.exp(-((t - 0.78) / 0.09) ** 2)     # the waist just above the ground
    flare = 1 + 0.6 * max(0.0, (t - 0.93) / 0.07) ** 2         # the flare into the dust
    return 0.5 * a * pinch * flare

def band_of(sv, dither_ok, x, y, f, tones):
    if not dither_ok:
        # small LODs: fewer tones, no checkerboard
        th = THRESH[:tones - 1]
        b = 0
        while b < len(th) and sv > th[b]:
            b += 1
        step = max(1, 6 // tones)
        return min(5, b * step + (step - 1 if b else 0) + 1)      # distant LODs: one step lighter (atmospheric perspective)
    band = 0
    while band < 5 and sv > THRESH[band]:
        band += 1
    BAYER = ((0, 2), (3, 1))                                  # a 2x2 ordered dither survives non-integer scaling far better than a checkerboard
    th = (BAYER[y % 2][(x + f) % 2] + 0.5) / 4.0
    for b in range(5):
        gapv = (sv - THRESH[b]) / 0.14                        # -0.5..0.5 inside the transition zone
        if -0.5 < gapv < 0.5:
            band = b + (1 if gapv + 0.5 > th else 0)
            break
    return max(0, min(5, band))

def funnel_frame(tier, f, n, s):
    T = TIERS[tier]
    topW, botW, H = max(8, round(T['top'] * s)), max(4, round(T['bot'] * s)), max(12, round(HEIGHT * s))
    W = topW + 10
    img = new(W, H)
    rnd = random.Random(1000 + tier * 31 + f)
    phi = 2 * math.pi * f / n
    tones = 6 if s >= 0.9 else (5 if s >= 0.7 else (4 if s >= 0.45 else 3))
    dither_ok = s >= 0.7
    cx0 = W / 2.0
    # per-frame silhouette wobble, coherent over 8-16 rows
    wob = [1.4 * s * math.sin(y * 0.5 + phi * 2 + tier) + (rnd.random() - 0.5) * 0.8 for y in range(H)]
    for y in range(H):
        t = y / max(1, H - 1)
        half = half_width(t, topW, botW, T.get('conc', 2.2)) + wob[y] * (0.4 + 0.6 * (1 - t))
        # the S-kink: the top leans away from the contact point; the whole body rocks with the frame
        cx = cx0 + math.sin(t * 2.4 + 0.6 + T['kink']) * (t ** 0.7) * W * 0.11 + math.sin(phi) * 1.6 * s * t - (1 - t) * T['kink'] * 2.0 * s
        w = half
        if w < 1:
            continue
        row = []
        for x in range(int(cx) - int(w) - 2, int(cx) + int(w) + 3):
            u = (x + 0.5 - cx) / w
            au = abs(u)
            if au > 1.0:
                row.append(None); continue
            theta = math.asin(min(1.0, au)) * (1 if u >= 0 else -1)
            # helical ribbons (turn with the frame) + rolling bands (descend with the frame) + strong cylindrical shading
            sv = 1.0 * math.sin(3 * theta + T['twist'] * t - phi) + 0.9 * math.sin(t * 19.0 + theta * 0.6 + phi * 2.0 + 0.4 * math.sin(t * 7 + phi)) + 0.8 * math.sin(theta - 0.55)   # ribbons + rolling bands + a mild cylindrical shading (bands must show across the width)
            if s >= 0.9:
                # POLISH (near LODs): the ribbons carry the read at 1:1 - a stronger helix with a sharper (squared) profile,
                # the rolling bands damped so they do not muddy it, and the whole signal stretched about its mean
                rib = math.sin(3 * theta + T['twist'] * t - phi * 1.15)
                roll = math.sin(t * 19.0 + theta * 0.6 + phi * 2.0 + 0.4 * math.sin(t * 7 + phi))
                sv = 1.35 * (rib * (0.65 + 0.35 * abs(rib))) + 0.55 * roll + 1.05 * math.sin(theta - 0.55)
                sv = (sv - 0.1) * NEAR_GAIN + 0.1
            if u > 0.55:
                sv += 0.7 * (u - 0.55) / 0.45               # rim toward the mint gap (right)
            if u < -0.7:
                sv -= 0.45 * (-0.7 - u) / 0.3               # darker left flank
            row.append((x, u, sv))
        for i, cell in enumerate(row):
            if cell is None:
                continue
            x, u, sv = cell
            # a 1 px shadow edge on the dark side of each highlight keeps the band crisp when small
            svr = row[i + 1][2] if i + 1 < len(row) and row[i + 1] is not None else sv
            svl = row[i - 1][2] if i > 0 and row[i - 1] is not None else sv
            if svr > sv + 0.3 and svr > svl:
                sv -= 0.12
            band = band_of(sv, dither_ok, x, y, f, tones)
            c = RAMP[band]
            alpha = 255
            # ragged edge: wisps outside the silhouette on alternating rows, lighter
            if au > 0.88 and rnd.random() < 0.28:
                c = 'fn2' if u < 0 else 'fn3'
                alpha = 170
            # merge into the cloud base at the top (solid at small LODs, dithered at full size)
            if t < 0.07:
                if t < 0.035 or not dither_ok or (x + y) % 2 == 0:
                    c = 'cloudS'
                else:
                    c = 'fn1'
            # the moving contact point: an asymmetric dust dome billowing downwind (to the left) + churn
            dome = 0.955 - 0.035 * u if u < 0 else 0.955 - 0.012 * u
            if t > dome:
                k = (x * 3 + y * 5 + f * 2) % 7
                c = 'dust3' if k == 0 else ('dust2' if k < 4 else 'dust1')
                if u > 0.55 and (x + y) % 2 == 0:
                    c = 'dust3'
            elif t > 0.9 and (x + y + f) % 4 == 0:
                c = 'dust2'
            img.putpixel((x, y), P[c][:3] + (alpha,))
    # a 1 px silhouette edge: the funnel's outline against the dark wall (the left flank would otherwise vanish into it)
    px = img.load()
    for y in range(H):
        xs = [x for x in range(W) if px[x, y][3] >= 200]
        if not xs:
            continue
        if y > H * 0.08:
            # ART-SPEC: the LEFT edge is 1 px of the dark edge (the dark side); the RIGHT edge is 1 px of mint rim with a
            # lit step inside it (the horizon's rim light), so the column reads against both the dark wall and the mint band.
            img.putpixel((xs[0], y), P['fnE'][:3] + (255,))
            img.putpixel((xs[-1], y), P['fn5'][:3] + (255,))
            if xs[-1] - 1 > xs[0]:
                img.putpixel((xs[-1] - 1, y), P['fn4'][:3] + (255,))
    # detached wisps + debris flecks around the base and the upper third
    nf = 5 if s >= 0.45 else 2
    for i in range(nf):
        ang = (i / nf) * 2 * math.pi + phi
        ry = int(H - 3 - (3 + 4 * (1 if i % 2 else 0)) * s * abs(math.sin(ang)))
        rx = int(cx0 + math.cos(ang) * (botW * 0.75 + 3) * s)
        if 0 <= rx < W and 0 <= ry < H and img.getpixel((rx, ry))[3] == 0:
            img.putpixel((rx, ry), P['dust2'][:3] + (220,))
    for i in range(2 if s >= 0.45 else 1):
        yy = int(H * (0.3 + 0.25 * ((i + f * 0.5) % 2)))
        side = -1 if (i + f) % 2 else 1
        xx = int(cx0 + side * (half_width(yy / H, topW, botW, T.get('conc', 2.2)) + 2 + (f % 3)) )
        if 0 <= xx < W and img.getpixel((xx, yy))[3] == 0:
            img.putpixel((xx, yy), P['fn2'][:3] + (150,))
    return img

def scud_frame(f, n, W=60, H=20):
    """the pendant at the cloud base before touchdown: a dark rotating mass, wider than the funnel top"""
    img = new(W, H)
    phi = 2 * math.pi * f / n
    for y in range(H):
        t = y / (H - 1)
        for x in range(W):
            dx = (x + 0.5 - W / 2) / (W / 2)
            dy = (y + 0.5 - H * 0.45) / (H * 0.62)
            r = math.hypot(dx, dy * 1.1)
            ang = math.atan2(dy, dx)
            edge = 1.0 + 0.12 * math.sin(3 * ang + phi) + 0.08 * math.sin(5 * ang - 2 * phi) + 0.05 * math.sin(9 * ang + y)
            if r <= edge:
                c = 'cloudS' if (r > edge - 0.35 or (x + y) % 2) else 'ink'
                if t > 0.75 and r > edge - 0.2:
                    c = 'cloudM' if (x + f) % 3 else 'rimV'
                if t < 0.3:
                    c = 'ink' if c == 'ink' else 'cloudS'
                img.putpixel((x, y), P[c])
    return img

def whirl_frame(f, n, W=26, H=32):
    """the ground disturbance before touchdown: a dust whirl leaning downwind (to the left), rotating"""
    img = new(W, H)
    phi = 2 * math.pi * f / n
    for y in range(H):
        t = 1 - y / (H - 1)                      # 0 at the ground .. 1 at the top
        cx = 15 - t * 9                          # leans downwind (left) as it rises
        half = 2.5 + t * 3.0 + 1.2 * math.sin(t * 9 + phi) + (0.6 if t < 0.15 else 0)   # broad base, narrowing with height
        for x in range(W):
            u = (x + 0.5 - cx) / half
            if abs(u) <= 1:
                c = 'dust2' if (int(x + y * 2 + f * 2) % 4) else 'dust3'
                if abs(u) > 0.7 or (x + y + f) % 3 == 0:
                    c = 'dust1'
                if t > 0.85:
                    c = 'dust1'
                img.putpixel((x, y), P[c])
    return img

def dust_frame(f, n, W=40, H=14):
    """the debris cloud an active funnel stands in: asymmetric dome, clumps, flecks"""
    img = new(W, H)
    phi = 2 * math.pi * f / n
    for y in range(H):
        for x in range(W):
            dx = (x + 0.5 - W * 0.46) / (W * 0.5)
            dy = (y + 0.5 - H * 0.75) / (H * 0.8)
            r = math.hypot(dx, dy)
            ang = math.atan2(dy, dx)
            edge = 1.0 + 0.15 * math.sin(3 * ang + phi) + 0.1 * math.sin(7 * ang - phi) + (0.12 if dx < 0 else 0)
            if r <= edge:
                k = (x * 2 + y * 3 + f * 3) % 7
                c = 'dust2' if k < 2 else ('dust1' if k < 5 else 'dust3')
                if r > edge - 0.15:
                    c = 'dust1'
                # lit rim: the top and right edge of the skirt catch the gap light, so the contact point reads on asphalt
                # POLISH: a wider rim (0.34 of the radius) with a solid lit crown along the whole top, so a distant skirt still reads
                if r > edge - 0.34 and (dx > -0.1 or dy < -0.1):
                    c = 'dust3' if (x + y) % 2 == 0 or dy < -0.45 else 'dust2'
                if dy < -0.62 and r > edge - 0.4:
                    c = 'dust3'
                img.putpixel((x, y), P[c][:3] + (230 if r > edge - 0.15 else 255,))
    for i in range(6):                                   # flecks thrown off the crown, rotating with the frame
        ang = phi * 1.3 + i * 1.05
        xx = int(W * 0.46 + math.cos(ang) * W * (0.2 + 0.3 * (i % 2)))
        yy = int(H * 0.3 - abs(math.sin(ang)) * H * 0.3 - (i % 3))
        if 0 <= xx < W and 0 <= yy < H and img.getpixel((xx, yy))[3] == 0:
            img.putpixel((xx, yy), P['dust3' if i % 2 else 'dust2'][:3] + (220,))
    return img
