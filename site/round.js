// Un passage devant les juges. La même logique sert au joueur et à l'adversaire.
// Cinq catégories, comme en vrai : statiques, dynamiques, force dynamique, combos, créativité.
import { FIGS, RESTS, LIST, DRIVE, RISE, linkMove, route, launchFrom, warped, joined } from './figures.js';
import { FAMILIES } from './data.js';

export const POINTS = (niv) => 10 * Math.pow(niv, 1.35);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const CATS = [['stat', 'Statiques', 10], ['dyn', 'Dynamiques', 10], ['force', 'Force dynamique', 10], ['combo', 'Combos', 10], ['crea', 'Créativité', 5]];
// figures qu'on voit peu : le jury les remarque
const RARE = new Set(['fl_touch', 'sat', 'sat_bl', 's_japan', 'rev_pl', 'hefesto', 'manna', 's_manna', 's_2f', 's_th', 'r_vic', 'r_inv', 'pl_oa', 'fl_oa', 'bl_oa', 'hs_hollow', 'd_shrimp', 'd_alley', 'd_frisbee', 'd_jaeger', 'd_900', 'd_double', 'd_vrille']);
const famOf = {}; for (const f of FAMILIES) for (const id of f.figs) famOf[id] = f.id;

export const emptyStats = () => ({ stat: 0, dyn: 0, force: 0, combo: 0, form: [], falls: 0, done: {}, log: [], best: 0, long: 0, combos: [] });
export const execution = (s) => {
  if (!s.form.length) return 0;
  const mean = s.form.reduce((a, b) => a + b, 0) / s.form.length;
  return Math.max(0, mean * 100 * Math.min(1, .55 + s.form.length * .06) - s.falls * 9);
};
// un combo compte à partir de trois éléments liés ; mélanger tenue, élan et force vaut plus que les répéter
export const comboPts = (c) => (c.length < 3 ? 0 : c.reduce((a, x) => a + POINTS(x.niv) * .3 * x.q, 0) * (.7 + .3 * new Set(c.map((x) => x.kind)).size) * (c.length > 3 ? 1.15 : 1));
export const creativity = (s) => {
  const ids = Object.keys(s.done), figs = ids.filter((k) => FIGS[k]), fam = new Set(figs.map((k) => famOf[k])), dyn = figs.filter((k) => FIGS[k].kind === 'dyn').length;
  const side = figs.length > 3 && figs.some((k) => FIGS[k].app === 'bar') ? dyn / figs.length : .5; // moitié force, moitié élan : l'équilibre recherché
  return (fam.size * 9 + figs.filter((k) => RARE.has(k)).length * 12 + ids.filter((k) => k.startsWith('lien')).length * 6 + new Set(figs.map((k) => FIGS[k].app)).size * 6) * (side < .12 || side > .76 ? .8 : 1);
};
export const total = (s) => s.stat + s.dyn + s.force + s.combo;
// ce que les juges retiennent par catégorie, chutes déduites
export const cats = (s) => { const k = Math.max(.65, 1 - s.falls * .055); return { stat: s.stat * k, dyn: s.dyn * k, force: s.force * k, combo: s.combo * k, crea: creativity(s) * k }; };

