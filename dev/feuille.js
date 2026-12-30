// planches de contrôle : node dev/feuille.js nom "id1,id2,..." [vue]  (vues : side, front, top, three)
const { chromium } = require('playwright'); const L = require('./lab.js'), fs = require('fs');
const V = { side: [4, .35, .5], front: [.5, .35, 4], top: [2.2, 3.4, .3], three: [3, 1, 2.8], back: [-1, .8, -4] };
(async () => { const b = await chromium.launch(L.args);
  await Promise.all(process.argv.slice(2).join(' ').split(' / ').map(async (job) => { const [nom, ids, vue] = job.split(' '); const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERREUR', e.message)); await L.serve(p);
    await p.goto('http://app.test/lab.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
    const r = await p.evaluate(([ids, vs]) => sheet(ids.split(',').flatMap((x) => { const [id, bb] = x.split('+'); return vs.map((v) => ({ id, b: !!bb, view: v })); }), vs.length > 1 ? 6 : 5), [ids, (vue || 'side').split('+').map((v) => V[v])]);
    fs.writeFileSync(`${__dirname}/../shots/${nom}.jpg`, Buffer.from(r.split(',')[1], 'base64')); })); await b.close(); })();
