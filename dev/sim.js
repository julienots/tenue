// Équilibrage : un joueur simulé (réaction 0,2 s, imprécis) contre chaque adversaire. node dev/sim.js cles
const P = require('./play.js');
(async () => { const p = await P.open({ save: { tuto: true, sound: false } });
  const out = await p.evaluate(async ([keys, process_apps]) => {
    const { Round, emptyStats, execution, total, autoDeck } = await import('./round.js'); const D = await import('./data.js'); const F = await import('./figures.js');
    const T = window.__t, RES = [];
    const run = (o) => { let last = ''; const r = new Round({ ...o, on: () => {} }), h = []; let used = 0; r.deckI = 0;
      for (let i = 0; i < 60 * 70 && !r.finished; i++) {
        if (o.human && r.live && !r.over) {
          h.push([r.e, r.v]); const [e, v] = h[Math.max(0, h.length - 1 - 12)]; r.u = Math.max(-1.15, Math.min(1.15, -(e * 1.5 + v * .8) + (Math.sin(i * .07) * .25))); if (r.state !== 'hold') { r.u = 0; h.length = 0; }
          const s = r.state; if (r.d) { r.goal = r.d.deep ? 0 : 1; if (r.reps >= 3) r.choose(F.RESTS[r.app]); }
          const ready = (s === 'hold' && (r.hold > 2.25)) || (s === 'rest' && (r.energy > 60 || r.stats.log.length === 0));
          if (ready) { if (r.energy < 28 && s !== 'rest') r.choose(F.RESTS[r.app]); else { r.choose(F.FIGS[o.deck[used++ % o.deck.length]]); } }
        }
        r.update(1 / 60);
      } return r; };
    const stage = { noa: [3, 1], idris: [4, 2], milo: [4, 3], tarek: [5, 4], luca: [6, 4], yanis: [6, 5], sven: [7, 6], kofi: [8, 6], dario: [8, 7], jun: [9, 8], yanis2: [10, 8], titan: [10, 9] };
    for (const k of keys) { const R = D.RIVALS[k], [nv, st] = stage[k]; let w = 0, line = '';
      for (let n = 0; n < 2; n++) { const a = emptyStats(), b = emptyStats(); let ra = 1, rb = 1;
        for (const app of (process_apps)) { const deck = autoDeck(app, (id) => F.FIGS[id].niv <= nv, 8);
          ra = .1 + .018 * st + run({ athlete: T.me, app, stats: a, traits: { force: st, endu: st, equi: st }, time: 45, ease: 1, human: true, deck, reserve: ra }).reserve;
          rb = .1 + .015 * R.niv + run({ athlete: T.him, app, stats: b, traits: { force: R.niv * .7, endu: R.niv * .8, equi: 5 }, time: 45, human: false, rival: R, reserve: rb }).reserve; ra = Math.min(1, ra); rb = Math.min(1, rb); }
        line += ` [rés. ${ra.toFixed(2)} ${rb.toFixed(2)}] | moi ${a.stat | 0}/${a.force | 0}/${execution(a) | 0} chutes ${a.falls} n${a.log.length} - lui ${b.stat | 0}/${b.force | 0}/${execution(b) | 0} chutes ${b.falls} n${b.log.length}`; }
      RES.push(k + ' ' + line); }
    return RES; }, [process.argv[2].split(','), (process.argv[3] || 'bar,para').split(',')]);
  console.log(out.join('\n'), p.errs.join('\n')); await p.b.close(); })();
