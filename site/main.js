import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { APPS, FIGS, RESTS, LIST, MOVES, initFigures, linkMove } from './figures.js';
import { Athlete } from './athlete.js';
import { World, VENUES } from './world.js';
import { Round, autoDeck, emptyStats, total, cats, CATS } from './round.js';
import { Sound } from './audio.js';
import * as D from './data.js';

const $ = (s) => document.querySelector(s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clamp = THREE.MathUtils.clamp;
const pick = (a) => a[(Math.random() * a.length) | 0];
const ARROW = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const isLand = () => innerWidth > innerHeight;

// ---------- sauvegarde ----------
const KEY = 'tenue1';
const save = Object.assign({ hold: {}, rec: {}, stats: { force: 1, endu: 1, equi: 1 }, xp: 0, forme: 100, days: 4, cup: 0, phase: 0, reserve: 1, look: D.ME, decks: {}, sound: true, music: true, voice: true, ease: 1, tuto: false, seen: {}, wins: 0, champion: false, c: { reps: 0, sec: 0, dyn: 0, combo: 0, clean: 0, sea: 0 }, tro: {}, best: {}, obj: null }, (() => {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
})());
if (!save.v) {
  // reprise d'une ancienne partie : les points non dépensés deviennent du niveau
  if (save.phase > 0) save.phase++;
  const p = (save.pts || 0) * .3; for (const k in save.stats) save.stats[k] = Math.min(10, save.stats[k] + p / 3);
  save.xp = Math.max(save.xp, (save.wins || 0) * 90); save.reserve = 1; save.v = 2; delete save.pts;
}
if (save.v === 2) {
  // version 3 : nouvelles figures glissées dans les familles. Ce qui était ouvert reste ouvert
  const N = Object.fromEntries(D.V2_NEED.split(' ').map((x) => x.split(':'))), ok = (id, f) => D.START.includes(id) || (save.rec[id] || 0) > 0 || (f.indexOf(id) > 0 && (save.hold[f[f.indexOf(id) - 1]] || 0) >= +N[f[f.indexOf(id) - 1]] && ok(f[f.indexOf(id) - 1], f));
  save.open = {}; for (const f of D.V2_FAMILIES) for (const id of f) if (ok(id, f)) save.open[id] = 1;
  save.v = 3;
}
save.look = { ...D.ME, ...save.look };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* stockage indisponible */ } };
const level = () => D.levelOf(save.xp);

// ---------- rendu ----------
const renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: true, powerPreference: 'high-performance' });
let quality = Math.min(devicePixelRatio, save.q || 2);
renderer.setPixelRatio(quality);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
const scene = new THREE.Scene();
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .3;
const camera = new THREE.PerspectiveCamera(36, 1, .1, 320);
const sound = new Sound();
sound.on = save.sound; sound.music = save.music; sound.voice = save.voice;

const loader = new GLTFLoader();
let bodyG, crowdG;
try { [bodyG, crowdG] = await Promise.all([loader.loadAsync('./athlete.glb'), loader.loadAsync('./public.glb'), Promise.race([document.fonts?.load('italic 700 40px "Barlow Condensed"'), wait(2500)]).catch(() => 0)]); }
catch (e) { $('#loadT').textContent = 'Le jeu n’a pas pu charger. Vérifie ta connexion et rouvre la page.'; throw e; }
const world = new World(scene, crowdG.scene);
const me = new Athlete(bodyG.scene, save.look, scene);
const him = new Athlete(bodyG.scene, D.RIVALS.noa.look, scene);
initFigures(me.rig);
if (save.lt) world.lighten(save.lt === 1 ? .6 : .35);
for (const [k, r] of Object.entries(D.RIVALS)) { r.key = k; r.favFigs = new Set(D.FAMILIES.filter((f) => r.fav.includes(f.id)).flatMap((f) => f.figs)); }

// ---------- progression ----------
const famOf = (id) => D.FAMILIES.find((f) => f.figs.includes(id));
const worked = (id) => (save.hold[id] || 0) >= D.need(FIGS[id]);
const unlocked = (id) => {
  if (D.START.includes(id) || save.open?.[id]) return true;
  const f = famOf(id), i = f.figs.indexOf(id);
  return i > 0 && (worked(f.figs[i - 1]) || (save.rec[id] || 0) > 0) && unlocked(f.figs[i - 1]);
};
const prevOf = (id) => { const f = famOf(id); return f.figs[f.figs.indexOf(id) - 1]; };
let freeAll = false, news = [];
const has = (id) => freeAll || unlocked(id);
const say = (k, prio) => { const d = sound.say(k, prio); if (d) world.talk(d); return d; };

function gainXp(n) {
  const a = level(); save.xp += Math.round(n); const b = level();
  if (b > a) {
    const g = D.gifts(b);
    pop(`Niveau ${b}`, g.length ? `Débloqué : ${g.join(', ')}` : D.rang(b)); news.push([`Niveau ${b}`, g.length ? `Nouveau style : ${g.join(', ')}` : D.rang(b)]);
    sound.good(3); trophies();
  }
}
function trophies() {
  for (const [id, nom, txt, ok] of D.TROPHEES) if (!save.tro[id] && ok(save)) { save.tro[id] = 1; news.push([`Trophée : ${nom}`, txt]); pop(nom, 'Trophée gagné'); save.xp += 60; sound.good(3); }
}
function practise(f, n) {
  if (!f || f.rest) return;
  const id = f.id, fam = famOf(id), next = fam?.figs[fam.figs.indexOf(id) + 1], was = next && unlocked(next);
  save.hold[id] = (save.hold[id] || 0) + n;
  if (next && !was && unlocked(next)) { pop(`Débloqué : ${FIGS[next].nom}`, 'Nouvelle figure'); news.push([`Figure débloquée : ${FIGS[next].nom}`, FIGS[next].juge]); gainXp(12 * FIGS[next].niv); sound.bell(); world.cheer(.8); store(); }
}
// objectifs du jour
function objectives() {
  const day = new Date().toDateString();
  if (save.obj?.day === day && save.obj.list.some((o) => o.v < o.n)) return save.obj.list;
  if (save.obj?.day === day && save.obj.sets >= 3) return save.obj.list;
  const open = LIST.filter((f) => unlocked(f.id)), top = (k) => open.filter((f) => f.kind === k).slice(-6), h = pick(top('hold')), r = pick(top('rep'));
  const L = [{ t: 'hold', id: h.id, n: 6 + h.niv, txt: `Tenir ${h.nom.toLowerCase()} ${6 + h.niv} secondes au total` },
    { t: 'rep', id: r.id, n: 8, txt: `8 répétitions : ${r.nom.toLowerCase()}` },
    pick([{ t: 'combo', n: 4 + Math.min(4, level() / 4 | 0), max: 1 }, { t: 'apps', n: 2, txt: 'Changer d’agrès dans un passage, 2 fois' }, { t: 'sea', n: 2, txt: 'Faire 2 séances d’entraînement' }, { t: 'dyn', n: 2, txt: 'Réussir 2 élans ou sorties' }])];
  if (L[2].t === 'combo') L[2].txt = `Enchaîner un combo de ${L[2].n}`;
  save.obj = { day, sets: save.obj?.day === day ? save.obj.sets + 1 : 1, list: L.map((o) => ({ ...o, v: 0 })) }; store();
  return save.obj.list;
}
function goal(t, n, id) {
  for (const o of save.obj?.list || []) {
    if (o.t !== t || (o.id && o.id !== id) || o.v >= o.n) continue;
    o.v = o.max ? Math.max(o.v, n) : o.v + n;
    if (o.v >= o.n) { o.v = o.n; pop('Objectif rempli', o.txt); news.push(['Objectif rempli', o.txt]); gainXp(45); store(); }
  }
}
const deckKey = (app) => (freeAll ? 'free_' : '') + app;
const deckOf = (app) => {
  const d = (save.decks[deckKey(app)] || []).filter((id) => FIGS[id] && has(id));
  return (d.length ? d : autoDeck(app, has)).slice(0, 8);
};