export class Round {
  // o : { athlete, apps, enter, stats (gardées d'un passage à l'autre : une figure déjà faite ne compte plus), traits:{force,endu,equi}, time, ease, human, rival, deck, on(event, data), free }
  constructor(o) {
    Object.assign(this, o);
    this.left = o.time;
    // réserve : l'endurance de fond. Elle plafonne l'énergie et ne remonte pas pendant le passage
    this.reserve = o.free ? 1 : o.reserve ?? 1;
    this.energy = 100 * this.reserve;
    this.links = []; this.fails = 0; this.stopT = 0;
    this.e = 0; this.v = 0; this.u = 0;
    this.hold = 0; this.valid = false; this.formSum = 0; this.formT = 0;
    this.reps = 0; this.queue = null; this.live = false; this.over = false;
    this.seed = Math.random() * 100; this.clock = 0; this.think = 0;
    this.tapQ = null; this.lowAt = 0;
    this.fy = null; this.goal = null; this.d = null; // doigt : hauteur relative, objectif direct, mouvement en cours
    this.athlete.err = 0; this.athlete.tension = 0; this.athlete.fatigue = 0;
    this.app = o.apps[0]; this.travel = null; this.after = null; this.dyn = null; this.air = null; this.seenApps = new Set(); this.restT = 0;
    this.plan = o.apps.map((a, i) => o.time * (1 - i / o.apps.length) + (i ? (Math.random() - .5) * 6 : 0));
    if (o.enter) this.travel = { app: this.app }, this.athlete.walk(this.app); else this.athlete.start(this.app);
  }
  get fig() { return this.athlete.fig; }
  get chain() { return this.links.length; }
  get state() {
    const a = this.athlete;
    if (a.mode === 'move') return a.falling ? 'fall' : 'move';
    if (a.mode === 'rep') return 'rep';
    if (a.mode === 'drive') return 'drive';
    if (a.mode === 'walk') return 'walk';
    if (a.mode === 'left' || a.mode === 'stay') return 'stand';
    if (a.mode === 'dyn') return this.dyn ? 'dyn' : 'swing';
    if (a.mode === 'hold') return this.fig.rest ? 'rest' : 'hold';
    return a.mode;
  }
  choose(f) {
    if (this.over || !this.live) return;
    const s = this.state;
    if (s === 'fall' || (f === this.fig && s !== 'move')) return;
    if (s === 'stand') { if (!f.rest) { this.go(f.app, f); this.on('go', f); } return; }
    if (s !== 'hold' && s !== 'rest') { this.queue = f; this.on('queue', f); return; }
    this.launch(f);
  }
  // à pied jusqu'à un autre agrès (ou de retour sur le même)
  go(app, fig) { this.queue = null; this.travel = { app, fig }; this.athlete.err = 0; this.athlete.tension = .2; this.athlete.walk(app); }
  // élan : il part de la figure en cours, sans repasser par l'arrêt ; ou de l'élan d'avant, au bas du balancier
  swing(f) {
    const a = this.athlete, g = this.state === 'swing' ? this.air : null;
    let e, t = 0;
    if (g && f.flow && g.tG !== undefined && a.t >= g.tG && a.t < g.tG + .14) { e = warped(f.flow, g.boost || 1); t = a.t - g.tG; }
    else if (g) e = joined(a.track, a.t, f);
    else {
      if (this.state === 'hold' && !this.valid && this.fig.kind === 'hold') { this.breakChain(); this.on('short', this.fig); }
      e = launchFrom(this.fig, a.base(), f);
    }
    this.queue = null; this.d = null; a.effort = 0;
    this.air = { ...e, tG: e.tG, boost: (f.flow || f).boost }; this.dyn = { f, hits: e.hits.map((x) => ({ t: x, q: null })), catchAt: e.catchAt };
    this.spend(f.niv * (this.free ? .5 : 1.5) * (1.15 - this.traits.force * .045));
    a.err = 0; a.tension = 1; a.launch(f, e, t);
    this.on('go', f);
  }
  launch(f) {
    if (!f.rest && f.app === this.app && f.kind === 'dyn') { this.swing(f); return; }
    // autre agrès : on repasse d'abord par la suspension ou l'appui
    if (!f.rest && f.app !== this.app) {
      if (this.fig.rest) { this.travel = { app: f.app, fig: f }; this.athlete.leave(); this.on('go', f); return; }
      this.after = f; f = RESTS[this.app];
    } else this.after = null;
    this.d = null; this.athlete.effort = 0; this.stopT = 0;
    this.queue = null;
    if (this.state === 'hold' && !this.valid && this.fig.kind === 'hold') { this.breakChain(); this.on('short', this.fig); }
    if (f.rest && !this.after) this.breakChain(true);
    this.from = this.state === 'swing' ? RESTS[this.app] : this.fig;
    this.link = this.from.kind === 'hold' && !this.valid ? null : linkMove(this.from, f); // la figure d'avant doit être validée
    this.athlete.go(f, 1.04 + this.traits.force * .012);
    this.athlete.tension = f.rest ? .3 : .85;
    this.e *= .4; this.v = 0;
    this.on('go', f);
  }
  // le combo s'arrête : le jury le note en entier
  breakChain() {
    const c = this.links; this.links = [];
    if (c.length > 1) this.on('chainEnd', c.length);
    const pts = this.fails >= 3 ? 0 : comboPts(c);
    if (pts > 0 && !this.free) { this.stats.combo += pts; this.stats.combos.push(c.length); this.on('combo', { n: c.length, pts }); }
  }
  // une figure déjà montrée garde l'enchaînement en vie, mais n'ajoute rien
  link1(kind, f, q, niv = f.niv, fresh = this.repeat) { if (!fresh) return; this.links.push({ kind, niv, q }); this.stats.long = Math.max(this.stats.long, this.links.length); }
  addForm(q) { this.stats.form.push(q); }
  award(kind, pts, f, q, label) {
    this.stats[kind] += pts;
    this.stats.best = Math.max(this.stats.best, pts);
    this.stats.log.push([label || f.nom, Math.round(pts)]);
    this.on('award', { kind, pts, f, q, label });
  }
  // une figure ne compte que la première fois ; à l'entraînement, tout compte
  first(key) { const seen = this.stats.done[key] || 0; this.stats.done[key] = seen + 1; return seen && !this.free ? 0 : 1; }
  fail(reason) {
    if (this.free) this.on('failFree', this.fig);
    this.stats.falls++; this.fails++;
    this.breakChain();
    this.queue = null; this.after = null;
    if (this.d && !this.d.rep && this.d.p > .5) this.athlete.fig = this.d.to;
    this.d = null; this.athlete.effort = 0;
    this.e = 0; this.v = 0; this.athlete.err = 0;
    this.energy = Math.max(this.energy, 14);
    if (!this.free) this.reserve = Math.max(.3, this.reserve - .03);
    this.athlete.fall();
    this.on('fall', reason);
  }
  spend(e) {
    this.energy -= e;
    if (!this.free) this.reserve = Math.max(.3, this.reserve - e * (.0038 - .00028 * Math.min(10, this.traits.endu)));
  }
  // 0 = frais, 1 = cuit
  get wear() { return clamp(Math.max(0, 1 - this.energy / 60) * .55 + (1 - this.reserve) * 1.05, 0, 1); }
  // ---- pilotage au doigt ----
  touch(y) { this.fy = y; this.fy0 = y; if (this.d) this.d.anchor = this.d.p; }
  release() { this.fy = null; }
  ways() {
    const w = DRIVE[this.fig.id] || {}, ok = (id) => (id && (!this.can || this.can(id)) ? FIGS[id] : null);
    return { up: ok(w.up), down: ok(w.down) };
  }
  begin(to, sense) {
    const rep = !to, f = this.fig;
    this.d = { rep, to: to || f, sense, p: 0, v: 0, anchor: 0, deep: false, max: 0, idle: 0, climb: rep ? !(RISE.has(f.id) ^ (sense > 0)) : sense > 0 };
    this.athlete.drive(rep ? f.down : route(f, this.athlete.base(), to));
    this.athlete.tension = 1;
    if (rep && this.fy !== null) this.fy0 = this.fy; // sinon le geste déjà commencé compte
    this.on('drive', this.d);
  }
  steer(dt) {
    const d = this.d, a = this.athlete, f = this.fig;
    let want = d.p, held = true;
    if (this.goal !== null) want = this.goal;
    else if (this.fy !== null) want = clamp(d.anchor + (this.fy - this.fy0) * d.sense, 0, 1);
    else held = false;
    if (this.queue) { want = 0; held = true; }
    d.idle = held ? 0 : d.idle + dt;
    // doigt levé : le corps finit le geste s'il est presque arrivé, sinon il revient
    if (!held && d.idle > .3) want = !d.rep && d.p > .72 ? 1 : 0;
    const up = (want - d.p) * d.sense > 0, tired = a.fatigue;
    const k = .55 + this.traits.force * .045, stick = 1 - .38 * Math.sin(Math.PI * clamp(d.p, 0, 1));
    const max = (up ? 1.6 * k * (1 - .62 * tired) * stick : 1.55) * (d.rep ? 1.15 : .8);
    const goalV = clamp((want - d.p) * 7, -max, max);
    d.v += (goalV - d.v) * Math.min(1, dt * 9);
    d.p = clamp(d.p + d.v * dt, 0, 1);
    a.t = d.p * a.track.end;
    d.want = want;
    const gap = up ? Math.min(1, Math.abs(want - d.p) * 2.2) : 0;
    a.effort += (clamp(gap * (.35 + tired) + (up ? .12 : 0), 0, 1) - a.effort) * Math.min(1, dt * 6);
    const lvl = Math.max(f.niv, d.to.niv);
    this.spend(dt * (1.3 + lvl * 1.02) * (1.15 - this.traits.force * .045) * (up ? 1 : .55) * (this.free ? .3 : 1));
    if (d.rep) {
      d.max = Math.max(d.max, d.p);
      if (!d.deep && d.p > .9) { d.deep = true; this.on('low'); }
      if (d.deep && d.p < .07) {
        const q = clamp(.55 + (d.max - .9) * 5, .5, 1) * (1 - .4 * tired ** 1.4);
        d.deep = false; d.max = 0; this.reps++;
        this.repped(f, q);
      }
      // fin de série : arrêt net exigé avant de repartir
      if (this.queue && d.p < .05) { this.stopT += dt; if (this.stopT > .4) this.launch(this.queue); } else this.stopT = 0;
    } else if (d.p > .985) {
      this.from = f;
      this.link = f.kind === 'hold' && !this.valid ? null : linkMove(f, d.to);
      this.byHand = true;
      a.settle(d.to); a.effort = 0; this.d = null;
      if (this.fy !== null) this.fy0 = this.fy;
      return 'arrive';
    } else if (d.p < .012 && want < .01) {
      a.settle(); a.effort = 0; this.d = null;
      if (this.fy !== null) this.fy0 = this.fy;
      if (this.queue) this.launch(this.queue);
    }
    return null;
  }
  // élan : la précision du geste fait la note, un rattrapage manqué fait tomber
  tap() {
    if (this.dyn && this.state === 'dyn') {
      const h = this.dyn.hits.find((x) => x.q === null);
      if (!h) return;
      const d = Math.abs(this.athlete.t - h.t) / this.ease;
      if (d > .34) return;
      h.q = d < .065 ? 1 : d < .13 ? .85 : d < .2 ? .62 : .35;
      this.on('hit', h.q);
      return;
    }
    if (this.state !== 'rep') return;
    const a = this.athlete;
    if (a.phase === 'down' && this.tapQ === null) {
      const rem = (a.track.end - a.t) / a.speed;
      if (rem < .6) this.tapQ = clamp(1 - rem / .55, .3, 1);
    } else if (a.phase === 'wait') { this.tapQ = clamp(1 - this.lowAt / .5, .35, 1); this.repGo(); }
  }
  // trois répétitions comptent, les suivantes presque plus
  repped(f, q) {
    if (this.reps === 1) { this.repeat = this.first(f.id); this.link1('force', f, q); }
    this.addForm(q);
    this.award('force', POINTS(f.niv) * .5 * q * this.repeat * ([1, .75, .5][this.reps - 1] ?? .08), f, q, `${f.nom} ×${this.reps}`);
    this.on('repDone', { f, q });
  }
  flying(dt) {
    const D = this.dyn, a = this.athlete;
    for (const [i, h] of D.hits.entries()) {
      if (h.q !== null) continue;
      if (!this.human && a.t >= h.t) { h.q = clamp(this.rival.tech + Math.random() * .3 - .1, .3, 1); if (Math.random() < (1 - this.rival.tech) * .22 * this.weak(D.f)) h.q = 0; }
      else if (this.human && a.t > h.t + .2 * this.ease) { h.q = 0; this.on('hit', 0); }
      if (h.q === 0 && D.catchAt === h.t) return this.slip('rattrape');
    }
    // reprise faite : c'est compté tout de suite, le balancier continue
    const z = D.hits[D.hits.length - 1];
    if (!D.f.exit && z.q !== null && a.t > z.t + .05) this.landed();
  }
  slip() {
    this.dyn = null; this.air = null; this.stats.falls++; this.fails++; this.breakChain(); this.queue = null;
    if (!this.free) this.reserve = Math.max(.3, this.reserve - .05);
    this.athlete.drop(); this.on('fall', 'lache');
  }
  landed() {
    const { f, hits } = this.dyn, q = clamp(hits.reduce((s, h) => s + (h.q ?? .2), 0) / hits.length, .15, 1);
    this.dyn = null; this.repeat = this.first(f.id); this.restT = 0; this.link1('dyn', f, q);
    this.addForm(q);
    if (f.exit && hits[1].q < .3) { this.stats.falls++; this.on('stumble'); }
    this.award('dyn', POINTS(f.niv) * .85 * q * this.repeat, f, q);
    this.visit();
    this.on('dynDone', { f, q });
  }
  // premier élément validé sur un nouvel agrès : les juges comptent la variété
  visit() {
    if (this.seenApps.has(this.app)) return;
    this.seenApps.add(this.app);
    if (this.seenApps.size > 1 && !this.free) this.on('apps', this.app);
  }
  repGo() { this.on('beat', this.tapQ); this.athlete.repUp(); }
  stop() {
    if (this.over) return;
    this.over = true; this.breakChain(); this.d = null; this.after = null; this.travel = null; this.dyn = null; this.athlete.effort = 0;
    this.athlete.err = 0; this.athlete.tension = .2;
    const rest = RESTS[this.app], s = this.state;
    if (s === 'rest') this.athlete.leave();
    else if (s === 'stand' || s === 'walk') { const [x, z] = this.athlete.ground; this.athlete.idle(x, z, 90); this.finished = true; this.on('left'); }
    else if (/hold|rep|drive|move/.test(s)) this.athlete.go(rest, 1.35);
  }

