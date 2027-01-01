/* STORM CHASER rebuild - simulation.  A faithful JS port of rebuild/seq-sim.py: same units, same step order, same RNG draw order.
   Pure data + plain functions: no Phaser objects, no DOM, no clock.  Fixed step 1/60 s behind an accumulator (seq.js).
   Units: u in road half-widths (-1..1 across the road, 1 u = 5 m); z_rel in metres ahead of the camera's ground point;
   d = ZC / z_rel is the ONE depth number the view projects (screenY = horizon + q(d)*roadH, q(d) = d).

   TWO MODES, fixed at construction (this.mode): 'seq' (a script: sequence 01's self-test) keeps the reference sim exactly -
   same curve, same RNG draws, LOSE at 12.017 / score 100 / hits 5.517, 8.95, 12.017 / 40 events / 721 steps - and 'full'
   (a live run of the 75-second chase):
   - the hazard curve is a knot curve (a gentle opening after the teaching tornado, then building to the wall) instead of one lerp;
   - no tier-2 wedge before 30 s;
   - a DIRECTOR on its own RNG stream (drnd = mulberry32(seed ^ 0x5bd1e995), so tuning it never reshuffles the base weather):
       hail WAVES (a curtain of 4-6 stones across the road with one readable gap) and funnel PAIRS (two funnels on one side,
       the open lane on the other) on stepped intervals that shorten through the run; nothing new spawns after 71 s.
   - probesLocked / readings counters for the results panel; the demo (title attract) mode has no hazards.
   - the bots (SCSim.runBot) drive the sim for the difficulty check: a novice must survive 30 s, a skilled player is busy all 75. */