// ---------- caméra ----------
// [décalage vertical, décalage horizontal, part utile en hauteur, part utile en largeur] en portrait puis en paysage
const VIEW = {
  play: [[.115, 0, .56, .93], [.05, .17, .74, .60]], show: [[.03, 0, .66, .93], [.03, 0, .78, .9]],
  menu: [[.06, 0, .66, .93], [.0, -.2, .8, .56]], sheet: [[.1, 0, .62, .93], [0, -.2, .8, .56]],
  hero: [[.315, -.24, .66, .93], [0, -.22, .92, .5]],
  body: [[.225, -.2, .66, .93], [0, -.22, .92, .5]], result: [[.23, 0, .66, .93], [0, -.24, .86, .5]], talk: [[.1, 0, .66, .93], [0, -.22, .86, .5]],
};
const cam = { mode: 'orbit', az: .6, el: .06, dist: 7, tgt: new THREE.Vector3(0, 1.4, 0), wantAz: .6, zoom: 1, drift: 0, shot: 0, shotT: 0, v: 'menu', cur: [0, 0, .66, .93] };
let focus = me;
const points = (a) => { const J = a.J; return [J.crown, J.pelvis, J.hand_l, J.hand_r, J.ball_l, J.ball_r, J.foot_l, J.foot_r, J.neck_01]; };
const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Vector3();
let shake = 0;
function moveCam(dt, cut) {
  cam.drift += dt;
  const pts = points(focus), V = cam.cur;
  const lo = pts[0].clone(), hi = pts[0].clone();
  for (const p of pts) { lo.min(p); hi.max(p); }
  _c.copy(lo).add(hi).multiplyScalar(.5).add(focus.offset);
  const flying = focus.mode === 'dyn', walking = focus.mode === 'walk';
  if (flying) _c.y = _c.y * .45 + APPS.bar.y * .55 - .25; // en élan on cadre la barre, le corps tourne autour
  const k = cut ? 1 : 1 - Math.exp(-dt * (flying ? 2.4 : 3.4));
  if (cam.mode === 'result') _c.z = 0;
  cam.tgt.lerp(_c, k);
  let az = cam.az, el = cam.el;
  if (cam.mode === 'play') {
    cam.wantAz = ((flying ? .16 : walking ? .75 : .52) + Math.sin(cam.drift * .19) * .16) * (focus.flip ? -1 : 1);
    cam.az += (cam.wantAz - cam.az) * k * .7; az = cam.az;
    cam.el += (.05 + Math.sin(cam.drift * .13) * .04 - cam.el) * k; el = cam.el;
  } else if (cam.mode === 'show') {
    cam.shotT -= dt;
    if (cam.shotT <= 0) {
      const S = [[.5, .04, 1], [.95, .14, 1.02], [.12, .02, 1], [-.35, .1, 1.05], [.72, -.06, .9]];
      cam.shot = (cam.shot + 1 + (Math.random() * 3 | 0)) % S.length;
      [cam.az, cam.el, cam.zoom] = S[cam.shot]; cam.shotT = 5 + Math.random() * 3; cut = true;
      cam.tgt.copy(_c);
    }
    cam.az += dt * .035; az = cam.az; el = cam.el;
  } else if (cam.mode === 'menu') { cam.az += dt * .07; az = cam.az; el = cam.el; }
  _f.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el));
  _r.set(-_f.z, 0, _f.x).normalize();
  _u.crossVectors(_f, _r).normalize();
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
  let need = 2.6;
  for (const p of pts) {
    _p.copy(p).add(focus.offset).sub(cam.tgt);
    const f = _p.dot(_f);
    need = Math.max(need, (Math.abs(_p.dot(_r)) + .14) / (th * V[3]) + f, (Math.abs(_p.dot(_u)) + .16) / (tv * V[2]) + f);
  }
  if (flying) need = Math.max(need, 1.75 / (tv * V[2]), 1.55 / (th * V[3]));
  need = clamp(need * cam.zoom, 2.6, 8.8);
  cam.dist += (need - cam.dist) * (cut ? 1 : 1 - Math.exp(-dt * 2.6));
  camera.position.copy(cam.tgt).addScaledVector(_f, cam.dist);
  camera.position.y = Math.max(.18, camera.position.y);
  if (shake > 0) { camera.position.x += (Math.random() - .5) * shake; camera.position.y += (Math.random() - .5) * shake; shake = Math.max(0, shake - dt * .25); }
  camera.lookAt(cam.tgt);
  world.look(_c);
}
function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  world.uH.value = innerHeight * quality / (2 * Math.tan(THREE.MathUtils.degToRad(18)));
  document.body.classList.toggle('land', isLand());
  setView();
}
function setView(v = cam.v) {
  cam.v = v; cam.cur = VIEW[v][isLand() ? 1 : 0];
  const w = innerWidth, h = innerHeight;
  camera.setViewOffset(w, h, w * cam.cur[1], h * cam.cur[0], w, h);
  camera.updateProjectionMatrix();
}
addEventListener('resize', () => { resize(); moveCam(0, true); });
const shot = (mode, v, az, el, zoom = 1) => { Object.assign(cam, { mode, az, el, zoom, shotT: 0 }); setView(v); moveCam(0, true); };

// ---------- affichage en jeu ----------
let game = null, paused = false, warp = 1, slowmo = 0;
const popQ = [];
let popT = 0;
function pop(t, sub = '', bad) { popQ.push([t, sub, bad]); if (popQ.length > 4) popQ.shift(); if (popT <= 0) nextPop(); }
function nextPop() {
  const x = popQ.shift(); if (!x) return;
  const d = document.createElement('div');
  d.className = 'pop' + (x[2] ? ' bad' : ''); d.textContent = x[0];
  if (x[1]) { const s = document.createElement('small'); s.textContent = x[1]; d.append(s); }
  $('#pops').replaceChildren(d); popT = popQ.length ? .75 : .45;
}
async function banner(t, sub, ms = 1500) {
  $('#banner').innerHTML = '<b></b><span></span>';
  $('#banner b').textContent = t; $('#banner span').textContent = sub || '';
  $('#banner').classList.add('on');
  await wait(ms);
  $('#banner').classList.remove('on');
}
const grade = (q) => (q > .93 ? 'Parfait' : q > .8 ? 'Très propre' : q > .62 ? 'Propre' : 'Forme moyenne');

let tab = null;
function buildDeck(r) {
  const el = $('#deck'), tb = $('#tabs');
  el.replaceChildren(); tb.replaceChildren();
  tb.hidden = r.apps.length < 2;
  if (!r.human) return;
  for (const a of r.apps) {
    const b = document.createElement('button'); b.textContent = APPS[a].court; b.dataset.a = a; b.className = a === tab ? 'on' : '';
    b.onpointerdown = (e) => { e.stopPropagation(); sound.start(); sound.tap(); tab = a; buildDeck(r); markDeck(r); };
    tb.append(b);
  }
  const list = r.decks[tab].map((id) => FIGS[id]);
  for (const f of [...list, ...(r.noRest ? [] : [RESTS[tab]])]) {
    const b = document.createElement('button');
    b.dataset.id = f.id;
    b.className = f.rest ? 'rest' : f.kind === 'dyn' ? 'dyn' : '';
    b.textContent = f.rest ? 'Souffler' : f.nom;
    const s = document.createElement('small');
    s.textContent = f.rest ? f.nom : `Niveau ${f.niv}`;
    b.append(s);
    b.onpointerdown = (e) => { e.stopPropagation(); sound.start(); sound.tap(); if (!f.rest || r.app === f.app) r.choose(f); markDeck(r); };
    el.append(b);
  }
}
function markDeck(r) {
  const a = r.athlete, moving = a.mode === 'move' || a.mode === 'dyn', cur = r.after || r.travel?.fig || (moving ? a.next : a.fig);
  for (const b of $('#tabs').children) b.classList.toggle('here', b.dataset.a === r.app);
  for (const b of $('#deck').children) {
    const id = b.dataset.id, f = FIGS[id];
    b.classList.toggle('cur', r.live && cur.id === id && !/left|stay/.test(a.mode));
    b.classList.toggle('q', r.queue?.id === id);
    const lk = !f.rest && id !== cur.id && f.app === cur.app && linkMove(cur, f);
    b.classList.toggle('lk', !!lk);
    if (!f.rest) b.lastChild.textContent = lk ? lk[0] : f.app !== r.app ? 'Y aller' : `Niveau ${f.niv}`;
    b.classList.toggle('done', !r.free && !!r.stats.done[id]);
  }
}
let breathT = 0, lastTen = false, chantT = 0;
function drawHud(r, dt) {
  const s = r.state, a = r.athlete, f = a.mode === 'move' || a.mode === 'dyn' ? a.next : r.fig;
  const holding = s === 'hold' && r.fig.kind === 'hold';
  $('#fig').textContent = r.over || !r.live && s !== 'walk' ? '' : a.falling ? 'Rattrapage' : s === 'dyn' ? r.dyn?.f.nom || '' : s === 'swing' ? (r.queue ? 'Ensuite : ' + r.queue.nom.toLowerCase() : 'Balancier') : s === 'walk' || ((a.mode === 'mount' || a.mode === 'leave') && r.travel) ? 'Vers : ' + APPS[r.travel?.app || r.app].nom.toLowerCase() : s === 'stand' ? 'Au sol : choisis ta suite' : f.nom;
  $('#hold').textContent = holding ? r.hold.toFixed(1) + ' s' : r.d?.rep || s === 'rep' ? '×' + r.reps : '';
  $('#hold').classList.toggle('ok', holding && r.valid);
  $('#gauge').classList.toggle('on', s === 'hold' && r.live && !r.over);
  $('#needle').style.transform = `translateX(${clamp(r.e, -1, 1) * $('#gauge').clientWidth * .48}px)`;
  const d = r.human ? r.d : null;
  $('#lift').classList.toggle('on', !!d);
  if (d) {
    const y = (p) => (d.sense > 0 ? 1 - p : p) * 100, p0 = y(0), b = y(d.p);
    $('#lift b').style.top = b + '%'; $('#lift i').style.top = y(d.want ?? d.p) + '%';
    $('#lift u').style.top = Math.min(p0, b) + '%'; $('#lift u').style.height = Math.abs(p0 - b) + '%';
    const go = d.deep ? -d.sense : d.sense;
    $('#lift em').textContent = d.rep ? (go > 0 ? 'Monte le doigt' : 'Descends le doigt') : d.to.nom;
  }
  // élan : le cercle se referme sur l'instant où il faut toucher
  const h = r.human && s === 'dyn' ? r.dyn?.hits.find((x) => x.q === null) : null, left = h ? h.t - a.t : 9;
  $('#ring').classList.toggle('on', !!h && left < .85);
  if (h) { $('#ring i').style.transform = `scale(${1 + Math.max(-.12, left) * 2.1})`; $('#ring b').textContent = h.t === r.dyn.catchAt ? 'Rattrape' : r.dyn.f.exit && h === r.dyn.hits[1] ? 'Réception' : r.dyn.f.free ? 'Lâche' : 'Pousse'; }
  const w = holding && r.human && !r.over ? r.ways() : {}, key = holding ? r.fig.id : '';
  $('#ways').classList.toggle('on', !!(w.up || w.down));
  if ((w.up || w.down) && $('#ways').dataset.k !== key) {
    $('#ways').dataset.k = key;
    $('#ways').innerHTML = (w.up ? `<span>${w.up.nom}<svg viewBox="0 0 24 24"><path d="M12 20V4M5 11l7-7 7 7"/></svg></span>` : '') + (w.down ? `<span>${w.down.nom}<svg viewBox="0 0 24 24"><path d="M12 4v16M5 13l7 7 7-7"/></svg></span>` : '');
  }
  $('#energy i').style.transform = `scaleX(${clamp(r.energy / 100, 0, 1)})`;
  $('#energy u').style.width = (1 - r.reserve) * 100 + '%';
  $('#energy').classList.toggle('lowe', r.energy < 25);
  if (r.session) { $('#time').textContent = r.session.sec ? Math.ceil(Math.max(0, r.session.sec - r.session.t)) : Math.floor(r.session.t); $('#sHim').textContent = r.session.id === 'force' ? Math.round(r.session.score) : ''; }
  else if (!r.free) {
    const t = Math.ceil(r.left);
    $('#time').textContent = t;
    $('#time').classList.toggle('end', t <= 10);
    if (r.live && !r.over && t === 10 && !lastTen) { lastTen = true; say('dix', 2); }
  }
  $('#chain').classList.toggle('on', r.chain > 1);
  if (r.chain > 1) $('#chain').innerHTML = `Combo ${r.chain}<small>${[['stat', 'Tenue'], ['dyn', 'Élan'], ['force', 'Force']].map(([k, n]) => `<i class="${r.links.some((x) => x.kind === k) ? 'on' : ''}">${n}</i>`).join('')}</small>`;
  breathT -= dt; chantT -= dt;
  if (breathT < 0 && r.live) { breathT = 1.9 - a.fatigue; if (a.fatigue > .25) sound.breath(a.fatigue); }
  if (chantT < 0 && !r.free && s === 'hold' && a.fatigue > .5) { chantT = 11; sound.chant(); world.cheer(.5); say(pick(['t1', 't2', 'h3'])); }
}
function scores() {
  if (!game?.a) return;
  $('#sMe').textContent = Math.round(total(game.a));
  $('#sHim').textContent = game.b ? Math.round(total(game.b)) : '';
}

