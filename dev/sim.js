// Équilibrage : un joueur simulé (retard de 0,22 s, gestes imprécis) contre chaque adversaire, jugé par le vrai jury.
// node dev/sim.js cles [duels] [adresse 0..1]
const P = require('./play.js');
(async () => { const p = await P.open({ save: { v: 3, tuto: true, sound: false } });
  const out = await p.evaluate(async ([keys, N, skill]) => {
    const { Round, emptyStats, cats, autoDeck } = await import('./round.js'), D = await import('./data.js'), F = await import('./figures.js'), T = window.__t, RES = [];
    const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5, ftol = 1 / 30;
    const human = (o) => { const r = new Round({ ...o, on: () => {} }), h = []; let used = o.used, tapErr = null, wait = 0;
      const next = () => { const a = o.apps[Math.min(o.apps.length - 1, Math.floor((o.time - r.left) / o.time * o.apps.length))], d = o.decks[a].filter((id) => !used[id]); const near = d.find((id) => F.FIGS[id].kind === (r.fig.rest ? 'hold' : r.fig.kind === 'hold' ? 'dyn' : 'hold')), id = near || d[0] || o.decks[a][Math.random() * o.decks[a].length | 0]; used[id] = 1; return F.FIGS[id]; };
      for (let i = 0; i < 30 * 110 && !r.finished; i++) {
        if (r.live && !r.over) { const s = r.state;
          h.push([r.e, r.v]); const [e, v] = h[Math.max(0, h.length - 1 - Math.round((.34 - .2 * skill) / ftol))];
          r.u = s === 'hold' ? Math.max(-1.15, Math.min(1.15, -(e * 1.5 + v * .8) + Math.sin(i * .13) * (.45 - .35 * skill))) : 0; if (s !== 'hold') h.length = 0;
          if (r.d) { r.goal = r.d.deep ? 0 : 1; if (r.reps >= 3 && !r.queue) r.choose(next()); }
          if (s === 'dyn') { const hit = r.dyn.hits.find((x) => x.q === null); if (hit) { tapErr ??= gauss() * (.24 - .14 * skill); if (r.athlete.t >= hit.t + tapErr) { r.tap(); tapErr = null; } } } else tapErr = null;
          if (s === 'swing' && !r.queue && r.energy > 25) r.choose(next());
          if (s === 'hold' && r.fig.kind === 'hold' && r.hold > 2.5) { if (r.energy < 26) r.choose(F.RESTS[r.app]); else r.choose(next()); }
          if ((s === 'rest' || s === 'stand') && (wait += ftol) > .5 && r.energy > Math.min(60, 75 * r.reserve)) { wait = 0; r.choose(next()); } }
        r.update(ftol); } return r; };
    const stage = { noa: [3, 1], idris: [4, 2], milo: [4, 3], tarek: [5, 4], luca: [6, 4], yanis: [6, 5], sven: [7, 6], kofi: [8, 6], dario: [8, 7], jun: [9, 8], yanis2: [10, 8], titan: [10, 9] };
    for (const k of keys) { const R = D.RIVALS[k], [nv, st] = stage[k], cup = D.CUPS.find((c) => c.rivals.includes(k)), ph = cup.rivals.indexOf(k) + 1; let w = 0, pts = 0, A = {}, B = {}, fa = 0, fb = 0;
      const decks = Object.fromEntries(cup.apps.map((a) => [a, autoDeck(a, (id) => F.FIGS[id].niv <= nv, 8)]));
      for (let n = 0; n < N; n++) { const used = {}, a = emptyStats(), b = emptyStats(); let ra = 1 - (ph - 1) * .05, rb = 1 - (ph - 1) * (.13 - R.niv * .01);
        for (let q = 0; q < (ph === 3 ? 3 : 2); q++) {
          ra = Math.min(1, .1 + .018 * st + human({ used, athlete: T.me, apps: cup.apps, stats: a, traits: { force: st, endu: st, equi: st }, time: 45, ease: 1, human: true, decks, reserve: ra }).reserve);
          const r = new Round({ athlete: T.him, apps: cup.apps, stats: b, traits: { force: R.niv * .9 + (R.tech - .75) * 9, endu: R.niv, equi: 5 }, time: 45, human: false, rival: R, reserve: rb, on: () => {} }); for (let i = 0; i < 30 * 110 && !r.finished; i++) r.update(ftol); rb = Math.min(1, .1 + .015 * R.niv + r.reserve); }
        const v = T.verdict({ a, b }); w += v.res > 0; pts += v.a / N; const x = cats(a), y = cats(b); for (const c in x) { A[c] = (A[c] || 0) + x[c] / N; B[c] = (B[c] || 0) + y[c] / N; } fa += a.falls / N; fb += b.falls / N; }
      const f = (o) => Object.values(o).map((x) => x | 0).join('/'); RES.push(`${k} : gagné ${w}/${N}, ${pts.toFixed(0)} points sur 225 | moi ${f(A)} chutes ${fa.toFixed(1)} | lui ${f(B)} chutes ${fb.toFixed(1)}`); }
    return RES; }, [process.argv[2].split(','), +(process.argv[3] || 3), +(process.argv[4] || .6)]);
  console.log(out.join('\n'), p.errs.join('\n')); await p.b.close(); })();