  update(dt) {
    const a = this.athlete;
    this.clock += dt;
    let ev = a.update(dt);
    if (this.d && !this.over && this.live) ev = this.steer(dt) || ev;
    if (this.over) {
      if (/arrive|caught|ready/.test(ev)) a.leave();
      if (ev === 'left') { this.finished = true; this.on('left'); }
      return;
    }
    if (ev === 'there') { this.app = this.travel.app; a.start(this.app); return; }
    if (ev === 'ready') {
      const f = this.travel?.fig; this.travel = null; this.live = true; this.restT = 0; this.on('ready');
      if (this.queue || f) this.launch(this.queue || f);
    }
    if (!this.live) return;
    if (!this.free) this.left -= dt;
    if (ev === 'left') {
      if (this.dyn) this.landed();
      const t = this.travel, q = this.queue;
      if (t) this.go(t.app, t.fig); else if (q && !q.rest) this.go(q.app, q); else this.on('stand');
      if (t && q && !q.rest) this.queue = q;
      ev = null;
    }
    if (ev === 'caught') { if (this.dyn) this.landed(); this.air = null; a.tension = .4; const q = this.queue; this.queue = null; if (q && !q.rest) this.launch(q); ev = null; }
    if (this.dyn) this.flying(dt);
    // en plein balancier : la suite part au bas du mouvement, quand le corps revient vers l'avant
    if (this.state === 'swing' && this.queue) {
      const g = this.air, q = this.queue, go = a.t >= (g.tG ?? 1e9);
      if (q.app === this.app && !q.rest && go) this.launch(q);
    }
    const st = this.state, f = this.fig;

    if (ev === 'arrive') {
      this.restT = 0;
      this.hold = 0; this.valid = false; this.formSum = 0; this.formT = 0; this.reps = 0;
      this.e = (Math.random() - .5) * .24; this.v = 0;
      if (f.rest) { a.tension = .25; if (this.after) { const g = this.after; this.after = null; this.link = null; this.launch(g); return; } this.on('rest'); }
      else {
        if (this.link) {
          const [nom, niv] = this.link, q = 1 - .35 * a.fatigue;
          const fresh = this.first('lien' + nom);
          this.link1('force', f, q, niv, fresh);
          this.award('force', POINTS(niv) * .55 * q * fresh * (this.byHand ? 1.25 : 1), f, q, nom);
        }
        a.tension = 1;
        if (f.kind === 'rep') { this.tapQ = null; if (this.human) this.begin(null, RISE.has(f.id) ? 1 : -1); else a.startRep(); }
        this.on('arrive', f);
      }
      this.link = null; this.byHand = false;
      if (this.queue && f.rest) this.launch(this.queue);
    }
    if (st === 'rest' || st === 'stand' || (st === 'swing' && a.t > (this.air.tG ?? 0) + 1)) {
      this.restT += dt; if (this.restT > 1.3 && this.chain) this.breakChain();
      this.energy = Math.min(100 * this.reserve, this.energy + dt * (this.free ? 40 : 11 + this.traits.endu * .9));
      a.tension = .25;
    }
    const cost = f.niv ? (1.3 + f.niv * 1.02) * (1.15 - this.traits.force * .045) * (1 + (1 - this.reserve) * .7) : 0;

    if (st === 'hold' && f.kind === 'hold') {
      this.balance(dt, f);
      if (this.human && this.fy !== null && !this.queue) {
        const dy = this.fy - this.fy0, w = this.ways();
        if (Math.abs(dy) > .2 && Math.abs(dy) > Math.abs(this.u) * .55 && (dy > 0 ? w.up : w.down)) { this.begin(dy > 0 ? w.up : w.down, dy > 0 ? 1 : -1); return; }
      }
      this.hold += dt;
      this.spend(dt * cost * (this.free ? .35 : 1));
      const form = clamp((1.12 - Math.abs(this.e) * 1.05) * (1 - .5 * a.fatigue ** 1.4), .15, 1);
      this.formSum += form * dt; this.formT += dt;
      const q = this.formSum / this.formT;
      if (Math.floor(this.hold) > Math.floor(this.hold - dt)) this.on('second', Math.floor(this.hold));
      if (!this.valid && this.hold >= 2) {
        this.valid = true;
        this.repeat = this.first(f.id); this.link1('stat', f, q);
        this.addForm(q);
        this.award('stat', POINTS(f.niv) * .8 * q * this.repeat, f, q);
        this.visit();
      } else if (this.valid && this.hold < 5) this.stats.stat += POINTS(f.niv) * (this.hold < 3 ? .2 : .075) * dt * form * this.repeat; // 3 s : pleine valeur, 5 s : bonus
      if (this.valid) this.on('held', { f, dt, form });
      if (Math.abs(this.e) >= 1) this.fail('balance');
    } else if (st === 'hold' && f.kind === 'rep') {
      // série terminée : on reste en position haute un instant
      this.stopT += dt;
      if (this.queue && this.stopT > .4) this.launch(this.queue);
      else { this.balance(dt, f); this.spend(dt * cost * .8); if (Math.abs(this.e) >= 1) this.fail('balance'); }
    }
    if (st === 'rep') {
      this.spend(dt * cost * (this.free ? .35 : .95));
      if (a.phase === 'wait') {
        this.lowAt += dt;
        if (this.tapQ !== null) this.repGo();
        else if (this.lowAt > .62) { this.tapQ = .3; this.repGo(); }
      }
    }
    if (ev === 'low') { this.lowAt = 0; this.on('low'); if (this.tapQ !== null) this.repGo(); }
    if (ev === 'top') {
      this.reps++;
      const q = (this.tapQ ?? .3) * (1 - .4 * a.fatigue ** 1.4);
      this.tapQ = null; this.stopT = 0; this.repped(f, q);
      if (this.queue) this.on('repsEnd');
      else if (this.reps < 5) a.startRep();
      else this.on('repsEnd');
    }
    a.fatigue += (this.wear - a.fatigue) * Math.min(1, dt * 2);
    a.err += (clamp(this.e, -1, 1) - a.err) * Math.min(1, dt * 9);
    if (this.energy <= 0 && /hold|rep|drive/.test(st)) this.fail('energy');
    if (ev === 'arrive' && this.queue && this.state === 'hold' && this.fig.kind === 'hold' && !this.human) this.queue = null;
    if (!this.human) this.ai(dt, st);
    // un élan lancé avant le gong va au bout et compte
    if (this.left <= 0) { this.left = 0; if (!this.rung) { this.rung = true; this.on('time'); } if (!this.dyn) this.stop(); }
  }