// le speaker reconnaît ce qu'il voit
function call(f, q, chain, label) {
  const id = f.id;
  if (label === 'Muscle-up') return say('x_mu');
  if (/press/i.test(label || '')) return say('x_press');
  const k = f.kind === 'dyn' ? (/giant/.test(id) ? 'x_giant' : /360|540|720|900/.test(id) ? 'x_360' : 'x_salto') : f.kind === 'rep' ? (/push_90/.test(id) ? 'x_90' : /press/.test(id) ? 'x_press' : /pull|raise/.test(id) ? 'x_pull' : /push/.test(id) && !/hs/.test(id) ? 'x_push' : 'x_rep')
    : /2f/.test(id) ? 'x_2f' : /_th/.test(id) ? 'x_th' : /_oa/.test(id) ? 'x_bras' : /malt/.test(id) ? 'x_malt' : /cross|inv/.test(id) ? 'x_croix' : /vic/.test(id) ? 'x_vic' : /sat/.test(id) ? 'x_sat' : /manna/.test(id) ? 'x_manna'
    : /^(r_)?fl(_strad|_half|_wide)?$/.test(id) ? 'x_fl' : /^(r_)?bl(_strad|_wide)?$/.test(id) ? 'x_bl' : /^(b_|s_|r_)?pl(_sup)?$/.test(id) ? 'x_pl' : /hs/.test(id) ? 'x_hs' : null;
  if (chain >= 5 && Math.random() < .5) return say(pick(['k1', 'k2', 'k3']));
  if (k && Math.random() < .8) return say(f.niv >= 9 ? [k, pick(['h5', 'h6', 'h7', 'h8'])] : k);
  if (f.niv >= 5 && Math.random() < .5) say(q > .85 ? pick(['h2', 'h4']) : pick(['h1', 'h3']));
}

// réactions communes au joueur et à l'adversaire
function handler(human, r) {
  return (ev, d) => {
    const R = r(), at = () => { const J = R.athlete.J, o = R.athlete.offset; return J ? [J.hand_l.x + o.x, J.hand_l.y + o.y, J.hand_l.z + o.z, J.hand_r.x + o.x] : null; };
    const chalk = () => { const p = at(); if (p) { world.puff(p[0], p[1], p[2], 9); world.puff(p[3], p[1], p[2], 9); } };
    const dust = () => { const J = R.athlete.J, o = R.athlete.offset; world.puff(J.foot_l.x + o.x, .04, J.foot_l.z + o.z, 12, [.75, .7, .66], .7); world.puff(J.foot_r.x + o.x, .04, J.foot_r.z + o.z, 12, [.75, .7, .66], .7); };
    if (ev === 'ready') { sound.grip(); chalk(); if (human) { if (tab !== R.app) { tab = R.app; buildDeck(R); } markDeck(R); } }
    if (ev === 'go') { d.kind === 'dyn' && R.dyn ? sound.whoosh(.7) : sound.creak(); if (human) markDeck(R); }
    if (ev === 'arrive') {
      sound.creak();
      if (human) markDeck(R);
      if (d.niv >= 8) { world.cheer(.6); sound.cheer(.35); if (!R.free) slowmo = .55; }
    }
    if ((ev === 'rest' || ev === 'stand') && human) markDeck(R);
    if (ev === 'second' && d <= 5) sound.tick(d);
    if (ev === 'hit' && human) { if (d > .5) { sound.good(d > .9 ? 3 : 1); navigator.vibrate?.(15); } sound.whoosh(); pop(d > .9 ? 'Pile au bon moment' : d > .6 ? 'Bien' : d > 0 ? 'Limite' : 'Trop tard', '', d < .4); if (R.dyn?.f.free) slowmo = .5; }
    if (ev === 'apps' && human) { goal('apps', 1); }
    if (ev === 'combo' && human && d.n > 2) pop(`Combo de ${d.n}`, `+${Math.round(d.pts)}  combos`);
    if (ev === 'award') {
      const n = d.f.niv;
      if (human || d.kind === 'stat' || d.f.kind === 'dyn') pop(d.label || d.f.nom, R.free ? grade(d.q) : d.pts ? `+${Math.round(d.pts)}  ${grade(d.q)}` : 'Déjà faite, ne compte plus');
      if (human) sound.good(R.chain - 1);
      world.cheer(.25 + n * .07); sound.cheer(.05 + n * .06);
      if (!R.free) call(d.f, d.q, R.chain, d.label);
      if (n >= 7) (R.athlete === me ? him : me).cheer();
      if (human) { if (!R.free) { save.c.combo = Math.max(save.c.combo, R.chain); goal('combo', R.chain); } if (!freeAll) gainXp(n * (R.free ? .5 : 1.2) * d.q); }
      scores();
      if (human) markDeck(R);
    }
    if (ev === 'held' && human) {
      const k = d.form > .55 ? 1 : .4;
      practise(d.f, d.dt * k); save.c.sec += d.dt; goal('hold', d.dt, d.f.id);
      if (R.session?.id === 'equi') R.session.score += d.dt * k * (.7 + d.f.niv * .1);
      if (R.hold > (save.rec[d.f.id] || 0)) { if (!R.recSaid && (save.rec[d.f.id] || 0) >= 3) { R.recSaid = 1; pop('Record personnel', d.f.nom); } save.rec[d.f.id] = R.hold; }
    }
    if (ev === 'repDone' && human) { practise(d.f, d.q > .5 ? 1 : .4); save.c.reps++; goal('rep', 1, d.f.id); if (R.session?.id === 'force') { R.session.score += d.f.niv * d.q; } }
    if (ev === 'dynDone' && human) { practise(d.f, d.q > .5 ? 1 : .5); save.c.dyn++; goal('dyn', 1); if (d.f.exit) save.rec[d.f.id] = 1; }
    if (ev === 'dynDone') { if (d.f.exit) { sound.land(); dust(); shake = .035; } else { sound.grip(); chalk(); } sound.gasp(); }
    if (ev === 'low' && human) { const L = $('#lift'); L.classList.remove('hit'); void L.offsetWidth; L.classList.add('hit'); sound.tick(4); sound.breath(.7); navigator.vibrate?.(12); }
    if (ev === 'drive' && human) { sound.creak(); sound.breath(.5); }
    if (ev === 'short' && human && !R.free) pop('Non validée', 'Il faut 2 secondes de tenue', true);
    if (ev === 'fall') {
      sound.bad(); shake = .06; if (!R.free) say(pick(['f1', 'f2', 'f3']));
      if (human) { pop('Raté', d === 'energy' ? 'Plus d’endurance : pense à souffler' : d === 'lache' ? 'Barre manquée' : 'Équilibre perdu', true); navigator.vibrate?.(120); if (R.session) R.session.falls = (R.session.falls || 0) + 1; }
      else pop('Raté', R.rival.nom, true);
    }
    if (ev === 'queue' && human) markDeck(R);
    if (ev === 'left') { sound.land(); }
    if (ev === 'time') { sound.bell(); if (!R.free) say('temps', 2); }
  };
}

function makeRound(o) {
  let r = null;
  r = new Round({ ...o, on: handler(o.human, () => r || o) });
  r.decks = o.decks; r.session = o.session; r.noRest = o.noRest;
  return r;
}
let current = null;
const SPOT = [-2.5, -1.75, 46];
function runRound(o) {
  return new Promise((res) => {
    const a = o.athlete, other = a === me ? him : me, z = APPS[o.apps[0]].pos[2];
    if (!o.free) other.idle(...SPOT); else other.idle(-40, 0, 0);
    world.show(o.free ? o.apps : ['bar', 'para', ...o.apps]);
    if (o.enter) { a.idle(-1.75, z - 1.25, 55); a.update(0); }
    focus = a; tab = o.apps[0]; lastTen = false; chantT = 6;
    current = makeRound(o);
    current.done = res;
    a.update(0);
    shot(o.human ? 'play' : 'show', o.human ? 'play' : 'show', .52, .05);
    $('#hud').hidden = false; $('#pauseB').hidden = false;
    $('#hud').classList.toggle('watch', !o.human);
    warp = 1; $('#fast').textContent = 'Accélérer';
    buildDeck(current);
    document.querySelector('.who.me').classList.toggle('act', o.human);
    document.querySelector('.who.him').classList.toggle('act', !o.human);
    if (o.human) markDeck(current);
  });
}
$('#fast').onclick = () => { warp = warp === 1 ? 4 : 1; $('#fast').textContent = warp === 1 ? 'Accélérer' : 'Vitesse normale'; };