(function (root){
  'use strict';
  var SEED = 20261231;
  var CHASE_TIME = 75.0, LIVES = 3, INVULN = 1.6;
  var PROBE_COOL = 1.1, BOOST_T = 1.4, BOOST_COOL = 5.0;
  var ZC = 16.0;
  var V_CRUISE = 4.0, V_THROTTLE = 5.0, V_BRAKE = 2.5, BOOST_MULT = 1.6;
  var LAT_SPEED = 0.7, LAT_RAMP = 12.0, BOOST_LAT = 1.4;
  var VAN_HW = 0.21, VAN_HL = 2.25;
  var Z_THROTTLE = 15.24, Z_BRAKE = 16.84;
  var VAN_U_MAX = 1.0 - VAN_HW - 0.02;
  var TIERS = [
    { r: 0.22, vt: 2.5, sway: 0.20, period: 2.0 },
    { r: 0.30, vt: 3.0, sway: 0.20, period: 2.0 },
    { r: 0.42, vt: 3.6, sway: 0.25, period: 1.6 }
  ];
  var DISTURB_S = 1.2, UNZIP_S = 0.4, TORN_Z_SPAWN = 40.0;
  var HAIL_FALL_S = 1.6, HAIL_R = 0.06;
  var TOKEN_Z = 30.0, TOKEN_DRIFT = 1.0;
  var PROBE_FALL_S = 0.25, PROBE_ARM_S = 0.2, PROBE_WINDOW_S = 1.5;
  var READ_R = 6.0, DIRECT_R = 3.5;
  // tornadoes/probes this close to the camera's ground point are removed (behind every layout's bottom edge)
  var CULL_Z = 2.0, PROBE_EXIT_Z = 4.0;
  var TAU = Math.PI * 2;
  var STEP = 1 / 60;
  // ---- the full game's curve ----
  var DIRECT_START = 12.5, SPAWN_END = 71.0;              // the director's first tick / the last spawn (the escape run is clean)
  var TIER2_MIN_T = 30.0;                                 // no wedge before this
  var FIRST_HAZ = 5.0;                                    // the first base hazard (after the teaching tornado at 3.0)
  var HAZ_KNOTS = [[0, 3.4], [12, 3.0], [20, 2.6], [30, 2.2], [45, 1.6], [60, 1.1], [75, 0.7]];   // base hazard interval, seconds
  var PAIR_KNOTS = [[30, 16], [50, 12], [75, 8]], WAVE_KNOTS = [[30, 14], [50, 10], [75, 7]];
  var FIRST_PAIR = 13.0, FIRST_WAVE = 7.0;                // director timers at t = DIRECT_START -> first pair ~25.5, first wave ~19.5

  // mulberry32, 32-bit, in the Python's exact operation order (seq-sim.py).  Math.imul gives the low 32 bits of a product.
  function mulberry32_exact(a){
    a = a >>> 0;
    return function (){
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul((t ^ (t >>> 15)) >>> 0, (t | 1)) >>> 0;
      var p = Math.imul((t ^ (t >>> 7)) >>> 0, (t | 61)) >>> 0;
      var t0 = t;                                   // Python: t ^ ((t + P) & M)  where t is the value BEFORE this expression
      t = (t0 ^ ((t0 + p) >>> 0)) >>> 0;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296.0;
    };
  }
  var mulberry32_ = mulberry32_exact;

  function clamp(x, a, b){ return Math.max(a, Math.min(b, x)); }
  function lerp(a, b, t){ return a + (b - a) * t; }
  function hypot(a, b){ return Math.sqrt(a * a + b * b); }
  // piecewise-linear curve through [t, value] knots, flat outside the ends
  function knotCurve(knots, t){
    if (t <= knots[0][0]) return knots[0][1];
    for (var i = 0; i + 1 < knots.length; i++){
      if (t <= knots[i + 1][0]){ var k = (t - knots[i][0]) / (knots[i + 1][0] - knots[i][0]); return lerp(knots[i][1], knots[i + 1][1], k); }
    }
    return knots[knots.length - 1][1];
  }

  // ---- the escape lane (full game) ----
  // Every funnel's kill zone is |gap - z| < VAN_HL + r*5 at its contact lane u0 +- (sway + r + VAN_HW); a hailstone's is
  // |u - h.u| < HAIL_R + VAN_HW at the van's row when it lands.  Two threats whose kill windows fall within PAD seconds of
  // each other must share ONE free lane (the van crosses the road at 0.7 u/s: 2.5 s = 1.75 u, so windows further apart than
  // that are always reachable).  freeLane() returns the widest free run in the van's reach; pickFunnelU / pickHailU / the
  // wave's gap place every new threat so that run stays >= LANE_MIN wide.  Sequence 01 never calls these.
  var LANE_PAD = 2.5, LANE_MIN = 0.45, HAIL_PAD = 1.0, HAIL_LANE_MIN = 0.4;
  function freeLane(blocks){
    var edges = [], LO = -VAN_U_MAX, HI = VAN_U_MAX, i;
    for (i = 0; i < blocks.length; i++){ edges.push([Math.max(-2, blocks[i].u0 - blocks[i].hw), Math.min(2, blocks[i].u0 + blocks[i].hw)]); }
    edges.sort(function (a, b){ return a[0] - b[0]; });
    var best = { w: 0, c: 0, lo: LO, hi: HI }, cur = LO;
    for (i = 0; i < edges.length; i++){
      var e0 = Math.max(edges[i][0], LO), e1 = Math.min(edges[i][1], HI);
      if (e1 <= cur) continue;
      if (e0 > cur && e0 - cur > best.w){ best = { w: e0 - cur, c: (cur + e0) / 2, lo: cur, hi: e0 }; }
      cur = Math.max(cur, e1);
      if (cur >= HI) return best;
    }
    if (HI - cur > best.w) best = { w: HI - cur, c: (cur + HI) / 2, lo: cur, hi: HI };
    return best;
  }
  Sim.prototype.threatBlocks = function (tIn, tOut, pad){
    // every funnel / hailstone whose kill window lies within pad s of [tIn, tOut] (times relative to now)
    var out = [], now = this.t, i;
    for (i = 0; i < this.tornadoes.length; i++){
      var tn = this.tornadoes[i], T = TIERS[tn.tier], z = tn.x - this.xcam, K = VAN_HL + T.r * 5;
      if (tn.demo || z < this.gap - K) continue;                                // already out of its kill zone
      var tMove = tn.state === 'disturb' ? Math.max(0, DISTURB_S - tn.tt) : 0, c = T.vt + V_CRUISE;
      var a = now + tMove + Math.max(0, z - (this.gap + K)) / c, b = now + tMove + (z - (this.gap - K)) / c;
      if (b + pad < tIn || a - pad > tOut) continue;
      out.push({ u0: tn.u0, hw: T.sway + T.r + VAN_HW, tier: tn.tier, tIn: a, tOut: b });
    }
    for (i = 0; i < this.hails.length; i++){
      var h = this.hails[i], tl = now + (HAIL_FALL_S - h.age);
      if (tl + pad < tIn || tl - pad > tOut) continue;
      out.push({ u0: h.u, hw: HAIL_R + VAN_HW + 0.06, tier: -1, tIn: tl - 0.15, tOut: tl + 0.15 });
    }
    return out;
  };
  Sim.prototype.newFunnelWindow = function (tier){
    var T = TIERS[tier], c = T.vt + V_CRUISE, K = VAN_HL + T.r * 5;
    return { tIn: this.t + DISTURB_S + Math.max(0, TORN_Z_SPAWN - (this.gap + K)) / c, tOut: this.t + DISTURB_S + (TORN_Z_SPAWN - (this.gap - K)) / c };
  };
  Sim.prototype.pickFunnelU = function (uWant, tier){
    if (this.mode !== 'full') return uWant;
    var T = TIERS[tier], hw = T.sway + T.r + VAN_HW, W = this.newFunnelWindow(tier);
    var blocks = this.threatBlocks(W.tIn, W.tOut, LANE_PAD);
    var cands = [uWant, -uWant, 0.75, -0.75, 0.55, -0.55, 0.3, -0.3, 0.0], best = uWant, bestW = -1;
    for (var i = 0; i < cands.length; i++){
      var u = clamp(cands[i], -0.85, 0.85);
      if (tier === 2) u = (u < 0 ? -1 : 1) * Math.max(0.65, Math.abs(u));     // a wedge anchors a flank (it blocks +-0.88)
      var r = freeLane(blocks.concat([{ u0: u, hw: hw + 0.05 }]));
      if (r.w > bestW + 0.001){ bestW = r.w; best = u; }
      if (r.w >= LANE_MIN) return u;                                           // the first candidate that leaves a readable lane
    }
    return best;                                                                // none does: the widest run
  };
  Sim.prototype.pickHailU = function (uWant){
    if (this.mode !== 'full') return uWant;
    var tl = this.t + HAIL_FALL_S, hw = HAIL_R + VAN_HW + 0.06;
    var blocks = this.threatBlocks(tl, tl, HAIL_PAD), lane = freeLane(blocks), c = lane.c;
    var cands = [uWant, 2 * c - uWant, c - 0.55, c + 0.55, c - 0.85, c + 0.85, 0.0, -0.5, 0.5, -0.8, 0.8], best = uWant, bestW = -1;
    for (var i = 0; i < cands.length; i++){
      var u = clamp(cands[i], -0.85, 0.85), r = freeLane(blocks.concat([{ u0: u, hw: hw }]));
      if (r.w > bestW + 0.001){ bestW = r.w; best = u; }
      if (r.w >= HAIL_LANE_MIN) return u;
    }
    return best;
  };

  function Sim(seed, script, opts){
    opts = opts || {};
    this.rnd = mulberry32_(seed);
    this.script = script || null;        // replay: { steer: [[t0,t1,x,y],...], press: [[t,btn],...] }
    this.mode = script ? 'seq' : 'full'; // fixed for the sim's life: 'seq' = the reference sequence, 'full' = a live chase
    this.ix = 0; this.iy = 0;            // live input (used when script is null)
    this.t = 0.0;
    this.xv = 0.0;
    this.xcam = -ZC;               // the camera's ground point (world X); rest: xv - xcam = ZC
    this.gap = ZC;                 // smoothed van-to-camera distance (m); the projection uses d = ZC / gap
    this.u = 0.0; this.udot = 0.0;
    this.v = V_CRUISE;
    this.score = 0; this.lives = LIVES;
    this.invuln = 0.0; this.probeCool = 0.0; this.boostT = 0.0; this.boostCool = 0.0;
    this.tornadoes = []; this.hails = []; this.tokens = []; this.probes = [];
    this.events = [];
    this.firstStorm = false;
    this.hazT = script ? 2.0 : FIRST_HAZ;
    this.tokT = 0.3;
    this.boltT = 4.0 + this.rnd() * 3.0;
    this.nextId = 1;
    this.over = null;
    this.seed = seed;
    this.steps = 0;
    // ---- the full game ----
    this.demo = !!opts.demo;                   // the title's attract drive: no hazards, no clock; two distant funnels under the wall
    this.drnd = mulberry32_(((seed >>> 0) ^ 0x5BD1E995) >>> 0);   // the director's own stream
    this.pairT = FIRST_PAIR; this.waveT = FIRST_WAVE;
    this.probesLocked = 0; this.readings = 0; this.waves = 0; this.pairs = 0;
    if (this.demo){
      this.gap = ZC + 10.0;                    // the van ARRIVES: the camera gap eases 26 -> 16 over the first two seconds
      this.tornadoes.push({ id: this.nextId++, u0: -0.92, tier: 2, x: 0, state: 'active', tt: 0, ph: 1.3, u: -0.92, demo: true, dz: 46 });
      this.tornadoes.push({ id: this.nextId++, u0: 1.02, tier: 1, x: 0, state: 'active', tt: 0, ph: 4.0, u: 1.02, demo: true, dz: 58 });
      this.boltT = 1.6;
    }
  }
  Sim.prototype.consts = function (){ return { ZC: ZC, VAN_HW: VAN_HW, VAN_HL: VAN_HL, TIERS: TIERS, HAIL_R: HAIL_R, HAIL_FALL_S: HAIL_FALL_S,
    PROBE_FALL_S: PROBE_FALL_S, PROBE_ARM_S: PROBE_ARM_S, READ_R: READ_R, CHASE_TIME: CHASE_TIME, TORN_Z_SPAWN: TORN_Z_SPAWN, VAN_U_MAX: VAN_U_MAX, STEP: STEP }; };

  Sim.prototype.input = function (){
    if (!this.script) return { x: this.ix, y: this.iy };
    var x = 0, y = 0;
    for (var i = 0; i < this.script.steer.length; i++){
      var w = this.script.steer[i];
      if (w[0] <= this.t && this.t < w[1]){ x = w[2]; y = w[3]; }
    }
    return { x: x, y: y };
  };
  Sim.prototype.ev = function (etype, kw){
    var e = { t: this.t, type: etype };
    if (kw) for (var k in kw) e[k] = kw[k];
    this.events.push(e);
  };
  Sim.prototype.press = function (btn){
    if (this.over) return;
    if (btn === 'A'){
      if (this.probeCool > 0){ this.ev('probe-denied'); return; }
      this.probeCool = PROBE_COOL;
      this.probes.push({ id: this.nextId, u: this.u, x: this.xv - 1.5, age: 0.0, state: 'fall', locked: null, dmin: 99.0, read: null, until: 0 });
      this.nextId++;
      this.ev('drop', { u: Math.round(this.u * 100) / 100 });
    } else if (btn === 'B'){
      if (this.boostCool > 0 || this.boostT > 0){ this.ev('boost-denied'); return; }
      this.boostT = BOOST_T; this.boostCool = BOOST_COOL;
      this.ev('boost', { u: Math.round(this.u * 100) / 100 });
    }
  };
  Sim.prototype.progress = function (){ return clamp(this.t / CHASE_TIME, 0, 1); };
  Sim.prototype.spawnTornado = function (u, tier){
    var ph = this.rnd() * 6.283185;
    var tn = { id: this.nextId, u0: u, tier: tier, x: this.xcam + TORN_Z_SPAWN, state: 'disturb', tt: 0.0, ph: ph, u: u };
    this.tornadoes.push(tn);
    this.nextId++;
    this.ev('disturbance', { id: tn.id, u: Math.round(u * 100) / 100, tier: tier });
  };
  Sim.prototype.spawnHail = function (u, placed){
    if (u == null) u = clamp(this.u + this.udot * HAIL_FALL_S + (this.rnd() - 0.5) * 0.2, -0.85, 0.85);
    else if (!placed) u = this.pickHailU(u);           // a wave stone keeps its place (the wave's gap already respects the lane)
    var h = { id: this.nextId, u: u, x: this.xv + this.v * HAIL_FALL_S, age: 0.0 };
    this.hails.push(h);
    this.nextId++;
    this.ev('hail-ring', { id: h.id, u: Math.round(u * 100) / 100 });
  };
  Sim.prototype.spawnToken = function (){
    var kind = this.rnd() < 0.22 ? 'balloon' : 'sun';
    var u = -0.75 + this.rnd() * 1.5;
    // full game: a pickup is never placed in a funnel's lane (a sparkle beside a twister reads as bait to a first-time player);
    // the reference sequence's draw is untouched (one nudge, no extra rng)
    if (this.mode === 'full'){
      for (var i = 0; i < this.tornadoes.length; i++){ var tn = this.tornadoes[i], T = TIERS[tn.tier], dz = tn.x - this.xcam - TOKEN_Z;
        if (tn.demo || dz < -8 || dz > 14) continue;
        var keep = T.r + T.sway + 0.45; if (Math.abs(u - tn.u) < keep) u = clamp(tn.u + (u >= tn.u ? keep : -keep), -1.15, 1.15); }
    }
    var k = { id: this.nextId, kind: kind, u0: u, x: this.xcam + TOKEN_Z, ph: this.rnd() * 6.283185, u: u };
    this.tokens.push(k);
    this.nextId++;
    this.ev('token', { id: k.id, kind: kind, u: Math.round(u * 100) / 100 });
  };
  // ---- the director (full game, t >= DIRECT_START) ----
  Sim.prototype.spawnHailWave = function (){
    // a curtain of stones across the road with ONE hole: the hole is the lane the funnels leave open at landing time
    // (a stone's danger radius is 0.27, so the nearest stone sits 0.62 from the hole's centre: the hole stays >= 0.58 wide)
    var tl = this.t + HAIL_FALL_S, lane = freeLane(this.threatBlocks(tl, tl, HAIL_PAD));
    var gapU = lane.w > 0 ? lane.c : -0.45 + this.drnd() * 0.9;
    gapU = Math.round(clamp(gapU, -0.5, 0.5) * 100) / 100;
    var placed = 0, maxPerSide = this.t < 30 ? 2 : 3, k;
    for (k = 1; k <= maxPerSide; k++){ var ul = gapU - 0.62 - (k - 1) * 0.36; if (ul >= -0.85){ this.spawnHail(Math.round(ul * 100) / 100, true); placed++; } }
    for (k = 1; k <= maxPerSide; k++){ var ur = gapU + 0.62 + (k - 1) * 0.36; if (ur <= 0.85){ this.spawnHail(Math.round(ur * 100) / 100, true); placed++; } }
    this.waves++;
    this.ev('wave', { n: placed, gap: gapU });
  };
  Sim.prototype.spawnPair = function (){
    // two funnels on ONE side; the other side is the open lane.  The near funnel sits 0.28..0.5 from the centre so the lane
    // (its danger edge + sway .. the van's edge limit 0.77) stays >= ~0.4 wide
    var ta = this.drnd() < 0.65 ? 0 : 1, tb = this.drnd() < 0.65 ? 0 : 1;
    var lane = freeLane(this.threatBlocks(this.newFunnelWindow(1).tIn, this.newFunnelWindow(1).tOut, LANE_PAD));
    var L = lane.w >= LANE_MIN ? (lane.c >= 0 ? 1 : -1) : (this.drnd() < 0.5 ? -1 : 1);   // the lane's side: where the road is already open
    if (this.t >= 50 && this.drnd() < 0.3) ta = 2;                 // late: a wedge anchors the far flank
    var ua = -L * (0.85 - this.drnd() * 0.25), ub = -L * (0.5 - this.drnd() * 0.22);
    this.spawnTornado(ua, ta); this.spawnTornado(ub, tb);
    this.pairs++;
    this.ev('pair', { side: L, a: Math.round(ua * 100) / 100, b: Math.round(ub * 100) / 100 });
  };
  Sim.prototype.director = function (dt){
    if (this.mode !== 'full' || this.t < DIRECT_START || this.t >= SPAWN_END) return;
    this.pairT -= dt; this.waveT -= dt;
    if (this.pairT <= 0){ this.spawnPair(); this.pairT = knotCurve(PAIR_KNOTS, this.t) * (0.85 + this.drnd() * 0.3); }
    if (this.waveT <= 0){ this.spawnHailWave(); this.waveT = knotCurve(WAVE_KNOTS, this.t) * (0.85 + this.drnd() * 0.3); }
  };
  Sim.prototype.hazInterval = function (){
    if (this.mode === 'seq') return lerp(1.6, 0.6, this.progress());   // sequence 01's reference curve, untouched
    return knotCurve(HAZ_KNOTS, this.t);                               // the full game's curve
  };
  Sim.prototype.hurt = function (by, ident){
    this.lives--; this.invuln = INVULN;
    this.ev('HIT', { by: by, id: ident, lives: this.lives });
    if (this.lives <= 0){ this.over = 'LOSE'; this.ev('lose', { score: this.score }); }
  };

  Sim.prototype.step = function (dt){
    this.t += dt; this.steps++;
    if (this.over) return;
    if (this.script){
      for (var i = 0; i < this.script.press.length; i++){
        var tp = this.script.press[i];
        if (this.t - dt < tp[0] && tp[0] <= this.t) this.press(tp[1]);
      }
    }
    var pg = this.progress();
    this.invuln -= dt; this.probeCool -= dt; this.boostT -= dt; this.boostCool -= dt;
    var inp = this.input(), ix = inp.x, iy = inp.y;
    var boost = this.boostT > 0;
    this.v = (iy > 0.3 ? V_BRAKE : iy < -0.3 ? V_THROTTLE : V_CRUISE) * (boost ? BOOST_MULT : 1);
    var lat_target = ix * LAT_SPEED * (boost ? BOOST_LAT : 1);
    this.udot = lerp(this.udot, lat_target, Math.min(1, LAT_RAMP * dt));
    if (Math.abs(ix) < 0.05 && Math.abs(this.udot) < 0.02) this.udot = 0.0;
    this.u = clamp(this.u + this.udot * dt, -VAN_U_MAX, VAN_U_MAX);
    if (Math.abs(this.u) >= VAN_U_MAX) this.udot = 0.0;
    // the camera (rebuild/seq-sim.py of 01:01 — the reference per ART-SPEC.md section 0): the van-to-camera gap is the
    // smoothed STATE, eased toward the throttle/brake target at 1.6/s; the camera is derived from it, so at cruise
    // gap = ZC exactly -> d = 1.0 -> the rear tires sit 81% down the play area (throttle nearer/larger, brake further).
    var target_gap = iy > 0.3 ? Z_BRAKE : iy < -0.3 ? Z_THROTTLE : ZC;
    this.xv += this.v * dt;
    this.gap = lerp(this.gap, target_gap, Math.min(1, 1.6 * dt));
    this.xcam = this.xv - this.gap;
    if (this.demo){
      // the title: the two distant funnels ride along under the wall, swaying; a bolt every few seconds; nothing dangerous
      for (var d = 0; d < this.tornadoes.length; d++){
        var dn = this.tornadoes[d], DT = TIERS[dn.tier];
        dn.tt += dt; dn.x = this.xcam + dn.dz; dn.u = dn.u0 + DT.sway * Math.sin(this.t * TAU / DT.period + dn.ph);
      }
      this.boltT -= dt;
      if (this.boltT <= 0){ this.boltT = 5 + this.rnd() * 4; this.ev('lightning'); }
      return;
    }
    // spawners (every draw from this.rnd in this order)
    if (!this.firstStorm && this.t >= 3.0){ this.firstStorm = true; this.spawnTornado(0.5, 1); }
    this.tokT -= dt;
    if (this.tokT <= 0){ this.spawnToken(); this.tokT = 1.2 + this.rnd() * 0.7; }
    this.hazT -= dt;
    if (this.hazT <= 0){
      this.hazT = this.hazInterval() * (0.75 + this.rnd() * 0.5);
      if (this.rnd() < 0.42) this.spawnHail();
      else {
        var roll = this.rnd(); var tier = roll < 0.55 ? 0 : roll < 0.85 ? 1 : 2;
        if (tier === 2 && this.t < TIER2_MIN_T && this.mode === 'full') tier = 1;   // full game: no wedge in the opening
        this.spawnTornado(this.pickFunnelU(-0.7 + this.rnd() * 1.4, tier), tier);
      }
    }
    if (this.mode === 'full' && this.t >= SPAWN_END && this.t - dt < SPAWN_END){ this.ev('clearing'); }   // the last 4 s: the escape run, nothing new
    this.director(dt);
    // tornadoes
    for (var ti = this.tornadoes.length - 1; ti >= 0; ti--){
      var tn = this.tornadoes[ti];
      tn.tt += dt;
      var T = TIERS[tn.tier];
      if (tn.state === 'disturb'){
        if (tn.tt >= DISTURB_S){ tn.state = 'unzip'; tn.tt = 0.0; this.ev('touchdown', { id: tn.id, z: Math.round((tn.x - this.xcam) * 10) / 10 }); }
        continue;
      }
      if (tn.state === 'unzip' && tn.tt >= UNZIP_S){ tn.state = 'active'; this.ev('active', { id: tn.id }); }
      tn.x -= T.vt * dt;
      tn.u = tn.u0 + T.sway * Math.sin(this.t * TAU / T.period + tn.ph);
      var zrel = tn.x - this.xcam;
      if (zrel < CULL_Z){ this.tornadoes.splice(ti, 1); continue; }
      if (tn.state === 'active' && this.invuln <= 0){
        if (Math.abs(this.u - tn.u) < T.r + VAN_HW && Math.abs(this.gap - zrel) < VAN_HL + T.r * 5) this.hurt('tornado', tn.id);
      }
    }
    // hail
    for (var hi = this.hails.length - 1; hi >= 0; hi--){
      var h = this.hails[hi];
      h.age += dt;
      if (h.age >= HAIL_FALL_S){
        this.hails.splice(hi, 1);
        var hz = h.x - this.xcam;
        var hit = Math.abs(this.u - h.u) < HAIL_R + VAN_HW && Math.abs(this.gap - hz) < VAN_HL + 0.5;
        this.ev('hail-land', { id: h.id, u: Math.round(h.u * 100) / 100, z: Math.round(hz * 10) / 10, hit: hit });
        if (hit && this.invuln <= 0) this.hurt('hail', h.id);
      }
    }
    // tokens
    for (var ki = this.tokens.length - 1; ki >= 0; ki--){
      var k = this.tokens[ki];
      k.x -= (this.v + TOKEN_DRIFT) * dt;
      k.u = k.u0 + 0.08 * Math.sin(this.t * 2.0 + k.ph);
      var kz = k.x - this.xcam;
      if (kz < this.gap - 3.5){ this.tokens.splice(ki, 1); continue; }
      if (Math.abs(this.u - k.u) < 0.36 && Math.abs(this.gap - kz) < 3.25){
        this.tokens.splice(ki, 1);
        var pts = k.kind === 'balloon' ? 25 : 10;
        this.score += pts; this.ev('pickup', { id: k.id, kind: k.kind, pts: pts, score: this.score });
      }
    }
    // probes
    for (var pi = this.probes.length - 1; pi >= 0; pi--){
      var p = this.probes[pi];
      p.age += dt;
      var pz = p.x - this.xcam;
      if (p.state === 'fall' && p.age >= PROBE_FALL_S){ p.state = 'arming'; this.ev('probe-land', { id: p.id, u: Math.round(p.u * 100) / 100, z: Math.round(pz * 10) / 10 }); }
      else if (p.state === 'arming' && p.age >= PROBE_FALL_S + PROBE_ARM_S){ p.state = 'armed'; p.until = this.t + PROBE_WINDOW_S; this.ev('probe-armed', { id: p.id }); }
      else if (p.state === 'armed'){
        var best = null;
        for (var bj = 0; bj < this.tornadoes.length; bj++){
          var bt = this.tornadoes[bj];
          if (bt.state !== 'active') continue;
          var dz = (bt.x - this.xcam) - pz;
          var dd = hypot(dz, (bt.u - p.u) * 5.0);
          if (best === null || dd < best.d) best = { tn: bt, d: dd, dz: dz };
        }
        if (best){
          var tn2 = best.tn, d2 = best.d, dz2 = best.dz;
          if (p.locked === null && d2 <= READ_R){ p.locked = tn2.id; this.probesLocked++; this.ev('lock', { id: p.id, tornado: tn2.id, d: Math.round(d2 * 100) / 100, z: Math.round(pz * 10) / 10 }); }
          if (p.locked === tn2.id){
            p.dmin = Math.min(p.dmin, d2);
            var passed = dz2 < 0;
            if (passed || this.t >= p.until || pz < PROBE_EXIT_Z){
              var direct = p.dmin <= DIRECT_R;
              p.read = direct ? 'direct' : 'read'; p.state = 'read';
              var ppts = direct ? 80 : 50; this.score += ppts; this.readings++;
              this.ev('confirm', { id: p.id, dmin: Math.round(p.dmin * 100) / 100, pts: ppts, score: this.score, z: Math.round(pz * 10) / 10 });
            }
          }
        }
        if (p.state === 'armed' && (this.t >= p.until || pz < PROBE_EXIT_Z)){ p.state = 'quiet'; this.ev('probe-quiet', { id: p.id }); }
      }
      if (pz < CULL_Z) this.probes.splice(pi, 1);
    }
    this.boltT -= dt;
    if (this.boltT <= 0){ this.boltT = 6 + this.rnd() * 4; this.ev('lightning'); }
    if (this.t >= CHASE_TIME){ this.score += 100; this.over = 'WIN'; this.ev('win', { score: this.score }); }
  };

  Sim.prototype.snapshot = function (){
    var r3 = function (x){ return Math.round(x * 1000) / 1000; }, r2 = function (x){ return Math.round(x * 100) / 100; };
    return {
      t: r3(this.t), u: r3(this.u), udot: r3(this.udot), gap: r3(this.gap), v: r2(this.v), score: this.score, lives: this.lives,
      timeLeft: Math.round((CHASE_TIME - this.t) * 10) / 10, probeCool: r2(Math.max(0, this.probeCool)), boostT: r2(Math.max(0, this.boostT)), boostCool: r2(Math.max(0, this.boostCool)),
      tornadoes: this.tornadoes.map(function (t){ return { id: t.id, u: r3(t.u), z: r2(t.x - this.xcam), tier: t.tier, state: t.state }; }, this),
      hails: this.hails.map(function (h){ return { id: h.id, u: r3(h.u), z: r2(h.x - this.xcam), fall: r3(h.age / HAIL_FALL_S) }; }, this),
      tokens: this.tokens.map(function (k){ return { id: k.id, kind: k.kind, u: r3(k.u), z: r2(k.x - this.xcam) }; }, this),
      probes: this.probes.map(function (p){ return { id: p.id, u: r3(p.u), z: r2(p.x - this.xcam), state: p.state, locked: p.locked, read: p.read }; }, this)
    };
  };

  // The fixed script of sequence 01 (rebuild/SEQUENCE.md).  Final.
  var SCRIPT = {
    seed: SEED,
    steer: [[1.5, 2.05, 1, 0], [5.5, 6.35, -1, 0], [7.3, 7.95, -1, 0], [15.0, 15.6, 1, 0]],
    press: [[6.9, 'A'], [7.3, 'B']]
  };

  // headless replay: steps the sim to `seconds` with the script, returns the sim (used by GAME.verifyReplay)
  function runScript(seconds, script){
    var s = new Sim(SEED, script || SCRIPT);
    var steps = 0;
    while (s.t < seconds && !s.over){ s.step(STEP); steps++; }
    s.steps = steps;
    return s;
  }

  // ---------------------------------------------------------------- bots (the difficulty check; no DOM)
  // Each bot is a pure function of the sim state (+ a small memory object) -> { x, y, a, b }.  Deterministic, so a bot run at a
  // fixed seed is a reproducible "player" (three runs = three identical logs).
  function threatsAhead(s, zMax){
    var out = [];
    for (var i = 0; i < s.tornadoes.length; i++){
      var tn = s.tornadoes[i], T = TIERS[tn.tier], z = tn.x - s.xcam;
      if (z < s.gap - 3 || z > zMax) continue;
      out.push({ kind: 'tn', tn: tn, z: z, u: tn.u, r: T.r + VAN_HW, vt: T.vt + s.v, state: tn.state });
    }
    for (i = 0; i < s.hails.length; i++){
      var h = s.hails[i], hz = h.x - s.xcam, left = HAIL_FALL_S - h.age;
      if (left < -0.05) continue;
      out.push({ kind: 'hail', h: h, z: hz, u: h.u, r: HAIL_R + VAN_HW, vt: s.v, state: 'hail', left: left });
    }
    return out;
  }
  // the danger of sitting at lane u over the next `horizon` seconds: integrates each threat's swept lane as it passes the van
  function laneCost(s, u, horizon){
    var cost = 0, th = threatsAhead(s, 44);
    for (var i = 0; i < th.length; i++){
      var t = th[i], T = t.tn ? TIERS[t.tn.tier] : null;
      var ttz = t.kind === 'hail' ? Math.max(0, t.left) : Math.max(0, (t.z - s.gap) / Math.max(1, t.vt));
      if (ttz > horizon) continue;
      var sweep = T ? T.sway : 0.1;                           // the funnel sways +-sweep over its pass; hail drifts +-0.1
      var du = Math.abs(u - t.u), edge = t.r + sweep;
      var k = du < edge ? 1 : du < edge + 0.12 ? 0.6 : 0;
      cost += k * (1.2 - 0.8 * ttz / horizon) * (t.kind === 'hail' ? 0.8 : 1.0);
    }
    return cost;
  }
  var BOTS = {
    none: function (s, m){ return { x: 0, y: 0, a: false, b: false }; },
    // a first-time player who reads the telegraphs: reacts (0.5 s late) when a funnel or a hail ring threatens the van's
    // lane, steers away from it at full lock, never drops a probe or boosts, drifts back toward the middle when all is clear
    novice: function (s, m){
      m.t = (m.t || 0) + STEP; m.react = m.react || 0; m.dir = m.dir || 0; m.tgt = m.tgt || 0;
      var th = threatsAhead(s, 30), near = null, time0 = 1e9;
      for (var i = 0; i < th.length; i++){
        var t = th[i];
        if (t.kind === 'tn' && t.state === 'disturb') continue;
        var ttz = t.kind === 'hail' ? Math.max(0, t.left) : Math.max(0, (t.z - s.gap - 3.0) / Math.max(1, t.vt));
        // the nearest-in-time threat that actually covers the van's lane
        if (ttz < 1.9 && Math.abs(s.u - t.u) < t.r + 0.3 && ttz < time0){ time0 = ttz; near = t; }
      }
      var x = 0;
      var threatened = !!near;
      if (threatened){
        m.react += STEP;
        if (m.react > 0.5){
          // step off the threat toward the side with more room, far enough to clear it (ring radius + the van)
          var room = near.u > 0 ? -1 : 1;
          m.tgt = clamp(near.u + room * (near.r + 0.42), -0.75, 0.75);
          m.dir = m.tgt > s.u ? 1 : -1; x = m.dir;
        }
      } else { m.react = 0; m.dir = 0; if (Math.abs(s.u) > 0.55) x = s.u > 0 ? -0.5 : 0.5; }
      if (m.dir && Math.abs(s.u - m.tgt) < 0.06){ x = 0; m.dir = 0; }
      for (var hi = 0; hi < s.hails.length; hi++){ var hh = s.hails[hi], left2 = HAIL_FALL_S - hh.age; if (left2 > 0 && left2 < 0.7 && Math.abs(s.u - hh.u) >= 0.36 && Math.abs(s.udot) * left2 < Math.abs(s.u - hh.u) - 0.36) x = 0; }
      return { x: x, y: 0, a: false, b: false };
    },
    // a skilled player: picks the cheapest lane 0.15 s ahead with hysteresis, collects tokens that are on the way, drops a
    // probe when an active funnel will pass the drop point, boosts through clean stretches
    skilled: function (s, m){
      m.t = (m.t || 0) + STEP; m.best = m.best == null ? 0 : m.best; m.coolA = m.coolA || 0; m.coolB = m.coolB || 0;
      m.coolA = Math.max(0, m.coolA - STEP); m.coolB = Math.max(0, m.coolB - STEP);
      // where the van would be when each ring lands if it steered toward lane u now: the PATH matters, not just the lane
      function pathHail(u){
        var cost = 0, steer = clamp((u - s.u) * 4, -1, 1);
        for (var i = 0; i < s.hails.length; i++){
          var h = s.hails[i], left = HAIL_FALL_S - h.age; if (left < 0 || left > 1.0) continue;
          var ut = clamp(s.u + s.udot * Math.min(left, 0.25) + steer * 0.7 * Math.max(0, left - 0.25), -0.77, 0.77);
          var du = Math.abs(ut - h.u);
          if (du < 0.36) cost += 15 * (1 - du / 0.36);
        }
        return cost;
      }
      var bestU = 0, bestC = 1e9, u;
      for (u = -0.77; u <= 0.7701; u += 0.07){
        var c = laneCost(s, u, 1.6) * 10 + laneCost(s, u, 3.2) * 3 + pathHail(u) + Math.abs(u) * 0.15 + Math.abs(u - s.u) * 0.25 + (Math.abs(u - m.best) < 0.08 ? -0.3 : 0);
        // a token on the way
        for (var k = 0; k < s.tokens.length; k++){ var tk = s.tokens[k], kz = tk.x - s.xcam; if (kz > s.gap - 1 && kz < 34 && Math.abs(u - tk.u) < 0.3) c -= tk.kind === 'balloon' ? 1.2 : 0.7; }
        if (c < bestC){ bestC = c; bestU = u; }
      }
      m.best = bestU;
      var x = clamp((bestU - s.u) * 4, -1, 1); if (Math.abs(x) < 0.12) x = 0;
      // a ring about to land: if the van already clears it, freeze until it does (no last-second drift into it)
      for (var hi = 0; hi < s.hails.length; hi++){ var hh = s.hails[hi], left2 = HAIL_FALL_S - hh.age; if (left2 > 0 && left2 < 0.7 && Math.abs(s.u - hh.u) >= 0.36 && Math.abs(s.udot) * left2 < Math.abs(s.u - hh.u) - 0.36) x = 0; }
      // probe: an active funnel close to the van's lane, 2..8 m ahead of the van's row -> it will pass the drop point
      var a = false;
      if (s.probeCool <= 0 && m.coolA <= 0){
        var th = threatsAhead(s, 44);
        for (var i = 0; i < th.length; i++){ var t = th[i]; if (t.kind !== 'tn' || t.state !== 'active') continue; var dz = t.z - s.gap; if (dz > 1.0 && dz < 8.5 && Math.abs(t.u - s.u) < 0.9 && laneCost(s, s.u, 1.6) < 0.01){ a = true; break; } }
      }
      // boost: the lane ahead is clean for 3 s and the cooldown is ready
      var b = false;
      if (s.boostCool <= 0 && s.boostT <= 0 && m.coolB <= 0 && laneCost(s, bestU, 3.0) < 0.01 && s.t > 4) b = true;
      if (a) m.coolA = 0.5; if (b) m.coolB = 1.0;
      return { x: x, y: 0, a: a, b: b };
    }
  };
  // run a bot headlessly; returns { sim, log } where log = per-second summary rows + the event list types
  function runBot(seed, name, seconds, opts){
    var s = new Sim(seed, null, opts), bot = BOTS[name] || BOTS.none, mem = {}, rows = [], next = 0, presses = [];
    var guard = 0;
    while (s.t < (seconds || CHASE_TIME) && !s.over && guard++ < 20000){
      var o = bot(s, mem);
      s.ix = o.x; s.iy = o.y;
      if (o.a){ s.press('A'); presses.push([+s.t.toFixed(2), 'A']); }
      if (o.b){ s.press('B'); presses.push([+s.t.toFixed(2), 'B']); }
      s.step(STEP);
      if (s.t >= next){ rows.push(Object.assign({ sec: next }, s.snapshot())); next += 1.0; }
    }
    var types = {};
    s.events.forEach(function (e){ types[e.type] = (types[e.type] || 0) + 1; });
    // per-15-second busyness: hazards spawned + hazards passed + pickups + confirms
    var busy = [0, 0, 0, 0, 0];
    s.events.forEach(function (e){ if (/disturbance|hail-ring|pickup|confirm|lock|HIT|wave|pair|boost|drop/.test(e.type)) busy[Math.min(4, Math.floor(e.t / 15))]++; });
    return { sim: s, rows: rows, types: types, busy: busy, presses: presses, hits: s.events.filter(function (e){ return e.type === 'HIT'; }).map(function (e){ return [+e.t.toFixed(3), e.by]; }) };
  }

  root.SCSim = { Sim: Sim, STEP: STEP, SEED: SEED, SCRIPT: SCRIPT, runScript: runScript, ZC: ZC, VAN_HW: VAN_HW, VAN_HL: VAN_HL, TIERS: TIERS,
    HAIL_R: HAIL_R, HAIL_FALL_S: HAIL_FALL_S, PROBE_FALL_S: PROBE_FALL_S, PROBE_ARM_S: PROBE_ARM_S, READ_R: READ_R, CHASE_TIME: CHASE_TIME,
    TORN_Z_SPAWN: TORN_Z_SPAWN, VAN_U_MAX: VAN_U_MAX, DIRECT_START: DIRECT_START, SPAWN_END: SPAWN_END, HAZ_KNOTS: HAZ_KNOTS, FIRST_HAZ: FIRST_HAZ,
    runBot: runBot, BOTS: BOTS, knotCurve: knotCurve, rngFirst: function (n){ var r = mulberry32_(SEED), o = []; for (var i = 0; i < n; i++) o.push(Math.round(r() * 1e6) / 1e6); return o; } };
})(typeof window !== 'undefined' ? window : this);
