// score réel de chaque adversaire sur un passage de 45 s. node dev/cal.js cles apps n
const P = require('./play.js');
(async () => { const p = await P.open({ save: { v: 2, tuto: true, sound: false } });
  console.log((await p.evaluate(async ([keys, apps, n]) => { const { Round, emptyStats, execution, total } = await import('./round.js'); const D = await import('./data.js'); const out = [];
    for (const k of keys) { const R = D.RIVALS[k]; let s = 0, e = 0, f = 0, m = 0, sw = 0, dy = 0; for (let i = 0; i < n; i++) { const st = emptyStats(); const r = new Round({ athlete: __t.him, apps, stats: st, traits: { force: R.niv * .9 + (R.tech - .75) * 9, endu: R.niv, equi: 5 }, time: 45, human: false, rival: R, reserve: 1, on: () => {} });
      for (let j = 0; j < 30 * 75 && !r.finished; j++) r.update(1 / 30); if (!r.finished) m++; s += total(st) * (.75 + .25 * execution(st) / 100); e += execution(st); f += st.falls; sw += r.seenApps.size; dy += Object.keys(st.done).filter((x) => /^d_/.test(x)).length; }
      out.push(`${k} niv ${R.niv} tech ${R.tech} score ${(s / n) | 0} exec ${(e / n) | 0} chutes ${(f / n).toFixed(1)} agres ${(sw / n).toFixed(1)} elans ${(dy / n).toFixed(1)} bloqués ${m}`); } return out; }, [process.argv[2].split(','), process.argv[3].split(','), +process.argv[4]])).join('\n'), p.errs.slice(0, 2).join('\n')); await p.b.close(); })();