// ---------- commandes ----------
let drag = null, pinch = null;
const touches = new Map(), cv = $('#c');
cv.addEventListener('pointerdown', (e) => {
  sound.start();
  touches.set(e.pointerId, e);
  cv.setPointerCapture?.(e.pointerId);
  if (current?.human && !paused) { current.tap(); if (!drag) current.touch(0); }
  if (!drag || !current?.human) drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, id: e.pointerId };
  if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: cam.zoom }; }
});
addEventListener('pointermove', (e) => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
  if (!drag || drag.id !== e.pointerId) return;
  if (current?.human) { current.u = clamp((e.clientX - drag.x) / 75, -1.15, 1.15); current.fy = (drag.y - e.clientY) / (isLand() ? 130 : 165); return; }
  if (cam.mode !== 'orbit') return;
  if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; cam.zoom = clamp(pinch.z * pinch.d / Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), .5, 1.6); return; }
  cam.az += (e.clientX - drag.lx) * .008; cam.el = clamp(cam.el + (e.clientY - drag.ly) * .006, -.35, 1.2);
  drag.lx = e.clientX; drag.ly = e.clientY;
});
const up = (e) => { touches.delete(e.pointerId); if (touches.size < 2) pinch = null; if (drag?.id === e.pointerId) { drag = null; if (current) { current.u = 0; current.release(); } } };
addEventListener('pointerup', up);
addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { if (cam.mode === 'orbit') cam.zoom = clamp(cam.zoom * (1 + e.deltaY * .001), .5, 1.6); }, { passive: true });
const keys = {};
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.key] = 1;
  if (current?.human && !paused) {
    if (e.key === ' ') { e.preventDefault(); current.tap(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const s = e.key === 'ArrowUp' ? 1 : -1, w = current.ways();
      if (!current.d && current.state === 'hold' && (s > 0 ? w.up : w.down)) current.begin(s > 0 ? w.up : w.down, s);
      if (current.d) current.goal = current.d.sense === s ? 1 : 0;
    }
    const n = +e.key; if (n >= 1 && n <= 9) { const b = $('#deck').children[n - 1]; if (b) { current.choose(FIGS[b.dataset.id]); markDeck(current); } }
  }
  if (e.key === 'Escape') window.__back();
});
addEventListener('keyup', (e) => { keys[e.key] = 0; if (current && /ArrowUp|ArrowDown/.test(e.key)) current.goal = null; });
// bouton retour du téléphone : ferme l'écran ouvert, met en pause, ou rend la main (false) depuis l'accueil
window.__back = () => {
  if (paused) { togglePause(false); return true; }
  if (current) { togglePause(true); return true; }
  const b = $('#bk') || $('#menu'); if (b) { b.click(); return true; }
  return !$('#car');
};
window.__pause = () => { if (current && !paused) togglePause(true); sound.hold(true); };
window.__resume = () => sound.hold(false);

// ---------- écrans ----------
const scr = $('#screen');
function screen(html, cls = '') {
  scr.className = 'on ' + cls;
  scr.innerHTML = html;
  scr.scrollTop = 0;
  scr.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { sound.start(); sound.tap(); }));
}
const closeScreen = () => { scr.className = ''; scr.innerHTML = ''; };
const on = (sel, fn) => scr.querySelectorAll(sel).forEach((b) => b.addEventListener('click', () => fn(b)));
const back = (title) => `<div class="head"><button class="bk" id="bk" aria-label="Retour">${ARROW}</button><h2>${title}</h2></div>`;
const it = (f, extra = '', cls = '') => `<button class="it ${cls}" data-id="${f.id}"><span class="lv">${f.niv}</span><b>${f.nom}<small>${f.kind === 'dyn' ? 'Élan, à rattraper au bon moment' : f.kind === 'rep' ? 'Répétitions' : 'Statique'}</small></b>${extra}</button>`;
const meter = (v, cls = '') => `<span class="mt ${cls}"><i style="width:${clamp(v, 0, 1) * 100}%"></i></span>`;
const xpBar = () => { const l = level(), a = D.xpFor(l), b = D.xpFor(l + 1); return `<div class="xp"><b>${l}</b><span><em>${D.rang(l)}</em>${meter((save.xp - a) / (b - a))}<small>${save.xp - a} sur ${b - a} pour le niveau ${l + 1}</small></span></div>`; };

function togglePause(v = !paused) {
  if (!current && !paused) return;
  paused = v;
  document.body.classList.toggle('pausing', v);
  if (!v) { closeScreen(); return; }
  const tr = current?.free || current?.session;
  screen(`<div class="sp"></div><div class="card"><h2>Pause</h2><div class="menu" style="margin-top:14px"><button class="btn main mid" id="go">Reprendre</button><div class="row"><button class="btn mid" id="snd"></button><button class="btn mid" id="mus"></button></div><button class="btn mid" id="quit">${tr ? 'Arrêter la séance' : 'Abandonner'}</button></div></div><div class="sp"></div>`);
  const lab = () => { $('#snd').textContent = 'Son : ' + (save.sound ? 'activé' : 'coupé'); $('#mus').textContent = 'Musique : ' + (save.music ? 'activée' : 'coupée'); };
  lab();
  on('#go', () => togglePause(false));
  on('#snd', () => { save.sound = !save.sound; sound.setOn(save.sound); lab(); store(); });
  on('#mus', () => { save.music = !save.music; sound.setMusic(save.music); lab(); store(); });
  on('#quit', () => { paused = false; document.body.classList.remove('pausing'); const s = current?.session; if (s) { closeScreen(); endSession(); return; } endAll(); store(); home(); });
}
$('#pauseB').onclick = () => togglePause(true);
document.addEventListener('visibilitychange', () => { if (document.hidden) window.__pause(); else window.__resume(); });

function endAll() {
  current = null; game = null; warp = 1;
  $('#hud').hidden = true; $('#pauseB').hidden = true; $('#ring').classList.remove('on');
  $('#pops').replaceChildren(); popQ.length = 0;
  me.idle(0, 0, 60); him.idle(...SPOT);
}
const goTo = (lieu, titre) => { world.titre = titre; if (world.id !== lieu || world.shown !== titre) { world.load(lieu); world.shown = titre; } };

let demo = null;
function home() {
  endAll(); freeAll = false; news = [];
  goTo('parc', 'Street workout battle');
  sound.track('parc', 0);
  demoStart(['fl', 'fl_strad', 'bl', 'fl_pull', 'd_360'], ['bar', 'para']);
  shot('menu', 'menu', .45, .04, 1.02);
  const c = D.CUPS[save.cup], obj = objectives();
  screen(`<h1>TENUE</h1><p>Street workout, en battle</p>${xpBar()}<div class="sp"></div><div class="obj">${obj.map((o) => `<div class="${o.v >= o.n ? 'ok' : ''}"><span>${o.txt}</span>${meter(o.v / o.n)}</div>`).join('')}</div><div class="menu">
    <button class="btn main" id="car">Carrière<small>${c.nom}, ${save.days > 0 && !save.phase ? `dans ${save.days} jour${save.days > 1 ? 's' : ''}` : D.PHASE[save.phase].toLowerCase()}</small></button>
    <button class="btn" id="tr">Figures<small>${LIST.filter((f) => unlocked(f.id)).length} sur ${LIST.length} débloquées</small></button>
    <button class="btn" id="free">Duel libre<small>Toutes les figures, tous les lieux</small></button>
    <div class="row"><button class="btn mid" id="pro">Mon athlète</button><button class="btn mid" id="opt">Réglages</button></div></div>`, 'side');
  on('#car', career); on('#free', freeMenu); on('#tr', catalogue); on('#pro', profile); on('#opt', options);
}
function demoStart(ids, apps) {
  const f = FIGS[ids[0]]; world.show(apps || f.app);
  me.app = f.app; me.offset.fromArray(APPS[f.app].pos); me.fig = f.kind === 'dyn' ? RESTS[f.app] : f; me.track = null; me.mode = 'hold'; me.since = 0; me.err = 0; me.effort = 0; me.fatigue = 0; me.tension = .9; me.speed = 1; me.falling = false;
  me.update(0);
  focus = me;
  demo = { ids, i: 0, t: f.kind === 'dyn' ? 2.4 : 0 };
  moveCam(0, true);
}
function demoTick(ev, dt) {
  const d = demo, f = me.fig;
  if (ev === 'arrive' && f.kind === 'rep') { me.startRep(); d.reps = 0; }
  if (ev === 'arrive' && f.rest && d.want) { me.launch(d.want); d.want = null; return; }
  if (ev === 'low') me.repUp();
  if (ev === 'top') { d.reps = (d.reps || 0) + 1; if (d.ids.length === 1 || d.reps < 3) me.startRep(); else d.t = 9; }
  if (ev === 'left' || me.mode === 'left') { d.t += dt; if (d.t > 4.5) { me.start(me.app); d.t = 0; } return; }
  if (me.mode === 'hold') {
    d.t += dt;
    if (f.kind === 'rep' && d.ids.length === 1) { if (d.t > .6) { me.startRep(); d.t = 0; } } else if (d.t > (f.rest ? .5 : 3)) {
      d.t = 0; if (d.ids.length > 1) d.i = (d.i + 1) % d.ids.length;
      const n = FIGS[d.ids[d.i]];
      if (n.kind === 'dyn') { if (f.rest) me.launch(n); else { d.want = n; me.go(RESTS[me.app]); } } else if (n !== f) me.go(n);
    }
  }
}

