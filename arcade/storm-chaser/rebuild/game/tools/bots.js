// Difficulty check for the full game (node tools/bots.js [seeds...]).  Parity first, then the bots.
const path = require('path');
const SC = require(path.join(__dirname, '..', 'assets', 'sim.js')).SCSim;
const s = SC.runScript(16.0);
const hits = s.events.filter(e => e.type === 'HIT').map(e => +e.t.toFixed(3));
console.log('PARITY seq: steps', s.steps, 't', s.t.toFixed(3), 'score', s.score, 'lives', s.lives, 'over', s.over, 'events', s.events.length, 'hits', hits.join('/'),
  'OK=', s.steps === 721 && s.t.toFixed(3) === '12.017' && s.score === 100 && s.lives === 0 && s.over === 'LOSE' && s.events.length === 40 && hits.join('/') === '5.517/8.95/12.017');
const seeds = process.argv.slice(2).map(Number).filter(Boolean);
if (!seeds.length) seeds.push(20261231, 7, 99, 12345, 555, 4242, 31337, 8, 77, 1001);
const verbose = process.env.V === '1';
for (const name of ['none', 'novice', 'skilled']){
  const agg = { win: 0, over30: 0, sumT: 0, sumScore: 0, busy: [0, 0, 0, 0, 0] };
  for (const seed of seeds){
    const r = SC.runBot(seed, name, 75);
    const t = r.sim.t;
    if (r.sim.over === 'WIN') agg.win++;
    if (t >= 30) agg.over30++;
    agg.sumT += t; agg.sumScore += r.sim.score; r.busy.forEach((b, i) => agg.busy[i] += b);
    console.log(name.padEnd(8), String(seed).padEnd(9), '->', r.sim.over.padEnd(4), 't', t.toFixed(1).padStart(5), 'score', String(r.sim.score).padStart(4), 'lives', r.sim.lives,
      'locked', r.sim.probesLocked, 'reads', r.sim.readings, 'busy', r.busy.join(','), 'hits', JSON.stringify(r.hits));
    if (verbose && name === 'skilled'){
      for (const e of r.sim.events){ if (['HIT', 'lose', 'win', 'wave', 'pair', 'disturbance', 'hail-ring', 'confirm', 'lock', 'probe-quiet', 'boost', 'drop', 'pickup'].includes(e.type)) console.log('   ', e.t.toFixed(2), e.type, JSON.stringify(e.u !== undefined ? { u: e.u, z: e.z, by: e.by, kind: e.kind, pts: e.pts, side: e.side, gap: e.gap } : '')); }
    }
  }
  console.log('  ' + name + ': win', agg.win + '/' + seeds.length, 'survived>=30s', agg.over30 + '/' + seeds.length, 'avg t', (agg.sumT / seeds.length).toFixed(1), 'avg score', Math.round(agg.sumScore / seeds.length), 'busy/15s', agg.busy.map(b => (b / seeds.length).toFixed(1)).join(','));
}
