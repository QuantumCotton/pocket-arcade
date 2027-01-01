/* gamepad.js — the Tap Arcade's ONE shared controller part.  Wozniak, 31 Dec 2026.  Dependency-free drop-in.
   Lives at games/kit/engine/gamepad.js; every game copies it into its own assets/ folder unchanged.

   WHAT IT DOES
   - Polls navigator.getGamepads() at 60 Hz (requestAnimationFrame) and emits justPressed events to the game:
       'A' (button 0 · bottom face)   'B' (button 1 · right face)   'START' (button 9 · start/pause)
       'up' 'down' 'left' 'right'  (D-pad buttons 12-15, and the left stick past 60 % with hysteresis so it never flaps)
       'connect' / 'disconnect'
   - pad.mode is 'touch' or 'pad' — the flag every game reads to switch layout.
   - pad.axis() → { x, y } in -1..1: the left stick with a 22 % deadzone, the D-pad merged in — a cursor can be driven by either.
   - pad.state → the live booleans { A, B, START, up, down, left, right } for games that prefer polling to events.
   - On connect: requestFullscreen(container) + screen.orientation.lock('landscape'), both inside try/catch.  A pad connecting is
     not a user gesture, so a browser may refuse fullscreen — then a one-tap GO FULLSCREEN chip appears and does it on tap.
   - On disconnect: exits fullscreen, unlocks the orientation, mode back to 'touch'.
   - Buttons that are already held when the pad connects (Chrome needs a press to report a pad) are swallowed, not fired.

   USAGE
     <script src="assets/gamepad.js"></script>
     const pad = GamepadKit.create({ container: document.getElementById('game'),
                                     onConnect(){ goLandscape(); }, onDisconnect(){ goPortrait(); } });
     const off = pad.on('A', () => jump());     // off() unsubscribes — call it on scene shutdown

   MAPPING NOTE: button numbers are the W3C standard-mapping Xbox layout Chrome and Android Chrome report over Bluetooth.
   A pad with a non-'standard' mapping still fires, but its numbers are whatever its vendor chose — test the pad before trusting it. */