// ---------- carrière : s'entraîner, puis aller au contest ----------
function sceneMe(az = 1.05, v = 'body') { endAll(); demo = null; world.show([]); him.idle(-40, 0, 0); focus = me; me.update(0); shot('orbit', v, az, .04, isLand() ? 1.3 : v === 'hero' ? 2.3 : 1.75); }
const STATN = { force: 'Force', endu: 'Endurance', equi: 'Équilibre' };
function career() {
  freeAll = false; news = [];
  const c = D.CUPS[save.cup], train = save.days > 0;
  goTo('parc', 'Street workout battle'); sound.track('parc', 0);
  sceneMe(1.05, 'hero');
  const st = Object.entries(STATN).map(([k, n]) => `<div class="st"><b>${n}</b>${meter(save.stats[k] / 10, 'big')}<em>${save.stats[k].toFixed(1)}</em></div>`).join('');
  screen(`${back(c.nom)}<p>${VENUES[c.lieu].nom} · ${c.apps.map((a) => APPS[a].nom.toLowerCase()).join(', ')}</p><div class="sp"></div><div class="card roll">
    <div class="count"><b>${train ? save.days : 'Jour J'}</b><span>${train ? `jour${save.days > 1 ? 's' : ''} avant ${save.phase ? 'ta prochaine chance : ' + D.PHASE[save.phase].toLowerCase() : 'le contest'}` : `${D.PHASE[save.phase]}`}</span></div>
    <div class="st"><b>Forme</b>${meter(save.forme / 100, 'big ' + (save.forme < 45 ? 'low' : 'ok'))}<em>${Math.round(save.forme)} %</em></div>${st}
    ${train ? `<h3>Aujourd’hui</h3><div class="grid2">${Object.entries(D.SEANCES).map(([k, s]) => `<button class="btn sm" data-s="${k}">${s.nom}<small>${s.txt}</small></button>`).join('')}<button class="btn sm" id="rest">Repos<small>Tu récupères 45 % de forme.</small></button></div>` : ''}
    <div class="row" style="margin-top:12px"><button class="btn mid" id="arb">Tableau</button><button class="btn main mid" id="go">${train ? 'Y aller maintenant' : 'Entrer en scène'}</button></div></div>`, 'view side');
  on('#bk', home); on('#arb', () => bracket(career));
  on('[data-s]', (b) => { if (save.forme < 15) { pop('Trop fatigué', 'Prends un jour de repos', true); return; } sessionMenu(b.dataset.s); });
  on('#rest', () => { save.forme = Math.min(100, save.forme + 45); save.days--; store(); career(); });
  on('#go', compete);
}
async function compete() {
  const c = D.CUPS[save.cup];
  save.days = 0; if (!save.phase || save.reserve === null) save.reserve = .62 + .38 * save.forme / 100;
  store();
  if (!save.phase && !save.seen[c.id]) { await talk(c.intro, c.lieu); save.seen[c.id] = 1; store(); }
  if (!save.phase) prepare({ lieu: c.lieu, apps: c.apps, title: D.PHASE[0], career: true, qualif: true });
  else prepare({ lieu: c.lieu, apps: c.apps, rival: D.RIVALS[c.rivals[save.phase - 1]], title: D.PHASE[save.phase], career: true });
}
function talk([who, txt], lieu) {
  return new Promise((res) => {
    if (lieu) goTo(lieu, D.CUPS[save.cup].nom);
    endAll(); demo = null; world.show(['bar', 'para']); focus = me; me.update(0);
    shot('menu', 'talk', 1.1, .05, .8);
    screen(`<div class="sp"></div><div class="card"><h3 style="margin-top:0">${who}</h3><p class="talk">${txt}</p><button class="btn main mid" id="ok">Continuer</button></div>`, 'side');
    on('#ok', () => { closeScreen(); res(); });
  });
}
const short = (n) => n.split(' ').slice(-1)[0];
function bracket(then) {
  const c = D.CUPS[save.cup], F = D.field(save.cup), [a, b, d] = F, x = F.slice(3).sort((m, n) => n.niv - m.niv), p = save.phase;
  const R1 = [['Toi', a], [x[0], b], [d, x[1]], [x[2], x[3]]], R2 = [['Toi', b], [d, x[2]]], R3 = [['Toi', d]];
  const nm = (m) => (m === 'Toi' ? 'Toi' : short(m.nom)), show = (k) => p >= k;
  const box = ([m, n], k, win) => `<div class="m ${m === 'Toi' && p === k ? 'now' : ''}"><span class="${show(k + 1) && win === m ? 'w' : ''}">${show(k) ? nm(m) : 'À venir'}</span><span class="${show(k + 1) && win === n ? 'w' : ''}">${show(k) ? nm(n) : 'À venir'}</span></div>`;
  screen(`${back('Tableau')}<p>${c.nom}. ${p ? 'Huit qualifiés sur seize engagés.' : 'Seize engagés. Les huit meilleurs scores des qualifications entrent dans le tableau.'}</p><div class="tree"><div><h3>Quarts</h3>${R1.map((m) => box(m, 1, m[0] === 'Toi' ? 'Toi' : m === R1[1] ? b : m === R1[2] ? d : x[2])).join('')}</div><div><h3>Demies</h3>${R2.map((m) => box(m, 2, m[0] === 'Toi' ? 'Toi' : d)).join('')}</div><div><h3>Finale</h3>${R3.map((m) => box(m, 3, 'Toi')).join('')}</div></div>
    <h3>Engagés</h3><div class="list cols">${[{ nom: 'Toi', niv: level(), me: 1 }, ...F].map((r) => `<div class="tr ${r.me ? 'mine' : ''}"><span class="lv">${r.me ? '★' : r.niv}</span><b>${r.nom}<small>${r.me ? D.rang(level()) : r.style || 'Engagé du circuit'}</small></b></div>`).join('')}</div>`, 'solid');
  on('#bk', then);
}

// ---------- séances ----------
function sessionMenu(k) {
  const s = D.SEANCES[k], groups = Object.keys(APPS).map((a) => [a, LIST.filter((f) => f.app === a && unlocked(f.id) && (k === 'force' ? f.kind === 'rep' : k === 'endu' ? f.kind !== 'dyn' : f.kind === 'hold')).sort((x, y) => y.niv - x.niv)]).filter(([, l]) => l.length);
  screen(`${back(s.nom)}<p>${s.txt} Une figure plus dure rapporte plus, si tu la tiens proprement.${save.best[k] ? ` Ton record : ${Math.round(save.best[k])}${k === 'force' ? ' points' : ' s'}.` : ''}</p><h3>Choisis ton agrès</h3><div class="list cols">${groups.map(([a, l]) => `<button class="it" data-a="${a}"><b>${APPS[a].nom}<small>${l.slice(0, 3).map((f) => f.nom).join(', ')}</small></b></button>`).join('')}</div>`, 'solid');
  on('#bk', career);
  on('[data-a]', (b) => runSession(k, b.dataset.a, groups.find(([a]) => a === b.dataset.a)[1]));
}
function runSession(k, app, list) {
  const s = D.SEANCES[k], ids = list.slice(0, 8).map((f) => f.id);
  closeScreen(); endAll(); demo = null; news = []; sound.track('parc', 1);
  $('#nMe').textContent = s.nom; $('#sMe').textContent = ''; $('#nHim').textContent = k === 'force' ? 'Points' : ''; $('#sHim').textContent = ''; $('#phase').textContent = k === 'endu' ? 'secondes' : 'restantes';
  runRound({ athlete: me, apps: [app], stats: emptyStats(), traits: save.stats, time: 600, ease: save.ease, human: true, decks: { [app]: ids }, free: k !== 'endu', reserve: .55 + .45 * save.forme / 100, can: unlocked, noRest: k === 'endu', session: { id: k, sec: s.sec, t: 0, score: 0 } });
  $('#time').classList.remove('end');
  banner(s.nom, k === 'endu' ? 'Enchaîne sans t’arrêter' : '60 secondes', 1300);
}
function tickSession(r, dt) {
  const s = r.session;
  if (!r.live || r.over) return;
  if (s.id !== 'endu' || r.state !== 'rest' || s.t > 0) s.t += dt;
  if ((s.sec && s.t >= s.sec) || (s.id === 'endu' && ((s.falls || 0) >= 1 || (s.t > 8 && r.state === 'rest' && r.restT > 3)))) endSession();
}
function endSession() {
  const r = current; if (!r) { home(); return; }
  const s = r.session, S = D.SEANCES[s.id], score = s.id === 'endu' ? s.t : s.score, v = save.stats[S.stat], tired = save.forme < 35 ? .55 : 1;
  const k = { force: score / (14 + 7 * v), endu: score / (18 + 5 * v), equi: score / (16 + 5 * v) }[s.id];
  const gain = score < 1 ? 0 : Math.max(.03, .62 * (1 - Math.exp(-k)) * (1.08 - v / 11) * tired), rec = score > (save.best[s.id] || 0);
  save.stats[S.stat] = Math.min(10, v + gain); if (rec) save.best[s.id] = score;
  save.forme = Math.max(0, save.forme - S.cost); save.days = Math.max(0, save.days - 1); save.c.sea++;
  goal('sea', 1); gainXp(12 + Math.min(60, score * .5)); trophies(); store();
  sound.bell(); sound.track('parc', 0); closeScreen();
  const list = news.slice(); sceneMe(.8, 'hero'); me.cheer();
  screen(`<h2>Séance terminée</h2><p>${s.id === 'force' ? `${Math.round(score)} points de force` : s.id === 'endu' ? `${score.toFixed(0)} secondes sans souffler` : `${score.toFixed(0)} points de tenue propre`}${rec ? ', nouveau record' : ''}.</p><div class="sp"></div><div class="card roll"><div class="st"><b>${STATN[S.stat]}</b><span class="mt big two"><i style="width:${v * 10}%"></i><u style="left:${v * 10}%;width:${gain * 10}%"></u></span><em>+${gain.toFixed(2)}</em></div><div class="st"><b>Forme</b>${meter(save.forme / 100, 'big ' + (save.forme < 45 ? 'low' : 'ok'))}<em>${Math.round(save.forme)} %</em></div>${tired < 1 ? '<p>Tu étais trop fatigué : le corps progresse moins. Pense au repos.</p>' : ''}${newsHtml(list)}${xpBar()}<button class="btn main mid" id="menu">Continuer</button></div>`, 'view side');
  on('#menu', career);
}
const newsHtml = (l) => (l.length ? `<div class="news">${l.slice(0, 5).map(([a, b]) => `<div><b>${a}</b><small>${b}</small></div>`).join('')}</div>` : '');

