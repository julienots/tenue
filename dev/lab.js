// node dev/lab.js sortie 'expression JS'  (plusieurs paires possibles)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
exports.serve = async (page) => page.route('**/*', (route) => {
  const u = new URL(route.request().url());
  let file = u.host === 'app.test' ? path.join(root, process.env.DIST ? 'dist' : 'site', u.pathname === '/' ? 'index.html' : u.pathname) : null;
  const m = !process.env.DIST && u.pathname.match(/^\/npm\/three@[\d.]+\/(.*)$/);
  if (process.env.DIST && !file) console.log('HORS APK', u.href);
  if (m) file = path.join(root, 'node_modules/three', m[1]);
  if (!file || !fs.existsSync(file)) return route.fulfill({ status: 404, body: '' });
  route.fulfill({ body: fs.readFileSync(file), contentType: { '.html': 'text/html', '.js': 'text/javascript', '.glb': 'model/gltf-binary', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' }[path.extname(file)] });
});
exports.args = { args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] };
if (require.main === module) (async () => {
  const b = await chromium.launch(exports.args), p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERREUR', e.message));
  await exports.serve(p);
  await p.goto('http://app.test/lab.html');
  await p.waitForFunction('window.ready', null, { timeout: 60000 });
  console.log(JSON.stringify(await p.evaluate('window.ready')));
  for (let i = 2; i < process.argv.length; i += 2) {
    const r = await p.evaluate(process.argv[i + 1]);
    if (typeof r === 'string' && r.startsWith('data:')) fs.writeFileSync(`${root}/shots/${process.argv[i]}.jpg`, Buffer.from(r.split(',')[1], 'base64'));
    else console.log(process.argv[i], Array.isArray(r) ? r.length + '\n' + r.slice(0, 60).join('\n') : r);
  }
  await b.close();
})();
