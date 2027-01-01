/* STORM CHASER rebuild - THE FULL GAME: view, HUD, deck, input, layout, shell.  Owns every Phaser object; the sim owns every number.
   Layout is a pure function of (input mode, viewport): relayout() rebuilds the view from sim state without restarting the run
   (pause survives).  Projection: one for all ground anchors - d = ZC / z_rel, q(d) = d, screenY = horizon + d*roadH,
   screenX = W/2 + u*rhw1*d, sprite scale = d clamped to 1.15 (van drawn at 64x72 -> 0.75*d -> 48x54 at the rest row).

   THE SHELL (sc.state): 'title' (the attract drive: the van arrives on the wet road under the supercell, the logo in the HUD type,
   TAP TO START / PRESS A, CONTINUE + BEST when a save exists, the gear) -> 'play' (the 75-second chase, sim mode 'full', seed
   from ?seed= or SCSim.SEED) -> the results panel (score / best / probes locked / time; tap or A = again, TITLE chip / B / T /
   ESC = title) -> 'play' or 'title'.  'seq' = sequence 01 as the self-test (gear > REPLAY SEQUENCE, or ?seq=1): the fixed script,
   live takeover, the reference end panel.  The WIN payoff: the escape lane at the horizon blooms, the sky lightens, the rain stops
   and the van drives into the light for 1.6 s before the panel.  Every state relayouts without a restart. */