// ---------- duel libre et préparation ----------
const FORMATS = [['bar', 'para'], ['bar', 'sol'], ['bar', 'para', 'sol'], ['bar', 'sol', 'rings'], ['rings'], ['bar']];
const free = { rival: 'yanis', lieu: 'plage', fmt: 0 };
function freeMenu() {
  freeAll = true;
  const draw = () => {
    screen(`${back('Duel libre')}<h3 style="margin-top:4px">Adversaire</h3><div class="list cols">${Object.entries(D.RIVALS).filter(([k]) => k !== 'yanis2').map(([k, r]) => `<button class="it ${free.rival === k ? 'sel' : ''}" data-r="${k}"><span class="lv">${r.niv}</span><b>${r.nom}<small>${r.style}</small></b></button>`).join('')}</div>
      <h3>Lieu</h3><div class="list cols">${Object.entries(VENUES).map(([k, v]) => `<button class="it ${free.lieu === k ? 'sel' : ''}" data-l="${k}"><b>${v.nom}</b></button>`).join('')}</div>
      <h3>Agrès</h3><div class="list cols">${FORMATS.map((f, i) => `<button class="it ${free.fmt === i ? 'sel' : ''}" data-f="${i}"><b>${f.map((a) => APPS[a].nom).join(', ')}<small>${f.length > 1 ? 'Tu passes de l’un à l’autre pendant le passage' : 'Un seul agrès'}</small></b></button>`).join('')}</div><div style="height:16px"></div><button class="btn main mid stick" id="go">Préparer mon passage</button>`, 'solid');
    on('#bk', home);
    const keep = (fn) => (b) => { const y = scr.scrollTop; fn(b); draw(); scr.scrollTop = y; };
    on('[data-r]', keep((b) => (free.rival = b.dataset.r)));
    on('[data-l]', keep((b) => (free.lieu = b.dataset.l)));
    on('[data-f]', keep((b) => (free.fmt = +b.dataset.f)));
    on('#go', () => prepare({ lieu: free.lieu, apps: FORMATS[free.fmt], rival: D.RIVALS[free.rival], title: 'Duel libre' }));
  };
  draw();
}
function prepare(m) {
  let app = m.apps[0];
  const draw = () => {
    const pool = LIST.filter((f) => f.app === app && has(f.id)).sort((a, b) => b.niv - a.niv), deck = [...deckOf(app)];
    screen(`${back(m.rival ? `${m.title} : ${m.rival.nom}` : m.title)}<p>${m.rival ? `${m.rival.style}. Difficulté maîtrisée : ${m.rival.niv} sur 10.` : 'Un passage de 60 secondes, seul devant les juges. Les huit meilleures notes passent.'} Choisis jusqu’à 8 figures par agrès. Une figure déjà faite ne compte plus.</p><div class="seg">${m.apps.map((a) => `<button data-a="${a}" class="${a === app ? 'on' : ''}">${APPS[a].court}<small>${deckOf(a).length}</small></button>`).join('')}</div><div class="list cols">${pool.map((f) => it(f, '', deck.includes(f.id) ? 'sel' : '')).join('')}</div><div style="height:16px"></div><div class="row stick"><button class="btn mid" id="auto">Auto</button><button class="btn main mid" id="go">Au battle</button></div>`, 'solid');
    on('#bk', () => (m.career ? career() : freeMenu()));
    on('[data-a]', (b) => { app = b.dataset.a; draw(); });
    on('.it', (b) => {
      const k = deck.indexOf(b.dataset.id);
      if (k >= 0) { if (deck.length < 2) return; deck.splice(k, 1); } else if (deck.length < 8) deck.push(b.dataset.id); else return;
      b.classList.toggle('sel', k < 0);
      save.decks[deckKey(app)] = [...deck]; scr.querySelector('.seg .on small').textContent = deck.length; store();
    });
    on('#auto', () => { for (const a of m.apps) save.decks[deckKey(a)] = autoDeck(a, has); store(); draw(); });
    on('#go', async () => { if (!save.tuto) await tutorial(); if (m.qualif) qualif(m); else battle(m); });
  };
  draw();
}
function tutorial() {
  return new Promise((res) => {
    const T = [['Tenir', 'En position, une aiguille bouge sur la jauge. Pose ton pouce sur la scène et glisse à gauche ou à droite pour la garder au centre. À 2 secondes, la figure est validée.'],
      ['Bouger au doigt', 'Glisse vers le haut ou le bas et ton athlète suit : en planche, monte pour le press, descends pour plier les bras. Pour les push-up et les pull-up, c’est toi qui fais chaque répétition.'],
      ['Lâcher la barre', 'Sur les élans, un cercle se referme. Touche la scène quand il arrive sur l’anneau : une fois pour lâcher, une fois pour rattraper. Trop tard, et tu tombes.'],
      ['Changer d’agrès', 'Touche un autre agrès au-dessus de tes figures : ton athlète descend, marche jusque-là et reprend. La variété monte ta note de créativité, mais le chrono tourne.'],
      ['Enchaîner', 'Trois éléments liés font un combo. Mélange tenue, élan et force : c’est là que les juges montent leur note. Choisis la suite pendant le balancier, elle part toute seule au bon moment. Surveille ton endurance : quand elle baisse, tes jambes tombent, tu trembles et ta note suit. À zéro, tu lâches.']];
    let i = 0;
    const draw = () => {
      screen(`<div class="sp"></div><h2>${T[i][0]}</h2><p class="talk">${T[i][1]}</p><div class="sp"></div><p>${i + 1} sur ${T.length}</p><button class="btn main mid" id="ok" style="margin-top:8px">${i < T.length - 1 ? 'Suite' : 'Compris'}</button>`, 'solid');
      on('#ok', () => { if (++i < T.length) draw(); else { save.tuto = true; store(); res(); } });
    };
    draw();
  });
}

