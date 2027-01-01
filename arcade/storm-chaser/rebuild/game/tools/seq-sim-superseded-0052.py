"""
STORM CHASER — reference simulation for sequence 01 (design tool, step 1 of the operating loop).
Port this to JS as rebuild/sim.js; the replay harness must reproduce this file's event log from
the same seed + input script, in both layouts (score and collision times identical).

Units: lateral u in road half-widths (-1 = left edge, +1 = right edge, 1 u = 5 m).
       forward z_rel in metres ahead of the camera's ground point (the camera sits Zc behind the van's rest row).
       time in seconds, stepped at 60 Hz. One projection for everything: d = Zc / z_rel.
"""
import json, math, sys

SEED = 20261231
CHASE_TIME, LIVES, INVULN = 75.0, 3, 1.6
PROBE_COOL, BOOST_T, BOOST_COOL = 1.1, 1.4, 5.0
ZC = 16.0                      # projection constant: d = ZC / z_rel ; the van's rest row is z_rel = ZC (d = 1)
V_CRUISE, V_THROTTLE, V_BRAKE, BOOST_MULT = 4.0, 5.0, 2.5, 1.6
LAT_SPEED, LAT_RAMP, BOOST_LAT = 0.7, 12.0, 1.4     # u/s at full stick, easing rate, boost multiplier
VAN_HW, VAN_HL = 0.21, 2.25    # half-width (u), half-length (m)
Z_THROTTLE, Z_BRAKE = 15.24, 16.84   # the van's z_rel band (d 1.05 = 82% down .. d 0.95 = 78%); rest 16.0
VAN_U_MAX = 1.0 - VAN_HW - 0.02
TIERS = [dict(r=0.22, vt=2.5, sway=0.20, period=2.0), dict(r=0.30, vt=3.0, sway=0.20, period=2.0), dict(r=0.42, vt=3.6, sway=0.25, period=1.6)]
DISTURB_S, UNZIP_S = 1.2, 0.4
TORN_Z_SPAWN = 40.0            # the disturbance appears this far ahead (world-fixed), the funnel drops there
HAIL_FALL_S, HAIL_R = 1.6, 0.06
TOKEN_Z, TOKEN_DRIFT = 30.0, 1.0
PROBE_FALL_S, PROBE_ARM_S, PROBE_WINDOW_S = 0.25, 0.2, 1.5
READ_R, DIRECT_R = 6.0, 3.5    # metres, closest approach of a funnel contact to the probe
BOTTOM_D = 1.474               # VIEW ONLY (portrait touch play area, 276 px tall): the bottom row in d. Never read by the sim.
CULL_Z = 8.0                   # reference-log value: tornadoes/probes this close to the camera's ground point are removed (any value in
                                # (7.85, 10.55] reproduces the reference rows; 8.0 is chosen; with the reference camera the play area's bottom
                                # edge is at z ~12.5, so culled actors are already off-screen). seq-sim.py of 01:01 uses 2.0 with its own camera.
PROBE_EXIT_Z = 4.0             # sim: a probe this close to the camera stops reading (off-screen in every layout; the radar carries it)

def mulberry32(a):
    a &= 0xFFFFFFFF
    def rnd():
        nonlocal a
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = a
        t = ((t ^ (t >> 15)) * (t | 1)) & 0xFFFFFFFF
        t = (t ^ ((t + (((t ^ (t >> 7)) * (t | 61)) & 0xFFFFFFFF)) & 0xFFFFFFFF)) & 0xFFFFFFFF
        return ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0
    return rnd

def clamp(x, a, b): return max(a, min(b, x))
def lerp(a, b, t): return a + (b - a) * t

