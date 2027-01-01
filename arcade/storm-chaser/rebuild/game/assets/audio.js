/* STORM CHASER rebuild - synthesized WebAudio.  Every sound is rendered once into an AudioBuffer and cached under its full
   prefixed key ('sfx:<name>'); play() checks that cache before the first play and only then builds the buffer.  A continuous
   engine hum (pitch follows speed; boost raises it) and a rain ambience run from the run start.  Mute = master gain 0.
   The context is created/resumed on the first user gesture (browser policy); every play attempt is counted for the test harness. */
(function (root){
  'use strict';
  var ctx = null, master = null, cache = {}, played = {}, requested = {}, muted = false, engine = null, rain = null;
  var SR = 22050;

  function ensure(){
    if (ctx) return ctx;
    var AC = root.AudioContext || root.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e){ return null; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    return ctx;
  }
  function unlock(){
    var c = ensure();
    if (c && c.state === 'suspended'){ c.resume().catch(function (){}); }
  }
  // --- tiny synth helpers (write into a Float32Array at the context rate) ---
  function noise(){ return Math.random() * 2 - 1; }
  function env(t, a, d, sus, rel, dur){            // simple ADSR
    if (t < a) return t / a;
    if (t < a + d) return 1 - (1 - sus) * ((t - a) / d);
    if (t < dur - rel) return sus;
    return sus * Math.max(0, (dur - t) / rel);
  }
  function lowpassSweep(buf, f0, f1){               // one-pole lowpass with a moving cutoff
    var y = 0, last = 0;
    for (var i = 0; i < buf.length; i++){
      var f = f0 + (f1 - f0) * (i / buf.length);
      var k = 1 - Math.exp(-2 * Math.PI * f / SR);
      y = last + k * (buf[i] - last); last = y; buf[i] = y;
    }
    return buf;
  }
  function highpass(buf, f){
    var y = 0, last = 0, prev = 0;
    var k = 1 - Math.exp(-2 * Math.PI * f / SR);
    for (var i = 0; i < buf.length; i++){
      y = last + k * (buf[i] - last); last = y; buf[i] = buf[i] - y;
    }
    return buf;
  }
  function dist(buf, k){ for (var i = 0; i < buf.length; i++){ var x = buf[i] * k; buf[i] = Math.tanh(x); } return buf; }

  // each builder returns a Float32Array at SR
  var BUILD = {
    drop: function (){                     // the probe thunks out of the back: ratchet + thunk
      var d = 0.22, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        var click = (t < 0.012) ? noise() * (1 - t / 0.012) : 0;
        var thunk = Math.sin(2 * Math.PI * (140 - 60 * t / d) * t) * Math.exp(-t * 22);
        var rat = (Math.floor(t * 90) % 2 === 0 && t < 0.09) ? noise() * 0.35 * (1 - t / 0.09) : 0;
        b[i] = click * 0.6 + thunk * 0.8 + rat;
      }
      return b;
    },
    probeLand: function (){                // tripod bites the wet road: dull thud + metal tick + splash
      var d = 0.3, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        var thud = Math.sin(2 * Math.PI * (95 - 40 * t / d) * t) * Math.exp(-t * 18);
        var tick = (t > 0.03 && t < 0.06) ? Math.sin(2 * Math.PI * 2400 * t) * 0.5 : 0;
        var splash = (t < 0.2) ? noise() * 0.25 * (1 - t / 0.2) : 0;
        b[i] = thud * 0.9 + tick + splash;
      }
      lowpassSweep(b, 4000, 900);
      return b;
    },
    probeArm: function (){                 // two rising square blips as the sensor comes up
      var d = 0.16, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR, f = t < 0.07 ? 660 : 990;
        var on = (t < 0.06) || (t > 0.08 && t < 0.14);
        b[i] = on ? (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * 0.35 * env(t, 0.005, 0.02, 0.8, 0.02, t < 0.07 ? 0.07 : 0.14) : 0;
      }
      return b;
    },
    lock: function (){                     // the lock: a fast warble synced to contact
      var d = 0.2, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        var f = 900 + 300 * Math.sin(2 * Math.PI * 28 * t);
        b[i] = (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * 0.3 * env(t, 0.004, 0.03, 0.9, 0.04, d);
      }
      return b;
    },
    confirm: function (){                  // the electronic chirp + a bright ping (points)
      var d = 0.55, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        var chirp = (t < 0.18) ? Math.sin(2 * Math.PI * (1200 + (2400 - 1200) * (t / 0.18)) * t) * 0.5 * env(t, 0.003, 0.05, 0.7, 0.04, 0.18) : 0;
        var ping = (t > 0.1) ? Math.sin(2 * Math.PI * 1760 * (t - 0.1)) * 0.4 * Math.exp(-(t - 0.1) * 9) : 0;
        var ping2 = (t > 0.16) ? Math.sin(2 * Math.PI * 2637 * (t - 0.16)) * 0.2 * Math.exp(-(t - 0.16) * 10) : 0;
        b[i] = chirp + ping + ping2;
      }
      return b;
    },
    quiet: function (){                    // a miss visibly (and audibly) goes quiet: a falling soft tone
      var d = 0.35, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR, f = 440 - 220 * (t / d);
        var tri = 2 * Math.abs(2 * ((f * t) % 1) - 1) - 1;
        b[i] = tri * 0.22 * env(t, 0.01, 0.05, 0.6, 0.1, d);
      }
      return b;
    },
    boost: function (){                    // whoosh + low thump
      var d = 0.7, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        b[i] = noise() * 0.9 * Math.sin(Math.PI * Math.min(1, t / d)) * env(t, 0.02, 0.1, 0.7, 0.2, d) + Math.sin(2 * Math.PI * 70 * t) * Math.exp(-t * 8) * 0.6;
      }
      lowpassSweep(b, 300, 2200);
      return b;
    },
    pickup: function (){                   // coin: 988 then 1319
      var d = 0.26, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR, f = t < 0.07 ? 988 : 1319;
        b[i] = (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * 0.28 * env(t, 0.003, 0.02, 0.8, 0.06, t < 0.07 ? 0.07 : d);
      }
      return b;
    },
    balloon: function (){                  // a higher coin: 1319 then 1760
      var d = 0.3, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR, f = t < 0.08 ? 1319 : 1760;
        b[i] = (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * 0.26 * env(t, 0.003, 0.02, 0.8, 0.08, t < 0.08 ? 0.08 : d);
      }
      return b;
    },
    hit: function (){                      // crunch + low thud
      var d = 0.45, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        var crunch = noise() * 0.8 * Math.exp(-t * 14);
        var thud = Math.sin(2 * Math.PI * (120 - 70 * t / d) * t) * Math.exp(-t * 9) * 0.9;
        b[i] = crunch + thud;
      }
      dist(b, 2.2);
      lowpassSweep(b, 3500, 600);
      return b;
    },
    hailHit: function (){                  // glass crack on top of the crunch
      var base = BUILD.hit();
      var d = 0.12, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR; b[i] = noise() * Math.exp(-t * 60) + Math.sin(2 * Math.PI * 2600 * t) * Math.exp(-t * 40) * 0.5; }
      highpass(b, 1500);
      for (var j = 0; j < b.length; j++) base[j] += b[j] * 0.7;
      return base;
    },
    thunder: function (){                  // a low rumble, 1.4 s
      var d = 1.4, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR; b[i] = noise() * env(t, 0.02, 0.3, 0.5, 0.8, d); }
      lowpassSweep(b, 220, 90);
      return b;
    },
    touchdown: function (){                // the funnel reaches the road: a whoomp
      var d = 0.6, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR;
        b[i] = Math.sin(2 * Math.PI * (70 - 20 * t / d) * t) * Math.exp(-t * 5) * 0.9 + noise() * 0.4 * Math.exp(-t * 7);
      }
      lowpassSweep(b, 400, 120);
      return b;
    },
    warn: function (){                     // a disturbance: a low two-tone alert, quiet
      var d = 0.34, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){
        var t = i / SR, f = t < 0.15 ? 220 : 196;
        var on = t < 0.13 || (t > 0.17 && t < 0.3);
        b[i] = on ? (Math.sin(2 * Math.PI * f * t) > 0 ? 1 : -1) * 0.18 : 0;
      }
      return b;
    },
    denied: function (){                   // a dull buzz: the cooldown is not ready
      var d = 0.11, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR; b[i] = (Math.sin(2 * Math.PI * 110 * t) > 0 ? 1 : -1) * 0.22 * env(t, 0.003, 0.02, 0.8, 0.03, d); }
      lowpassSweep(b, 900, 500);
      return b;
    },
    pause: function (){ return BUILD.click(520, 0.09); },
    resume: function (){ return BUILD.click(780, 0.09); },
    tap: function (){ return BUILD.click(900, 0.05); },
    click: function (f, d){
      var b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR; b[i] = Math.sin(2 * Math.PI * f * t) * 0.3 * Math.exp(-t * 45); }
      return b;
    },
    lose: function (){                     // a descending arpeggio
      var notes = [392, 330, 262, 196], d = 1.1, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR, n = Math.min(3, Math.floor(t / 0.26)); b[i] = Math.sin(2 * Math.PI * notes[n] * t) * 0.3 * env((t % 0.26), 0.01, 0.05, 0.6, 0.08, 0.26); }
      return b;
    },
    win: function (){                      // an ascending one
      var notes = [523, 659, 784, 1047], d = 1.1, b = new Float32Array(SR * d);
      for (var i = 0; i < b.length; i++){ var t = i / SR, n = Math.min(3, Math.floor(t / 0.26)); b[i] = Math.sin(2 * Math.PI * notes[n] * t) * 0.3 * env((t % 0.26), 0.01, 0.05, 0.6, 0.08, 0.26); }
      return b;
    }
  };

  function getBuffer(name){
    var key = 'sfx:' + name;                   // the full prefixed key, checked before the first play
    if (cache[key]) return cache[key];
    if (!BUILD[name]) { if (root.console) console.warn('[audio] missing sound', key); return null; }
    var src = BUILD[name]();
    var buf = ctx.createBuffer(1, src.length, SR);
    buf.getChannelData(0).set(src);
    cache[key] = buf;
    return buf;
  }
  function play(name, vol, rate){
    requested[name] = (requested[name] || 0) + 1;
    var c = ensure();
    if (!c) return false;
    var buf = getBuffer(name);
    if (!buf) return false;
    if (c.state === 'suspended'){ c.resume().catch(function (){}); }
    var s = c.createBufferSource();
    s.buffer = buf; s.playbackRate.value = rate || 1;
    var g = c.createGain(); g.gain.value = vol == null ? 0.8 : vol;
    s.connect(g); g.connect(master);
    try { s.start(); } catch (e){ return false; }
    played[name] = (played[name] || 0) + 1;
    return true;
  }
  function startEngine(){
    var c = ensure(); if (!c || engine) return;
    var o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 48; o2.type = 'square'; o2.frequency.value = 24;
    f.type = 'lowpass'; f.frequency.value = 320; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(master);
    o.start(); o2.start();
    engine = { o: o, o2: o2, f: f, g: g };
    // rain: a looping filtered noise bed
    var len = SR * 2, nb = c.createBuffer(1, len, SR), d = nb.getChannelData(0);
    var last = 0; for (var i = 0; i < len; i++){ last = last + 0.08 * (noise() - last); d[i] = last * 1.6; }
    var src = c.createBufferSource(); src.buffer = nb; src.loop = true;
    var rg = c.createGain(); rg.gain.value = 0.0; src.connect(rg); rg.connect(master); src.start();
    rain = { g: rg, src: src };
  }
  function setEngine(v, boost, on){
    if (!engine) return;
    var t = ctx.currentTime;
    var f = 44 + v * 5 + (boost ? 42 : 0);
    engine.o.frequency.setTargetAtTime(f, t, 0.06);
    engine.o2.frequency.setTargetAtTime(f / 2, t, 0.06);
    engine.f.frequency.setTargetAtTime(boost ? 900 : 320, t, 0.08);
    engine.g.gain.setTargetAtTime(on ? (boost ? 0.10 : 0.06) : 0, t, 0.08);
    if (rain) rain.g.gain.setTargetAtTime(on ? 0.035 : 0, t, 0.2);
  }
  function stopEngine(){ setEngine(0, false, false); }
  function setMuted(m){ muted = m; if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.02); }

  root.SCAudio = { play: play, startEngine: startEngine, setEngine: setEngine, stopEngine: stopEngine, unlock: unlock, setMuted: setMuted,
    isMuted: function (){ return muted; }, cacheKeys: function (){ return Object.keys(cache); },
    state: function (){ return { ctx: ctx ? ctx.state : 'none', played: played, requested: requested, cached: Object.keys(cache).length, muted: muted }; } };
})(typeof window !== 'undefined' ? window : this);