// ---------- battle ----------
const TIME = 45;
async function enterStage(m, lines, sub) {
  closeScreen(); demo = null; endAll(); news = [];
  goTo(m.lieu, m.career ? D.CUPS[save.cup].nom : 'Street workout battle');
  sound.track(m.lieu, 1);
  world.show(['bar', 'para', ...m.apps]); me.idle(-1.75, .5, 80); him.idle(m.rival ? -1.75 : -40, -.6, 80);
  if (m.rival) him.setLook(m.rival.look);
  me.update(0); him.update(0); focus = me; shot('menu', 'show', .1, .07, 1.5);
  world.cheer(1); sound.cheer(.8);
  const d = say(lines, 2);
  await banner(m.title, sub, Math.max(2200, Math.min(6500, d * 1000)));
}
const meRound = (m, g, traits, extra) => ({ athlete: me, apps: m.apps, stats: g.a, traits, time: TIME, ease: save.ease, human: true, enter: true, decks: Object.fromEntries(m.apps.map((a) => [a, deckOf(a)])), reserve: g.ra, can: has, ...extra });
async function qualif(m) {
  const g = (game = { m, a: emptyStats(), b: null, ra: save.reserve ?? 1 }), G = g;
  await enterStage(m, [D.CUPS[save.cup].id, 'qualif'], D.CUPS[save.cup].nom);
  game = G;
  $('#nMe').textContent = 'Toi'; $('#nHim').textContent = ''; $('#sHim').textContent = ''; scores(); $('#phase').textContent = 'Qualifs';
  const p = runRound(meRound(m, g, save.stats, { time: 60 })); game = G;
  sound.bell(); say(['moi', 'go'], 2); banner('À toi', 'Un seul passage', 1300);
  await p;
  if (game !== G) return;
  const mine = note45(cats(g.a));
  const T = [{ nom: 'Toi', s: mine, me: 1 }, ...D.field(save.cup).map((r) => ({ nom: r.nom, s: qScore(r) }))].sort((a, b) => b.s - a.s), rank = T.findIndex((x) => x.me) + 1, ok = rank <= 8;
  save.reserve = Math.min(1, current?.reserve ?? 1); if (ok) save.phase = 1; else save.days = 2;
  save.reserve = Math.min(1, .7 + .025 * save.stats.endu); gainXp(ok ? 60 : 20); trophies(); store();
  const list = news.slice(); endAll(); world.show([]); him.idle(-40, 0, 0); focus = me; me.idle(0, 0, 90); me.update(0); shot('result', 'hero', 0, .03, isLand() ? 1.2 : 2.3);
  say(ok ? ['qualifie', 'bruit'] : 'elimine', 2); world.cheer(ok ? 1 : .3); sound.cheer(ok ? 1 : .3); if (ok) { me.cheer(); world.confetti(); }
  screen(`<h2>${ok ? `Qualifié, ${rank}${rank === 1 ? 'er' : 'e'} sur 16` : `${rank}e sur 16`}</h2><div class="sp"></div><div class="card roll"><div class="rank">${T.map((x, i) => `<div class="${x.me ? 'mine' : ''} ${i === 7 ? 'cut' : ''}"><b>${i + 1}</b><span>${x.nom}</span><em>${x.s.toFixed(1)}</em></div>`).join('')}</div>${ok ? '' : '<p style="margin:10px 0">Il fallait finir dans les huit. Tu as deux jours pour progresser, puis tu repasses les qualifications.</p>'}${newsHtml(list)}<button class="btn main mid stick" id="menu" style="margin-top:12px">${ok ? 'Voir le tableau' : 'Retour à l’entraînement'}</button></div>`, 'view side');
  on('#menu', () => (ok ? bracket(career) : career()));
}
// note d'un passage seul : chaque catégorie sur 10, la créativité sur 5
const REF = { stat: 450, dyn: 130, force: 120, combo: 350, crea: 70 };
const note45 = (c) => CATS.reduce((a, [k, , max]) => a + max * (1 - Math.exp(-c[k] / REF[k])), 0);
// note attendue d'un engagé
const qScore = (r) => (4 + 3.3 * r.niv * (.7 + .35 * r.tech)) * (.92 + Math.random() * .16);
const rivalTraits = (r) => ({ force: r.niv * .9 + (r.tech - .75) * 9, endu: r.niv, equi: 5 });
async function battle(m) {
  const passes = m.career && save.phase === 3 ? 3 : 2;
  const g = { m, a: emptyStats(), b: emptyStats(), ra: m.career ? save.reserve ?? 1 : 1, rb: m.career ? 1 - (save.phase - 1) * (.13 - m.rival.niv * .01) : 1 };
  const nm = m.rival.key === 'yanis2' ? 'yanis' : m.rival.key;
  game = g;
  await enterStage(m, m.career ? [['', 'quart', 'demi', 'finale'][save.phase], 'n_' + nm] : ['libre', 'n_' + nm], `Toi contre ${m.rival.nom}`);
  if (!$('#hud').hidden && current) return;
  game = g;
  $('#nMe').textContent = 'Toi'; $('#nHim').textContent = m.rival.nom; scores();
  // en duel libre tout est débloqué : l'athlète a le niveau qui va avec
  const traits = m.career ? save.stats : Object.fromEntries(Object.entries(save.stats).map(([k, v]) => [k, Math.max(v, 6)]));
  const alive = () => game === g;
  const pass = async (n, label) => {
    for (const human of n % 2 ? [false, true] : [true, false]) {
      if (!alive()) return;
      $('#phase').textContent = label;
      const p = runRound(human ? meRound(m, g, traits)
        : { athlete: him, apps: m.apps, stats: g.b, traits: rivalTraits(m.rival), time: TIME, human: false, enter: true, rival: m.rival, reserve: g.rb });
      const R = current;
      sound.bell(); say([human ? 'moi' : 'n_' + nm, 'go'], 2);
      banner(human ? 'À toi' : m.rival.nom, label, 1300);
      await p;
      if (!alive()) return;
      // entre deux passages on récupère un peu, selon l'endurance
      if (human) g.ra = Math.min(1, R.reserve + .1 + .018 * traits.endu); else g.rb = Math.min(1, R.reserve + .1 + .015 * m.rival.niv);
      world.cheer(.9); sound.cheer(.7);
      await wait(900);
    }
  };
  for (let i = 0; i < passes; i++) { await pass(i, `Passage ${i + 1}/${passes}`); if (!alive()) return; }
  let v = verdict(g), extra = 0;
  while (v.res === 0 && extra < 2 && alive()) { extra++; say('egal', 2); await banner('Égalité', 'Passage décisif', 1800); await pass(extra, 'Décisif'); if (!alive()) return; v = verdict(g); }
  if (v.res === 0) v.res = total(g.a) >= total(g.b) ? 1 : -1;
  if (alive()) results(m, g, v, nm);
}
// Cinq juges se partagent les points de chaque catégorie entre les deux athlètes, au demi-point près, jamais à égalité.
export function verdict(g) {
  const A = cats(g.a), B = cats(g.b), jury = D.JURY.map(([nom, eye]) => ({ nom, eye, a: 0, b: 0 }));
  const rows = CATS.map(([k, n, max]) => {
    const row = { k, n, max: max * 5, a: 0, b: 0 }, s = A[k] + B[k];
    for (const j of jury) {
      if (!s) { j.a += max / 2; j.b += max / 2; row.a += max / 2; row.b += max / 2; continue; }
      const m = REF[k] * .1, p = clamp(.5 + ((A[k] + m) / (s + 2 * m) - .5) * (j.eye === k ? 1.35 : 1.1) + (Math.random() - .5) * .07, 0, 1);
      let a = Math.round(p * max * 2) / 2; if (a === max / 2) a += p >= .5 ? .5 : -.5;
      j.a += a; j.b += max - a; row.a += a; row.b += max - a;
    }
    return row;
  });
  const a = jury.reduce((t, j) => t + j.a, 0), b = 225 - a, won = rows.reduce((t, r) => t + Math.sign(r.a - r.b), 0);
  return { rows, jury, a, b, res: Math.sign(a - b) || Math.sign(won) };
}
const dec = (x) => (x % 1 ? x.toFixed(1).replace('.', ',') : String(x));
async function results(m, g, v, nm) {
  current = null;
  $('#hud').hidden = true; $('#pauseB').hidden = true;
  me.idle(0, .55, 90); him.idle(0, -.55, 90); world.show([]);
  him.u.uPump.value = me.u.uPump.value = .7; focus = me; me.update(0); him.update(0);
  shot('result', 'result', 0, .03, 1.5);
  const win = v.res > 0;
  say('juges', 2);
  screen(`<h2 id="ttl">Les juges délibèrent</h2><div class="sp"></div>${v.rows.map((r) => `<div class="judge"><span class="${r.a > r.b ? 'w' : ''}">${dec(r.a)}</span><b>${r.n}<i><u style="width:${r.a / r.max * 100}%"></u></i></b><span class="${r.b > r.a ? 'w' : ''}">${dec(r.b)}</span></div>`).join('')}<div class="judge tot"><span class="${v.res > 0 ? 'w' : ''}">${dec(v.a)}</span><b>Total</b><span class="${v.res < 0 ? 'w' : ''}">${dec(v.b)}</span></div><div class="jury">${v.jury.map((j) => `<div><em>${j.nom.split(' ')[0]}</em><b class="${j.a > j.b ? 'w' : ''}">${dec(j.a)}</b><b class="${j.b > j.a ? 'w' : ''}">${dec(j.b)}</b></div>`).join('')}</div><div id="after"></div>`, 'side');
  for (const j of scr.querySelectorAll('.judge')) { await wait(850); if (game !== g) return; j.classList.add('on'); sound.tick(3); }
  await wait(900);
  if (game !== g) return;
  $('#ttl').textContent = win ? 'Victoire' : `${m.rival.nom} l’emporte`;
  (win ? me : him).cheer(); world.cheer(1); sound.cheer(win ? 1 : .6); if (win) { sound.good(3); world.confetti(); }
  let line = `Plus long combo : ${g.a.long} éléments. Chutes : ${g.a.falls}.`, finalCup = null;
  if (win) { save.wins++; if (!g.a.falls) save.c.clean++; }
  const before = level();
  if (m.career) {
    if (win && save.phase < 3) { save.phase++; save.reserve = Math.min(1, g.ra + .16 + .025 * save.stats.endu); line += ` Tu gardes ${Math.round(save.reserve * 100)} % de ton endurance pour le tour suivant.`; }
    else if (win) { finalCup = D.CUPS[save.cup]; save.phase = 0; save.reserve = null; if (save.cup < 3) save.cup++; else save.champion = true; save.days = D.CUPS[save.cup].jours; save.forme = Math.min(100, save.forme + 30); }
    else { save.days = 2; save.reserve = null; line += ' Les organisateurs te repêchent : deux jours d’entraînement, puis tu reprends à ce tour.'; }
  }
  say(finalCup ? ['champion', 'bruit'] : win ? 'gagne' : ['g_' + nm, 'perd'], 2);
  gainXp((win ? 110 : 40) + (finalCup ? 200 : 0)); trophies(); store();
  $('#after').innerHTML = `<div class="card" style="margin-top:4px"><p>${line}</p>${newsHtml(news)}${level() > before ? '' : ''}${xpBar()}<div class="row stick"><button class="btn mid" id="menu">Accueil</button><button class="btn main mid" id="next">${m.career ? 'Continuer' : 'Revanche'}</button></div></div>`;
  on('#menu', home);
  on('#next', async () => { if (finalCup) { await talk(finalCup.outro); career(); } else if (m.career) (win ? bracket(career) : career()); else prepare(m); });
}

// ---------- figures ----------
function catalogue() {
  freeAll = false; endAll(); demo = null; news = [];
  const bar = (f) => `<span class="pg">${worked(f.id) ? '<svg viewBox="0 0 24 24"><path d="M5 13l5 5 9-11"/></svg>' : meter((save.hold[f.id] || 0) / D.need(f))}</span>`;
  screen(`${back('Figures')}<p>Travaille une figure proprement pour ouvrir la suivante. Le chiffre est la difficulté sur 10.</p>${D.FAMILIES.map((f) => `<h3>${f.nom}<small>${f.figs.filter(unlocked).length} sur ${f.figs.length} · ${APPS[f.app].nom.toLowerCase()}</small></h3><div class="list cols">${f.figs.map((id) => it(FIGS[id], bar(FIGS[id]), unlocked(id) ? '' : 'lock')).join('')}</div>`).join('')}<h3>Transitions notées</h3><p>Valide la figure de départ, puis enchaîne : les juges comptent le passage en plus.</p><div class="list cols" style="margin-top:8px">${Object.entries(MOVES).map(([k, [n, v]]) => { const [a, b] = k.split('>'); return `<div class="tr"><span class="lv">${v}</span><b>${n}<small>${FIGS[a].nom} puis ${FIGS[b].nom.toLowerCase()}</small></b></div>`; }).join('')}</div>`, 'solid');
  on('#bk', home);
  on('.it', (b) => { catalogue.y = scr.scrollTop; viewer(b.dataset.id); });
  scr.scrollTop = catalogue.y || 0;
}
function viewer(id) {
  const f = FIGS[id], ok = unlocked(id), f0 = famOf(id), i = f0.figs.indexOf(id), done = Math.min(save.hold[id] || 0, D.need(f)), prev = i ? FIGS[f0.figs[i - 1]] : null;
  endAll(); him.idle(-40, 0, 0);
  demoStart([id]);
  if (f.kind === 'rep') me.startRep();
  shot('orbit', 'sheet', .5, .06, 1.04);
  screen(`${back(f.nom)}<p>${APPS[f.app].nom} · difficulté ${f.niv} sur 10${save.rec[id] && f.kind === 'hold' ? ` · record ${save.rec[id].toFixed(1)} s` : ''}</p><div class="sp"></div><div class="card"><p style="color:var(--ink)">${f.juge}</p><div class="st" style="margin:8px 0 14px">${ok ? `${meter(done / D.need(f), 'big ok')}<em>${done.toFixed(f.kind === 'hold' ? 1 : 0)} / ${D.need(f)}</em>` : ''}</div><p style="margin:-8px 0 14px;font-size:13px">${ok ? (i < f0.figs.length - 1 ? `${D.unit(f)} pour ouvrir ${FIGS[f0.figs[i + 1]].nom.toLowerCase()}.` : 'Dernière figure de la famille.') : `Pour la débloquer : ${prev.nom}, ${D.need(prev)} ${D.unit(prev)}.`}</p><div class="row"><button class="btn mid" id="pv" ${i ? '' : 'disabled'}>Précédente</button><button class="btn mid" id="nx" ${i < f0.figs.length - 1 ? '' : 'disabled'}>Suivante</button></div><div style="height:10px"></div><button class="btn main mid" id="go" ${ok ? '' : 'disabled'}>S’entraîner</button></div>`, 'view side');
  on('#bk', catalogue);
  on('#pv', () => viewer(f0.figs[i - 1])); on('#nx', () => viewer(f0.figs[i + 1]));
  on('#go', () => train(id));
}
function train(id) {
  const f = FIGS[id], fam = famOf(id).figs.filter((x) => unlocked(x) && FIGS[x].app === f.app).sort((a, b) => FIGS[b].niv - FIGS[a].niv);
  closeScreen(); demo = null; endAll(); sound.track('parc', 1);
  $('#nMe').textContent = 'Libre'; $('#nHim').textContent = ''; $('#sMe').textContent = ''; $('#sHim').textContent = ''; $('#time').textContent = ''; $('#phase').textContent = 'Entraînement';
  runRound({ athlete: me, apps: [f.app], stats: emptyStats(), traits: save.stats, time: 45, ease: save.ease * .85, human: true, decks: { [f.app]: [id, ...fam.filter((x) => x !== id)].slice(0, 8) }, free: true, can: unlocked });
  pop('Entraînement', 'Énergie presque illimitée, pas de chrono');
}