class Sim:
    def __init__(self, seed, inputs):
        self.rnd = mulberry32(seed)
        self.inputs = inputs            # {'steer': [[t0,t1,x,y],...], 'press': [[t,'A'|'B'],...]}
        self.t = 0.0
        self.xv = 0.0                   # world X of the van's rear axle
        self.xcam = -ZC                 # the camera's ground point (world X); rest: xv - xcam = ZC
        self.gap = ZC                   # van-to-camera distance (m), derived: xv - xcam
        self.vcam = 0.0                 # ORIG (reference log) camera: its SPEED eases toward the van's speed at 1.6/s from rest
        self.u = 0.0; self.udot = 0.0
        self.v = V_CRUISE
        self.score = 0; self.lives = LIVES
        self.invuln = 0.0; self.probeCool = 0.0; self.boostT = 0.0; self.boostCool = 0.0
        self.tornadoes = []; self.hails = []; self.tokens = []; self.probes = []
        self.events = []
        # spawner state (every draw from self.rnd in this order — the JS must match)
        self.firstStorm = False
        self.hazT = 2.0                 # the first hail at 2.0 s
        self.tokT = 0.3                 # the first token at 0.3 s
        self.boltT = 4.0 + self.rnd() * 3.0
        self.nextId = 1
        self.hi = 0
        self.over = None

    # ---------- input ----------
    def input(self):
        x = y = 0.0
        for t0, t1, ix, iy in self.inputs['steer']:
            if t0 <= self.t < t1: x, y = ix, iy
        return x, y

    def press(self, btn):
        if self.over: return
        if btn == 'A':
            if self.probeCool > 0: self.ev('probe-denied'); return
            self.probeCool = PROBE_COOL
            self.probes.append(dict(id=self.nextId, u=self.u, x=self.xv - 1.5, age=0.0, state='fall', armed=False, locked=None, dmin=99.0, read=None))
            self.nextId += 1
            self.ev('drop', u=round(self.u, 2))
        elif btn == 'B':
            if self.boostCool > 0 or self.boostT > 0: self.ev('boost-denied'); return
            self.boostT = BOOST_T; self.boostCool = BOOST_COOL
            self.ev('boost', u=round(self.u, 2))

    def ev(self, etype, **kw):
        e = dict(t=round(self.t, 3), type=etype); e.update(kw); self.events.append(e)

    # ---------- spawning (seeded) ----------
    def progress(self): return clamp(self.t / CHASE_TIME, 0, 1)
    def spawnTornado(self, u, tier):
        ph = self.rnd() * 6.283185
        self.tornadoes.append(dict(id=self.nextId, u0=u, tier=tier, x=self.xcam + TORN_Z_SPAWN, state='disturb', tt=0.0, ph=ph, u=u))
        self.nextId += 1
        self.ev('disturbance', id=self.tornadoes[-1]['id'], u=round(u, 2), tier=tier)
    def spawnHail(self):
        u = clamp(self.u + self.udot * HAIL_FALL_S + (self.rnd() - 0.5) * 0.2, -0.85, 0.85)
        self.hails.append(dict(id=self.nextId, u=u, x=self.xv + self.v * HAIL_FALL_S, age=0.0))
        self.nextId += 1
        self.ev('hail-ring', id=self.hails[-1]['id'], u=round(u, 2))
    def spawnToken(self):
        kind = 'balloon' if self.rnd() < 0.22 else 'sun'
        u = -0.75 + self.rnd() * 1.5
        self.tokens.append(dict(id=self.nextId, kind=kind, u0=u, x=self.xcam + TOKEN_Z, ph=self.rnd() * 6.283185))
        self.nextId += 1
        self.ev('token', id=self.tokens[-1]['id'], kind=kind, u=round(u, 2))

    # ---------- step ----------
    def step(self, dt):
        self.t += dt
        if self.over: return
        for tp, b in self.inputs['press']:
            if self.t - dt < tp <= self.t: self.press(b)
        pg = self.progress()
        for k in ('invuln', 'probeCool', 'boostT', 'boostCool'):
            v = getattr(self, k) - dt
            setattr(self, k, v)
        ix, iy = self.input()
        boost = self.boostT > 0
        # forward speed: throttle/brake band, boost multiplier
        self.v = (V_BRAKE if iy > 0.3 else V_THROTTLE if iy < -0.3 else V_CRUISE) * (BOOST_MULT if boost else 1)
        # lateral: eased velocity toward the stick
        lat_target = ix * LAT_SPEED * (BOOST_LAT if boost else 1)
        self.udot = lerp(self.udot, lat_target, min(1, LAT_RAMP * dt))
        if abs(ix) < 0.05 and abs(self.udot) < 0.02: self.udot = 0.0
        self.u = clamp(self.u + self.udot * dt, -VAN_U_MAX, VAN_U_MAX)
        if abs(self.u) >= VAN_U_MAX: self.udot = 0.0
        # the camera (the model behind the FIXED reference log, rebuild/sequence-01.timeline.json of 00:52):
        # the camera's SPEED eases toward the van's speed at 1.6/s starting from rest, so the gap opens to
        # ~18.43 m over the first three seconds and stays there at cruise (19.44 under boost). Throttle/brake
        # bias the target speed toward the documented row band (15.24 / 16.84) and self-limit; the sequence
        # never throttles or brakes, so the replay is untouched by that bias.
        target_gap = Z_BRAKE if iy > 0.3 else Z_THROTTLE if iy < -0.3 else ZC
        bias = clamp((self.gap - target_gap) * 0.8, -1.5, 1.5) if abs(iy) > 0.3 else 0.0
        self.vcam = lerp(self.vcam, self.v + bias, min(1, 1.6 * dt))
        self.xv += self.v * dt
        self.xcam += self.vcam * dt
        self.gap = self.xv - self.xcam
        # spawners
        if not self.firstStorm and self.t >= 3.0:
            self.firstStorm = True
            self.spawnTornado(0.5, 1)                  # the teaching beat: every run's first funnel ahead-right
        self.tokT -= dt
        if self.tokT <= 0: self.spawnToken(); self.tokT = 1.2 + self.rnd() * 0.7
        self.hazT -= dt
        if self.hazT <= 0:
            self.hazT = lerp(1.6, 0.6, pg) * (0.75 + self.rnd() * 0.5)
            if self.rnd() < 0.42: self.spawnHail()
            else:
                roll = self.rnd(); tier = 0 if roll < 0.55 else 1 if roll < 0.85 else 2
                self.spawnTornado(-0.7 + self.rnd() * 1.4, tier)
        # tornadoes
        for tn in self.tornadoes[:]:
            tn['tt'] += dt
            T = TIERS[tn['tier']]
            if tn['state'] == 'disturb':
                if tn['tt'] >= DISTURB_S: tn['state'] = 'unzip'; tn['tt'] = 0.0; self.ev('touchdown', id=tn['id'], z=round(tn['x'] - self.xcam, 1))
                continue
            if tn['state'] == 'unzip' and tn['tt'] >= UNZIP_S: tn['state'] = 'active'; self.ev('active', id=tn['id'])
            tn['x'] -= T['vt'] * dt
            tn['u'] = tn['u0'] + T['sway'] * math.sin(self.t * 6.283185 / T['period'] + tn['ph'])
            zrel = tn['x'] - self.xcam
            if zrel < CULL_Z: self.tornadoes.remove(tn); continue
            if tn['state'] == 'active' and self.invuln <= 0:
                if abs(self.u - tn['u']) < T['r'] + VAN_HW and abs(self.gap - zrel) < VAN_HL + T['r'] * 5:
                    self.hurt('tornado', tn['id'])
        # hail
        for h in self.hails[:]:
            h['age'] += dt
            if h['age'] >= HAIL_FALL_S:
                self.hails.remove(h)
                zrel = h['x'] - self.xcam
                hit = abs(self.u - h['u']) < HAIL_R + VAN_HW and abs(self.gap - zrel) < VAN_HL + 0.5
                self.ev('hail-land', id=h['id'], u=round(h['u'], 2), z=round(zrel, 1), hit=hit)
                if hit and self.invuln <= 0: self.hurt('hail', h['id'])
        # tokens (carried toward the van by the wind)
        for k in self.tokens[:]:
            k['x'] -= (self.v + TOKEN_DRIFT) * dt
            k['u'] = k['u0'] + 0.08 * math.sin(self.t * 2.0 + k['ph'])
            zrel = k['x'] - self.xcam
            if zrel < self.gap - 3.5: self.tokens.remove(k); continue
            if abs(self.u - k['u']) < 0.36 and abs(self.gap - zrel) < 3.25:
                self.tokens.remove(k); pts = 25 if k['kind'] == 'balloon' else 10
                self.score += pts; self.ev('pickup', id=k['id'], kind=k['kind'], pts=pts, score=self.score)
        # probes
        for p in self.probes[:]:
            p['age'] += dt
            zrel = p['x'] - self.xcam
            if p['state'] == 'fall' and p['age'] >= PROBE_FALL_S:
                p['state'] = 'arming'; self.ev('probe-land', id=p['id'], u=round(p['u'], 2), z=round(zrel, 1))
            elif p['state'] == 'arming' and p['age'] >= PROBE_FALL_S + PROBE_ARM_S:
                p['state'] = 'armed'; p['until'] = self.t + PROBE_WINDOW_S; self.ev('probe-armed', id=p['id'])
            elif p['state'] == 'armed':
                # closest approach of any active contact; lock at READ_R, confirm when the contact has passed (or the window closes)
                best = None
                for tn in self.tornadoes:
                    if tn['state'] != 'active': continue
                    dz = (tn['x'] - self.xcam) - zrel
                    d = math.hypot(dz, (tn['u'] - p['u']) * 5.0)
                    if best is None or d < best[1]: best = (tn, d, dz)
                if best:
                    tn, d, dz = best
                    if p['locked'] is None and d <= READ_R:
                        p['locked'] = tn['id']; self.ev('lock', id=p['id'], tornado=tn['id'], d=round(d, 2), z=round(zrel, 1))
                    if p['locked'] == tn['id']:
                        p['dmin'] = min(p['dmin'], d)
                        passed = dz < 0
                        if passed or self.t >= p['until'] or zrel < PROBE_EXIT_Z:
                            direct = p['dmin'] <= DIRECT_R
                            p['read'] = 'direct' if direct else 'read'; p['state'] = 'read'
                            pts = 80 if direct else 50; self.score += pts
                            self.ev('confirm', id=p['id'], dmin=round(p['dmin'], 2), pts=pts, score=self.score, z=round(zrel, 1))
                if p['state'] == 'armed' and (self.t >= p['until'] or zrel < PROBE_EXIT_Z):
                    p['state'] = 'quiet'; self.ev('probe-quiet', id=p['id'])
            if zrel < CULL_Z:
                self.probes.remove(p)
        self.boltT -= dt
        if self.boltT <= 0: self.boltT = 6 + self.rnd() * 4; self.ev('lightning')
        if self.t >= CHASE_TIME: self.score += 100; self.over = 'WIN'; self.ev('win', score=self.score)

    def hurt(self, by, ident):
        self.lives -= 1; self.invuln = INVULN
        self.ev('HIT', by=by, id=ident, lives=self.lives)
        if self.lives <= 0: self.over = 'LOSE'; self.ev('lose', score=self.score)

    def snapshot(self):
        return dict(t=round(self.t, 3), u=round(self.u, 3), udot=round(self.udot, 3), gap=round(self.gap, 3), v=round(self.v, 2),
                    score=self.score, lives=self.lives, timeLeft=round(CHASE_TIME - self.t, 1),
                    probeCool=round(max(0, self.probeCool), 2), boostT=round(max(0, self.boostT), 2), boostCool=round(max(0, self.boostCool), 2),
                    tornadoes=[dict(id=t['id'], u=round(t['u'], 3), z=round(t['x'] - self.xcam, 2), tier=t['tier'], state=t['state']) for t in self.tornadoes],
                    hails=[dict(id=h['id'], u=round(h['u'], 3), z=round(h['x'] - self.xcam, 2), fall=round(h['age'] / HAIL_FALL_S, 3)) for h in self.hails],
                    tokens=[dict(id=k['id'], kind=k['kind'], u=round(k['u'], 3), z=round(k['x'] - self.xcam, 2)) for k in self.tokens],
                    probes=[dict(id=p['id'], u=round(p['u'], 3), z=round(p['x'] - self.xcam, 2), state=p['state'], locked=p['locked'], read=p['read']) for p in self.probes])

