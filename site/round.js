// Un passage : 45 s sur un agrès. La même logique sert au joueur et à l'adversaire.
import { FIGS, RESTS, LIST, DRIVE, RISE, linkMove, route } from './figures.js';

export const POINTS = (niv) => 10 * Math.pow(niv, 1.35);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export const emptyStats = () => ({ stat: 0, force: 0, form: [], falls: 0, done: {}, log: [], best: 0 });
export const execution = (s) => {
  if (!s.form.length) return 0;
  const mean = s.form.reduce((a, b) => a + b, 0) / s.form.length;
  return Math.max(0, mean * 100 * Math.min(1, .55 + s.form.length * .06) - s.falls * 9);
};
export const total = (s) => s.stat + s.force;

export class Round {
  // o : { athlete, apps, enter, stats, traits:{force,endu,equi}, time, ease, human, rival, deck, on(event, data), free }
  constructor(o) {
    Object.assign(this, o);
    this.left = o.time;
    // réserve : l'endurance de fond. Elle plafonne l'énergie et ne remonte pas pendant le passage
    this.reserve = o.free ? 1 : o.reserve ?? 1;
    this.energy = 100 * this.reserve;
    this.chain = 0;
    this.e = 0; this.v = 0; this.u = 0;
    this.hold = 0; this.valid = false; this.formSum = 0; this.formT = 0;
    this.reps = 0; this.queue = null; this.live = false; this.over = false;
    this.seed = Math.random() * 100; this.clock = 0; this.think = 0;
    this.tapQ = null; this.lowAt = 0;
    this.fy = null; this.goal = null; this.d = null; // doigt : hauteur relative, objectif direct, mouvement en cours
    this.athlete.err = 0; this.athlete.tension = 0; this.athlete.fatigue = 0;
    this.app = o.apps[0]; this.travel = null; this.after = null; this.dyn = null; this.seenApps = new Set(); this.restT = 0;
    this.plan = o.apps.map((a, i) => o.time * (1 - i / o.apps.length) + (i ? (Math.random() - .5) * 6 : 0));
    if (o.enter) this.travel = { app: this.app }, this.athlete.walk(this.app); else this.athlete.start(this.app);
  }
  get fig() { return this.athlete.fig; }
  get state() {
    const a = this.athlete;
    if (a.mode === 'move') return a.falling ? 'fall' : 'move';
    if (a.mode === 'rep') return 'rep';
    if (a.mode === 'drive') return 'drive';
    if (a.mode === 'walk') return 'walk';
    if (a.mode === 'left' || a.mode === 'stay') return 'stand';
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
  swing(f) {
    const a = this.athlete;
    this.queue = null; this.dyn = { f, hits: f.hits.map((t) => ({ t, q: null })) };
    this.spend(f.niv * (this.free ? .5 : 1.5) * (1.15 - this.traits.force * .045));
    a.err = 0; a.tension = 1; a.launch(f, 1);
    this.on('go', f);
  }
  launch(f) {
    // élan ou autre agrès : on repasse d'abord par la suspension ou l'appui
    if (!f.rest && (f.app !== this.app || f.kind === 'dyn')) {
      if (this.fig.rest) { if (f.app === this.app) this.swing(f); else { this.travel = { app: f.app, fig: f }; this.athlete.leave(); this.on('go', f); } return; }
      this.after = f; f = RESTS[this.app];
    } else this.after = null;
    this.d = null; this.athlete.effort = 0;
    this.queue = null;
    if (this.state === 'hold' && !this.valid && this.fig.kind === 'hold') { this.breakChain(); this.on('short', this.fig); }
    if (f.rest && !this.after) this.breakChain(true);
    this.from = this.fig;
    this.link = this.from.kind === 'hold' && !this.valid ? null : linkMove(this.from, f); // la figure d'avant doit être validée
    this.athlete.go(f, 1.04 + this.traits.force * .012);
    this.athlete.tension = f.rest ? .3 : .85;
    this.e *= .4; this.v = 0;
    this.on('go', f);
  }
  breakChain(soft) { if (this.chain > 1) this.on('chainEnd', this.chain); this.chain = 0; }
  addForm(q) { this.stats.form.push(q); }
  award(kind, pts, f, q, label) {
    this.stats[kind] += pts;
    this.stats.best = Math.max(this.stats.best, pts);
    this.stats.log.push([label || f.nom, Math.round(pts)]);
    this.on('award', { kind, pts, f, q, label });
  }
  mult() { return 1 + .12 * Math.min(Math.max(this.chain - 1, 0), 6); }
  fail(reason) {
    if (this.free) this.on('failFree', this.fig);
    this.stats.falls++;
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
        const q = clamp(.55 + (d.max - .9) * 5, .5, 1) * (1 - .4 * tired ** 1.4), seen = this.stats.done[f.id] || 0;
        d.deep = false; d.max = 0; this.reps++;
        if (this.reps === 1) { this.chain++; this.stats.done[f.id] = seen + 1; this.repeat = seen ? .3 : 1; }
        this.addForm(q);
        this.award('force', POINTS(f.niv) * .5 * q * this.mult() * this.repeat / (1 + (this.reps - 1) * .2), f, q, `${f.nom} ×${this.reps}`);
        this.on('repDone', { f, q });
      }
      if (this.queue && d.p < .05) this.launch(this.queue);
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
  flying(dt) {
    const D = this.dyn, a = this.athlete;
    for (const [i, h] of D.hits.entries()) {
      if (h.q !== null) continue;
      if (!this.human && a.t >= h.t) { h.q = clamp(this.rival.tech + Math.random() * .3 - .1, .3, 1); if (Math.random() < (1 - this.rival.tech) * .3) h.q = 0; }
      else if (this.human && a.t > h.t + .2 * this.ease) { h.q = 0; this.on('hit', 0); }
      if (h.q === 0 && D.f.catchAt === h.t) return this.slip('rattrape');
    }
  }
  slip() {
    this.dyn = null; this.stats.falls++; this.breakChain(); this.queue = null;
    if (!this.free) this.reserve = Math.max(.3, this.reserve - .05);
    this.athlete.drop(); this.on('fall', 'lache');
  }
  landed() {
    const { f, hits } = this.dyn, q = clamp(hits.reduce((s, h) => s + (h.q ?? .2), 0) / hits.length, .15, 1), seen = this.stats.done[f.id] || 0;
    this.dyn = null; this.chain++; this.stats.done[f.id] = seen + 1; this.repeat = seen ? .3 : 1;
    this.addForm(q);
    if (f.exit && hits[1].q < .3) { this.stats.falls++; this.on('stumble'); }
    this.award('force', POINTS(f.niv) * .85 * q * this.mult() * this.repeat, f, q);
    this.visit();
    this.on('dynDone', { f, q });
  }
  // premier élément validé sur un nouvel agrès : les juges comptent la variété
  visit() {
    if (this.seenApps.has(this.app)) return;
    this.seenApps.add(this.app);
    if (this.seenApps.size > 1 && !this.free) this.award('force', 45, this.fig, 1, 'Changement d’agrès');
  }
  repGo() { this.on('beat', this.tapQ); this.athlete.repUp(); }
  stop() {
    if (this.over) return;
    this.over = true; this.d = null; this.after = null; this.travel = null; this.dyn = null; this.athlete.effort = 0;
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
    if (ev === 'caught') { this.landed(); this.restT = 0; a.tension = .4; if (this.queue) this.launch(this.queue); ev = null; }
    if (this.dyn) this.flying(dt);
    const st = this.state, f = this.fig;

    if (ev === 'arrive') {
      this.restT = 0;
      this.hold = 0; this.valid = false; this.formSum = 0; this.formT = 0; this.reps = 0;
      this.e = (Math.random() - .5) * .24; this.v = 0;
      if (f.rest) { a.tension = .25; if (this.after) { const g = this.after; this.after = null; this.link = null; this.launch(g); return; } this.on('rest'); }
      else {
        if (this.link) {
          this.chain++;
          const [nom, niv] = this.link, seen = this.stats.done['lien' + nom] || 0, q = 1 - .35 * a.fatigue;
          this.stats.done['lien' + nom] = seen + 1;
          this.award('force', POINTS(niv) * .55 * q * this.mult() * (seen ? .3 : 1) * (this.byHand ? 1.25 : 1), f, q, nom);
        }
        a.tension = 1;
        if (f.kind === 'rep') { this.tapQ = null; if (this.human) this.begin(null, RISE.has(f.id) ? 1 : -1); else a.startRep(); }
        this.on('arrive', f);
      }
      this.link = null; this.byHand = false;
      if (this.queue && f.rest) this.launch(this.queue);
    }
    if (st === 'rest' || st === 'stand') {
      this.restT += dt; if (this.restT > 1.1 && this.chain) this.breakChain(true);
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
        this.chain++;
        const seen = this.stats.done[f.id] || 0;
        this.stats.done[f.id] = seen + 1;
        this.repeat = seen ? .25 : 1;
        this.addForm(q);
        this.award('stat', POINTS(f.niv) * q * this.mult() * this.repeat, f, q);
        this.visit();
      } else if (this.valid && this.hold < 5) this.stats.stat += POINTS(f.niv) * .16 * dt * form * this.repeat;
      if (this.valid) this.on('held', { f, dt, form });
      if (Math.abs(this.e) >= 1) this.fail('balance');
    } else if (st === 'hold' && f.kind === 'rep') {
      // série terminée : on reste en position haute un instant
      if (this.queue) this.launch(this.queue);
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
      const q = (this.tapQ ?? .3) * (1 - .4 * a.fatigue ** 1.4), key = f.id, seen = this.stats.done[key] || 0;
      this.tapQ = null;
      if (this.reps === 1) { this.chain++; this.stats.done[key] = seen + 1; this.repeat = seen ? .3 : 1; }
      this.addForm(q);
      this.award('force', POINTS(f.niv) * .5 * q * this.mult() * this.repeat / (1 + (this.reps - 1) * .28), f, q, `${f.nom} ×${this.reps}`);
      this.on('repDone', { f, q });
      if (this.queue) this.launch(this.queue);
      else if (this.reps < 5) a.startRep();
      else this.on('repsEnd');
    }
    a.fatigue += (this.wear - a.fatigue) * Math.min(1, dt * 2);
    a.err += (clamp(this.e, -1, 1) - a.err) * Math.min(1, dt * 9);
    if (this.energy <= 0 && /hold|rep|drive/.test(st)) this.fail('energy');
    if (ev === 'arrive' && this.queue && this.state === 'hold' && this.fig.kind === 'hold' && !this.human) this.queue = null;
    if (!this.human) this.ai(dt, st);
    if (this.left <= 0) { this.left = 0; this.stop(); this.on('time'); }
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

  ai(dt, st) {
    const R = this.rival;
    if (st === 'rep') {
      if (this.athlete.phase === 'wait' && this.lowAt > (1 - R.tech) * .4) { this.tapQ = clamp(R.tech + Math.random() * .2 - .05, .3, 1); this.repGo(); }
      if (this.reps >= this.goalReps && !this.queue) this.queue = this.pick();
      return;
    }
    if (st !== 'hold' && st !== 'rest' && st !== 'stand') return;
    this.think += dt;
    const wait = st === 'stand' ? .3 : st === 'rest' ? (this.energy < Math.min(62, 80 * this.reserve) && this.think < 4 ? 9 : .35) : this.goal;
    if (this.think < wait || this.left < 3) return;
    this.think = 0;
    let f = this.pick();
    const need = (x) => (1.3 + x.niv * 1.02) * (1.15 - this.traits.force * .045) * (2 - this.reserve) * (x.kind === 'rep' ? 4.5 : 2.8);
    if (st === 'hold' && f.app === this.app && this.energy < need(f) + 8) f = RESTS[this.app];
    this.goal = 2.15 + Math.random() * 1.3 + (f.kind === 'rep' ? .2 : 0);
    this.goalReps = 2 + (Math.random() * 3 | 0);
    this.doom = f.niv >= R.niv - 1 && Math.random() < (1 - R.tech) * .38;
    this.launch(f);
  }
  pick() {
    const R = this.rival;
    // le passage est réparti entre les agrès, la sortie se garde pour la fin
    let k = 0; while (k < this.plan.length - 1 && this.left < this.plan[k + 1]) k++;
    const app = this.apps[k], leave = app !== this.app || this.left < 7;
    const pool = LIST.filter((f) => (f.app === app || (f.exit && f.app === this.app && this.state !== 'stand')) && f.niv <= R.niv && f !== this.fig && (!f.exit || leave) && (f.kind !== 'dyn' || f.exit || this.left > 6));
    let best = null, bs = -1;
    for (const f of pool) {
      const fresh = this.stats.done[f.id] ? .08 : 1, fav = R.favFigs.has(f.id) ? 1.5 : f.kind === 'dyn' ? (f.exit ? 1.6 : .55) : 1;
      const near = f.zone === this.fig.zone ? 1.25 : 1, tired = f.niv > 6 && this.energy < 45 ? .4 : 1;
      const s = (f.niv + 1.5) * fresh * fav * near * tired * (.55 + Math.random() * .9);
      if (s > bs) { bs = s; best = f; }
    }
    return best || RESTS[this.app];
  }
}

// les meilleures figures débloquées, variées, pour remplir un passage
export function autoDeck(app, has, n = 6) {
  const pool = LIST.filter((f) => f.app === app && has(f.id)).sort((a, b) => b.niv - a.niv);
  // quatre tenues, une ou deux répétitions, et une figure facile pour reprendre la main
  const hold = pool.filter((f) => f.kind === 'hold'), rep = pool.filter((f) => f.kind === 'rep');
  const pick = [...hold.slice(0, n - 2), ...rep.slice(0, 1)];
  const easy = hold.find((f) => !pick.includes(f) && f.niv <= 5) || hold[n - 2];
  if (easy) pick.push(easy);
  const dyn = pool.find((f) => f.kind === 'dyn' && !f.exit);
  if (dyn) pick.splice(3, 1, dyn);
  const exit = pool.find((f) => f.exit);
  if (exit && pick.length < 8) pick.push(exit);
  return pick.sort((a, b) => b.niv - a.niv).map((f) => f.id);
}