function profile() {
  freeAll = false; news = []; sceneMe();
  let page = 0;
  const draw = () => {
    const l = level(), sw = (k, arr) => `<div class="sw">${arr.map((c) => `<button data-k="${k}" data-c="${c}" class="${save.look[k] === c ? 'on' : ''}" style="background:${c}" aria-label="${k} ${c}"></button>`).join('')}</div>`;
    const P = [() => D.STYLE.map((s) => `<h3>${s.nom}</h3><div class="chips">${s.opts.map(([v, n, lv]) => `<button data-o="${s.k}" data-v="${v}" class="${save.look[s.k] === v ? 'on' : ''}" ${l < lv ? 'disabled' : ''}>${n}${l < lv ? `<small>niveau ${lv}</small>` : ''}</button>`).join('')}</div>`).join('') + `<h3>Peau</h3>${sw('skin', D.SKINS)}<h3>Cheveux et barbe</h3>${sw('hair', D.HAIRS)}<h3>Bas</h3>${sw('short', D.CLOTH)}<h3>Ceinture et bonnet</h3>${sw('band', D.CLOTH)}<h3>Poignets</h3>${sw('wrap', D.CLOTH)}`,
      () => Object.entries(STATN).map(([k, n]) => `<div class="st"><b>${n}</b>${meter(save.stats[k] / 10, 'big')}<em>${save.stats[k].toFixed(1)}</em></div>`).join('') + `<p style="margin:6px 0">Tes qualités montent avec les séances de la carrière. La force rend chaque figure moins coûteuse, l’endurance garde tes lignes propres plus longtemps, l’équilibre calme la jauge.</p><div class="tr"><b>${Math.round(save.c.sec)} s</b><span>en figure</span></div><div class="tr"><b>${save.c.reps}</b><span>répétitions</span></div><div class="tr"><b>${save.c.dyn}</b><span>élans réussis</span></div><div class="tr"><b>${save.c.combo}</b><span>meilleur combo</span></div><div class="tr"><b>${save.wins}</b><span>battles gagnés</span></div>`,
      () => D.TROPHEES.map(([id, n, t]) => `<div class="tr ${save.tro[id] ? '' : 'lock'}"><span class="lv">${save.tro[id] ? '★' : '·'}</span><b>${n}<small>${t}</small></b></div>`).join('')];
    screen(`${back('Mon athlète')}${xpBar()}<div class="sp"></div><div class="seg">${['Style', 'Qualités', 'Trophées'].map((n, i) => `<button data-p="${i}" class="${i === page ? 'on' : ''}">${n}</button>`).join('')}</div><div class="card roll half">${P[page]()}</div>`, 'view side');
    on('#bk', home);
    const keep = (fn) => (b) => { const y = scr.querySelector('.card').scrollTop; fn(b); me.setLook(save.look); store(); draw(); scr.querySelector('.card').scrollTop = y; };
    on('[data-p]', (b) => { page = +b.dataset.p; draw(); });
    on('[data-o]', keep((b) => (save.look = { ...save.look, [b.dataset.o]: +b.dataset.v })));
    on('[data-c]', keep((b) => (save.look = { ...save.look, [b.dataset.k]: b.dataset.c })));
  };
  draw();
}
function options() {
  const draw = () => {
    screen(`${back('Réglages')}<div class="grid2"><button class="btn" id="snd">Son : ${save.sound ? 'activé' : 'coupé'}</button><button class="btn" id="mus">Musique : ${save.music ? 'activée' : 'coupée'}</button><button class="btn" id="voi">Speaker : ${save.voice ? 'activé' : 'coupé'}</button><button class="btn" id="dif">Équilibre : ${{ 0.62: 'facile', 1: 'normal', 1.3: 'expert' }[save.ease]}</button>${window.Native ? `<button class="btn" id="ori">Écran : ${{ auto: 'rotation libre', p: 'portrait', l: 'paysage' }[save.ori || 'auto']}</button>` : ''}<button class="btn" id="tut">Revoir les explications</button><button class="btn" id="rst">Recommencer à zéro</button></div><div class="sp"></div><p style="font-size:13px">Lieux, athlètes et adversaires sont fictifs. Corps de base : MakeHuman (CC0). Voix de synthèse Piper, entraînées sur UPMC Pierre (CC BY-SA 4.0) et SIWIS (CC BY 4.0). Musiques composées pour le jeu.</p>`, 'solid');
    on('#bk', home);
    on('#snd', () => { save.sound = !save.sound; sound.setOn(save.sound); store(); draw(); });
    on('#mus', () => { save.music = !save.music; sound.setMusic(save.music); store(); draw(); });
    on('#voi', () => { save.voice = sound.voice = !save.voice; store(); draw(); });
    on('#dif', () => { save.ease = { 0.62: 1, 1: 1.3, 1.3: .62 }[save.ease]; store(); draw(); });
    on('#ori', () => { save.ori = { auto: 'p', p: 'l', l: 'auto' }[save.ori || 'auto']; window.Native.orient(save.ori); store(); draw(); });
    on('#tut', async () => { await tutorial(); options(); });
    on('#rst', (b) => { if (b.dataset.sure) { try { localStorage.removeItem(KEY); } catch { /* rien */ } location.reload(); } else { b.dataset.sure = 1; b.textContent = 'Touche encore pour tout effacer'; } });
  };
  draw();
}

// ---------- boucle ----------
let last = performance.now(), slowF = 0, light = save.lt || 0, stepPh = 0;
const shadowed = [me, him];
function ringsFor(a) { world.updateRings(a.state, a.app === 'rings' && !/idle|walk|stay|left/.test(a.mode) && a.state.f < .5); }
function advance(dt) {
  if (popT > 0 || popQ.length) { popT -= dt; if (popT <= 0) nextPop(); }
  if (current && !paused) {
    const r = current;
    if (r.human) { const k = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0); if (!drag) r.u += (k - r.u) * Math.min(1, dt * 14); }
    if (slowmo > 0) slowmo -= dt;
    const n = r.human ? 1 : warp, d = dt * (slowmo > 0 && r.human ? .55 : 1);
    for (let i = 0; i < n && current === r; i++) {
      r.update(d);
      if (r.finished) { current = null; $('#gauge').classList.remove('on'); $('#ring').classList.remove('on'); r.done?.(); break; }
    }
    if (current === r && r.session) tickSession(r, dt);
    if (current === r) { drawHud(r, dt); if (!r.human) scores(); else if (r.valid && !r.free && !r.session) $('#sMe').textContent = Math.round(total(r.stats)); }
    (r.athlete === me ? him : me).update(dt);
    if (current === r) {
      ringsFor(r.athlete);
      if (r.athlete.mode === 'walk') { const p = Math.floor(r.athlete.path.ph * 2); if (p !== stepPh) { stepPh = p; sound.step(); } }
    }
  } else if (!paused) {
    const ev = me.update(dt);
    him.update(dt);
    if (demo) demoTick(ev, dt);
    ringsFor(me);
  }
  sound.murmur(world.excite);
  world.level = sound.level();
}
function loop(now) {
  const raw = (now - last) / 1000;
  last = now;
  const dt = Math.min(raw, .05);
  if (!window.__manual) { advance(dt); moveCam(dt); world.update(dt, camera); }
  renderer.render(scene, camera);
  // qualité adaptée si le téléphone peine : résolution, puis taille du public, puis ombres
  if (!window.__manual && raw < .5) {
    slowF = raw > .026 ? slowF + 1 : Math.max(0, slowF - .5);
    if (slowF > 45) {
      slowF = 0;
      if (quality > 1.35) { quality = Math.max(1.35, quality - .35); renderer.setPixelRatio(quality); resize(); } else if (light < 2) { light++; world.lighten(light === 1 ? .6 : .35); if (light === 2) { world.key.shadow.mapSize.set(1024, 1024); world.key.shadow.map?.dispose(); world.key.shadow.map = null; } } else if (quality > .8) { quality -= .2; renderer.setPixelRatio(quality); resize(); }
      save.q = quality; save.lt = light; // le téléphone garde son réglage la fois suivante
    }
  }
}
window.Native?.orient(save.ori || 'auto');
resize();
home();
renderer.setAnimationLoop(loop);
$('#load').classList.add('off');
setTimeout(() => $('#load').remove(), 700);

// accès pour les tests automatiques
window.__t = { verdict, get r() { return current; }, get g() { return game; }, save, FIGS, LIST, D, advance, moveCam, world, camera, cam, me, him, sound, step(s) { for (let i = 0; i < s * 60; i++) advance(1 / 60); for (let i = 0; i < 40; i++) { moveCam(.05); world.update(.01, camera); } },
  frame(s) { for (let i = 0; i < s * 60; i++) { advance(1 / 60); moveCam(1 / 60); world.update(1 / 60, camera); } },
  // joue une suite donnée, sans erreur : pour regarder un enchaînement
  play(ids, who) {
    const app = FIGS[ids[0]].app; closeScreen(); demo = null; endAll(); freeAll = true; const R = { ...D.RIVALS[who || 'titan'], tech: 1, combos: [ids] };
    if (who) him.setLook(R.look);
    runRound({ athlete: who ? him : me, apps: [app], stats: emptyStats(), traits: { force: 10, endu: 10, equi: 10 }, time: 60, human: false, rival: R, reserve: 1, free: true });
    current.free = false; shot('play', 'play', .52, .05);
  } };