(function (root){
  'use strict';
  var DEAD = 0.22;                 // stick deadzone: drift on a worn pad never moves the cursor
  var DIR_ON = 0.6, DIR_OFF = 0.45;   // stick → direction, with hysteresis
  var KEYS = ['A', 'B', 'START', 'up', 'down', 'left', 'right'];

  function pressed(g, i){ var b = g.buttons && g.buttons[i]; return !!(b && (b.pressed || b.value > 0.5)); }
  // one snapshot of a pad: the seven booleans + the merged axis (D-pad wins over a drifting stick)
  function read(g, prev){
    var x = (g.axes && g.axes[0]) || 0, y = (g.axes && g.axes[1]) || 0;
    if (Math.abs(x) < DEAD) x = 0;
    if (Math.abs(y) < DEAD) y = 0;
    var up = pressed(g, 12), down = pressed(g, 13), left = pressed(g, 14), right = pressed(g, 15);
    var s = {
      A: pressed(g, 0), B: pressed(g, 1), START: pressed(g, 9),
      up:    up    || (prev.up    ? y < -DIR_OFF : y < -DIR_ON),
      down:  down  || (prev.down  ? y >  DIR_OFF : y >  DIR_ON),
      left:  left  || (prev.left  ? x < -DIR_OFF : x < -DIR_ON),
      right: right || (prev.right ? x >  DIR_OFF : x >  DIR_ON)
    };
    if (left) x = -1; else if (right) x = 1;
    if (up) y = -1; else if (down) y = 1;
    return { s: s, x: x, y: y };
  }
  // the browser hands back a GamepadList (array-like with holes); tests may hand back a bare pad object — accept both
  function list(){
    var l;
    try { l = root.navigator.getGamepads ? root.navigator.getGamepads() : null; } catch (e) { l = null; }
    if (!l) return [];
    if (typeof l.length !== 'number') return (l.buttons ? [l] : []);
    var out = [];
    for (var i = 0; i < l.length; i++) if (l[i]) out.push(l[i]);
    return out;
  }

  function create(opts){
    opts = opts || {};
    var listeners = {};
    var state = { A:false, B:false, START:false, up:false, down:false, left:false, right:false };
    var ax = 0, ay = 0, raf = 0, chip = null, dead = false, orientation = (root.screen && root.screen.orientation) || null;

    var pad = {
      mode: 'touch',            // 'touch' | 'pad' — the mode flag
      connected: false,
      index: -1,                // the Gamepad.index the browser assigned (the slot getGamepads() fills)
      id: '',                   // the browser's id string
      state: state,             // live booleans
      axis: function (){ return { x: ax, y: ay }; },
      on: function (evt, fn){
        if (KEYS.indexOf(evt) < 0 && evt !== 'connect' && evt !== 'disconnect') throw new Error('gamepad.js: unknown event ' + evt);
        (listeners[evt] || (listeners[evt] = [])).push(fn);
        return function (){ pad.off(evt, fn); };
      },
      off: function (evt, fn){ var l = listeners[evt]; if (l){ var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } },
      destroy: function (){
        dead = true; root.cancelAnimationFrame(raf);
        root.removeEventListener('gamepadconnected', onGamepadEvent);
        root.removeEventListener('gamepaddisconnected', onGamepadEvent);
        document.removeEventListener('fullscreenchange', onFullscreenChange);
        hideChip();
        if (pad.connected) disconnect();
      }
    };

    function emit(evt){
      var l = listeners[evt]; if (!l || !l.length) return;
      l.slice().forEach(function (fn){ try { fn(pad); } catch (e) { if (root.console) console.error('[gamepad.js] ' + evt + ' handler threw:', e); } });
    }

    // ---------- connect / disconnect ----------
    function connect(g){
      pad.connected = true; pad.mode = 'pad'; pad.index = g.index; pad.id = g.id || ('pad ' + g.index);
      var snap = read(g, state);                     // buttons held at connect are swallowed, not fired
      KEYS.forEach(function (k){ state[k] = snap.s[k]; });
      enterFullscreen();
      emit('connect');
      if (opts.onConnect) opts.onConnect(pad);
    }
    function disconnect(){
      if (!pad.connected) return;
      pad.connected = false; pad.mode = 'touch'; pad.index = -1; pad.id = '';
      ax = ay = 0;
      KEYS.forEach(function (k){ state[k] = false; });
      hideChip();
      exitFullscreen();
      emit('disconnect');
      if (opts.onDisconnect) opts.onDisconnect(pad);
    }

    // ---------- fullscreen + landscape ----------
    function enterFullscreen(){
      var el = opts.container || document.documentElement;
      if (document.fullscreenElement === el){ lockOrientation(); return; }
      if (!el.requestFullscreen || document.fullscreenEnabled === false) return;   // the browser can't (iPhone Safari) — nothing a tap could do
      var p;
      try { p = el.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { p = null; }
      if (p && typeof p.then === 'function') p.then(lockOrientation, showChip);
      else root.setTimeout(function (){ if (!document.fullscreenElement) showChip(); }, 80);   // old browsers return nothing — look again
    }
    function exitFullscreen(){
      try { if (document.fullscreenElement){ var p = document.exitFullscreen(); if (p && p.catch) p.catch(function (){}); } } catch (e) {}
      try { if (orientation && orientation.unlock) orientation.unlock(); } catch (e) {}
    }
    function lockOrientation(){
      try { var p = orientation && orientation.lock && orientation.lock('landscape'); if (p && p.catch) p.catch(function (){}); } catch (e) {}
    }
    function onFullscreenChange(){
      if (document.fullscreenElement){ hideChip(); lockOrientation(); }
      else if (pad.connected) showChip();           // the player backed out of fullscreen with the pad still on — one tap returns
    }
    // the one-tap fallback chip: shown only when the browser refused fullscreen and a tap could still get it
    function showChip(){
      if (chip || !pad.connected || document.fullscreenElement || !document.fullscreenEnabled) return;
      var b = document.createElement('button');
      b.type = 'button';
      b.id = 'go-fullscreen-chip';
      b.textContent = 'GO FULLSCREEN';
      b.setAttribute('aria-label', 'Go fullscreen for controller play');
      b.style.cssText = 'position:fixed;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);' +
        'z-index:2147483647;box-sizing:border-box;height:56px;padding:0 28px;border:0;border-radius:28px;' +
        'background:#ffd93d;color:#1a1626;font:700 18px/56px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;' +
        'letter-spacing:2px;box-shadow:0 5px 0 #b8860b,0 10px 28px rgba(0,0,0,.5);cursor:pointer;' +
        'touch-action:manipulation;-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none';
      b.addEventListener('click', function (e){ e.preventDefault(); hideChip(); enterFullscreen(); });   // this tap IS the gesture
      document.body.appendChild(b);
      chip = b;
    }
    function hideChip(){ if (chip){ chip.remove(); chip = null; } }

    // ---------- the 60 Hz poll ----------
    function onGamepadEvent(e){ if (e && e.type === 'gamepaddisconnected') disconnect(); else pollOnce(); }
    function pollOnce(){
      if (dead) return;
      var pads = list();
      if (!pad.connected){
        // first pad the browser reports; a 'standard' mapping wins if several are plugged in
        var best = null;
        for (var i = 0; i < pads.length; i++){ var g = pads[i]; if (!best || (g.mapping === 'standard' && best.mapping !== 'standard')) best = g; }
        if (best) connect(best);
        if (!pad.connected) return;
      }
      var g = null;
      for (var j = 0; j < pads.length; j++) if (pads[j].index === pad.index) g = pads[j];
      if (!g){ disconnect(); return; }
      var r = read(g, state);
      ax = r.x; ay = r.y;
      for (var k = 0; k < KEYS.length; k++){
        var key = KEYS[k];
        if (r.s[key] && !state[key]){ state[key] = true; emit(key); }   // justPressed: fires on the rising edge only
        else state[key] = r.s[key];
      }
    }
    function loop(){ if (dead) return; raf = root.requestAnimationFrame(loop); pollOnce(); }

    root.addEventListener('gamepadconnected', onGamepadEvent);
    root.addEventListener('gamepaddisconnected', onGamepadEvent);
    document.addEventListener('fullscreenchange', onFullscreenChange);
    loop();
    pollOnce();                                    // a pad that was already paired before this script ran
    return pad;
  }

  root.GamepadKit = { create: create, version: '1.0.0' };
})(typeof window !== 'undefined' ? window : this);