  balance(dt, f) {
    const t = this.clock, s = this.seed;
    const n = Math.sin(t * 1.9 + s) * .55 + Math.sin(t * 3.7 + s * 2) * .3 + Math.sin(t * 7.1 + s * 3) * .15;
    if (this.human) {
      const hard = (.55 + f.niv * .115) * (1.12 - this.traits.equi * .05) * this.ease;
      const tired = 1 + this.athlete.fatigue * .7;
      this.v += (this.e * 1.9 * hard + n * 1.25 * hard * tired + this.u * 4.2 - this.v * 1.9) * dt;
      this.e += this.v * dt;
    } else {
      const amp = (1.02 - this.rival.tech) * (.55 + f.niv / this.rival.niv * .75) * (1 + this.athlete.fatigue);
      const goal = clamp(n * amp * 1.1, -.9, .9) + (this.doom ? Math.min(this.hold, 2) * .62 : 0);
      this.e += (goal - this.e) * dt * 3;
    }
  }

  // point faible écrit pour chaque adversaire
  weak(f) { return this.rival.faille?.[famOf[f.id]] ?? this.rival.faille?.[f.kind] ?? 1; }
  ai(dt, st) {
    const R = this.rival;
    if (st === 'rep') {
      if (this.athlete.phase === 'wait' && this.lowAt > (1 - R.tech) * .4) { this.tapQ = clamp(R.tech + Math.random() * .2 - .05, .3, 1); this.repGo(); }
      if (this.reps >= this.goalReps && !this.queue) this.queue = this.next();
      return;
    }
    // dans un élan : la suite est déjà décidée, elle part au bon moment du balancier
    if (st === 'swing') { if (!this.queue && this.left > 2 && this.energy > 12) { const f = this.next(); if (f.app === this.app && !f.rest) { this.queue = f; this.aim(f); } } return; }
    if (st !== 'hold' && st !== 'rest' && st !== 'stand') return;
    this.think += dt;
    const wait = st === 'stand' ? .3 : st === 'rest' ? (this.energy < Math.min(62, 80 * this.reserve) && this.think < 4 ? 9 : .35) : this.goal;
    if (this.think < wait || this.left < 3) return;
    this.think = 0;
    let f = this.next();
    const need = (x) => (1.3 + x.niv * 1.02) * (1.15 - this.traits.force * .045) * (2 - this.reserve) * (x.kind === 'rep' ? 4.5 : 2.8);
    if (st === 'hold' && f.app === this.app && this.energy < need(f) + 8) { f = RESTS[this.app]; this.script = null; }
    this.aim(f);
    this.launch(f);
  }
  aim(f) {
    const R = this.rival;
    this.goal = 2.15 + Math.random() * 1.3 + (f.kind === 'rep' ? .2 : 0);
    this.goalReps = 2 + (Math.random() * 2 | 0);
    this.doom = f.niv >= R.niv - 1 && Math.random() < (1 - R.tech) * .3 * this.weak(f);
  }
  // les enchaînements signés d'abord, dans l'ordre où il les travaille ; ensuite il improvise
  next() {
    const R = this.rival;
    if (this.script?.length) return FIGS[this.script.shift()];
    let k = 0; while (k < this.plan.length - 1 && this.left < this.plan[k + 1]) k++;
    const app = this.apps[k];
    for (const c of R.combos || []) { const f = c.map((id) => FIGS[id]); if (f[0].app !== app || this.stats.done['c' + c.join()] || this.left < c.length * 3.2) continue; this.stats.done['c' + c.join()] = 1; this.script = c.slice(1); return f[0]; }
    return this.pick();
  }
  pick() {
    const R = this.rival;
    // le passage est réparti entre les agrès, la sortie se garde pour la fin
    let k = 0; while (k < this.plan.length - 1 && this.left < this.plan[k + 1]) k++;
    const app = this.apps[k], leave = app !== this.app || this.left < 7;
    const pool = LIST.filter((f) => (f.app === app || (f.exit && f.app === this.app && this.state !== 'stand')) && f.niv <= R.niv && f !== this.fig && (!f.exit || leave) && (f.kind !== 'dyn' || f.exit || this.left > 6));
    let best = null, bs = -1;
    for (const f of pool) {
      const fresh = this.stats.done[f.id] ? .03 : 1, fav = R.favFigs.has(f.id) ? 1.5 : f.kind === 'dyn' ? (f.exit ? 1.6 : .55) : 1;
      const near = f.zone === this.fig.zone ? 1.25 : 1, tired = f.niv > 6 && this.energy < 45 ? .4 : 1;
      const s = (f.niv + 1.5) * fresh * fav * near * tired * (.55 + Math.random() * .9);
      if (s > bs) { bs = s; best = f; }
    }
    return best || RESTS[this.app];
  }
}

// les meilleures figures débloquées, variées, pour remplir un passage
export function autoDeck(app, has) {
  const pool = LIST.filter((f) => f.app === app && has(f.id)).sort((a, b) => b.niv - a.niv);
  // un passage équilibré, comme le jury l'attend : quatre tenues dont une facile pour reprendre la main, deux élans, une série, une sortie
  const hold = pool.filter((f) => f.kind === 'hold'), swing = pool.filter((f) => f.kind === 'dyn' && !f.exit).slice(0, 2), exit = pool.find((f) => f.exit), rep = pool.filter((f) => f.kind === 'rep');
  const n = 7 - swing.length - (rep.length ? 1 : 0) - (exit ? 1 : 0), pick = [...hold.slice(0, n), ...swing, ...rep.slice(0, 1)];
  const easy = hold.find((f) => !pick.includes(f) && f.niv <= 5) || hold[n];
  if (easy) pick.push(easy);
  if (exit) pick.push(exit);
  return pick.sort((a, b) => b.niv - a.niv).map((f) => f.id);
}