(function (root){
  'use strict';
  var SC = root.SCSim, AU = root.SCAudio;
  var SAVE_KEY = 'stormchaser.hi';
  var RM = !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var STEP = SC.STEP, ZC = SC.ZC;   // one projection for every ground anchor: d = ZC / z_rel, 1.0 at the van's rest row (81% down)
  var clamp = function (x, a, b){ return Math.max(a, Math.min(b, x)); };
  var lerp = function (a, b, t){ return a + (b - a) * t; };
  var rnd = function (a, b){ return a + Math.random() * (b - a); };

  // ---------------------------------------------------------------- layout (pure)
  // CHOSEN (rebuild/CHOSEN.md): portrait play area 192x276, horizon 37%, tires 81% at rest, road half-width 100 at the van's row;
  // wide 416x192, same fractions of the 192 play height, road half-width 70 (tied to the height), extra width = prairie.
  // ART-SPEC section 1 grids. The pixel scale per sim unit is the SAME in every layout (1 u = 100 px at the rest row), so
  // the van is 48x52 at the rest row everywhere; horizon 37% and tires 81% of the play area. Wide art is authored at 480 px
  // (the widest viewport before letterboxing) and cropped centred; the extra width is prairie, never a stretched road.
  //
  // POLISH (review D3/D6): the canvas FILLS the viewport.  The zoom is whole device pixels per art px, set by the width in
  // portrait and by the height in wide.  Whatever height is left after the composition (and, in portrait touch, after the deck,
  // which is capped at 36% of the viewport) goes to the sky (35%, capped) and the near ground - so the bigger phone never
  // letterboxes the game smaller than the narrower one, and the deck never eats 44% of the screen.
  var BASE = {
    p:  { W: 192, H: 276, horizon: 102, roadH: 122, rhw1: 100, artW: 240, gapx: 174 },             // portrait touch: play 192..240 x 276, DOM deck below
    pp: { W: 192, H: 336, horizon: 120, roadH: 122, rhw1: 100, artW: 240, gapx: 174 },             // portrait with a pad: the full 192..240 x 336, no deck (horizon +18)
    w:  { W: 416, H: 192, horizon: 71,  roadH: 85,  rhw1: 100, artW: 480, gapx: 374 },             // wide controller: 416..480 x 192, no deck
    wt: { W: 416, H: 148, horizon: 55,  roadH: 65,  rhw1: 100, artW: 480, gapx: 374, deckArt: 44 }  // wide touch: play 416..480 x 148 + a 44 px deck band
  };
  var TOOLBAR_H = 0, DECK_MIN = 150, DECK_MAX_FRAC = 0.36, WIDE_MIN_W = 416, WIDE_MAX_W = 480, SKY_SHARE = 0.35, SKY_EXTRA_MAX = 36;
  function computeLayout(mode, vw, vh, dpr){
    dpr = dpr || 1;
    var isPad = mode === 'pad';
    var landscape = vw > vh;
    var key = isPad ? (landscape ? 'w' : 'pp') : (landscape ? 'wt' : 'p');
    var B = BASE[key];
    var Wd = Math.round(vw * dpr), Hd = Math.round(vh * dpr);
    var L = { mode: mode, pad: isPad, landscape: landscape, key: key, W: B.W, H: B.H, horizon: B.horizon, roadH: B.roadH, rhw1: B.rhw1,
      dBottom: (B.H - B.horizon) / B.roadH, funnelK: B.roadH / 122, vw: vw, vh: vh, dpr: dpr, deck: 'none', deckArt: B.deckArt || 0, deckH: null,
      extraSky: 0, extraGround: 0 };
    var z, extra;
    if (key === 'p' || key === 'pp'){
      // portrait: the composition is width-locked (192 art px), but the play area plus the minimum deck must still fit the height
      z = Math.max(1, Math.min(Math.floor(Wd / B.W), Math.floor((Hd - (key === 'p' ? DECK_MIN * dpr : 0)) / B.H)));
      var cssZ = z / dpr;
      var availArt = Hd / z;                                        // art rows the viewport can show
      var deckArt = 0;
      if (key === 'p'){
        var deckCss = clamp(vh - B.H * cssZ, DECK_MIN, Math.min(Math.round(DECK_MAX_FRAC * vh), vh - B.H * cssZ));
        L.deck = 'below'; L.deckH = deckCss; deckArt = deckCss / cssZ;
      }
      extra = Math.max(0, Math.floor(availArt - B.H - deckArt));
      L.extraSky = Math.min(SKY_EXTRA_MAX, Math.round(extra * SKY_SHARE));
      L.extraGround = extra - L.extraSky;
      L.H = B.H + extra; L.horizon = B.horizon + L.extraSky;
      // POLISH (D3/D6): the width fills the device in whole art px (the zoom is still keyed to the 192 design width, so the
      // game never shrinks); up to the authored 240, and the extra is prairie - the road stays 100 px per u
      L.W = clamp(Math.floor(Wd / z), B.W, B.artW);
    } else {
      // wide: 192 art rows carry the play area and (touch) the 44 px band; the width fills the device in art px
      z = Math.max(1, Math.min(Math.floor(Hd / 192), Math.floor(Wd / WIDE_MIN_W)));
      L.extraSky = Math.max(0, Math.floor((Hd - 192 * z) / z));
      L.H = B.H + L.extraSky; L.horizon = B.horizon + L.extraSky;
      if (key === 'wt'){ L.deck = 'below'; L.deckH = Math.round(B.deckArt * z / dpr); }
      L.W = clamp(Math.floor(Wd / z), WIDE_MIN_W, WIDE_MAX_W);
    }
    L.zoomDev = z; L.zoom = z / dpr;
    L.canvasW = Math.round(L.W * z / dpr); L.canvasH = Math.round(L.H * z / dpr);
    L.gapx = B.gapx - Math.floor((B.artW - L.W) / 2);             // the key light's screen column after the centred crop
    L.dBottom = (L.H - L.horizon) / L.roadH;
    return L;
  }
  // The camera is road-locked (the chosen sketch: the road centre stays at W/2, the van slides across it).  Only when the van
  // reaches the outer edge of its lane does the camera pan softly (view-only) so the 48 px van never clips the frame edge.
  // POLISH (D4): the pan starts at |u| 0.70 (was 0.5) - the van cannot exceed 0.77, so it still stays whole, and a tornado
  // passing on the far side is no longer pushed out of the frame by the pan while it is still a threat
  var CAM = { u: 0 };
  function camTarget(u){ var a = Math.abs(u); return Math.sign(u) * Math.max(0, a - 0.70) * 0.75; }
  function proj(L, u, d){ return { x: L.W / 2 + (u - CAM.u) * L.rhw1 * d, y: L.horizon + d * L.roadH, s: clamp(d, 0.05, 1.15) }; }
  function zToD(zrel){ return ZC / Math.max(0.5, zrel); }

  // ---------------------------------------------------------------- bitmap text (4x6 font from the atlas)
  function BmText(scene, x, y, str, scale, color, depth){
    this.scene = scene; this.x = x; this.y = y; this.scale = scale || 2; this.color = color || 0xffffff;
    this.c = scene.add.container(0, 0).setDepth(depth == null ? 5000 : depth);
    this.pool = []; this.set(str);
  }
  BmText.prototype.glyphW = function (ch){
    if (ch === ' ') return 2;
    var f = this.scene.textures.get('atlas').get('f_' + ch);
    return f ? f.width : 2;
  };
  BmText.prototype.width = function (str){ var w = 0; for (var i = 0; i < str.length; i++) w += (this.glyphW(str[i]) + 1) * this.scale; return w - this.scale; };
  BmText.prototype.set = function (str, color){
    if (color !== undefined && color !== null) this.color = color;
    var need = str.length, i;
    while (this.pool.length < need){
      var img = this.scene.add.image(0, 0, 'atlas', 'f_.').setVisible(false);   // POLISH (D2): pool images start hidden; a space leaves its slot hidden
      this.pool.push(img); this.c.add(img);
    }
    for (i = 0; i < this.pool.length; i++) this.pool[i].setVisible(i < need && str[i] !== ' ');
    var x = 0;
    for (i = 0; i < need; i++){
      var ch = str[i];
      if (ch === ' '){ x += 3 * this.scale; continue; }                 // a space is blank spacing (3 px at scale 1), never a keycap
      var key = 'f_' + ch;
      if (!this.scene.textures.get('atlas').has(key)) key = 'f_?';
      var im = this.pool[i];
      im.setTexture('atlas', this.scene.textures.get('atlas').has(key) ? key : 'f_.');
      im.setPosition(x, 0).setScale(this.scale).setOrigin(0, 0).setTint(this.color);
      x += (im.width + 1) * this.scale;
    }
    this.str = str;
    this.w = x;
    this.place();
    return this;
  };
  BmText.prototype.place = function (){
    var ox = this.align === 'center' ? -this.w / 2 : this.align === 'right' ? -this.w : 0;
    this.c.setPosition(Math.round(this.x + ox), Math.round(this.y));
    this.syncOutline();
  };
  BmText.prototype.setAlign = function (a){ this.align = a; this.place(); return this; };
  BmText.prototype.setVisible = function (on){ this.c.setVisible(on); this.syncOutline(); return this; };   // the outline copies follow
  BmText.prototype.setColor = function (c){ this.color = c; for (var i = 0; i < this.pool.length; i++) this.pool[i].setTint(c); return this; };
  // POLISH (A1/D5): a 1 px dark OUTLINE (four shadow copies) so a label reads over a funnel, a cloud band or a road
  BmText.prototype.setOutline = function (color){
    if (!this.ol){
      this.ol = []; var offs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      for (var i = 0; i < offs.length; i++){ var o = new BmText(this.scene, 0, 0, this.str, this.scale, color || 0x0f0d18, this.c.depth - 1); o.dx = offs[i][0]; o.dy = offs[i][1]; o.align = this.align; this.ol.push(o); }
    }
    this.syncOutline(); return this;
  };
  BmText.prototype.syncOutline = function (){
    if (!this.ol) return;
    for (var i = 0; i < this.ol.length; i++){
      var o = this.ol[i];
      if (o.str !== this.str) o.set(this.str);
      o.align = this.align; o.c.setPosition(this.c.x + o.dx, this.c.y + o.dy); o.c.setVisible(this.c.visible); o.c.setAlpha(this.c.alpha);
    }
  };
  BmText.prototype.destroy = function (){ if (this.ol){ for (var i = 0; i < this.ol.length; i++) this.ol[i].c.destroy(); this.ol = null; } this.c.destroy(); };

  // ---------------------------------------------------------------- the scene
  var errors = [];
  root.addEventListener('error', function (e){ errors.push(String(e.message || e)); });

  function Seq(scene){
    Phaser.Scene.call(this, { key: 'Seq' });
  }
  Seq.prototype = Object.create(Phaser.Scene.prototype);
  Seq.prototype.constructor = Seq;

  Seq.prototype.preload = function (){
    this.load.atlas('atlas', 'assets/atlas.png', 'assets/atlas.json');
    this.load.json('timeline', 'assets/sequence-01.timeline.json');
  };

  Seq.prototype.create = function (){
    var self = this;
    this.hi = 0; try { this.hi = parseInt(localStorage.getItem(SAVE_KEY) || '0', 10) || 0; } catch (e){}
    this.paused = false; this.hitstop = 0; this.acc = 0; this.fxOn = true; this.debugOn = false;
    this.fx = []; this.evIdx = 0; this.fxRng = rng(777); this.vt = 0;   // vt = the VIEW clock (fx lifetime): it keeps running after the run ends, so a pop on the last hit finishes
    this.live = false; this.replayT = 0;
    // the shell: ?seq=1 boots straight into the sequence-01 self-test (the old harness path); otherwise the title
    var q = {};
    try { root.location.search.replace(/^[?]/, '').split('&').forEach(function (kv){ var p2 = kv.split('='); if (p2[0]) q[decodeURIComponent(p2[0])] = decodeURIComponent(p2[1] || ''); }); } catch (e){}
    this.query = q;
    this.seed = parseInt(q.seed, 10); if (!(this.seed >= 0)) this.seed = SC.SEED;
    this.state = q.seq ? 'seq' : (q.state === 'play' ? 'play' : 'title');
    this.sim = this.state === 'title' ? new SC.Sim(this.seed, null, { demo: true }) : this.state === 'seq' ? new SC.Sim(SC.SEED, SC.SCRIPT) : new SC.Sim(this.seed, null);
    this.overAt = -1; this.overWon = false; this.overShown = false; this.payoff = null; this.scrollX = 0; this.titleChip = null; this.results = null; this.titleInfo = null;
    this.inputState = { x: 0, y: 0 }; this.keys = {};
    this.L = computeLayout(padMode() ? 'pad' : 'touch', root.innerWidth, root.innerHeight, root.devicePixelRatio || 1);
    document.body.classList.toggle('title', this.state === 'title');
    buildDom(this);
    applyLayout(this, true);
    bindInput(this);
    // a pad that connected while the scene was still booting (its event fired before this scene could listen): reconcile now
    if (padMode() !== (this.L.mode === 'pad')) this.relayout();
    this.cameras.main.fadeIn(RM ? 0 : 200, 10, 8, 20);
    // the first gesture unlocks audio and starts the engine + rain
    var unlock = function (){ AU.unlock(); if (self.sim && !self.sim.over) AU.startEngine(); };
    root.addEventListener('pointerdown', unlock, { passive: true });
    root.addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', function (){ if (document.hidden) self.setPaused(true); });
    root.addEventListener('blur', function (){ self.clearHeld(); });
    // a tap on the canvas: title -> start; results -> TITLE chip or again
    this.input.on('pointerdown', function (pointer){ self.onTap(pointer); });
  };
  Seq.prototype.onTap = function (pointer){
    if (pointer && pointer.event && pointer.event.target !== root.game.canvas) return;   // only a tap ON the canvas (the deck / gear sit above it)
    if (this.state === 'title'){ this.startRun(); return; }
    if (this.sim.over && this.overShown){
      var c = this.titleChip;
      if (c && pointer.x >= c.x && pointer.x <= c.x + c.w && pointer.y >= c.y && pointer.y <= c.y + c.h){ this.toTitle(); return; }
      if (this.state === 'seq') this.startSeq(); else this.startRun();
    }
  };

  Seq.prototype.clearHeld = function (){
    this.keys = {}; this.deckHeld = { x: 0, y: 0 }; this.inputState = { x: 0, y: 0 };
    var b = document.getElementById('dpad'); if (b) b.classList.remove('active');
    var n = document.getElementById('dpadNub'); if (n) n.style.transform = 'translate(-50%,-50%)';
    ['btnA', 'btnB'].forEach(function (id){ var e = document.getElementById(id); if (e) e.classList.remove('down'); });
  };

  // ---------------- layout without restart ----------------
  function padMode(){ return !!(root.PAD && root.PAD.mode === 'pad'); }
  Seq.prototype.relayout = function (){
    try {
      this.L = computeLayout(padMode() ? 'pad' : 'touch', root.innerWidth, root.innerHeight, root.devicePixelRatio || 1);
      applyLayout(this, false);
    } catch (e){ errors.push('relayout: ' + (e && e.message)); if (root.console) console.error('[seq] relayout failed', e); }
  };
  function applyLayout(sc, first){
    var L = sc.L;
    root.game.scale.resize(L.W, L.H);
    try { root.game.scale.setZoom(L.zoom); } catch (e){}
    document.body.classList.toggle('pad', L.pad);
    document.body.classList.toggle('landscape', L.landscape);
    document.body.classList.toggle('deck-below', L.deck === 'below');
    document.body.classList.toggle('deck-compact', L.deck === 'below' && !!L.deckArt);
    var cv = root.game.canvas;
    cv.style.marginLeft = Math.round((L.vw - L.canvasW) / 2 * L.dpr) / L.dpr + 'px';
    cv.style.marginRight = '0px';
    cv.style.marginTop = '0px';
    cv.style.marginBottom = '0px';
    var deck = document.getElementById('deck');
    if (L.deck === 'below'){
      // POLISH (D6): the D-pad is sized from the band it lives in - portrait 128..176 (a 150 px deck gets 128, a 220 px deck the full 176);
      // the wide band gets 64..96 so it stays >= 48 and balanced with the A/B buttons (56 where the band is >= 80, else 48).
      // POLISH (found while re-verifying 360x800): the row must also FIT the width - at 360 px a 176 px D-pad touched the BOOST
      // button and the DROP ring came within 2 px of the edge; the D-pad yields (down to 96) so every gap stays >= 8 px
      var dp = L.deckArt ? clamp(Math.round(L.deckH - 12), 64, 96) : Math.min(clamp(L.deckH - 44, 128, 176), Math.max(96, L.vw - 210));
      deck.style.height = L.deckH + 'px'; deck.style.display = '';
      deck.style.setProperty('--dpad', dp + 'px');
      deck.style.setProperty('--ab', (!L.deckArt || L.deckH >= 80) ? '56px' : '48px');
    }
    else deck.style.display = 'none';
    document.body.style.setProperty('--deck-h', L.deck === 'below' ? (L.deckH + 'px') : '0px');   // the settings chip sits above the deck
    var hint = document.getElementById('pauseHint'); if (hint) hint.textContent = pauseHintText();
    if (sc.view) destroyView(sc);
    buildView(sc);
    refreshDeckIcons();
    setHudVisible(sc, sc.state !== 'title');
    // the shell's overlays are rebuilt from state across a relayout (rotate / pad change on the title or at the results)
    if (sc.state === 'title'){ hideTitle(sc); showTitle(sc); }
    if (sc.sim && sc.sim.over && sc.overShown && !(sc.view.hud.over)){ sc.overShown = false; sc.showResults(sc.overWon); }
    if (sc.payoff) startPayoffFx(sc);
  }
  function setHudVisible(sc, on){
    var h = sc.view && sc.view.hud; if (!h) return;
    h.hearts.forEach(function (i){ i.setVisible(on); });
    ['score', 'label', 'mph', 'timer'].forEach(function (k){ if (h[k]) h[k].setVisible(on); });
    if (h.radar) h.radar.setVisible(on);
    if (h.gauges){ h.gauges.dropIco.setVisible(on); h.gauges.boostIco.setVisible(on); h.gauges.g.setVisible(on); h.dropT.setVisible(on); h.boostT.setVisible(on); }
    if (h.tick) h.tick.setVisible(on);
    if (h.prog) h.prog.setVisible(on);
  }
  function pauseHintText(){ return padMode() ? 'PRESS START TO RESUME' : 'TAP OR ENTER TO RESUME'; }

  // ---------------- view ----------------
  function destroyView(sc){
    var v = sc.view; if (!v) return;
    // POLISH (found while re-verifying D3): everything the view owns is torn down here.  The first pass only destroyed the
    // root container and the graphics layers, so a relayout (rotate, pad attach/detach, fullscreen) left the old HUD, radar,
    // gauges and actor sprites on the display list - a duplicated timer/radar at the old layout's positions
    v.root.destroy();
    ['furrows', 'wires', 'dashG', 'debugG', 'vigG', 'beamG', 'lightG', 'groundTile', 'rainFar', 'rainNear', 'dbg', 'shafts', 'skyLit'].forEach(function (k){ if (v[k]){ v[k].destroy(); v[k] = null; } });
    var h = v.hud;
    if (h){
      h.hearts.forEach(function (i){ i.destroy(); });
      ['score', 'label', 'mph', 'timer'].forEach(function (k){ if (h[k]) h[k].destroy(); });
      if (h.radar) h.radar.destroy();
      (h.pulseDots || []).forEach(function (i){ i.destroy(); });
      if (h.gauges){ h.gauges.dropIco.destroy(); h.gauges.boostIco.destroy(); h.gauges.g.destroy(); h.dropT.destroy(); h.boostT.destroy(); }
      if (h.tick) h.tick.destroy();
      if (h.prog) h.prog.destroy();
      if (h.over) h.over.forEach(function (o){ o.destroy(); });
      if (h.tag) h.tag.destroy();
      if (h.vanMark) h.vanMark.destroy();
    }
    if (sc.titleObjs){ sc.titleObjs.forEach(function (o){ if (o && o.destroy) o.destroy(); }); sc.titleObjs = null; sc.titleChip = null; }
    for (var id in v.torn){ var oo = v.torn[id]; oo.scud.destroy(); oo.funnel.destroy(); oo.dust.destroy(); oo.whirl.destroy(); oo.bite.destroy(); oo.debris.forEach(function (d){ d.destroy(); }); }
    for (id in v.hail){ var ho = v.hail[id]; ho.ring.destroy(); ho.stone.destroy(); ho.shadow.destroy(); ho.g.destroy(); }
    for (id in v.tok){ var to = v.tok[id]; to.img.destroy(); to.shadow.destroy(); }
    for (id in v.probe){ var po = v.probe[id]; po.img.destroy(); po.shadow.destroy(); po.g.destroy(); }
    (v.scenery || []).forEach(function (it){ if (it.img) it.img.destroy(); });
    v.torn = {}; v.hail = {}; v.tok = {}; v.probe = {}; v.scenery = [];
    sc.view = null;
  }
  function buildView(sc){
    var L = sc.L, v = sc.view = { root: sc.add.container(0, 0).setDepth(0), torn: {}, hail: {}, tok: {}, probe: {}, scenery: [], hud: {} };
    var add = function (x, y, frame, depth){ var i = sc.add.image(x, y, 'atlas', frame).setDepth(depth); v.root.add(i); return i; };
    // backdrop
    // a full-width backdrop plate: the wide art (480 px) is cropped centred to the canvas so the road stays 100 px per u;
    // the wide-touch fallback keeps the horizon band (crops the sky's top rows and the ground's nearest rows)
    var artKey = (L.key === 'wt' || L.key === 'w') ? 'w' : 'p';
    function plate(key, top, h, depth){
      var f = sc.textures.get('atlas').get(key), img = add(0, top, key, depth).setOrigin(0, 0);
      var cx = Math.max(0, Math.floor((f.width - L.W) / 2)), cy = 0;
      if (f.height > h) cy = (key.indexOf('sky') === 0) ? f.height - h : 0;
      img.x = -cx; img.y = top - cy;
      if (cx || cy || f.height > h) img.setCrop(cx, cy, Math.min(L.W, f.width), Math.min(h, f.height));
      return img;
    }
    // POLISH (D3/D6): the sky is the authored 1 px gradient column stretched to the canvas width and to the horizon, in EVERY
    // layout, so the rows the viewport adds above the composition (extraSky) are sky; the near ground tiles on under the
    // authored field/road plates when the viewport adds rows below them (portrait touch / portrait pad)
    v.sky = add(0, 0, 'sky_' + artKey, -1000).setOrigin(0, 0).setDisplaySize(L.W, L.horizon + 2);
    v.cloudFar = sc.add.tileSprite(L.W / 2, 14, L.W, 40, 'atlas', 'cloud_far').setDepth(-900); v.root.add(v.cloudFar);
    v.cloudBase = add(L.W / 2, L.horizon - 19, 'cloud_base_' + artKey, -800);
    if (artKey === 'w' && v.cloudBase.frame.width > L.W){ v.cloudBase.setOrigin(0, 0.5).setX(-Math.floor((v.cloudBase.frame.width - L.W) / 2)).setCrop(Math.floor((v.cloudBase.frame.width - L.W) / 2), 0, L.W, 40); }
    // THE ESCAPE LANE: the break in the storm wall over the road's vanishing point - a column of cream-mint light rising from
    // the horizon (over the cloud base, behind the ground) and its glow on the road's far end (over the road plate).  Both are
    // additive; alpha follows the chase's progress (faint from the start = the visible goal, a bloom at the WIN payoff)
    v.lane = add(L.W / 2, L.horizon, 'lane_glow', -780).setOrigin(0.5, 14 / 26).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.2);
    v.field = plate('field_' + artKey, L.horizon, L.H - L.horizon + 1, -700);
    v.road = plate('road_' + artKey, L.horizon, L.H - L.horizon + 1, -690);
    v.lane2 = add(L.W / 2, L.horizon + 1, 'lane_glow', -685).setOrigin(0.5, 14 / 26).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.2).setScale(0.8, 0.7);
    v.shafts = sc.add.graphics().setDepth(-770);                     // light shafts from the gap down the road (progress)
    v.skyLit = add(0, 0, 'flash', -850).setOrigin(0, 0).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);   // the WIN payoff: the sky lightens (additive)
    if (artKey === 'p' && L.extraGround > 0){
      // the authored portrait plates are 174 rows (horizon .. base row 276 / 294); the nearest rows tile on beneath them
      var baseBottom = L.horizon + 174;
      v.groundTile = sc.add.tileSprite(L.W / 2, baseBottom + (L.H - baseBottom) / 2, L.W, L.H - baseBottom + 1, 'atlas', 'road_near_p').setDepth(-688); v.root.add(v.groundTile);
    }
    v.furrows = sc.add.graphics().setDepth(-680);
    v.dashG = sc.add.graphics().setDepth(-670);
    v.wires = sc.add.graphics().setDepth(-650);
    v.beamG = sc.add.graphics().setDepth(2500);
    // reflections under the van (the one dynamic light overlay)
    v.reflL = add(0, 0, 'streak', -660).setOrigin(0.5, 0).setTint(0xff5a48).setAlpha(0.5);
    v.reflR = add(0, 0, 'streak', -660).setOrigin(0.5, 0).setTint(0xff5a48).setAlpha(0.5);
    v.reflA = add(0, 0, 'streak', -660).setOrigin(0.5, 0).setTint(0xffb14e).setAlpha(0.35);
    v.exhaust = add(0, 0, 'flash', 2900).setTint(0xffb14e).setVisible(false);          // the boost exhaust glow
    // the van: contact shadow, body (origin bottom-centre), spray pool
    v.vanShadow = add(0, 0, 'van_shadow', -640);
    v.van = add(0, 0, 'van_straight', 1000).setOrigin(0.5, 1);
    // POLISH (D5): the dish glow - a mint bloom (additive) over the roof dish that lights when DROP is ready: the dish IS the launch
    v.dish = add(0, 0, 'dish_glow', 1050).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    v.beacon = add(0, 0, 'beacon_glow', 1051).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);   // the beacon halo: 3 Hz idle on the title, strobe under boost
    v.spray = [];
    for (var i = 0; i < 40; i++){ var p = add(0, 0, 'spray', 3000).setVisible(false).setTint(0xdfe9f5); p.vx = 0; p.vy = 0; p.life = 0; v.spray.push(p); }
    v.pops = [];
    // rain layers (effects)
    v.rainFar = makeRain(sc, 0.16, 1); v.rainNear = makeRain(sc, 0.26, 1);
    // HUD
    buildHud(sc, v);
    v.debugG = sc.add.graphics().setDepth(9000).setVisible(sc.debugOn);
    v.vigG = sc.add.graphics().setDepth(4000);
    v.lightG = sc.add.graphics().setDepth(3500);
    v.flash = add(0, 0, 'flash', 3400).setVisible(false);
    // scenery
    v.scenery = [];
    v.sceneryZ = 0; v.sceneryRng = rng(4242);
    syncView(sc, 0, true);
  }
  function makeRain(sc, alpha, width){
    var key = 'rain_' + width;
    if (!sc.textures.exists(key)){
      var tex = sc.textures.createCanvas(key, 192, 96), c = tex.context;
      c.clearRect(0, 0, 192, 96);
      var r = rng(99 + width);
      for (var i = 0; i < 20; i++){
        var x = Math.floor(r() * 192), y = Math.floor(r() * 96), len = 7 + Math.floor(r() * 9);
        c.fillStyle = r() < 0.5 ? 'rgba(207,227,255,0.7)' : 'rgba(184,212,240,0.45)';
        c.fillRect(x, y, width, len);
        c.fillRect(x - 1, y + len, width, Math.floor(len * 0.6));       // slanted by one pixel per segment
      }
      tex.refresh();
    }
    var L = sc.L;
    var top = 52;                                                    // the HUD band (hearts/score/timer/radar) stays rain-free
    var ts = sc.add.tileSprite(L.W / 2, top + (L.H - top) / 2, L.W + 8, L.H - top, key).setDepth(width === 1 ? 3450 : 3500).setAlpha(alpha);
    ts.setTileScale(L.zoom >= 2 ? 2 : 1);
    return ts;
  }

  // HUD: hearts, 5-digit score, timer, radar (+ pad-mode cooldown gauges), mode tag, threat tick
  function buildHud(sc, v){
    var L = sc.L, h = v.hud;
    h.hearts = [];
    for (var i = 0; i < 3; i++) h.hearts.push(sc.add.image(0, 0, 'atlas', 'heart').setDepth(5000).setScale(2));
    h.score = new BmText(sc, 0, 0, '00000', 2, 0xf4f6f8, 5000);
    h.label = new BmText(sc, 0, 0, 'DATA', 1, 0xffb14e, 5000).setAlign('left');                 // POLISH (D5): what the number is for
    h.mph = new BmText(sc, 0, 0, '56 MPH', 1, 0xbfe8ff, 5000).setAlign('right').setOutline();    // POLISH (D5): the speed readout, restored (outlined: it sits over the horizon band)
    h.timer = new BmText(sc, 0, 0, '1:15', 2, 0xbfe8ff, 5000).setAlign('center');
    h.radar = sc.add.container(0, 0).setDepth(5000);
    h.radar.add(sc.add.image(0, 0, 'atlas', 'radar_face'));
    h.sweep = sc.add.image(0, 0, 'atlas', 'sweep').setOrigin(0, 0.5); h.radar.add(h.sweep);
    h.blips = [];
    for (i = 0; i < 16; i++){ var b = sc.add.image(0, 0, 'atlas', 'blip').setVisible(false); h.blips.push(b); h.radar.add(b); }
    h.pulseDots = [];
    for (i = 0; i < 3; i++) h.pulseDots.push(sc.add.image(0, 0, 'atlas', 'pulse_dot').setDepth(5001).setVisible(false));
    h.tag = null;
    h.gauges = null;
    if (L.pad){
      // controller mode: the touch deck is gone, so the cooldowns move into the HUD as two framed gauges under the score
      h.gauges = { dropIco: sc.add.image(0, 0, 'atlas', 'drop_icon').setDepth(5000), boostIco: sc.add.image(0, 0, 'atlas', 'boost_icon').setDepth(5000), g: sc.add.graphics().setDepth(4999) };
      h.dropT = new BmText(sc, 0, 0, 'DROP', 1, 0xf4f6f8, 5000); h.boostT = new BmText(sc, 0, 0, 'BOOST', 1, 0xf4f6f8, 5000);
    }
    h.tick = sc.add.graphics().setDepth(5002);
    h.prog = sc.add.graphics().setDepth(5000);                       // the chase's progress under the timer (the road to the gap)
    h.over = null;
    positionHud(sc);
  }
  function positionHud(sc){
    var L = sc.L, h = sc.view.hud, m = 6;
    for (var i = 0; i < 3; i++) h.hearts[i].setPosition(m + 8 + i * 19, m + 7);
    // POLISH (D5): the score is labelled DATA inline - a small amber word, bottom-aligned to the digits' left - so the
    // number reads as 'DATA 00020' (the same phrase as the end panel), not as a bare counter with a caption under it
    h.label.x = m; h.label.y = m + 24; h.label.setAlign('left'); h.label.place();
    h.score.x = m + h.label.w + 3; h.score.y = m + 18; h.score.setAlign('left'); h.score.place();
    h.mph.x = L.W - m; h.mph.y = 54; h.mph.setAlign('right'); h.mph.place();
    h.timer.x = L.W / 2; h.timer.y = m + 2; h.timer.setAlign('center'); h.timer.place();
    h.radar.setPosition(L.W - m - 22, m + 22);
    if (h.gauges){
      h.gauges.dropIco.setOrigin(0, 0).setPosition(m, 52); h.gauges.boostIco.setOrigin(0, 0).setPosition(m, 74);
      h.dropT.x = m + 20; h.dropT.y = 52; h.dropT.setAlign('left'); h.dropT.place();
      h.boostT.x = m + 20; h.boostT.y = 74; h.boostT.setAlign('left'); h.boostT.place();
    }
  }

  // ---------------- per-frame sync ----------------
  function syncView(sc, timeMs, force){
    var L = sc.L, v = sc.view, s = sc.sim, t = s.t;
    if (!v) return;
    var fx = sc.fxOn && !(sc.payoff && (sc.vt - sc.payoff.t0) / sc.payoff.dur > 0.45);   // the payoff: the rain stops as the sky clears
    v.rainFar.setVisible(fx); v.rainNear.setVisible(fx);
    if (fx){ v.rainFar.tilePositionY += 6; v.rainNear.tilePositionY += 10; v.rainFar.tilePositionX -= 1.2; v.rainNear.tilePositionX -= 2; }
    v.cloudFar.tilePositionX += 0.08;
    // --- the escape lane: alpha follows the progress; the payoff blooms it and lightens the sky ---
    var pg = s.demo ? 0 : s.progress(), pk = sc.payoff ? clamp((sc.vt - sc.payoff.t0) / sc.payoff.dur, 0, 1) : 0;
    var laneA = sc.state === 'title' ? 0.26 : (0.2 + 0.72 * Math.pow(pg, 1.6)) * (1 - pk) + pk * 0.8;
    var laneS = 1 + 0.45 * pg + 1.3 * pk;
    v.lane.setAlpha(Math.min(1, laneA)).setScale(laneS * (1 + 0.8 * pk), 0.6 * laneS * (1 + 0.3 * pk));
    v.lane2.setAlpha(Math.min(1, laneA * (s.demo ? 0.8 : 0.9))).setScale(0.8 * laneS * (1 + 0.8 * pk), 0.7 * laneS);
    v.shafts.clear();
    if (!RM && (pg > 0.08 || pk > 0) && sc.fxOn){
      var sa = (0.04 + 0.09 * pg) * (1 - pk) + 0.16 * pk, sw = 14 + 30 * pg + 40 * pk;
      for (var sh = -2; sh <= 2; sh++){
        var xa = L.W / 2 + sh * sw * 0.45, ya = L.horizon - 14 * laneS;
        v.shafts.fillStyle(0xf4eedc, sa * (1 - Math.abs(sh) * 0.25)); v.shafts.fillTriangle(Math.round(L.W / 2 + sh * 3), Math.round(ya), Math.round(xa - sw * 0.22), L.horizon + 18 + Math.abs(sh) * 6, Math.round(xa + sw * 0.22), L.horizon + 18 + Math.abs(sh) * 6);
      }
    }
    if (pk > 0 && sc.fxOn){ v.skyLit.setVisible(true).setPosition(0, 0).setDisplaySize(L.W, L.horizon + 4).setTint(0xfdf6e4).setAlpha(0.3 * Math.min(1, pk * 1.4)); }
    else if (v.skyLit) v.skyLit.setVisible(false);
    // --- camera pan (smoothed, view-only) ---
    CAM.u += (camTarget(s.u) - CAM.u) * Math.min(1, 6 * STEP);
    if (Math.abs(CAM.u) < 0.002) CAM.u = 0;
    v.cloudBase.x = Math.round((v.cloudBase.originX === 0 ? -Math.floor((v.cloudBase.frame.width - L.W) / 2) : L.W / 2) - CAM.u * 10); v.cloudFar.x = Math.round(L.W / 2 - CAM.u * 5); v.flash.x = v.flash.x;
    // --- van ---
    var dv = ZC / s.gap, pv = proj(L, s.u, dv);
    var vs = 0.75 * clamp(dv, 0.05, 1.15);
    vs = Math.round(vs * 24) / 24;                                   // 3 crisp sizes across the throttle/brake band
    var vx = Math.round(pv.x), vy = Math.round(pv.y);
    sc.steerState = sc.steerState || 0;
    if (s.udot < -0.18) sc.steerState = -1; else if (s.udot > 0.18) sc.steerState = 1; else if (Math.abs(s.udot) < 0.08) sc.steerState = 0;
    // POLISH (D8): a hit KNOCKS the van - a decaying sideways shudder with a hop, a 2-frame white flash of the whole body,
    // a warm damage tint and grey smoke from the hood for the 0.7 s damage state (and, on the last heart, a thin wisp that stays)
    if (!sc.paused){ sc.hitT = Math.max(0, (sc.hitT || 0) - STEP); sc.vanFlashT = Math.max(0, (sc.vanFlashT || 0) - STEP); }
    var hk = sc.hitT > 0 ? sc.hitT / 0.7 : 0;
    var knock = hk > 0 ? Math.sin(hk * Math.PI * 5) * 8 * hk : 0;
    vx += Math.round(knock); vy += hk > 0.78 ? -2 : 0;
    // the title state of the van: lights on (hot beacon, lit tail lights), a gentle bob on the wet road
    var titleState = sc.state === 'title';
    if (titleState){ vy += Math.round(Math.sin(timeMs / 700)); }
    v.van.setTexture('atlas', sc.vanFlashT > 0 ? 'van_hit' : titleState ? 'van_title' : sc.steerState < 0 ? 'van_left' : sc.steerState > 0 ? 'van_right' : 'van_straight');
    v.van.setPosition(vx, vy).setScale(vs);
    v.beacon.setPosition(vx - Math.round(8 * vs), vy - Math.round(65 * vs)).setScale(vs / 0.75 * (titleState ? 1.3 : 1)).setAlpha(titleState ? 0.95 : 0.8)
      .setVisible(fx && (titleState || s.boostT > 0));
    if (titleState) v.beacon.setAlpha(0.62 + 0.33 * (0.5 + 0.5 * Math.sin(timeMs / 150)));
    var blink = s.invuln > 0 && Math.floor(timeMs / 80) % 2 === 0;
    v.van.setAlpha(blink ? 0.35 : 1);
    v.van.setTint(sc.vanFlashT > 0 ? 0xffffff : hk > 0.35 ? 0xffc4b4 : 0xffffff);   // the flash stays white; the warm damage tint follows it
    v.vanShadow.setPosition(Math.round(pv.x), Math.round(pv.y) - 1).setScale(vs, vs * 0.9).setAlpha(0.9);
    // the dish lights when DROP is ready (mint, pulsing) and dims while it cools: the dish is what launches the probe
    var ready = clamp(1 - s.probeCool / 1.1, 0, 1);
    v.dish.setVisible(!s.over).setPosition(vx + Math.round(12 * vs), vy - Math.round(68 * vs)).setScale(vs / 0.75)
      .setAlpha(ready >= 1 ? 0.62 + 0.33 * Math.sin(timeMs / 110) : 0.12 + 0.3 * ready);
    if (fx && !sc.paused && !s.over && (hk > 0.15 || s.lives === 1)){
      var smokeRate = hk > 0.15 ? 0.7 : 0.12;
      if (Math.random() < smokeRate){
        for (var si = 0; si < v.spray.length; si++){
          var sp = v.spray[si]; if (sp.visible) continue;
          sp.setVisible(true).setTint(hk > 0.15 ? 0x8a93a5 : 0x5c6478).setPosition(vx + Math.round(rnd(-10, 6) * vs / 0.75), vy - Math.round(54 * vs)).setAlpha(0.85).setScale(1.6);
          sp.vx = rnd(-14, 14); sp.vy = -rnd(30, 60); sp.life = rnd(0.35, 0.6); break;
        }
      }
    }
    // tail-light + beacon reflections on the wet road (flicker with speed)
    var rl = (14 + s.v * 2.2 + (s.boostT > 0 ? 6 : 0)) / 24;
    var fl = 0.42 + 0.12 * Math.sin(timeMs / 37) ;
    v.reflL.setPosition(vx - Math.round(17 * vs / 0.75 * 0.75), vy - 1).setScale(1 * vs / 0.75, rl).setAlpha(fl);
    v.reflR.setPosition(vx + Math.round(16.5 * vs / 0.75 * 0.75), vy - 1).setScale(1 * vs / 0.75, rl).setAlpha(fl);
    v.reflA.setPosition(vx - Math.round(6 * vs / 0.75), vy - 1).setScale(1, rl * 0.6).setAlpha(0.3 + 0.15 * Math.sin(timeMs / 90));
    v.reflL.visible = v.reflR.visible = v.reflA.visible = fx;
    if (s.boostT > 0 && fx){ v.exhaust.setVisible(true).setPosition(vx, vy - 3).setDisplaySize(26 * vs / 0.75, 12 * vs / 0.75).setTint(0xffb14e).setAlpha(0.55 + 0.35 * Math.sin(timeMs / 28)); v.reflA.setVisible(false); }
    else { v.exhaust.setVisible(false); v.reflA.setTint(0xffb14e).setScale(1, rl * 0.6).setPosition(vx - Math.round(6 * vs / 0.75), vy - 1); }
    // spray: turned with the tires, flattened under boost
    if (fx && !sc.paused){
      var rate = s.boostT > 0 ? 0.75 : 0.45;
      var steer = sc.steerState;
      for (var i = 0; i < v.spray.length; i++){
        var p = v.spray[i];
        if (p.visible){
          p.x += p.vx * STEP; p.y += p.vy * STEP; p.life -= STEP;
          if (p.life <= 0) p.setVisible(false);
        } else if (s.boostT > 0 && i >= 32){                      // boost: speed streaks race down both road edges (the scenery rushing past)
          var sd = i % 2 ? 1 : -1, sq = 0.55 + Math.random() * 0.5;
          p.setVisible(true).setTint(0xffffff).setPosition(pv.x + sd * Math.round(L.rhw1 * sq), pv.y - Math.round((1 - sq) * L.roadH * 1.2)).setAlpha(0.8).setScale(1, 2.5);
          p.vx = 0; p.vy = 260 * sq; p.life = 0.22;
        } else if (Math.random() < rate * 0.5 && i % 2 === (steer < 0 ? 1 : 0) && i < 32){
          var side = i % 2 ? 1 : -1;
          p.setTint(0xdfe9f5).setVisible(true).setPosition(vx + side * Math.round(14 * vs / 0.75), vy - 2).setAlpha(0.95).setScale(vs / 0.75 * (s.boostT > 0 ? 1.6 : 1));
          p.vx = side * rnd(10, 40) * (s.boostT > 0 ? 1.6 : 1) + steer * 20 * (side === -steer ? 1 : -1);
          p.vy = rnd(40, 90) * (s.boostT > 0 ? 0.6 : 1) * (s.boostT > 0 ? 1 : 1);
          p.life = rnd(0.18, 0.32);
        }
      }
    } else { for (var j = 0; j < v.spray.length; j++) v.spray[j].setVisible(false); }
    // --- road furniture: centre dashes (world-anchored), furrows, wires ---
    drawDashes(sc);
    drawFurrows(sc);
    drawScenery(sc);
    drawWires(sc);
    // --- actors ---
    syncTornadoes(sc, timeMs);
    syncHail(sc, timeMs);
    syncTokens(sc, timeMs);
    syncProbes(sc, timeMs);
    syncFx(sc, timeMs);
    drawThreatTick(sc, timeMs);
    drawDebug(sc);
  }

  function drawDashes(sc){
    var L = sc.L, g = sc.view.dashG, s = sc.sim;
    g.clear();
    var period = 6, z0 = s.xcam + (sc.scrollX || 0);
    var k0 = Math.floor((z0 + 2) / period), k1 = Math.ceil((z0 + 70) / period);
    for (var k = k0; k <= k1; k++){
      var zNearW = k * period, zFarW = k * period + 3;           // 3 m dash, 3 m gap
      var zn = zNearW - z0, zf = zFarW - z0;
      if (zn < 2 || zf > 70) continue;
      var dn = zToD(zn), df = zToD(zf);
      var yn = L.horizon + dn * L.roadH, yf = L.horizon + df * L.roadH;
      var w = Math.max(1, Math.round(0.07 * L.rhw1 * dn));
      var y0 = Math.round(yf), y1 = Math.round(yn);
      if (y1 - y0 < 1) y1 = y0 + 1;
      g.fillStyle(0xe9c34d, 0.95); g.fillRect(Math.round(L.W / 2 - w / 2), y0, w, y1 - y0);
      if (y1 - y0 > 6){ g.fillStyle(0xb8952e, 0.9); g.fillRect(Math.round(L.W / 2 - w / 2), y1 - 2, w, 2); }
    }
  }
  function drawFurrows(sc){
    var L = sc.L, g = sc.view.furrows, s = sc.sim;
    g.clear();
    var period = 8, z0 = s.xcam + (sc.scrollX || 0);
    for (var k = Math.floor((z0 + 4) / period); k * period - z0 < 80; k++){
      var z = k * period - z0; if (z < 3) continue;
      var d = zToD(z), d2 = zToD(z + 1.2);
      var y0 = Math.round(L.horizon + d2 * L.roadH), y1 = Math.round(L.horizon + d * L.roadH);
      if (y1 <= y0) y1 = y0 + 1;
      var hw = Math.round(L.rhw1 * d);
      g.fillStyle(0x8e7a36, 0.55 * clamp(d, 0.2, 1));
      if (L.W / 2 - hw > 0){ g.fillRect(0, y0, Math.round(L.W / 2 - hw), y1 - y0); g.fillRect(Math.round(L.W / 2 + hw), y0, Math.ceil(L.W / 2 - hw), y1 - y0); }
    }
  }
  // POLISH (D3): the HUD's corners (hearts + DATA + score, radar + MPH, timer) stay free of scenery: a prop whose top would
  // reach into one of these boxes fades out as it rises into it (never a pop), and a faded prop carries no wire
  function hudBoxes(L){
    return [ { x0: 0, y0: 0, x1: L.W / 2 - 40, y1: 50 }, { x0: L.W - 62, y0: 0, x1: L.W, y1: 64 }, { x0: L.W / 2 - 38, y0: 8, x1: L.W / 2 + 38, y1: 32 } ];
  }
  function hudFade(L, cx, top, halfW){
    var boxes = hudBoxes(L), k = 0;
    for (var bi = 0; bi < boxes.length; bi++){
      var b = boxes[bi];
      if (cx + halfW > b.x0 && cx - halfW < b.x1){ k = Math.max(k, clamp((b.y1 - top) / 34, 0, 1)); }
    }
    return 1 - k;
  }
  function drawScenery(sc){
    var L = sc.L, v = sc.view, s = sc.sim, z0 = s.xcam + (sc.scrollX || 0);
    // generate ahead
    while (v.sceneryZ < z0 + 70){
      v.sceneryZ += 1;
      var zz = v.sceneryZ;
      if (zz % 6 === 0){ v.scenery.push({ z: zz, kind: 'post', u: -1.12 }, { z: zz, kind: 'post', u: 1.12 }); }
      if (zz % 24 === 0) v.scenery.push({ z: zz, kind: 'pole', u: -1.38 });
      var r = v.sceneryRng();
      if (r < 0.35) v.scenery.push({ z: zz, kind: 'tuft', u: (r < 0.175 ? -1 : 1) * (1.15 + v.sceneryRng() * 1.8), v: v.sceneryRng() < 0.5 ? 0 : 1 });
      if (zz % 300 === 150) v.scenery.push({ z: zz, kind: 'barn', u: -2.6 });
      if (zz % 300 === 185) v.scenery.push({ z: zz, kind: 'silo', u: -2.1 });
      if (zz % 90 === 45) v.scenery.push({ z: zz, kind: 'bale', u: 1.9 + v.sceneryRng() * 0.8 });
    }
    for (var i = v.scenery.length - 1; i >= 0; i--){
      var it = v.scenery[i], zr = it.z - z0;
      if (zr < 1){ if (it.img) it.img.destroy(); v.scenery.splice(i, 1); continue; }
      var d = zToD(zr);
      if (d > L.dBottom + 0.15 || (it.kind !== 'pole' && it.kind !== 'barn' && it.kind !== 'silo' && Math.abs(it.u) * L.rhw1 * d > L.W / 2 + 40)){ if (it.img){ it.img.destroy(); it.img = null; } continue; }
      var p = proj(L, it.u, d), sc2 = clamp(d, 0.05, 1.15);
      var frame = it.kind === 'post' ? 'fence_post' : it.kind === 'pole' ? 'pole' : it.kind === 'barn' ? 'barn' : it.kind === 'silo' ? 'silo' : it.kind === 'bale' ? 'bale' : 'tuft' + (it.v || 0);
      if (it.img && it.frame !== frame){ it.img.destroy(); it.img = null; }
      if (!it.img){ it.img = sc.add.image(0, 0, 'atlas', frame).setOrigin(0.5, 1); it.frame = frame; }
      var scl = it.kind === 'barn' ? 1.0 : it.kind === 'silo' ? 1.0 : 1.0;
      var fh = it.img.height * sc2 * scl, fw = it.img.width * sc2 * scl;
      it.alpha = hudFade(L, Math.round(p.x), Math.round(p.y - fh), fw / 2);
      it.img.setPosition(Math.round(p.x), Math.round(p.y)).setScale(sc2 * scl).setDepth(Math.round(d * 1000) - 2).setVisible(it.alpha > 0.02).setAlpha(it.alpha);
      if (it.kind === 'pole') it.top = it.alpha > 0.6 ? { x: Math.round(p.x + 1 * sc2), y: Math.round(p.y - 112 * sc2) } : null;
    }
    v.scenery.sort(function (a, b){ return a.z - b.z; });
    // keep the pole list for the wires
    v.poles = v.scenery.filter(function (it){ return it.kind === 'pole' && it.top; });
  }
  function drawWires(sc){
    var g = sc.view.wires, poles = sc.view.poles || [];
    g.clear();
    g.lineStyle(1, 0x1a1626, 0.75);
    for (var i = 0; i + 1 < poles.length; i++){
      var a = poles[i].top, b = poles[i + 1].top;
      if (!a || !b) continue;
      // two sagging wires: a polyline with a dip
      for (var w = 0; w < 2; w++){
        var ox = w ? 5 : -5;
        var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2 + Math.max(2, Math.abs(b.x - a.x) * 0.08);
        g.beginPath(); g.moveTo(a.x + ox, a.y + 1); g.lineTo(mx + ox, my); g.lineTo(b.x + ox, b.y + 1); g.strokePath();
      }
    }
  }

  var LODS = [1.0, 0.75, 0.5, 0.35, 1.25];                                         // authored scales of the funnel LODs (l4 = the NEAR set, POLISH D4)
  var TOPW = [60, 96, 128];                                                        // authored cloud-wide tops per tier (tools/funnel.py TIERS)
  function lodFor(s){ return s > 1.05 ? 4 : s > 0.875 ? 0 : s > 0.625 ? 1 : s > 0.44 ? 2 : 3; }
  // the storm wall's lower edge at screen column x (mirrors tools/world.py cloud_base), so every funnel reaches INTO the wall
  function wallBottom(L, x){
    var g = Math.pow(Math.exp(-Math.pow((x - L.gapx) / 70.0, 2)), 0.8);
    return L.horizon - 39 + 23 + 4 * Math.sin(x * 0.045 + 0.7) + 3 * Math.sin(x * 0.11 + 2.1) + 3 * Math.sin(x * 0.021) - 9 * g;
  }
  function funnelGeom(sc, L, x, y, d, tier){
    // scale from the HEIGHT the funnel must span (contact row up into the wall), bounded around the perspective scale
    var topY = Math.round(wallBottom(L, x) - 12);
    var hs = (y - topY) / 160;
    var scl = clamp(hs, Math.min(d, 1.0) * L.funnelK * 0.9, Math.min(d, 2.6) * L.funnelK * 1.45);
    // POLISH (D4): a NEAR funnel keeps its silhouette.  The height still follows the contact row (cloud connection, ground
    // contact), but the cloud-wide top may fill at most 40% of the canvas (measured on the LOD frame's real width, not the
    // authored top): the last stretch of approach is drawn a little taller than wide (the body of a funnel passing the
    // camera) instead of a full-height wall whose flanks are off-frame.  Portrait geometry: the canvas (192..240) is narrower
    // than the road at the van's row, so a funnel on the near shoulder is partly out of frame whatever we do - this keeps
    // ~4/5 of its top in frame at the reviewer's t=7.1 beat instead of ~70%.
    var lod = lodFor(scl);
    var fw = sc.textures.get('atlas').get(funnelFrame(tier, lod, 0)).width || TOPW[tier];
    var sx = Math.min(scl, (0.4 * L.W) / fw);
    return { scl: scl, sx: sx, topY: Math.round(y - 160 * scl), lod: lod };
  }
  function funnelFrame(tier, lod, f){ return 'funnel_t' + tier + '_l' + lod + '_' + (f % 8); }

  function syncTornadoes(sc, timeMs){
    var L = sc.L, v = sc.view, s = sc.sim, seen = {};
    for (var i = 0; i < s.tornadoes.length; i++){
      var tn = s.tornadoes[i], zr = tn.x - s.xcam, d = zToD(zr), p = proj(L, tn.u, d);
      var o = v.torn[tn.id];
      if (!o){
        o = v.torn[tn.id] = { scud: sc.add.image(0, 0, 'atlas', 'scud_0').setOrigin(0.5, 0.5), funnel: sc.add.image(0, 0, 'atlas', funnelFrame(tn.tier, 0, 0)).setOrigin(0.5, 1),
          dust: sc.add.image(0, 0, 'atlas', 'dust_0').setOrigin(0.5, 0.8), whirl: sc.add.image(0, 0, 'atlas', 'whirl_0').setOrigin(0.5, 1), bite: sc.add.image(0, 0, 'atlas', 'blip').setTint(0xfff2c8), debris: [] };
        for (var k = 0; k < 4; k++) o.debris.push(sc.add.image(0, 0, 'atlas', 'debris0'));
      }
      seen[tn.id] = true;
      // POLISH (D4): a funnel whose contact row has dropped below the frame is passing beside the camera.  It is now drawn with
      // its contact ON the bottom row - so the whole silhouette (cloud-wide top, taper, dust skirt = the kill line) stays in
      // frame - while its column keeps sliding outward with its TRUE depth and it still occludes by its true depth.  View only:
      // the sim's kill footprint ends at z_rel 11.65 (tier 0) and the bottom row is z_rel 11.2, so a clamped funnel cannot hit.
      var dd = Math.min(d, L.dBottom);
      var pd = proj(L, tn.u, dd);
      var x = Math.round(p.x), y = Math.round(pd.y), depth = Math.round(Math.max(d, 0.05) * 1000);
      // once its contact is on the bottom row the funnel is past the camera and outside the kill footprint: it fades from that
      // moment (over the next 0.2 of depth, ~0.2 s) while its column slides off the side, so it never stands over the road as a
      // second wall next to the next threat
      var passA = (1 - 0.85 * clamp((d - L.dBottom) / 0.2, 0, 1)) * (sc.payoff ? 1 - clamp((sc.vt - sc.payoff.t0) / sc.payoff.dur * 1.4, 0, 1) : 1);   // the payoff: the storm recedes behind the van
      // G.scl = the vertical scale (height from the contact row up into the wall); G.sx = the horizontal scale (POLISH D4:
      // capped so the cloud-wide top fills at most 40% of the canvas - a near funnel stays a funnel, never a wall)
      var G = funnelGeom(sc, L, x, y, dd, tn.tier), scl = G.scl, sx = G.sx, lod = G.lod, topY = G.topY;
      var k2 = sx / LODS[lod], ky = scl / LODS[lod];
      var f = Math.floor(timeMs / 100) % 8, fs = Math.floor(timeMs / 125) % 4;
      // the scud collar: a dark rotating mass 1.3x the funnel's top width, spanning from the funnel top up into the wall
      var topW = TOPW[tn.tier] * sx, scudX = x * 0.6 + Math.round(proj(L, tn.u0, d).x) * 0.4;
      var wallY = Math.round(wallBottom(L, scudX));
      var scudH = Math.max(10, (topY + 6) - (wallY - 14));
      o.scud.setVisible(true).setOrigin(0.5, 1).setTexture('atlas', 'scud_' + fs).setPosition(Math.round(scudX), topY + 6).setScale(Math.max(0.4, topW * 1.3 / 60), scudH / 20).setDepth(depth - 3).setAlpha(passA);
      o.depth = depth;
      if (tn.state === 'disturb'){
        var grow = 0.5 + 0.5 * (tn.tt / 1.2);
        o.whirl.setVisible(true).setTexture('atlas', 'whirl_' + fs).setPosition(x, y).setScale(sx * grow, scl * grow).setDepth(depth - 1);
        o.scud.setScale(Math.max(0.4, topW * 1.3 / 60) * grow, scudH / 20 * grow).setPosition(Math.round(scudX), wallY + 2);
        o.funnel.setVisible(false); o.dust.setVisible(false); o.bite.setVisible(false);
        for (k = 0; k < 4; k++) o.debris[k].setVisible(false);
      } else if (tn.state === 'unzip'){
        var frac = clamp(tn.tt / 0.4, 0, 1);
        o.funnel.setVisible(true).setTexture('atlas', funnelFrame(tn.tier, lod, f)).setOrigin(0.5, 0).setPosition(x, topY).setScale(k2, ky).setDepth(depth);
        o.funnel.setCrop(0, 0, 400, Math.max(2, Math.round(160 * LODS[lod] * frac)));
        o.whirl.setVisible(true).setTexture('atlas', 'whirl_' + fs).setPosition(x, y).setScale(sx, scl).setDepth(depth - 1);
        o.dust.setVisible(false); o.bite.setVisible(false);
        for (k = 0; k < 4; k++) o.debris[k].setVisible(false);
      } else {
        o.funnel.setVisible(true).setTexture('atlas', funnelFrame(tn.tier, lod, f)).setOrigin(0.5, 1).setPosition(x, y).setScale(k2, ky).setDepth(depth).setCrop().setAlpha(passA);
        // the dust skirt follows the funnel's WIDTH, with a floor so a distant contact still shows its lit crown (POLISH A1)
        var dustS = Math.max(sx, 0.45) * (tn.tier === 2 ? 1.5 : tn.tier === 1 ? 1.2 : 0.9);
        o.dust.setVisible(true).setTexture('atlas', 'dust_' + (Math.floor(timeMs / 140) % 3)).setPosition(x, y).setScale(dustS, dustS * 0.85).setDepth(depth - 1).setAlpha(passA);
        o.bite.setVisible(sc.fx && passA > 0.5).setPosition(x, y - Math.round(scl)).setScale(Math.floor(timeMs / 166) % 2 ? 1 : 1.5).setAlpha(0.85).setDepth(depth + 2);   // the bright contact, 6 Hz
        o.whirl.setVisible(false);
        for (k = 0; k < 4; k++){
          var ang = timeMs / 260 + k * Math.PI / 2;
          var db = o.debris[k];
          db.setVisible(true).setTexture('atlas', 'debris' + ((k + Math.floor(timeMs / 200)) % 2)).setPosition(x + Math.round(Math.cos(ang) * 14 * sx), y - Math.round(2 + Math.abs(Math.sin(ang)) * 10 * scl)).setScale(Math.max(0.6, sx)).setDepth(depth + 1).setAlpha(passA);
        }
      }
    }
    for (var id in v.torn){ if (!seen[id]){ var oo = v.torn[id]; oo.scud.destroy(); oo.funnel.destroy(); oo.dust.destroy(); oo.whirl.destroy(); oo.bite.destroy(); oo.debris.forEach(function (d){ d.destroy(); }); delete v.torn[id]; } }
  }

  function syncHail(sc, timeMs){
    var L = sc.L, v = sc.view, s = sc.sim, seen = {};
    for (var i = 0; i < s.hails.length; i++){
      var h = s.hails[i], zr = h.x - s.xcam, d = zToD(zr), p = proj(L, h.u, d), scl = clamp(d, 0.05, 1.15);
      var o = v.hail[h.id];
      if (!o){
        o = v.hail[h.id] = { ring: sc.add.image(0, 0, 'atlas', 'hail_ring').setOrigin(0.5, 0.5).setDepth(1200).setVisible(false), stone: sc.add.image(0, 0, 'atlas', 'hail0').setDepth(2700), shadow: sc.add.image(0, 0, 'atlas', 'shadow_s').setDepth(1190), g: sc.add.graphics().setDepth(2690) };
      }
      seen[h.id] = true;
      var x = Math.round(p.x), y = Math.round(p.y), fall = clamp(h.age / SC.HAIL_FALL_S, 0, 1);
      var pulse = (0.55 + 0.45 * Math.sin(timeMs / (260 - 160 * fall))) * (sc.payoff ? 1 - clamp((sc.vt - sc.payoff.t0) / 0.5, 0, 1) : 1);
      if (sc.payoff && pulse <= 0.02){ o.g.clear(); o.stone.setVisible(false); o.shadow.setVisible(false); o.ring.setVisible(false); seen[h.id] = true; continue; }
      o.stone.setVisible(true); o.shadow.setVisible(true);
      // the telegraph (drawn ABOVE the van and the funnels): a crisp target ring that grows as the stone falls, a fall line, the stone
      var rx = Math.max(5, Math.round(12 * scl * (0.8 + 0.5 * fall))), ry = Math.max(2, Math.round(rx * 0.4));
      var colr = fall > 0.7 ? 0xffd0c0 : 0xffffff;
      o.g.clear();
      // the stone's shadow grows on the road as it falls (the link between the ring and the stone) + an amber centre mark
      var sw = Math.max(1, Math.round(4 * scl * fall));
      o.g.fillStyle(0x0b0a16, 0.45); o.g.fillEllipse(x, y, rx * 2 + 2, ry * 2 + 2);
      o.g.fillStyle(0x06050c, 0.7); o.g.fillEllipse(x, y, sw * 2, Math.max(2, sw));
      o.g.fillStyle(0xefa93c, 0.8 + 0.2 * pulse); o.g.fillRect(x - 1, y, 2, 1);
      o.g.lineStyle(1, fall > 0.5 ? 0xefa93c : 0xbfe8ff, 0.6 + 0.3 * pulse); o.g.strokeEllipse(x, y, rx, ry);   // amber = warning
      var sy = Math.round(y - (1 - fall) * 70 * scl - 4 * scl), sx = x + Math.round(Math.sin(timeMs / 120) * 2 * scl);
      // motion streaks ABOVE the stone (POLISH A1: three slanted dashes of falling air, the longest on the axis, so the stone
      // reads as a fast falling shard rather than a floating ice cube); the stone sprite itself is a jagged, asymmetric chunk
      var topY2 = sy - Math.round(7 * scl);
      o.g.lineStyle(1, 0xdfeef8, 0.5 + 0.35 * pulse); o.g.lineBetween(sx, topY2 - 2, sx - Math.round(2 * scl), topY2 - 2 - Math.round(12 * scl));
      o.g.lineStyle(1, 0xa9c8cc, 0.35 + 0.3 * pulse); o.g.lineBetween(sx + Math.round(3 * scl), topY2, sx + Math.round(3 * scl) - Math.round(2 * scl), topY2 - Math.round(7 * scl));
      o.g.lineBetween(sx - Math.round(3 * scl), topY2 - 1, sx - Math.round(3 * scl) - Math.round(2 * scl), topY2 - 1 - Math.round(5 * scl));
      // a dashed outer ring (12 dashes) + a thin inner ellipse
      var N = 8; o.g.lineStyle(fall > 0.4 ? 2 : 1, colr, 0.7 + 0.3 * pulse);
      for (var k = 0; k < N; k++){ var a0 = k * Math.PI * 2 / N, a1 = a0 + Math.PI * 2 / N * 0.55; o.g.lineBetween(Math.round(x + rx * Math.cos(a0)), Math.round(y + ry * Math.sin(a0)), Math.round(x + rx * Math.cos(a1)), Math.round(y + ry * Math.sin(a1))); }
      o.shadow.setPosition(x, y).setScale(scl).setAlpha(0.3 + 0.4 * fall);
      o.stone.setTexture('atlas', Math.floor(timeMs / 90) % 2 ? 'hail0' : 'hail1').setPosition(sx, sy).setScale(scl * (1.5 + 0.6 * fall)).setDepth(2700);
    }
    for (var id in v.hail){ if (!seen[id]){ var oo = v.hail[id]; oo.ring.destroy(); oo.stone.destroy(); oo.shadow.destroy(); oo.g.destroy(); delete v.hail[id]; } }
  }
  function syncTokens(sc, timeMs){
    var L = sc.L, v = sc.view, s = sc.sim, seen = {};
    for (var i = 0; i < s.tokens.length; i++){
      var k = s.tokens[i], zr = k.x - s.xcam, d = zToD(zr), p = proj(L, k.u, d), scl = clamp(d, 0.05, 1.15);
      var o = v.tok[k.id];
      if (!o) o = v.tok[k.id] = { img: sc.add.image(0, 0, 'atlas', k.kind + '0').setOrigin(0.5, 0.5), shadow: sc.add.image(0, 0, 'atlas', 'shadow_s') };
      seen[k.id] = true;
      var x = Math.round(p.x), y = Math.round(p.y), bob = Math.round(Math.sin(timeMs / 300 + k.ph) * 2 * scl);
      var depth = Math.round(d * 1000);
      scl = Math.max(scl, 0.9);
      o.img.setTexture('atlas', k.kind + (Math.floor(timeMs / 220) % 2)).setPosition(x, y - Math.round(14 * scl) + bob).setScale(scl).setDepth(2400);   // the goal stays readable over a passing funnel (the readability gate)
      o.shadow.setPosition(x, y).setScale(scl).setDepth(depth - 2).setAlpha(0.5);
    }
    for (var id in v.tok){ if (!seen[id]){ var oo = v.tok[id]; oo.img.destroy(); oo.shadow.destroy(); delete v.tok[id]; } }
  }
  function syncProbes(sc, timeMs){
    var L = sc.L, v = sc.view, s = sc.sim, seen = {}, beam = v.beamG;
    beam.clear(); beam.lineStyle(1, 0x5fd3d8, 0.75);
    for (var i = 0; i < s.probes.length; i++){
      var p = s.probes[i], zr = p.x - s.xcam, d = zToD(zr), pp = proj(L, p.u, d), scl = clamp(d, 0.05, 1.15);
      var o = v.probe[p.id];
      if (!o) o = v.probe[p.id] = { img: sc.add.image(0, 0, 'atlas', 'probe_fall0').setOrigin(0.5, 1), shadow: sc.add.image(0, 0, 'atlas', 'shadow_s'), lockPulseT: -1, g: sc.add.graphics().setDepth(2760) };
      seen[p.id] = true;
      var x = Math.round(pp.x), y = Math.round(pp.y), depth = Math.round(d * 1000) + 2, frame;
      var armedH = 34;                                                 // the arc frames are 36x34 with the tripod at rows 9..24
      if (p.state === 'fall'){ frame = Math.floor(timeMs / 80) % 2 ? 'probe_fall0' : 'probe_fall1'; o.img.setOrigin(0.5, 1); y = y - Math.round((1 - p.age / SC.PROBE_FALL_S) * 16 * scl); }
      else if (p.state === 'arming'){ frame = 'probe_land'; o.img.setOrigin(0.5, 15 / 16); }
      else {
        o.img.setOrigin(0.5, 24 / 34);                                 // the tripod's feet sit exactly on the projected row
        var bottomRows = 24;
        if (p.state === 'armed' || p.state === 'read') frame = 'probe_body';
        else frame = 'probe_quiet';
        // the lock beam: from the sensor head to the funnel contact
        if (p.locked != null && (p.state === 'armed' || p.state === 'read')){
          var tn = null; for (var q = 0; q < s.tornadoes.length; q++) if (s.tornadoes[q].id === p.locked) tn = s.tornadoes[q];
          if (tn){
            var tdr = zToD(tn.x - s.xcam), tdd = Math.min(tdr, L.dBottom);   // POLISH (D4): the beam ends at the DRAWN contact (the bottom row once the funnel passes the camera)
            var tp = proj(L, tn.u, tdr), tpY = proj(L, tn.u, tdd).y;
            var hx = x, hy = Math.round(y - 15 * scl);              // the sensor head (the eye)
            var bx = Math.round(tp.x), by = Math.round(tpY - 10 * clamp(tdd, 0.2, 1.15));
            // a thin DASHED tether (a solid line read as a laser): 3 px dash, 3 px gap, travelling toward the contact
            var len = Math.hypot(bx - hx, by - hy), ux = (bx - hx) / len, uy = (by - hy) / len, off = (timeMs / 12) % 6;
            for (var dd = off; dd < len; dd += 6){ var e2 = Math.min(len, dd + 3); beam.lineBetween(Math.round(hx + ux * dd), Math.round(hy + uy * dd), Math.round(hx + ux * e2), Math.round(hy + uy * e2)); }
            beam.fillStyle(0xd8fff8, 0.9); beam.fillCircle(bx, by, 2);
          }
        }
      }
      o.img.setTexture('atlas', frame).setPosition(x, y).setScale(scl * (frame === 'probe_body' || frame === 'probe_quiet' ? 1 : 0.9)).setDepth(2650 + depth - 1000);   // the probe reads over a passing funnel
      // the cyan signal: crisp Graphics arcs (a baked arc frame aliasing at 1.4x read as garbled glyphs); the eye sits 15 px up the mast
      o.g.clear();
      if (frame === 'probe_body'){
        var ex = x, ey = Math.round(y - 15 * scl), k = 0.78;
        var eyeFlash = (p.locked != null || p.state === 'read') && Math.floor(timeMs / 125) % 2 === 0;
        o.g.fillStyle(eyeFlash ? 0xd8fff8 : 0x5fd3d8, 1); o.g.fillRect(ex - 2, ey - 1, 4, 2);
        o.g.lineStyle(Math.max(1, Math.round(scl)), 0x5fd3d8, 0.9);
        var rings = (p.locked == null && p.state === 'armed') ? [6 + 7 * ((timeMs % 400) / 400)] : [7, 12];
        for (var ri = 0; ri < rings.length; ri++){
          var r = rings[ri] * scl, steps = 28;
          for (var q = 0; q < steps; q++){
            var a0 = (-20 + 340 * q / steps) * Math.PI / 180, a1 = (-20 + 340 * (q + 1) / steps) * Math.PI / 180;
            o.g.lineBetween(Math.round(ex + Math.cos(a0) * r), Math.round(ey - Math.sin(a0) * r * k), Math.round(ex + Math.cos(a1) * r), Math.round(ey - Math.sin(a1) * r * k));
          }
        }
      }
      o.shadow.setPosition(x, Math.round(pp.y)).setScale(scl * 0.9).setDepth(depth - 3).setAlpha(0.55).setVisible(p.state !== 'fall');
    }
    for (var id in v.probe){ if (!seen[id]){ var oo = v.probe[id]; oo.img.destroy(); oo.shadow.destroy(); oo.g.destroy(); delete v.probe[id]; } }
  }

  // ---------------- fx (pops, splashes, pulses) ----------------
  Seq.prototype.pop = function (x, y, str, color, scale, dur){
    if (!this.view) return;
    // POLISH (A1): the popup is OUTLINED - four dark copies one pixel out around the lit text, so 'DIRECT +80' reads over a funnel
    // scale 2 / longer life = the director's banners (HAIL WAVE!, THE GAP! GO!) at the play area's bottom edge
    var L = this.L, sc2 = scale || 1, py = clamp(y, 60, L.H - 6 * sc2 - 2), px = clamp(x, 40, L.W - 40);   // never under the HUD band nor off the bottom edge
    var t = new BmText(this, Math.round(px), Math.round(py), str, sc2, color, 5101).setAlign('center').setOutline();
    this.fx.push({ kind: 'pop', t: this.vt, dur: dur || 0.9, obj: t, x: px, y: py });
  };
  function destroyFxObj(f){
    if (f.kind === 'flash'){ if (f.obj) f.obj.setVisible(false); f.obj = null; }   // the lightning glow is the view's own image: hide, never destroy
    if (f.obj){ if (f.obj.destroy) f.obj.destroy(); f.obj = null; }
    if (f.extra){ f.extra.forEach(function (o){ if (o && o.destroy) o.destroy(); }); f.extra = null; }   // POLISH (D8): the vignette's edge bands go with the wash
  }
  Seq.prototype.burst = function (x, y, n, color, spread){
    if (!this.fxOn || !this.view) return;
    var v = this.view;
    for (var i = 0; i < v.spray.length && n > 0; i++){
      var p = v.spray[i]; if (p.visible) continue;
      p.setVisible(true).setPosition(x, y).setTint(color).setAlpha(0.95).setScale(1);
      p.vx = rnd(-spread, spread); p.vy = rnd(-spread * 1.4, -spread * 0.2); p.life = rnd(0.25, 0.45); n--;
    }
  };
  Seq.prototype.splashAt = function (x, y, scl){
    var im = this.add.image(Math.round(x), Math.round(y), 'atlas', 'splash0').setOrigin(0.5, 1).setDepth(3000).setScale(scl);
    this.fx.push({ kind: 'splash', t: this.vt, dur: 0.32, obj: im });
  };
  Seq.prototype.pulseToRadar = function (x, y){
    var h = this.view.hud;
    var im = this.add.image(Math.round(x), Math.round(y), 'atlas', 'pulse_dot').setDepth(5003).setScale(1);
    this.fx.push({ kind: 'pulse', t: this.vt, dur: 0.45, obj: im, x0: x, y0: y, x1: h.radar.x, y1: h.radar.y });
  };
  function syncFx(sc, timeMs){
    var now = sc.vt, fx = sc.fx;
    for (var i = fx.length - 1; i >= 0; i--){
      var f = fx[i], k = clamp((now - f.t) / f.dur, 0, 1);
      if (k >= 1){ destroyFxObj(f); fx.splice(i, 1); continue; }
      if (f.kind === 'pop'){
        var al = k < 0.75 ? 1 : (1 - k) / 0.25, px = Math.round(f.x - f.obj.w / 2), py = Math.round(f.y - 22 * k);
        f.obj.c.setPosition(px, py); f.obj.c.setAlpha(al); f.obj.syncOutline();
      }
      else if (f.kind === 'splash'){ f.obj.setFrame('splash' + Math.min(2, Math.floor(k * 3))); f.obj.setAlpha(1 - k * 0.5); }
      else if (f.kind === 'pulse'){ f.obj.setPosition(Math.round(lerp(f.x0, f.x1, k)), Math.round(lerp(f.y0, f.y1, k) - Math.sin(k * Math.PI) * 20)).setAlpha(1 - k * 0.3).setScale(1 + Math.sin(k * Math.PI) * 1.5); }
      else if (f.kind === 'flash'){ f.obj.setVisible(k < 0.6).setAlpha((1 - k) * 0.9); }
      else if (f.kind === 'bolt'){ f.obj.setAlpha(1 - k); }
      else if (f.kind === 'vig'){ f.obj.alpha = 1 - k; if (f.extra) f.extra[0].setAlpha(1 - k); }
    }
    // vignette of danger
    var g = sc.view.vigG, s = sc.sim; g.clear();
    var prox = 0;
    for (var j = 0; j < s.tornadoes.length; j++){ var tn = s.tornadoes[j]; if (tn.state !== 'active') continue; var zr = tn.x - s.xcam; var dz = Math.abs(s.gap - zr); var du = Math.abs(s.u - tn.u); prox = Math.max(prox, clamp(1 - Math.hypot(dz / 10, du / 0.6), 0, 1)); }
    if (prox > 0.25 && !RM){ g.fillStyle(0xff3020, 0.35 * (prox - 0.25) / 0.75 * (0.7 + 0.3 * Math.sin(timeMs / 60))); g.fillRect(0, 0, sc.L.W, 3); g.fillRect(0, sc.L.H - 3, sc.L.W, 3); g.fillRect(0, 0, 3, sc.L.H); g.fillRect(sc.L.W - 3, 0, 3, sc.L.H); }
    for (var q = fx.length - 1; q >= 0; q--){ if (fx[q].vigAlpha != null){} }
  }

  function drawThreatTick(sc, timeMs){
    var g = sc.view.hud.tick, s = sc.sim, L = sc.L; g.clear();
    var dv = ZC / s.gap, pv = proj(L, s.u, dv), vs = 0.75 * clamp(dv, 0.05, 1.15);
    var vanTop = pv.y - 52 * vs, vanHalf = 24 * vs;
    for (var i = 0; i < s.tornadoes.length; i++){
      var tn = s.tornadoes[i]; if (tn.state !== 'active') continue;
      var zr = tn.x - s.xcam, pc = proj(L, tn.u, zToD(zr));
      var occluded = pc.y > vanTop && pc.y < pv.y + 2 && Math.abs(pc.x - pv.x) < vanHalf;   // the contact hides behind the drawn van
      if (occluded){
        var pulse = Math.floor(timeMs / 160) % 2 === 0;
        var x = Math.round(clamp(pc.x, pv.x - vanHalf + 6, pv.x + vanHalf - 6));
        g.fillStyle(pulse ? 0xefa93c : 0xfff2c8, 1);                       // amber = warnings
        g.fillTriangle(x, Math.round(vanTop - 2), x - 5, Math.round(vanTop - 10), x + 5, Math.round(vanTop - 10));
        g.fillStyle(0x1a1626, 1); g.fillRect(x - 6, Math.round(vanTop - 12), 12, 1);
      }
    }
  }

  function drawDebug(sc){
    var g = sc.view.debugG; if (!sc.debugOn){ g.setVisible(false); if (sc.view.dbg){ sc.view.dbg.destroy(); sc.view.dbg = null; } return; }
    g.setVisible(true); g.clear();
    var L = sc.L, s = sc.sim;
    // projection rows + u lines
    g.lineStyle(1, 0x35e0d0, 0.25);
    for (var d = 0.2; d <= L.dBottom; d += 0.2){ var y = Math.round(L.horizon + d * L.roadH); g.lineBetween(0, y, L.W, y); g.fillStyle(0x9ff0d2, 0.8); g.fillRect(1, y + 1, 14, 1); }
    for (var u = -1; u <= 1; u += 0.5){ var a = proj(L, u, 0.05), b = proj(L, u, L.dBottom); g.lineStyle(1, 0xffd23f, 0.25); g.lineBetween(Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y)); }
    // footprints: van rect, funnel circles, hail circles, token boxes, probe lock radius
    var dv = ZC / s.gap, pv = proj(L, s.u, dv);
    g.lineStyle(1, 0x7cffb0, 1); g.strokeRect(Math.round(pv.x - SC.VAN_HW * L.rhw1 * dv), Math.round(pv.y - 4), Math.round(2 * SC.VAN_HW * L.rhw1 * dv), 6);
    g.lineStyle(1, 0xff4d3a, 1);
    for (var i = 0; i < s.tornadoes.length; i++){ var tn = s.tornadoes[i]; var T = SC.TIERS[tn.tier]; var d2 = zToD(tn.x - s.xcam), p2 = proj(L, tn.u, d2); if (tn.state === 'active') g.strokeCircle(Math.round(p2.x), Math.round(p2.y), Math.round(T.r * L.rhw1 * d2)); else { g.lineStyle(1, 0xffd23f, 0.8); g.strokeCircle(Math.round(p2.x), Math.round(p2.y), Math.round(T.r * L.rhw1 * d2)); g.lineStyle(1, 0xff4d3a, 1); } }
    g.lineStyle(1, 0xbfe8ff, 1);
    for (i = 0; i < s.hails.length; i++){ var h = s.hails[i]; var d3 = zToD(h.x - s.xcam), p3 = proj(L, h.u, d3); g.strokeCircle(Math.round(p3.x), Math.round(p3.y), Math.round((SC.HAIL_R + SC.VAN_HW) * L.rhw1 * d3)); }
    for (i = 0; i < s.probes.length; i++){ var pr = s.probes[i]; var d4 = zToD(pr.x - s.xcam), p4 = proj(L, pr.u, d4); g.lineStyle(1, 0x35e0d0, 0.9); g.strokeCircle(Math.round(p4.x), Math.round(p4.y), Math.round(SC.READ_R / 5 * L.rhw1 * d4)); }
    // state text
    var txt = 'T ' + s.t.toFixed(2) + '  U ' + s.u.toFixed(2) + '  GAP ' + s.gap.toFixed(2) + '  V ' + s.v.toFixed(1) + '  ' + L.key.toUpperCase() + ' x' + L.zoom.toFixed(2);
    if (sc.view.dbg) sc.view.dbg.destroy();
    sc.view.dbg = new BmText(sc, 2, L.H - 9, txt, 1, 0x9ff0d2, 9001).setAlign('left');
  }

  // ---------------- HUD sync ----------------
  function syncHud(sc, timeMs){
    var h = sc.view.hud, s = sc.sim, L = sc.L;
    for (var i = 0; i < 3; i++) h.hearts[i].setTexture('atlas', i < s.lives ? 'heart' : 'heart_off');
    var scoreStr = String(Math.min(99999, s.score)).padStart(5, '0');
    if (scoreStr !== h.score.str) h.score.set(scoreStr);
    var mphStr = (sc.payoff ? 90 : Math.round(s.v * 14)) + ' MPH';   // cruise 56 / throttle 70 / brake 35 / boost 90-112 (arcade miles, as the old build); the payoff: floored
    if (mphStr !== h.mph.str) h.mph.set(mphStr, (s.boostT > 0 || sc.payoff) ? 0xffd23f : 0xbfe8ff);
    var tl = Math.max(0, Math.ceil(SC.CHASE_TIME - s.t)), m = Math.floor(tl / 60), ss = tl % 60;
    var tstr = m + ':' + String(ss).padStart(2, '0');
    if (tstr !== h.timer.str || !!h.timer.payoff !== !!sc.payoff){ h.timer.payoff = !!sc.payoff; h.timer.set(tstr, sc.payoff ? 0xffd23f : tl <= 15 ? 0xff6a5a : 0xbfe8ff); }
    // the chase's progress: a 40 px bar under the timer, filling mint toward the gap (red-white in the last 15 s)
    if (h.prog && !s.demo){
      var g0 = h.prog; g0.clear();
      var bx = Math.round(L.W / 2 - 20), by = 23, pgr = s.progress(), hot = tl <= 15;
      g0.fillStyle(0x0f0d18, 1); g0.fillRect(bx, by, 40, 4);                                  // the track
      g0.fillStyle(0x3a3d6e, 1); g0.fillRect(bx, by, 40, 1); g0.fillRect(bx, by + 3, 40, 1);   // lit rails
      g0.fillStyle(sc.payoff ? 0x9ff0d2 : hot ? ((timeMs / 250 | 0) % 2 ? 0xff6a5a : 0xffd23f) : 0x9ff0d2, 1); g0.fillRect(bx + 1, by + 1, Math.max(1, Math.round(38 * (sc.payoff ? 1 : pgr))), 2);   // the van's progress
      g0.fillStyle(0xf4eedc, 1); g0.fillRect(bx + 38, by + 1, 2, 2);                           // the gap at the end of the road
      g0.lineStyle(1, 0x6e6a9e, 1); g0.strokeRect(bx - 0.5, by - 0.5, 41, 5);
    }
    // radar: top-down, up = ahead, the van at the lower third, 40 m range
    h.sweep.setRotation(timeMs / 1000 * 1.6 % (Math.PI * 2));
    var R = 20, cx = 0, cy = 8;
    var blips = [], n = 0;
    // top-down corridor: 1 u = 11 px across, metres ahead of the van's row = up at 0.55 px/m
    var addBlip = function (u, zrel, color, size, bright){ blips.push({ x: cx + u * 11, y: cy - (zrel - 16) * 0.55, color: color, size: size, bright: bright }); };
    for (var i = 0; i < s.tornadoes.length; i++){ var tn = s.tornadoes[i]; if (tn.x - s.xcam < s.gap - 4) continue; addBlip(tn.u, tn.x - s.xcam, tn.state === 'active' ? 0xff4d3a : 0xffd23f, 1 + tn.tier * 0.4, true); }
    for (i = 0; i < s.hails.length; i++){ var hl = s.hails[i]; addBlip(hl.u, hl.x - s.xcam, 0xbfe8ff, 0.7, false); }
    for (i = 0; i < s.tokens.length; i++){ var tk = s.tokens[i]; addBlip(tk.u, tk.x - s.xcam, tk.kind === 'balloon' ? 0x38b6e0 : 0xffd23f, 0.7, false); }
    for (i = 0; i < s.probes.length; i++){ var pb = s.probes[i]; addBlip(pb.u, pb.x - s.xcam, 0x35e0d0, 0.9, pb.state === 'armed' || pb.state === 'read'); }
    for (i = 0; i < blips.length && i < h.blips.length; i++){
      var b = blips[i], img = h.blips[i];
      var ang = Math.atan2(b.y, b.x), sa = timeMs / 1000 * 1.6 % (Math.PI * 2);
      var lit = b.bright || Math.abs(((ang - sa) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2)) < 0.9;
      var rr = Math.hypot(b.x, b.y); if (rr > R - 3){ b.x *= (R - 3) / rr; b.y *= (R - 3) / rr; }
      img.setVisible(true).setPosition(Math.round(b.x), Math.round(b.y)).setTint(b.color).setScale(b.size * (lit ? 1 : 0.7)).setAlpha(lit ? 1 : 0.55);
    }
    for (i = blips.length; i < h.blips.length; i++) h.blips[i].setVisible(false);
    // the van marker at the centre-bottom
    if (!h.vanMark){ h.vanMark = sc.add.image(0, 0, 'atlas', 'blip').setDepth(5001); h.radar.add(h.vanMark); }
    h.vanMark.setPosition(0, cy).setTint(0xffffff).setScale(1);
    // pad mode: cooldown gauges at the HUD (DROP / BOOST), draining bars at the icon edges
    if (h.gauges){
      var g = h.gauges.g; g.clear();
      var fa = clamp(s.probeCool / 1.1, 0, 1), fb = clamp(s.boostCool / 5.0, 0, 1), bt = clamp(s.boostT / 1.4, 0, 1);
      function bar(x, y, w, fracReady, colr){ g.fillStyle(0x1a1d3a, 1); g.fillRect(x, y, w, 5); g.lineStyle(1, 0x6e6a9e, 1); g.strokeRect(x - 0.5, y - 0.5, w + 1, 6); g.fillStyle(colr, 1); g.fillRect(x + 1, y + 1, Math.max(0, Math.round((w - 2) * fracReady)), 3); }
      bar(m + 20, 62, 44, 1 - fa, fa > 0.02 ? 0xf4eedc : 0x9ff0d2);
      bar(m + 20, 84, 44, 1 - fb, bt > 0 ? 0xffd23f : (fb > 0.02 ? 0xf4eedc : 0x9ff0d2));
      h.gauges.dropIco.setTint(fa > 0.02 ? 0x6e6a9e : 0xffffff); h.gauges.boostIco.setTint(bt > 0 ? 0xffd23f : fb > 0.02 ? 0x6e6a9e : 0xffffff);
    }
    // deck rings (DOM) are refreshed by the deck controller each frame
    if (sc.deckCtl) sc.deckCtl.sync(s);
  }

  // ---------------- events -> fx + sound ----------------
  Seq.prototype.consumeEvents = function (sinceT){
    var s = this.sim, ev = s.events, i = this.evIdx;
    if (sinceT != null){ i = 0; while (i < ev.length && ev[i].t < sinceT) i++; }
    for (; i < ev.length; i++){
      var e = ev[i], L = this.L, v = this.view;
      switch (e.type){
        case 'token': break;
        case 'disturbance': AU.play('warn', 0.5); break;
        case 'touchdown': { var d = zToD(e.z), p = proj(L, this.findTornadoU(e.id) || 0, d); AU.play('touchdown', 0.7); this.burst(p.x, p.y, 6, 0xc6ae8a, 40); break; }
        case 'active': break;
        case 'hail-ring': break;
        case 'pickup': { var pk = this.lastPos('token', e.id) || { x: L.W / 2, y: L.horizon + L.roadH * 0.8 }, pv0 = this.vanPos();
          // the pop rises clear of the van's roof gear and the dish glow: higher, and to the side away from the van's centre
          var away = pk.x >= pv0.x ? 1 : -1, far = Math.abs(pk.x - pv0.x) < 30;
          AU.play(e.kind === 'balloon' ? 'balloon' : 'pickup', 0.7);
          this.pop(pk.x + (far ? away * 30 : 0), pk.y - 40, '+' + e.pts, e.kind === 'balloon' ? 0x7ee7ff : 0xffd23f);
          this.burst(pk.x, pk.y - 10, 6, e.kind === 'balloon' ? 0x7ee7ff : 0xffd23f, 50); break; }
        case 'lightning': this.lightning(); break;
        // the director's banners sit at the play area's bottom edge (the near road), never over the horizon where the threats are read
        case 'wave': { AU.play('warn', 0.7); this.pop(L.W / 2, L.H - 8, 'HAIL WAVE!', 0xbfe8ff, 2, 1.4); break; }
        case 'pair': { AU.play('warn', 0.6); break; }
        case 'clearing': { AU.play('probeArm', 0.5); this.pop(L.W / 2, L.H - 8, 'THE GAP! GO!', 0x9ff0d2, 2, 1.6); break; }   // the last 4 s: nothing new spawns
        case 'HIT': { AU.play(e.by === 'hail' ? 'hailHit' : 'hit', 0.85); var pv = this.vanPos(); this.pop(pv.x, pv.y - 70, 'OUCH!', 0xff6b5e, 1, 0.75); this.burst(pv.x, pv.y - 30, 10, 0xffd23f, 80); if (!RM) this.cameras.main.shake(200, 0.006); this.hitstop = 0.06; this.hitT = 0.7; this.vanFlashT = 0.1;
          // POLISH (D8): the damage flash is a red EDGE vignette (four bands, brightest at the frame edge) over a light warm
          // wash - a uniform tint alone read as sky colour, not as a hit
          var vg = this.add.rectangle(0, 0, L.W, L.H, 0xff3020, 0.18).setOrigin(0, 0).setDepth(4500);
          var edge = this.add.graphics().setDepth(4501);
          for (var vb = 0; vb < 4; vb++){ var va = 0.6 - vb * 0.14, vw = Math.max(3, Math.round((14 - vb * 3) * L.W / 192)); edge.fillStyle(0xff3020, va); edge.fillRect(0, 0, L.W, vw); edge.fillRect(0, L.H - vw, L.W, vw); edge.fillRect(0, 0, vw, L.H); edge.fillRect(L.W - vw, 0, vw, L.H); }
          this.fx.push({ kind: 'vig', t: this.vt, dur: 0.35, obj: vg, extra: [edge] }); break; }
        case 'hail-land': { var d = zToD(e.z), p = proj(L, e.u, d); this.splashAt(p.x, p.y, clamp(d, 0.3, 1.15)); this.burst(p.x, p.y, 5, 0xeaf4ff, 60); AU.play('probeLand', 0.25, 1.6); break; }
        case 'drop': AU.play('drop', 0.8); break;
        case 'probe-land': { var d = zToD(e.z), p = proj(L, e.u, d); AU.play('probeLand', 0.8); this.splashAt(p.x, p.y, clamp(d, 0.3, 1.15)); this.burst(p.x, p.y, 5, 0xc6ae8a, 40); break; }
        case 'probe-armed': AU.play('probeArm', 0.7); break;
        case 'lock': { this.lockAt = s.t; AU.play('lock', 0.8); break; }       // the lock pulse; the chirp lands on confirm (0.12 s later in the script)
        case 'confirm': { var pp = this.probePos(e.id) || { x: L.W / 2, y: L.H - 20 }; AU.play('confirm', 0.9); this.pulseToRadar(pp.x, pp.y - 10); this.pop(Math.min(L.W - 36, pp.x + 46), pp.y - 46, (e.read === 'direct' || e.dmin <= 3.5 ? 'DIRECT +' : 'DATA +') + e.pts, 0x9ffff2); this.burst(pp.x, pp.y - 10, 10, 0x35e0d0, 60); if (s.score > this.hi && this.state !== 'seq'){ this.hi = s.score; this.saveHi(); } break; }   // the self-test never writes the save
        case 'probe-quiet': AU.play('quiet', 0.6); break;
        case 'boost': { AU.play('boost', 0.9); var pv = this.vanPos(); this.burst(pv.x, pv.y - 4, 8, 0xffd23f, 70); break; }
        case 'probe-denied': case 'boost-denied': AU.play('denied', 0.5); break;
        // the run ends when it ends: the sim stops, the view plays the payoff (1.6 s of escape) or the roll-out (1.0 s), then the results
        case 'win': { this.overAt = this.vt; this.overWon = true; this.startPayoff();
          var pvw = this.vanPos(); AU.play('win', 0.9); this.pop(pvw.x, pvw.y - 78, 'SAFE! +100', 0x9ff0d2); this.burst(pvw.x, pvw.y - 30, 14, 0x9ff0d2, 90); this.burst(pvw.x, pvw.y - 30, 8, 0xffd23f, 70);
          if (!RM) this.cameras.main.flash(150, 255, 250, 236); break; }
        case 'lose': AU.play('lose', 0.9); if (!RM) this.cameras.main.shake(300, 0.008); this.overAt = this.vt; this.overWon = false; break;
      }
    }
    this.evIdx = i;
  };
  Seq.prototype.findTornadoU = function (id){ var s = this.sim; for (var i = 0; i < s.tornadoes.length; i++) if (s.tornadoes[i].id === id) return s.tornadoes[i].u; return null; };
  Seq.prototype.vanPos = function (){ var s = this.sim, L = this.L; return proj(L, s.u, ZC / s.gap); };
  Seq.prototype.probePos = function (id){ var s = this.sim, L = this.L; for (var i = 0; i < s.probes.length; i++) if (s.probes[i].id === id) return proj(L, s.probes[i].u, zToD(s.probes[i].x - s.xcam)); return null; };
  Seq.prototype.lastPos = function (kind, id){ var o = this.view && this.view.tok[id]; return o ? { x: o.img.x, y: o.img.y + 14 } : null; };
  Seq.prototype.lightning = function (){
    var L = this.L, v = this.view, r = this.fxRng;
    var x = Math.round(L.W * (0.15 + r() * 0.7)), top = Math.round(L.horizon - 34), bot = L.horizon;
    var g = this.add.graphics().setDepth(3450);
    g.lineStyle(2, 0xeaf2ff, 0.95); g.beginPath(); g.moveTo(x, top);
    var bx = x; for (var sN = 0; sN < 6; sN++){ bx += Math.round((r() - 0.5) * 18); g.lineTo(bx, Math.round(top + (bot - top) * (sN + 1) / 6)); }
    g.strokePath();
    this.fx.push({ kind: 'bolt', t: this.vt, dur: 0.14, obj: g });
    if (!RM){ this.view.flash.setPosition(x, Math.round(L.horizon - 22)).setDisplaySize(120, 70).setVisible(true); this.fx.push({ kind: 'flash', t: this.vt, dur: 0.3, obj: this.view.flash }); this.view.cloudBase.setTint(0xb9c3ff); var self = this; this.time.delayedCall(160, function (){ if (self.view) self.view.cloudBase.clearTint(); }); this.cameras.main.shake(120, 0.003); }
    var self2 = this; this.time.delayedCall(320, function (){ AU.play('thunder', 0.7); });
  };
  Seq.prototype.saveHi = function (){ try { localStorage.setItem(SAVE_KEY, String(this.hi)); } catch (e){} };
  Seq.prototype.startPayoff = function (){
    // THE PAYOFF: the van reaches the gap - the lane blooms, the sky lightens, the rain stops, the road rushes, a warm flash
    this.payoff = { t0: this.vt, dur: 1.6 };
    startPayoffFx(this);
  };
  function startPayoffFx(sc){
    if (!sc.payoff || !sc.view) return;
    if (sc.view.skyLit) sc.view.skyLit.setVisible(true);
    sc.scrollX = 0;
  }
  Seq.prototype.showResults = function (won){
    if (this.overShown) return; this.overShown = true;
    document.body.classList.add('over');
    this.clearFx();                                                     // the banners / pops of the last second do not linger under the dim
    var newBest = this.state !== 'seq' && this.sim.score > (this.runHi0 || 0) && this.sim.score > 0;
    if (this.state !== 'seq' && this.sim.score > this.hi){ this.hi = this.sim.score; this.saveHi(); }
    AU.stopEngine();
    var L = this.L, s = this.sim, seq = this.state === 'seq', pad = padMode(), portrait = !L.landscape;
    var pw = portrait ? 164 : 236, ph = portrait ? 110 : 90, px0 = Math.round(L.W / 2 - pw / 2), py0 = Math.round(L.H / 2 - ph / 2);
    var objs = [], self = this;
    // the dim sits ABOVE the whole scene and HUD (depth 5500) and under the panel (6001/6002): the panel is the one lit thing
    var dim = this.add.rectangle(0, 0, L.W, L.H, 0x0b0a16, 0.55).setOrigin(0.5).setPosition(L.W / 2, L.H / 2).setDepth(5500);
    // the panel: an indigo instrument plate (the end panel's geometry) with a bezel - cream outer line, a darker inner line, corner ticks
    var panel = this.add.graphics().setDepth(6001);
    panel.fillStyle(0x1a1d3a, 0.97); panel.fillRect(px0, py0, pw, ph);
    panel.lineStyle(1, 0x6e6a9e, 1); panel.strokeRect(px0 + 0.5, py0 + 0.5, pw - 1, ph - 1);
    panel.lineStyle(1, 0x3a3d6e, 1); panel.strokeRect(px0 + 2.5, py0 + 2.5, pw - 5, ph - 5);
    panel.lineStyle(1, 0x8c86c4, 1);                                 // the bezel's corner ticks (the border's own colour: a frame, never selection handles)
    [[px0, py0, 1, 1], [px0 + pw - 1, py0, -1, 1], [px0, py0 + ph - 1, 1, -1], [px0 + pw - 1, py0 + ph - 1, -1, -1]].forEach(function (c){ panel.lineBetween(c[0], c[1], c[0] + c[2] * 5, c[1]); panel.lineBetween(c[0], c[1], c[0], c[1] + c[3] * 5); });
    objs.push(dim, panel);
    function row(str, scale, color, x, y, align){ var t = new BmText(self, x, y, str, scale, color, 6002).setAlign(align || 'left'); objs.push(t); return t; }
    var cx = L.W / 2, y = py0 + 8, pad2 = 10;
    var title = seq ? (won ? 'SEQ 01 - STORM CHASED!' : 'SEQ 01 - BLOWN AWAY!') : (won ? 'STORM CHASED!' : 'BLOWN AWAY!');
    row(title, 2, won ? 0x9ff0d2 : 0xff6b5e, cx, y, 'center');
    y += 15;
    var sub = seq ? 'THE FIXED SCRIPT - LIVE INPUT TAKES OVER' : (won ? 'THE SKY CLEARS - YOU MADE IT' : 'THE TWISTER GOT THE VAN');
    row(sub, 1, 0xb8b2e0, cx, y, 'center');
    var scoreStr = String(Math.min(99999, s.score)).padStart(5, '0'), bestStr = String(Math.min(99999, this.hi)).padStart(5, '0');
    var tl = Math.max(0, Math.min(75, Math.ceil(s.t))), tstr = Math.floor(tl / 60) + ':' + String(tl % 60).padStart(2, '0');
    var R = { title: title, sub: sub, score: scoreStr, best: bestStr, locked: String(s.probesLocked), time: tstr, won: won, newBest: newBest };
    if (portrait){
      var lx = px0 + pad2, rx = px0 + pw - pad2;
      y += 12; row('DATA', 1, 0xffb14e, lx, y + 5); row(scoreStr, 2, 0xffd23f, rx, y, 'right');
      y += 16; row(newBest ? 'NEW BEST!' : 'BEST', 1, newBest ? 0x9ff0d2 : 0xb8b2e0, lx, y); row(bestStr, 1, 0xf4f6f8, rx, y, 'right');
      y += 10; row('PROBES LOCKED', 1, 0xb8b2e0, lx, y); row(String(s.probesLocked), 1, 0x35e0d0, rx, y, 'right');
      y += 10; row('SURVIVED', 1, 0xb8b2e0, lx, y); row(tstr, 1, 0xbfe8ff, rx, y, 'right');
      y = py0 + ph - 24;
    } else {
      var lx2 = px0 + pad2, rx2 = px0 + 110, lx3 = px0 + 126, rx3 = lx3 + 70;
      y += 12; row('DATA', 1, 0xffb14e, lx2, y + 5); row(scoreStr, 2, 0xffd23f, rx2, y, 'right');
      row('PROBES LOCKED', 1, 0xb8b2e0, lx3, y + 5); row(String(s.probesLocked), 1, 0x35e0d0, rx3, y + 5, 'left');
      y += 18; row(newBest ? 'NEW BEST!' : 'BEST', 1, newBest ? 0x9ff0d2 : 0xb8b2e0, lx2, y); row(bestStr, 1, 0xf4f6f8, rx2, y, 'right');
      row('SURVIVED', 1, 0xb8b2e0, lx3, y); row(tstr, 1, 0xbfe8ff, rx3, y, 'left');
      y = py0 + ph - 24;
    }
    var prompt = seq ? (pad ? 'PRESS A TO REPLAY' : 'TAP OR ENTER TO REPLAY') : (pad ? 'PRESS A TO PLAY AGAIN' : 'TAP OR ENTER TO PLAY AGAIN');
    var pt = row(prompt, 1, 0xf4f6f8, cx, y, 'center');
    R.prompt = prompt;
    // the TITLE chip: a tappable route back to the title (keyboard T / ESC, pad B)
    var cy = y + 10, cw = 5 * 5 + 8, chg = this.add.graphics().setDepth(6001);
    var chx = px0 + pad2;
    chg.fillStyle(0x262a4e, 1); chg.fillRect(chx, cy - 2, cw, 10); chg.lineStyle(1, 0x8c86c4, 1); chg.strokeRect(chx + 0.5, cy - 1.5, cw - 1, 9);
    objs.push(chg);
    row('TITLE', 1, 0xf4eedc, chx + 4, cy);
    this.titleChip = { x: chx - 2, y: cy - 4, w: cw + 4, h: 14 };
    row(seq ? 'FIXED SEED ' + SC.SEED : 'SEED ' + this.seed, 1, 0x5a5e9a, px0 + pw - pad2, cy, 'right');
    this.view.hud.over = objs;
    this.results = R;
    this.resultPrompt = pt;
    this.overDim = dim;
  };
  Seq.prototype.clearOver = function (){
    // POLISH (D1): one place that tears the end panel down (texts, dim, background) - used by replay() and seek()
    if (this.view && this.view.hud.over){ this.view.hud.over.forEach(function (o){ o.destroy(); }); this.view.hud.over = null; }
    this.overDim = null;
  };
  Seq.prototype.clearFx = function (){
    this.fx.forEach(destroyFxObj); this.fx = [];
  };

  // ---------------- input ----------------
  Seq.prototype.applyInput = function (){
    var x = 0, y = 0, k = this.keys, d = this.deckHeld || { x: 0, y: 0 };
    if (k.left) x -= 1; if (k.right) x += 1; if (k.up) y -= 1; if (k.down) y += 1;
    if (Math.abs(d.x) > Math.abs(x)) x = d.x; if (Math.abs(d.y) > Math.abs(y)) y = d.y;
    if (root.PAD){ var a = root.PAD.axis(); if (Math.abs(a.x) > Math.abs(x)) x = a.x; if (Math.abs(a.y) > Math.abs(y)) y = a.y; }
    if (x !== 0 || y !== 0) this.goLive();    // any live steering (stick, D-pad, keys, deck) takes over from the replay
    if (this.sim.script) return;              // replay: the sim reads the script itself
    this.sim.ix = x; this.sim.iy = y;
  };
  Seq.prototype.goLive = function (){
    if (!this.live){ this.live = true; this.sim.script = null; }
  };
  // ---- the shell's transitions ----
  Seq.prototype.resetRunState = function (sim, state){
    this.live = false; this.overShown = false; this.overAt = -1; this.overWon = false; this.payoff = null; this.scrollX = 0;
    this.clearOver(); this.clearFx(); hideTitle(this);
    this.sim = sim; this.state = state; this.evIdx = 0; this.acc = 0; this.hitstop = 0; this.hitT = 0; this.vanFlashT = 0; this.steerState = 0; this.lockAt = -1;
    this.paused = false; document.body.classList.remove('paused'); document.body.classList.remove('over');
    document.body.classList.toggle('title', state === 'title');
    this.titleChip = null; this.results = null; this.resultPrompt = null;
    this.runHi0 = this.hi;                                              // the best before this run: NEW BEST! is judged against it
  };
  Seq.prototype.startRun = function (force){
    if (!force && this.state === 'play' && !this.sim.over) return;
    this.resetRunState(new SC.Sim(this.seed, null), 'play');
    this.live = true;
    setHudVisible(this, true);
    AU.startEngine(); AU.setEngine(this.sim.v, false, true); AU.play('resume', 0.5);
    if (!RM) this.cameras.main.flash(140, 244, 238, 220);                 // a warm blink: the chase begins
  };
  Seq.prototype.startSeq = function (){
    this.resetRunState(new SC.Sim(SC.SEED, SC.SCRIPT), 'seq');
    setHudVisible(this, true);
    AU.startEngine(); AU.play('resume', 0.4);
  };
  Seq.prototype.toTitle = function (){
    this.resetRunState(new SC.Sim(this.seed, null, { demo: true }), 'title');
    setHudVisible(this, false); showTitle(this);
    this.hi = 0; try { this.hi = parseInt(localStorage.getItem(SAVE_KEY) || '0', 10) || 0; } catch (e){}   // a save written elsewhere (the hub) shows at once
    AU.stopEngine();
    if (!RM) this.cameras.main.flash(160, 10, 8, 20);
  };
  Seq.prototype.press = function (btn){
    if (this.state === 'title'){ this.startRun(); return; }
    if (this.paused){ this.setPaused(false); return; }
    if (this.sim.over){ if (!this.overShown) return; if (btn === 'B') this.toTitle(); else if (this.state === 'seq') this.startSeq(); else this.startRun(); return; }
    this.goLive(); this.sim.press(btn);
  };
  Seq.prototype.togglePause = function (){
    if (this.state === 'title'){ this.startRun(); return; }
    if (this.sim.over){ if (this.overShown){ if (this.state === 'seq') this.startSeq(); else this.startRun(); } return; }
    this.setPaused(!this.paused);
  };
  Seq.prototype.replay = function (force){ if (this.state === 'seq') this.startSeq(); else this.startRun(true); };   // R / the harness: a restart from anywhere
  Seq.prototype.seek = function (t){
    // test harness: rebuild the sim with the script and step to t; replay the last 1.2 s of events so pops show
    var s = new SC.Sim(SC.SEED, SC.SCRIPT);
    var guard = 0; while (s.t < t && !s.over && guard++ < 20000) s.step(STEP);
    this.sim = s; this.live = false; this.overShown = false; this.paused = false; this.hitstop = 0; this.acc = 0; this.hitT = 0; this.vanFlashT = 0; this.vt = t;
    this.clearOver();
    this.clearFx();
    this.state = 'seq'; this.overAt = -1; this.payoff = null; this.scrollX = 0;
    document.body.classList.toggle('title', false); hideTitle(this); setHudVisible(this, true);
    // position every actor view first so event fx can find them, then replay events
    syncView(this, Math.round(t * 1000), true);
    this.consumeEvents(Math.max(0, t - 1.2));
    if (s.over){ this.overAt = 0; this.overWon = false; this.showResults(false); }
    document.body.classList.remove('paused');
  };
  // test harness: a LIVE run of the full game stepped to t with a deterministic bot (SCSim.BOTS) and frozen for a frame
  Seq.prototype.seekRun = function (t, botName, seed){
    var s = new SC.Sim(seed == null ? this.seed : seed, null), bot = SC.BOTS[botName || 'skilled'] || SC.BOTS.none, mem = {}, guard = 0;
    while (s.t < t && !s.over && guard++ < 20000){ var o = bot(s, mem); s.ix = o.x; s.iy = o.y; if (o.a) s.press('A'); if (o.b) s.press('B'); s.step(STEP); }
    this.resetRunState(s, 'play'); this.live = true; this.acc = 0; this.hitstop = 0; this.hitT = 0; this.vanFlashT = 0; this.vt = t;
    setHudVisible(this, true);
    syncView(this, Math.round(t * 1000), true);
    this.consumeEvents(Math.max(0, t - 1.2));
    if (s.over){ this.overAt = 0; this.overWon = s.over === 'WIN'; this.showResults(this.overWon); }
    document.body.classList.remove('paused');
  };
  Seq.prototype.setPaused = function (on){
    if (on === this.paused || this.sim.over || this.state === 'title') return;
    this.paused = on;
    document.body.classList.toggle('paused', on);
    var el = document.getElementById('pauseOverlay');
    if (el) el.style.display = on ? 'flex' : 'none';
    // POLISH (D7): the hint names the input that is actually there - START on a pad, tap or Enter otherwise
    var hint = document.getElementById('pauseHint'); if (hint) hint.textContent = pauseHintText();
    AU.setEngine(this.sim.v, this.sim.boostT > 0, !on); AU.play(on ? 'pause' : 'resume', 0.5);
    if (!on) this.clearHeld();
  };
  Seq.prototype.toggleDebug = function (on){ this.debugOn = on == null ? !this.debugOn : !!on; if (this.view) this.view.debugG.setVisible(this.debugOn); var b = document.getElementById('tbDebug'); if (b) b.classList.toggle('on', this.debugOn); };
  Seq.prototype.toggleFx = function (on){ this.fxOn = on == null ? !this.fxOn : !!on; var b = document.getElementById('tbFx'); if (b) b.classList.toggle('on', this.fxOn); };

  function bindInput(sc){
    var kb = sc.input.keyboard;
    if (kb){
      kb.on('keydown-LEFT', function (){ sc.goLive(); sc.keys.left = true; }); kb.on('keyup-LEFT', function (){ sc.keys.left = false; });
      kb.on('keydown-RIGHT', function (){ sc.goLive(); sc.keys.right = true; }); kb.on('keyup-RIGHT', function (){ sc.keys.right = false; });
      kb.on('keydown-UP', function (){ sc.goLive(); sc.keys.up = true; }); kb.on('keyup-UP', function (){ sc.keys.up = false; });
      kb.on('keydown-DOWN', function (){ sc.goLive(); sc.keys.down = true; }); kb.on('keyup-DOWN', function (){ sc.keys.down = false; });
      kb.on('keydown-A', function (){ sc.goLive(); sc.keys.left = true; }); kb.on('keyup-A', function (){ sc.keys.left = false; });
      kb.on('keydown-D', function (){ sc.goLive(); sc.keys.right = true; }); kb.on('keyup-D', function (){ sc.keys.right = false; });
      kb.on('keydown-G', function (){ sc.toggleDebug(); }); kb.on('keydown-F2', function (){ sc.toggleDebug(); });
      kb.on('keydown-W', function (){ sc.goLive(); sc.keys.up = true; }); kb.on('keyup-W', function (){ sc.keys.up = false; });
      kb.on('keydown-S', function (){ sc.goLive(); sc.keys.down = true; }); kb.on('keyup-S', function (){ sc.keys.down = false; });
      kb.on('keydown-Z', function (){ sc.press('A'); }); kb.on('keydown-SPACE', function (){ sc.press('A'); });
      // POLISH (D7): Enter PAUSES and RESUMES a live run (the spec), and restarts only from the end panel
      kb.on('keydown-ENTER', function (){ sc.togglePause(); });
      kb.on('keydown-X', function (){ sc.press('B'); }); kb.on('keydown-SHIFT', function (){ sc.press('B'); });
      // P pauses; ESC pauses in play and returns to the title from the results
      kb.on('keydown-P', function (){ if (sc.state !== 'title' && !sc.sim.over) sc.setPaused(!sc.paused); });
      kb.on('keydown-ESC', function (){ if (sc.sim.over && sc.overShown){ sc.toTitle(); return; } if (sc.state !== 'title') sc.setPaused(!sc.paused); });
      kb.on('keydown-R', function (){ if (sc.state !== 'title') sc.replay(); });
      kb.on('keydown-T', function (){ if (sc.state !== 'title') sc.toTitle(); });
      kb.on('keydown-ONE', function (){ sc.startSeq(); });              // the sequence-01 self-test
      kb.on('keydown-M', function (){ sc.toggleMute(); });
    }
    if (root.PAD){
      root.PAD.on('A', function (){ sc.press('A'); });
      root.PAD.on('B', function (){ sc.press('B'); });
      root.PAD.on('START', function (){ sc.togglePause(); });           // title: begins; results: again; play: pause
      root.PAD.on('connect', function (){ sc.relayout(); });
      root.PAD.on('disconnect', function (){ sc.clearHeld(); sc.relayout(); });
    }
    root.addEventListener('resize', function (){ sc.relayout(); });
    document.addEventListener('fullscreenchange', function (){ setTimeout(function (){ sc.relayout(); }, 120); });
  }
  Seq.prototype.toggleMute = function (){ AU.setMuted(!AU.isMuted()); var b = document.getElementById('tbMute'); if (b) b.classList.toggle('on', AU.isMuted()); };

  Seq.prototype.update = function (time, delta){
    var dt = Math.min(delta, 100) / 1000;
    var stepped = false;
    if (!this.paused) this.vt += dt;                                   // the fx clock (pops, flashes) runs on while paused = false, ended or not
    // POLISH (D2): the run ENDS when it ends - the sim stops stepping behind the end panel (the timer used to drain to 0:00)
    if (!this.paused && !this.frozen && !this.sim.over){
      if (this.hitstop > 0) this.hitstop -= dt;
      else {
        this.acc += dt; var n = 0;
        while (this.acc >= STEP && n < 6 && !this.sim.over){ this.applyInput(); this.sim.step(STEP); this.acc -= STEP; n++; stepped = true; }
        if (stepped) this.consumeEvents();
      }
    }
    // the end: the payoff (WIN) or the roll-out (LOSE) plays out, then the results panel
    if (this.sim.over && this.overAt >= 0){
      var k = (this.vt - this.overAt) / (this.overWon ? 1.6 : 1.0);
      if (!this.frozen && !this.paused){
        if (this.overWon){ this.scrollX += 14 * dt * Math.min(1, k * 1.5); }                 // the escape: the road rushes into the light
        else { this.scrollX += Math.max(0, this.sim.v * (1 - k)) * dt; }                       // blown away: the van rolls to a stop
      }
      if (!this.overShown && k >= 1) this.showResults(this.overWon);
    }
    if (this.view){
      syncView(this, time);
      syncHud(this, time);
      AU.setEngine(this.sim.v, this.sim.boostT > 0, !this.paused && !this.frozen && !this.sim.over);
      if (this.resultPrompt) this.resultPrompt.c.setAlpha(Math.floor(time / 450) % 2 ? 0.45 : 1);
      if (this.titlePrompt) this.titlePrompt.c.setAlpha(Math.floor(time / 520) % 2 ? 0.4 : 1);
    }
    setStatusText(this);
  };
  function setStatusText(sc){
    var st = document.getElementById('status'); if (!st) return;
    var s = sc.sim;
    st.textContent = sc.state === 'title' ? 'TITLE - BEST ' + String(sc.hi).padStart(5, '0') : sc.state === 'seq' ? ((sc.live ? 'SEQ 01 LIVE ' : 'SEQ 01 REPLAY ') + s.t.toFixed(1) + 'S') : ((sc.paused ? 'PAUSED ' : 'LIVE ') + s.t.toFixed(1) + 'S');
  }

  // ---------------------------------------------------------------- THE TITLE (the attract drive)
  // The world is the play view (the van arrives on the wet road under the supercell, two distant funnels, lightning, rain);
  // the HUD is hidden; the logo sits in the sky in the HUD's bitmap type; the prompt on the road between the horizon and the
  // van; the instructions under the van (portrait) or top-right in the sky (wide, where the deck owns the bottom corners).
  function showTitle(sc){
    var L = sc.L, portrait = !L.landscape, pad = padMode(), objs = sc.titleObjs = [], info = {};
    function txt(str, scale, color, x, y, align, outline){ var t = new BmText(sc, x, y, str, scale, color, 5200).setAlign(align || 'center'); if (outline) t.setOutline(); objs.push(t); return t; }
    function plate(x, y, w, h){ var g = sc.add.graphics().setDepth(5199); g.fillStyle(0x1a1d3a, 0.9); g.fillRect(Math.round(x - w / 2), Math.round(y), w, h); g.lineStyle(1, 0x3a3d6e, 1); g.strokeRect(Math.round(x - w / 2) + 0.5, Math.round(y) + 0.5, w - 1, h - 1); objs.push(g); return g; }
    var cx = L.W / 2, hasSave = sc.hi > 0;
    var promptStr = pad ? (hasSave ? 'PRESS A TO CONTINUE' : 'PRESS A TO START') : (hasSave ? 'TAP TO CONTINUE' : 'TAP TO START');
    var logoScale = portrait ? 4 : (L.key === 'w' ? 4 : 3), lh = 6 * logoScale + 2;
    if (portrait){
      var top = Math.max(6, Math.min(14, L.horizon - 2 * lh - 30));
      info.storm = txt('STORM', logoScale, 0xf4eedc, cx, top, 'center', true);
      info.chaser = txt('CHASER', logoScale, 0xffd23f, cx, top + lh, 'center', true);
      info.sub = txt('TAP ARCADE WEATHER UNIT', 1, 0xb8b2e0, cx, top + 2 * lh + 2, 'center', true);
      var py = L.horizon + 24, pw2 = promptStr.length * 5 * 2 + 10;
      plate(cx, py - 3, pw2, hasSave ? 28 : 13);
      info.prompt = sc.titlePrompt = txt(promptStr, 2, 0xf4f6f8, cx, py, 'center');
      if (hasSave) info.best = txt('BEST ' + String(sc.hi).padStart(5, '0'), 1, 0x9ff0d2, cx, py + 14, 'center');
      var by = L.H - 46;                                             // above the gear chip's zone (bottom-left, 15 art px tall)
      info.instr1 = txt('DODGE THE TWISTERS - READ THE RADAR', 1, 0xf4eedc, cx, by, 'center', true);
      info.instr2 = txt(pad ? 'STICK DRIVE - A DROP - B BOOST - START PAUSE' : 'DRAG TO STEER - DROP A PROBE - BOOST', 1, 0xf4eedc, cx, by + 9, 'center', true);
      info.credit = txt('A JIM CANTORE DESIGN - WOZNIAK REBUILD', 1, 0x8c86c4, cx, by + 20, 'center', true);
    } else {
      var top2 = Math.max(6, Math.min(8, L.horizon - 2 * lh - 24)), lx = 8;
      info.storm = txt('STORM', logoScale, 0xf4eedc, lx, top2, 'left', true);
      info.chaser = txt('CHASER', logoScale, 0xffd23f, lx, top2 + lh, 'left', true);
      info.sub = txt('TAP ARCADE WEATHER UNIT', 1, 0xb8b2e0, lx, top2 + 2 * lh + 2, 'left', true);
      var rx = L.W - 8;
      info.instr1 = txt('DODGE THE TWISTERS - READ THE RADAR', 1, 0xf4eedc, rx, top2, 'right', true);
      info.instr2 = txt(pad ? 'STICK DRIVE - A DROP - B BOOST - START PAUSE' : 'DRAG TO STEER - DROP A PROBE - BOOST', 1, 0xf4eedc, rx, top2 + 9, 'right', true);
      info.credit = txt('A JIM CANTORE DESIGN - WOZNIAK REBUILD', 1, 0x8c86c4, rx, top2 + 20, 'right', true);
      // wide: the plate sits on the near road BELOW the van (the play band is short; the van must stay whole)
      var py2 = Math.min(L.H - (hasSave ? 32 : 17), L.horizon + L.roadH + 5), pw3 = promptStr.length * 5 * 2 + 10;
      plate(cx, py2 - 3, pw3, hasSave ? 28 : 13);
      info.prompt = sc.titlePrompt = txt(promptStr, 2, 0xf4f6f8, cx, py2, 'center');
      if (hasSave) info.best = txt('BEST ' + String(sc.hi).padStart(5, '0'), 1, 0x9ff0d2, cx, py2 + 14, 'center');
    }
    info.promptStr = promptStr; info.hasSave = hasSave; info.pad = pad;
    sc.titleInfo = info;
  }
  function hideTitle(sc){
    if (sc.titleObjs){ sc.titleObjs.forEach(function (o){ if (o && o.destroy) o.destroy(); }); }
    sc.titleObjs = null; sc.titlePrompt = null; sc.titleInfo = null;
  }

  // ---------------------------------------------------------------- DOM: toolbar, deck, pause overlay
  function rng(a){ return function (){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var ATLAS = null, ATLAS_IMG = new Image();
  function refreshDeckIcons(){
    if (!ATLAS || !root.game) return;
    var tm = root.game.textures;
    function setIcon(id, frame, scale){
      var el = document.getElementById(id); if (!el) return;
      var f = tm.get('atlas').get(frame); if (!f) return;
      if (!ATLAS_IMG.src){ ATLAS_IMG.src = 'assets/atlas.png'; }
      if (!ATLAS_IMG.complete){ ATLAS_IMG.onload = function (){ refreshDeckIcons(); }; return; }
      var cv = document.createElement('canvas'); cv.width = f.width; cv.height = f.height;
      var cx = cv.getContext('2d'); cx.imageSmoothingEnabled = false;
      cx.drawImage(ATLAS_IMG, f.cutX, f.cutY, f.width, f.height, 0, 0, f.width, f.height);
      el.src = cv.toDataURL('image/png');
      el.style.width = f.width * scale + 'px'; el.style.height = f.height * scale + 'px';
    }
    var k3 = document.body.classList.contains('deck-compact') ? 2 : 3;
    setIcon('btnAIcon', 'f_A', k3); setIcon('btnBIcon', 'f_B', k3);
  }
  function buildDom(sc){
    var b = document.body;
    b.classList.add('sc');
    if (!document.getElementById('toolbar')){
      // POLISH (D7): the dev chrome (REPLAY / DEBUG / FX / MUTE / FULLSCREEN + the LIVE/REPLAY readout) lives behind a small
      // settings chip at the bottom-left of the play area; the same ids stay, so the test hooks and shortcuts are unchanged
      var tb = document.createElement('div'); tb.id = 'toolbar';
      tb.innerHTML = '<div id="settingsPanel">' +
        '<button id="tbTitle" title="Back to the title (T)">TITLE</button>' +
        '<button id="tbReplay" title="Sequence 01 self-test: the fixed script (1)">REPLAY SEQUENCE</button>' +
        '<button id="tbDebug" title="Debug overlay: projection rows, hit footprints (G / F2)">DEBUG</button>' +
        '<button id="tbFx" class="on" title="Toggle effects: rain, spray, reflections">FX</button>' +
        '<button id="tbMute" title="Mute (M)">MUTE</button>' +
        '<button id="tbFull" title="Fullscreen">FULLSCREEN</button>' +
        '<span id="status">SEQ 01 REPLAY</span></div>' +
        '<button id="tbGear" title="Settings" aria-label="Settings"><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">' +
        '<path fill="currentColor" d="M8 5.1A2.9 2.9 0 1 0 8 10.9 2.9 2.9 0 0 0 8 5.1zm0 4.6A1.7 1.7 0 1 1 8 6.3a1.7 1.7 0 0 1 0 3.4zm6.6-1.7l-1.4-.4a5 5 0 0 0-.4-1l.7-1.3a.7.7 0 0 0-.1-.8l-.9-.9a.7.7 0 0 0-.8-.1l-1.3.7a5 5 0 0 0-1-.4L9 .7A.7.7 0 0 0 8.3.2H7.1a.7.7 0 0 0-.7.5l-.4 1.4a5 5 0 0 0-1 .4l-1.3-.7a.7.7 0 0 0-.8.1l-.9.9a.7.7 0 0 0-.1.8l.7 1.3a5 5 0 0 0-.4 1l-1.4.4a.7.7 0 0 0-.5.7v1.2a.7.7 0 0 0 .5.7l1.4.4a5 5 0 0 0 .4 1l-.7 1.3a.7.7 0 0 0 .1.8l.9.9a.7.7 0 0 0 .8.1l1.3-.7a5 5 0 0 0 1 .4l.4 1.4a.7.7 0 0 0 .7.5h1.2a.7.7 0 0 0 .7-.5l.4-1.4a5 5 0 0 0 1-.4l1.3.7a.7.7 0 0 0 .8-.1l.9-.9a.7.7 0 0 0 .1-.8l-.7-1.3a5 5 0 0 0 .4-1l1.4-.4a.7.7 0 0 0 .5-.7V8.7a.7.7 0 0 0-.5-.7z"/></svg></button>';
      b.appendChild(tb);
      // the chip and its panel sit OVER the canvas: keep their pointer events from reaching Phaser (a tap on the chip at the
      // LOSE screen must open settings, not count as the 'tap anywhere to replay' on the dim layer underneath)
      tb.addEventListener('pointerdown', function (e){ e.stopPropagation(); }); tb.addEventListener('pointerup', function (e){ e.stopPropagation(); });
      document.getElementById('tbGear').addEventListener('click', function (e){ e.preventDefault(); e.stopPropagation(); b.classList.toggle('settings-open'); });
      document.getElementById('tbReplay').addEventListener('click', function (e){ e.preventDefault(); b.classList.remove('settings-open'); sc.startSeq(); });
      document.getElementById('tbTitle').addEventListener('click', function (e){ e.preventDefault(); b.classList.remove('settings-open'); sc.toTitle(); });
      document.getElementById('tbDebug').addEventListener('click', function (e){ e.preventDefault(); sc.toggleDebug(); });
      document.getElementById('tbFx').addEventListener('click', function (e){ e.preventDefault(); sc.toggleFx(); });
      document.getElementById('tbMute').addEventListener('click', function (e){ e.preventDefault(); sc.toggleMute(); });
      document.getElementById('tbFull').addEventListener('click', function (e){ e.preventDefault(); requestFullscreen(b); });
      // a tap anywhere else closes the panel
      root.addEventListener('pointerdown', function (e){ if (b.classList.contains('settings-open') && !tb.contains(e.target)) b.classList.remove('settings-open'); }, true);
    }
    if (!document.getElementById('deck')){
      var dk = document.createElement('div'); dk.id = 'deck';
      dk.innerHTML =
        '<div id="dpad" aria-label="Steer: continuous D-pad"><div class="well"></div><div class="chev up"></div><div class="chev down"></div><div class="chev left"></div><div class="chev right"></div><div id="dpadNub"></div></div>' +
        '<div id="btns">' +
        '<button id="btnB" class="btn boost" aria-label="Boost"><svg viewBox="0 0 72 72"><circle class="track" cx="36" cy="36" r="33"/><circle class="ring" cx="36" cy="36" r="33"/></svg><img id="btnBIcon" class="icon" alt=""><span class="label">BOOST</span></button>' +
        '<button id="btnA" class="btn drop" aria-label="Drop probe"><svg viewBox="0 0 80 80"><circle class="track" cx="40" cy="40" r="37"/><circle class="ring" cx="40" cy="40" r="37"/></svg><img id="btnAIcon" class="icon" alt=""><span class="label">DROP</span></button>' +
        '</div>' +
        '<button id="btnPause" aria-label="Pause"></button>';   // the glyph is CSS (bars -> a play triangle when paused)
      b.appendChild(dk);
      bindDeck(sc, dk);
    }
    if (!document.getElementById('pauseOverlay')){
      var po = document.createElement('div'); po.id = 'pauseOverlay';
      po.innerHTML = '<div class="panel"><div class="t1">PAUSED</div><div class="t2" id="pauseHint">TAP TO RESUME</div></div>';
      po.addEventListener('pointerdown', function (e){ e.preventDefault(); sc.setPaused(false); });
      b.appendChild(po);
    }
    fetch('assets/atlas.json').then(function (r){ return r.json(); }).then(function (j){ ATLAS = j; refreshDeckIcons(); }).catch(function (){});
  }
  function requestFullscreen(el){
    var p = null;
    try { p = el.requestFullscreen({ navigationUI: 'hide' }); } catch (e){ p = null; }
    if (p && p.then) p.then(function (){ setStatus('FULLSCREEN ON'); }, function (err){ setStatus('FULLSCREEN REFUSED: ' + (err && err.message ? err.message : err)); });
    else setStatus('FULLSCREEN UNAVAILABLE');
    var st = document.getElementById('status'); if (st && !p) st.textContent = 'FULLSCREEN UNAVAILABLE ON THIS BROWSER';
  }
  function setStatus(msg){ var el = document.getElementById('fsStatus'); if (!el){ el = document.createElement('div'); el.id = 'fsStatus'; document.body.appendChild(el); } el.textContent = msg; el.classList.add('show'); setTimeout(function (){ el.classList.remove('show'); }, 1800); }

  function bindDeck(sc, dk){
    var ctl = sc.deckCtl = { x: 0, y: 0, ptr: {} };
    var dpad = document.getElementById('dpad'), nub = document.getElementById('dpadNub');
    function dpadUpdate(e){
      var r = dpad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      var dx = e.clientX - cx, dy = e.clientY - cy, dist = Math.hypot(dx, dy), R = r.width / 2, dead = 10;
      var k = clamp((dist - dead) / (R - dead - 6), 0, 1);
      var nx = dist > dead ? dx / dist * k : 0, ny = dist > dead ? dy / dist * k : 0;
      ctl.x = Math.abs(nx) < 0.08 ? 0 : nx; ctl.y = Math.abs(ny) < 0.08 ? 0 : ny;
      var maxOff = R * 0.42; var off = Math.min(dist, maxOff);
      nub.style.transform = 'translate(-50%,-50%) translate(' + (dist > 0 ? dx / dist * off : 0).toFixed(1) + 'px,' + (dist > 0 ? dy / dist * off : 0).toFixed(1) + 'px)';
      sc.deckHeld = { x: ctl.x, y: ctl.y }; sc.goLive();
    }
    function dpadEnd(){ ctl.x = 0; ctl.y = 0; sc.deckHeld = { x: 0, y: 0 }; dpad.classList.remove('active'); nub.style.transform = 'translate(-50%,-50%)'; }
    dpad.addEventListener('pointerdown', function (e){ e.preventDefault(); dpad.setPointerCapture(e.pointerId); dpad.classList.add('active'); AU.unlock(); if (sc.paused){ sc.setPaused(false); return; } dpadUpdate(e); });
    dpad.addEventListener('pointermove', function (e){ if (dpad.classList.contains('active')) dpadUpdate(e); });
    dpad.addEventListener('pointerup', dpadEnd); dpad.addEventListener('pointercancel', dpadEnd); dpad.addEventListener('lostpointercapture', dpadEnd);
    function bindBtn(id, btn){
      var el = document.getElementById(id);
      el.addEventListener('pointerdown', function (e){ e.preventDefault(); e.stopPropagation(); el.setPointerCapture(e.pointerId); el.classList.add('down'); AU.unlock(); sc.press(btn); });
      var up = function (){ el.classList.remove('down'); };
      el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
      el.addEventListener('contextmenu', function (e){ e.preventDefault(); });
    }
    bindBtn('btnA', 'A'); bindBtn('btnB', 'B');
    var pb = document.getElementById('btnPause');
    pb.addEventListener('pointerdown', function (e){ e.preventDefault(); e.stopPropagation(); sc.setPaused(!sc.paused); });
    dk.addEventListener('touchstart', function (e){ if (e.target.tagName !== 'BUTTON' && e.target.id !== 'dpad' && !dpad.contains(e.target)) e.preventDefault(); }, { passive: false });
    ctl.sync = function (s){
      var fa = clamp(s.probeCool / 1.1, 0, 1), fb = clamp(s.boostCool / 5.0, 0, 1), bt = clamp(s.boostT / 1.4, 0, 1);
      var ra = document.querySelector('#btnA .ring'), rb = document.querySelector('#btnB .ring');
      var C = 2 * Math.PI * 37, C2 = 2 * Math.PI * 33;
      if (ra) ra.style.strokeDasharray = C;
      if (rb) rb.style.strokeDasharray = C2;
      var A = document.getElementById('btnA'), B = document.getElementById('btnB');
      if (A) A.classList.toggle('cooling', fa > 0.02); if (B) B.classList.toggle('cooling', fb > 0.02 && bt <= 0); if (B) B.classList.toggle('boosting', bt > 0);
      // the arc DRAINS while cooling (full cream ring right after the press -> empty); ready = a full mint ring
      if (ra) ra.style.strokeDashoffset = fa > 0.02 ? C * (1 - fa) : 0;
      if (rb) rb.style.strokeDashoffset = fb > 0.02 ? C2 * (1 - fb) : 0;
      if (ra) ra.style.stroke = fa > 0.02 ? '#f4eedc' : '#9ff0d2';
      if (rb) rb.style.stroke = bt > 0 ? '#ffffff' : (fb > 0.02 ? '#f4eedc' : '#9ff0d2');
    };
  }

  root.SCSeq = { Seq: Seq, computeLayout: computeLayout, proj: proj, BmText: BmText, errors: errors, padMode: padMode, showTitle: showTitle };
})(typeof window !== 'undefined' ? window : this);
