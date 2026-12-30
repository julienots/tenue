const { chromium } = require('playwright'); const L = require('./lab.js'); const fs = require('fs');
(async () => { const b = await chromium.launch(L.args), p = await b.newPage({ viewport: { width: 390, height: 780 } });
  p.on('pageerror', (e) => console.log('ERREUR', e.message)); p.on('console', (m) => m.type() !== 'log' && console.log(m.text().slice(0, 600)));
  await L.serve(p); await p.goto('http://app.test/view.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  for (const v of process.argv[2].split(',')) { const [ven, fig, cam, look] = v.split(':'); await p.evaluate(([a, f, c, l]) => window.scene(a, f, c, l), [ven, fig, cam, look]); await p.waitForTimeout(300); await p.screenshot({ path: `${__dirname}/../shots/w_${ven}_${fig}_${cam}${look?look[0]:''}.png` }); }
  await b.close(); })();
