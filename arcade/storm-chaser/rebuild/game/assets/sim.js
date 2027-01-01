/* STORM CHASER rebuild - simulation.  A faithful JS port of rebuild/seq-sim.py: same units, same step order, same RNG draw order.
   Pure data + plain functions: no Phaser objects, no DOM, no clock.  Fixed step 1/60 s behind an accumulator (seq.js).
   Units: u in road half-widths (-1..1 across the road, 1 u = 5 m); z_rel in metres ahead of the camera's ground point;
   d = ZC / z_rel is the ONE depth number the view projects (screenY = horizon + q(d)*roadH, q(d) = d). */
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

  function Sim(seed, script){
    this.rnd = mulberry32_(seed);
    this.script = script || null;        // replay: { steer: [[t0,t1,x,y],...], press: [[t,btn],...] }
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
    this.hazT = 2.0;
    this.tokT = 0.3;
    this.boltT = 4.0 + this.rnd() * 3.0;
    this.nextId = 1;
    this.over = null;
    this.seed = seed;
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
  Sim.prototype.spawnHail = function (){
    var u = clamp(this.u + this.udot * HAIL_FALL_S + (this.rnd() - 0.5) * 0.2, -0.85, 0.85);
    var h = { id: this.nextId, u: u, x: this.xv + this.v * HAIL_FALL_S, age: 0.0 };
    this.hails.push(h);
    this.nextId++;
    this.ev('hail-ring', { id: h.id, u: Math.round(u * 100) / 100 });
  };
  Sim.prototype.spawnToken = function (){
    var kind = this.rnd() < 0.22 ? 'balloon' : 'sun';
    var u = -0.75 + this.rnd() * 1.5;
    var k = { id: this.nextId, kind: kind, u0: u, x: this.xcam + TOKEN_Z, ph: this.rnd() * 6.283185, u: u };
    this.tokens.push(k);
    this.nextId++;
    this.ev('token', { id: k.id, kind: kind, u: Math.round(u * 100) / 100 });
  };
  Sim.prototype.hurt = function (by, ident){
    this.lives--; this.invuln = INVULN;
    this.ev('HIT', { by: by, id: ident, lives: this.lives });
    if (this.lives <= 0){ this.over = 'LOSE'; this.ev('lose', { score: this.score }); }
  };

  Sim.prototype.step = function (dt){
    this.t += dt;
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
    // spawners (every draw from this.rnd in this order)
    if (!this.firstStorm && this.t >= 3.0){ this.firstStorm = true; this.spawnTornado(0.5, 1); }
    this.tokT -= dt;
    if (this.tokT <= 0){ this.spawnToken(); this.tokT = 1.2 + this.rnd() * 0.7; }
    this.hazT -= dt;
    if (this.hazT <= 0){
      this.hazT = lerp(1.6, 0.6, pg) * (0.75 + this.rnd() * 0.5);
      if (this.rnd() < 0.42) this.spawnHail();
      else {
        var roll = this.rnd(); var tier = roll < 0.55 ? 0 : roll < 0.85 ? 1 : 2;
        this.spawnTornado(-0.7 + this.rnd() * 1.4, tier);
      }
    }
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
          var d = hypot(dz, (bt.u - p.u) * 5.0);
          if (best === null || d < best.d) best = { tn: bt, d: d, dz: dz };
        }
        if (best){
          var tn2 = best.tn, d2 = best.d, dz2 = best.dz;
          if (p.locked === null && d2 <= READ_R){ p.locked = tn2.id; this.ev('lock', { id: p.id, tornado: tn2.id, d: Math.round(d2 * 100) / 100, z: Math.round(pz * 10) / 10 }); }
          if (p.locked === tn2.id){
            p.dmin = Math.min(p.dmin, d2);
            var passed = dz2 < 0;
            if (passed || this.t >= p.until || pz < PROBE_EXIT_Z){
              var direct = p.dmin <= DIRECT_R;
              p.read = direct ? 'direct' : 'read'; p.state = 'read';
              var ppts = direct ? 80 : 50; this.score += ppts;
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

  root.SCSim = { Sim: Sim, STEP: STEP, SEED: SEED, SCRIPT: SCRIPT, runScript: runScript, ZC: ZC, VAN_HW: VAN_HW, VAN_HL: VAN_HL, TIERS: TIERS,
    HAIL_R: HAIL_R, HAIL_FALL_S: HAIL_FALL_S, PROBE_FALL_S: PROBE_FALL_S, PROBE_ARM_S: PROBE_ARM_S, READ_R: READ_R, CHASE_TIME: CHASE_TIME,
    TORN_Z_SPAWN: TORN_Z_SPAWN, VAN_U_MAX: VAN_U_MAX, rngFirst: function (n){ var r = mulberry32_(SEED), o = []; for (var i = 0; i < n; i++) o.push(Math.round(r() * 1e6) / 1e6); return o; } };
})(typeof window !== 'undefined' ? window : this);