def run(script, seconds=16.0, label='seq01', snapshots=(7.5,)):
    s = Sim(SEED, script)
    dt = 1 / 60
    snaps = {}
    rows = []
    nextRow = 0.0
    while s.t < seconds:
        s.step(dt)
        if s.t >= nextRow:
            rows.append(s.snapshot()); nextRow += 1.0
        for ts in snapshots:
            if abs(s.t - ts) < dt / 2: snaps[str(ts)] = s.snapshot()
        if s.over: break
    return s, rows, snaps

SCRIPT = {
    'steer': [
        [1.5, 2.05, 1, 0],      # right, toward the token lane (+0.4); stop before the hail ring
        [5.5, 6.35, -1, 0],     # left to the centre (u ~ -0.05) as the funnel bears down
        [7.3, 7.95, -1, 0],     # boost + swerve into the escape lane
        [15.0, 15.6, 1, 0],     # drift right, away from the tier-2 funnel ahead-left
    ],
    'press': [[6.9, 'A'], [7.3, 'B']],
}

if __name__ == '__main__':
    s, rows, snaps = run(SCRIPT)
    print('EVENTS')
    for e in s.events: print(' ', e)
    print('\nPER-SECOND')
    for r in rows:
        print(f"  t={r['t']:5.2f} u={r['u']:+.2f} gap={r['gap']:.2f} v={r['v']:.1f} score={r['score']:3d} lives={r['lives']} cool(P/B)={r['probeCool']:.1f}/{r['boostCool']:.1f}  T={[(t['id'],t['state'][0],t['u'],t['z']) for t in r['tornadoes']]}  H={[(h['u'],h['z'],h['fall']) for h in r['hails']]}  K={[(k['kind'][0],k['u'],k['z']) for k in r['tokens']]}  P={[(p['state'],p['z']) for p in r['probes']]}")
    print('\nSNAPSHOT t=7.5:', json.dumps(snaps.get('7.5'), indent=None))
    out = dict(seed=SEED, script=SCRIPT, events=s.events, perSecond=rows, snapshots=snaps, final=s.snapshot())
    json.dump(out, open(__file__.replace('seq-sim.py', 'sequence-01.timeline.json'), 'w'), indent=1)
    # RNG self-check values (the JS mulberry32 must print the same five numbers)
    r = mulberry32(SEED); print('\nRNG first 5:', [round(r(), 6) for _ in range(5)])
