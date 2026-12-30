// un enchaînement joué dans le jeu, image par image. node dev/combo.js nom "b_pl,b_hs,d_giant,d_360,fl" [lieu] [p|l] [images] [cle adversaire]
const P = require('./play.js'); const [, , nom, ids, lieu = 'parc', o = 'l', n = 24, who = '', skip = 0] = process.argv;
(async () => { const L = o === 'l', p = await P.open({ viewport: L ? { width: 780, height: 390 } : { width: 390, height: 780 }, save: { v: 3, tuto: true, sound: false, stats: { force: 10, endu: 10, equi: 10 } } });
  await p.evaluate(async ([ids, lieu]) => { const { Round, emptyStats } = await import('./round.js'); const f = __t.FIGS[ids[0]]; document.querySelector('#screen').className = ''; document.querySelector('#screen').innerHTML = ''; __t.world.load(lieu);
    window.__q = ids.slice(); await 0; }, [ids.split(','), lieu]);
  const imgs = []; await p.evaluate(([ids, who]) => __t.play(ids, who), [ids.split(','), who]);
  if (+skip) await p.evaluate((s) => __t.frame(s), +skip);
  for (let i = 0; i < +n; i++) { await p.evaluate(() => __t.frame(.2)); await p.waitForTimeout(60); const b = await p.screenshot({ type: 'jpeg', quality: 70 }); imgs.push(b); }
  const fs = require('fs'), d = `${__dirname}/../shots/tmp`; fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); imgs.forEach((b, i) => fs.writeFileSync(`${d}/${String(i).padStart(3, '0')}.jpg`, b));
  console.log(await p.evaluate(() => JSON.stringify([__t.r?.stats.log, __t.r?.state, __t.r?.fig.id])), p.errs.slice(0, 3).join('\n')); await p.b.close();
  require('child_process').execFileSync('python3', ['-c', `
import glob
from PIL import Image
F=sorted(glob.glob('${d}/*.jpg'));I=[Image.open(f) for f in F];c=${L ? 4 : 8};w,h=(I[0].width*${L ? 0.6 : 0.62}, I[0].height*${L ? 0.6 : 0.62});w=int(w);h=int(h)
S=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for k,i in enumerate(I):S.paste(i.resize((w,h)),((k%c)*w,(k//c)*h))
S.save('${__dirname}/../shots/${nom}.jpg',quality=82)`]);
})();
