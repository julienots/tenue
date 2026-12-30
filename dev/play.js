// Parcours réel dans le navigateur. node dev/play.js scénario
const { chromium } = require('playwright'); const L = require('./lab.js');
exports.open = async (o = {}) => { const b = await chromium.launch(L.args), c = await b.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, ...o }), p = await c.newPage();
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => (m.type() === 'error' || /THREE/.test(m.text())) && !/404/.test(m.text()) && p.errs.push(m.text().slice(0, 700)));
  await L.serve(p); if (o.save) await p.addInitScript((s) => { if (!localStorage.tenue1) localStorage.tenue1 = JSON.stringify(s); }, o.save);
  await p.goto('http://app.test/'); await p.waitForFunction('window.__t', null, { timeout: 60000 }); await p.evaluate('window.__manual=true;__t.step(.5)'); await p.waitForTimeout(800);
  p.shot = async (n) => { await p.waitForTimeout(250); await p.screenshot({ path: `${__dirname}/../shots/${n}.png` }); };
  p.step = (s) => p.evaluate((s) => __t.step(s), s); p.b = b; return p; };
if (require.main === module) (async () => {
  const S = process.argv[2];
  if (S === 'menus') {
    const p = await exports.open(); await p.shot('m_home');
    await p.click('#car'); await p.shot('m_car'); await p.click('#go'); await p.step(.2); await p.shot('m_talk'); await p.click('#ok'); await p.shot('m_prep');
    await p.click('#bk'); await p.click('#bk'); await p.click('#tr'); await p.shot('m_cat'); await p.click('[data-id=fl_pull]'); await p.step(.8); await p.shot('m_view');
    await p.click('#bk'); await p.click('#bk'); await p.click('#pro'); await p.step(.1); await p.shot('m_pro'); await p.click('#bk'); await p.click('#free'); await p.shot('m_free');
    await p.evaluate(()=>{const S=__t.save;S.tuto=true});
    console.log('menus', p.errs.join('\n') || 'ok'); await p.b.close();
  }
  if (S === 'career') {
    // une compétition complète gagnée, jusqu'au débloquage de la suivante
    const p = await exports.open({ save: { tuto: true, sound: false, seen: { c1: 1, c2: 1 }, phase: 2, cup: 0, stats: { force: 9, endu: 9, equi: 9 } } });
    await p.click('#car'); await p.click('#go'); await p.click('#go'); await p.click('#go'); await p.waitForTimeout(1500);
    const auto = () => p.evaluate(() => { let k = 0; for (let i = 0; i < 60 * 25; i++) { const r = __t.r; if (r && r.human && r.live && !r.over) { r.u = Math.max(-1.1, Math.min(1.1, -(r.e * 1.6 + r.v * .8))); if (r.d) { r.goal = r.d.deep ? 0 : 1; if (r.reps > 2) r.choose(__t.FIGS['rest_' + r.app]); } else if ((r.state === 'hold' && r.hold > 2.3) || r.state === 'rest') { window.__k = (window.__k || 0) + 1; r.choose(r.energy < 25 && r.state !== 'rest' ? __t.FIGS['rest_' + r.app] : __t.FIGS[r.deck[window.__k % r.deck.length]]); } } __t.advance(1 / 60); } });
    for (let i = 0; i < 25 && await p.evaluate('!document.querySelector("#next")'); i++) { await auto(); await p.waitForTimeout(900); }
    await p.step(.2); await p.shot('c_1'); await p.click('#next'); await p.step(.1); await p.shot('c_2'); await p.click('#ok'); await p.shot('c_3');
    console.log('carriere', await p.evaluate(() => JSON.stringify([__t.save.cup, __t.save.phase, __t.save.pts, __t.save.reserve])), p.errs.join('\n') || 'ok'); await p.b.close();
  }
  if (S === 'doigt') {
    // vrais gestes tactiles : planche, press au doigt jusqu'à l'équilibre, puis trois push-up
    const p = await exports.open({ save: { tuto: true, sound: true } }); await p.click('#free'); await p.click('[data-f="2"]'); await p.click('#go'); await p.click('#go'); await p.click('#go'); await p.waitForTimeout(1600); await p.step(2);
    const info = () => p.evaluate(() => [__t.r.fig.id, __t.r.state, __t.r.reps, +(__t.r.d?.p || 0).toFixed(2), Math.round(__t.r.energy)].join(' '));
    const run = (s) => p.evaluate((s) => { for (let i = 0; i < s * 60; i++) { const r = __t.r; if (r.state === 'hold') { r.e *= .9; r.v *= .9; } __t.advance(1 / 60); } __t.step(.02); }, s);
    const drag = async (a, b, n, s) => { for (let i = 1; i <= n; i++) { await p.mouse.move(150, a + (b - a) * i / n); await run(s / n); } };
    await p.evaluate(() => __t.r.choose(__t.FIGS.pl)); await run(4); await p.shot('d_1'); console.log(await info());
    await p.mouse.move(150, 420); await p.mouse.down(); await drag(420, 330, 4, .5); await p.shot('d_2'); console.log('mi-press', await info()); await drag(330, 200, 4, 1.6); await p.mouse.up(); console.log('press', await info()); await p.shot('d_3');
    await p.evaluate(() => { __t.r.energy = 80; __t.r.choose(__t.FIGS.pl_push); }); await run(4); console.log(await info());
    await p.mouse.move(150, 250); await p.mouse.down(); for (let k = 0; k < 3; k++) { await drag(250, 440, 4, 1); if (k === 1) await p.shot('d_4'); await drag(440, 240, 4, 1.4); console.log('rep', await info()); } await p.mouse.up(); await p.shot('d_5');
    console.log('doigt', p.errs.join('\n') || 'ok'); await p.b.close();
  }
  if (S === 'sol') {
    const p = await exports.open({ save: { tuto: true, sound: false } }); await p.click('#free'); await p.click('[data-f="2"]'); await p.click('[data-l=arene]'); await p.click('#go'); await p.click('#go'); await p.click('#go'); await p.waitForTimeout(1600);
    const go = (f, s) => p.evaluate(([f, s]) => { const r = __t.r; r.choose(__t.FIGS[f]); for (let i = 0; i < s * 60; i++) { __t.advance(1 / 60); if (__t.r) __t.r.u = Math.max(-1.1, Math.min(1.1, -(r.e * 1.6 + r.v * .8))); } __t.step(.02); }, [f, s]);
    await p.step(2); await p.shot('s_1'); await go('pl_tuck', 3.6); await p.shot('s_2'); await go('pl', 3.4); await p.shot('s_3'); await go('hs', 4); await go('pl_bent', 4); await p.shot('s_4'); await go('pl', 3.4); await p.shot('s_5');
    await p.evaluate(() => { __t.r.reserve = .4; __t.r.energy = 30; }); await go('pl_half', 3); await p.shot('s_6'); await p.click('#pauseB'); await p.shot('s_7'); await p.click('#quit'); await p.click('#tr'); await p.click('[data-id=s_2f]'); await p.step(.5); await p.shot('s_8'); await p.click('#bk'); await p.click('[data-id=sat]'); await p.step(.5); await p.shot('s_9'); await p.click('#bk'); await p.click('[data-id=s_hs]'); await p.click('#go'); await p.step(2.5); await go('s_hs', 4); await p.shot('s_10');
    console.log('sol', p.errs.join('\n') || 'ok'); await p.b.close();
  }
  if (S === 'battle') {
    const p = await exports.open({ save: { tuto: true, sound: true } }); await p.click('#free'); await p.click('#go'); await p.click('#go'); await p.click('#go'); await p.waitForTimeout(300);
    await p.step(3); await p.shot('b_1'); await p.evaluate(() => { __t.r.choose(__t.FIGS.fl); }); await p.step(3); await p.shot('b_2');
    await p.evaluate(() => __t.r.choose(__t.FIGS.fl_pull)); await p.step(3.2); await p.shot('b_3'); await p.evaluate(() => __t.r.choose(__t.FIGS.b_malt)); await p.step(9); await p.shot('b_4');
    await p.step(60); await p.waitForTimeout(900); await p.step(14); await p.shot('b_5'); await p.step(7); await p.shot('b_6');
    for (let i = 0; i < 30 && await p.evaluate('!document.querySelector("#next")'); i++) { await p.step(12); await p.waitForTimeout(900); }
    await p.step(.3); await p.shot('b_7'); console.log('battle', p.errs.join('\n') || 'ok'); await p.b.close();
  }
})();
