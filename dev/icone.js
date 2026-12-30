// rendu de l'athlète en planche pour l'icône : node dev/icone.js && python3 apk/icone.py
const { chromium } = require('playwright'), L = require('./lab.js'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(L.args), p = await b.newPage(); p.on('pageerror', (e) => console.log(e.message));
  await L.serve(p); await p.goto('http://app.test/view.html'); await p.waitForFunction('window.ready', null, { timeout: 60000 });
  await p.evaluate('icon()'); const d = await p.evaluate('icon()');
  fs.writeFileSync(path.join(__dirname, '../apk/avant.png'), Buffer.from(d.split(',')[1], 'base64')); await b.close();
})();
