// Moteur de mouvement.
// Une position est décrite par des angles de corps (inclinaison, hanches, genoux...) et non par des poses figées.
// Les mains sont fixées sur la prise ; les bras sont calculés par cinématique inverse ;
// l'angle des bras est résolu pour que le centre de gravité reste à l'aplomb des mains.
import * as THREE from 'three';

const { Vector3, Quaternion, Matrix4, MathUtils } = THREE;
const v3 = (x, y, z) => new Vector3(x, y, z);
const rad = MathUtils.degToRad;
const AX = v3(1, 0, 0), AY = v3(0, 1, 0), AZ = v3(0, 0, 1);
const rot = (axis, deg) => new Quaternion().setFromAxisAngle(axis, rad(deg));

export const DEFAULTS = {
  th: 0, r: 1,            // épaules autour de la prise (0 = suspendu dessous, -180 = en appui dessus), extension des bras
  tp: 0, ro: 0, ya: 0, tw: 0, // inclinaison du corps, roulis, orientation, vrille autour de l'axe du corps
  sp: 0, hd: 0,           // colonne (+ gainage arrondi, - cambrure), tête
  sh: 0, pr: 0,           // épaules : élévation, protraction
  hL: 0, hR: 0, kL: 0, kR: 0, aL: 1.5, aR: 1.5, pt: 1, // hanches, genoux, écart, pointes
  wL: .25, wR: .25, yL: 0, yR: 0, // écartement et levée de chaque main
  suL: 0, suR: 0, unL: 0, unR: 0, f2: 0, fp: 0, // supination de chaque main, prise paumes vers soi sous la barre, appui sur deux doigts, appui sur les pouces
  gi: 0,                  // élan : la main tourne librement autour de la barre
  gL: 1, gR: 1, fl: 24,   // main sur la prise, ouverture des coudes
  sx: 0,                  // décalage du corps sous la main porteuse
  f: 0, fx: 0, fy: .95, fz: 0, // corps libre (debout, saut)
  ax: .22, ay: -.95, az: .12, bx: .22, by: -.95, bz: .12, // bras libres gauche et droit, repère du buste
};
export const KEYS = Object.keys(DEFAULTS);

// raccourcis d'écriture : h, k, a, w agissent des deux côtés
export function S(o = {}, base = DEFAULTS) {
  const s = { ...base, ...o };
  for (const [k, [l, r]] of Object.entries({ h: ['hL', 'hR'], k: ['kL', 'kR'], a: ['aL', 'aR'], w: ['wL', 'wR'], su: ['suL', 'suR'], un: ['unL', 'unR'] })) {
    if (k in o) { s[l] = o[l] ?? o[k]; s[r] = o[r] ?? o[k]; delete s[k]; }
  }
  return s;
}

const basis = (y, hint) => {
  const z = hint.clone().addScaledVector(y, -hint.dot(y));
  if (z.lengthSq() < 1e-8) z.copy(Math.abs(y.z) < .9 ? AZ : AX).addScaledVector(y, -(Math.abs(y.z) < .9 ? y.z : y.x));
  z.normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(new Vector3().crossVectors(y, z), y, z));
};
const delta = (d0, h0, d1, h1) => basis(d1, h1).multiply(basis(d0, h0).invert());

// segments du corps masculin d'après de Leva (1996) : part de la masse et place du centre de gravité
const MASS = { trunk: .4346, head: .0694, upper: .0271, fore: .0162, hand: .0061, thigh: .1416, shank: .0433, foot: .0137 };

export class Rig {
  constructor(root) {
    this.root = root;
    this.B = {};
    this.order = [];
    root.updateMatrixWorld(true);
    const walk = (o) => { if (o.isBone) { this.order.push(o); this.B[o.name] = o; } o.children.forEach(walk); };
    walk(root);
    const R = (this.R = {});
    for (const b of this.order) R[b.name] = { p: b.getWorldPosition(v3()), q: b.getWorldQuaternion(new Quaternion()), parent: b.parent.isBone ? b.parent.name : null };
    this.rootQ = this.order[0].parent.getWorldQuaternion(new Quaternion());
    const dir = (a, b) => R[b].p.clone().sub(R[a].p).normalize();
    this.L1 = R.upperarm_l.p.distanceTo(R.lowerarm_l.p);
    this.L2 = R.lowerarm_l.p.distanceTo(R.hand_l.p);
    this.A = (this.L1 + this.L2) * .9992;
    this.side = {};
    for (const s of ['l', 'r']) {
      const hd = dir('hand_' + s, 'middle_01_' + s);
      const across = dir('index_01_' + s, 'pinky_01_' + s);
      const palm = new Vector3().crossVectors(hd, across).normalize();
      if (palm.dot(v3(s === 'l' ? -1 : 1, -1, 0)) < 0) palm.negate();
      const toe = dir('foot_' + s, 'ball_' + s);
      this.side[s] = {
        sgn: s === 'l' ? 1 : -1, hd, palm, thumb: across.clone().negate(),
        curl: new Vector3().crossVectors(hd, palm).normalize(),
        up: dir('upperarm_' + s, 'lowerarm_' + s), fore: dir('lowerarm_' + s, 'hand_' + s),
        thigh: new Quaternion().setFromUnitVectors(dir('thigh_' + s, 'calf_' + s), v3(0, -1, 0)),
        calf: new Quaternion().setFromUnitVectors(dir('calf_' + s, 'foot_' + s), v3(0, -1, 0)),
        foot: new Quaternion().setFromUnitVectors(toe, AZ),
        // appuis fins au sol : direction et longueur du poignet jusqu'à la pulpe
        thumbD: dir('thumb_02_' + s, 'thumb_03_' + s),
        tip2: R['middle_03_' + s].p.clone().sub(R['hand_' + s].p).addScaledVector(dir('middle_02_' + s, 'middle_03_' + s), .024),
        tipT: R['thumb_03_' + s].p.clone().sub(R['hand_' + s].p).addScaledVector(dir('thumb_02_' + s, 'thumb_03_' + s), .026),
        grip: R['hand_' + s].p.distanceTo(R['middle_01_' + s].p) * .82,
      };
    }
    this.shoulderHalf = R.upperarm_l.p.x;
  }

  // position d'une articulation à partir des rotations déjà connues, bassin à l'origine
  chain(D, names, from = v3(0, 0, 0), start = 'pelvis') {
    const p = from.clone();
    let prev = start;
    const out = {};
    for (const n of names) {
      p.add(this.R[n].p.clone().sub(this.R[prev].p).applyQuaternion(D[prev]));
      out[n] = p.clone();
      prev = n;
    }
    return out;
  }

  handTarget(s, st, app, sgn) {
    const o = this.side[s], L = s === 'l';
    const G = v3(sgn * (L ? st.wL : st.wR), app.y + (L ? st.yL : st.yR), 0);
    let al = -st.th; al -= 360 * Math.round((al - 95) / 360); // un tour complet ramène la main au même endroit
    let d, palm;
    const su = L ? st.suL : st.suR;
    if (app.type === 'floor') return this.floorHand(o, st, sgn, G, su);
    if (app.type === 'bar') {
      // la main tourne autour de la barre mais le poignet garde une extension réaliste
      const over = Math.max(0, al - 70);
      let ah = al < 70 ? al : 70 + 25 * Math.tanh(over / 25);
      ah += 9 * Math.log1p(Math.exp((al - 196) / 10));
      if (al < -70) ah = -70 - 25 * Math.tanh((-al - 70) / 25);
      ah += (al - ah) * st.gi;
      const c = Math.cos(rad(ah)), n = Math.sin(rad(ah));
      d = v3(0, c, n);
      palm = v3(0, -n, c);
      const un = L ? st.unL : st.unR;
      if (un > .001) {
        // paumes vers soi : la main fait le tour de la barre par l'autre côté
        const q0 = delta(o.hd, o.palm, d, palm), q = un > .999 ? delta(o.hd, o.palm, d, palm.clone().negate()) : new Quaternion().setFromAxisAngle(d, Math.PI * un * -sgn).multiply(q0);
        const P = o.palm.clone().applyQuaternion(q);
        return { W: G.clone().addScaledVector(d, -o.grip).addScaledVector(P, -.03), q, G };
      }
      if (su > .001) {
        // supination : doigts vers l'arrière, dans le prolongement de l'avant-bras
        const q0 = delta(o.hd, o.palm, d, palm), d1 = v3(0, -.5, -.866), p1 = v3(0, -.866, .5);
        const q = q0.clone().slerp(delta(o.hd, o.palm, d1, p1), su);
        const D0 = o.hd.clone().applyQuaternion(q), P0 = o.palm.clone().applyQuaternion(q);
        return { W: G.clone().addScaledVector(D0, -o.grip).addScaledVector(P0, -.03), q, G };
      }
    } else if (app.type === 'para') {
      d = v3(sgn * .5, -.86, 0).normalize();
      palm = v3(-sgn * .86, -.5, 0).normalize();
    } else {
      // anneaux : la main suit l'avant-bras, paume vers le bas dès que le bras s'écarte
      const lat = Math.min(1, Math.max(0, ((L ? st.wL : st.wR) - this.shoulderHalf - .02) / (this.A + o.grip)));
      const dn = Math.sqrt(1 - lat * lat);
      const f = v3(sgn * lat, -Math.cos(rad(al - 180)) * dn, -Math.sin(rad(al - 180)) * dn).normalize();
      d = f;
      palm = v3(-sgn * .35, -1, 0).lerp(v3(0, .25, 1), su);
      palm.addScaledVector(d, -palm.dot(d));
      if (palm.lengthSq() < 1e-4) palm.set(-sgn, 0, 0);
      palm.normalize();
    }
    const q = delta(o.hd, o.palm, d, palm);
    return { W: G.clone().addScaledVector(d, -o.grip).addScaledVector(palm, -.03), q, G };
  }

  // main au sol : à plat, sur deux doigts ou sur le pouce ; la pulpe touche exactement le sol
  floorHand(o, st, sgn, G, su) {
    const flat = delta(o.hd, o.palm, v3(sgn * .34, -.03, .94).normalize(), v3(0, -1, -.03).normalize());
    const flip = delta(o.hd, o.palm, v3(sgn * .5, -.03, -.86).normalize(), v3(0, -1, .03).normalize());
    let q = su > .001 ? flat.slerp(flip, su) : flat;
    let W = v3(0, .034, -.05 + .1 * su);
    const blend = (q1, tip, k) => {
      if (k < .001) return;
      const w1 = tip.clone().applyQuaternion(q1).negate();
      q = q.clone().slerp(q1, k);
      W.lerp(w1, k);
    };
    blend(delta(o.tip2.clone().normalize(), o.palm, v3(sgn * .12, -.93, .34).normalize(), v3(-sgn * .5, -.3, -.8).normalize()), o.tip2, st.f2);
    blend(delta(o.thumbD, o.hd, v3(0, -1, .08).normalize(), v3(sgn * .25, -.1, .96).normalize()), o.tipT, st.fp);
    return { W: W.add(G), q, G };
  }

  solve(st, app) {
    const D = { Root: new Quaternion() };
    const T = rot(AY, st.ya).multiply(rot(AX, st.tp)).multiply(rot(AZ, st.ro)).multiply(rot(AY, st.tw));
    const tilt = (deg) => T.clone().multiply(rot(AX, deg));
    D.pelvis = tilt(-st.sp * .5);
    D.spine_01 = tilt(-st.sp * .2);
    D.spine_02 = tilt(st.sp * .15);
    D.spine_03 = tilt(st.sp * .5);
    D.neck_01 = tilt(st.sp * .5 + st.hd * .5);
    D.head = tilt(st.sp * .5 + st.hd);
    const J = this.chain(D, ['spine_01', 'spine_02', 'spine_03']);
    J.pelvis = v3(0, 0, 0);
    Object.assign(J, this.chain(D, ['neck_01', 'head'], J.spine_03, 'spine_03'));
    J.crown = J.head.clone().add(v3(0, .17, .02).applyQuaternion(D.head));
    for (const s of ['l', 'r']) {
      const o = this.side[s], g = o.sgn, L = s === 'l';
      D['clavicle_' + s] = D.spine_03.clone().multiply(rot(AY, -g * st.pr)).multiply(rot(AZ, g * st.sh));
      Object.assign(J, this.chain(D, ['clavicle_' + s, 'upperarm_' + s], J.spine_03, 'spine_03'));
      const thighF = D.pelvis.clone().multiply(rot(AX, -(L ? st.hL : st.hR))).multiply(rot(AZ, g * (L ? st.aL : st.aR)));
      const calfF = thighF.clone().multiply(rot(AX, L ? st.kL : st.kR));
      D['thigh_' + s] = thighF.clone().multiply(o.thigh);
      D['calf_' + s] = calfF.clone().multiply(o.calf);
      D['foot_' + s] = calfF.clone().multiply(rot(AX, st.pt * 66)).multiply(o.foot);
      D['ball_' + s] = calfF.clone().multiply(rot(AX, st.pt * 80)).multiply(o.foot);
      Object.assign(J, this.chain(D, ['thigh_' + s, 'calf_' + s, 'foot_' + s, 'ball_' + s]));
    }

    // position du corps : déduite des mains porteuses
    const H = { l: this.handTarget('l', st, app, 1), r: this.handTarget('r', st, app, -1) };
    let gl = Math.max(st.gL, 0), gr = Math.max(st.gR, 0);
    if (gl + gr < .02) gl = gr = 1;
    const root = v3(0, 0, 0);
    const c = Math.cos(rad(st.th)), n = Math.sin(rad(st.th));
    for (const [s, w] of [['l', gl], ['r', gr]]) {
      const sh = J['upperarm_' + s], W = H[s].W;
      const dx = Math.min(Math.abs(W.x - (sh.x + st.sx)), this.A * .985);
      const R = Math.sqrt(this.A * this.A - dx * dx) * Math.min(st.r, 1);
      root.addScaledVector(v3(st.sx, W.y - R * c - sh.y, W.z + R * n - sh.z), w / (gl + gr));
    }
    if (st.f > 0) root.lerp(v3(st.fx, st.fy, st.fz), Math.min(st.f, 1));
    for (const k in J) J[k].add(root);

    for (const s of ['l', 'r']) {
      const o = this.side[s], g = o.sgn, L = s === 'l';
      const chest = D.spine_03, Sp = J['upperarm_' + s];
      const w = MathUtils.smoothstep(L ? st.gL : st.gR, 0, 1);
      const fd = (L ? v3(st.ax, st.ay, st.az) : v3(-st.bx, st.by, st.bz)).applyQuaternion(chest);
      const free = Sp.clone().addScaledVector(fd, this.A);
      const W = free.lerp(H[s].W, w);
      const to = W.clone().sub(Sp);
      const dist = MathUtils.clamp(to.length(), .1, this.A);
      const d = to.normalize();
      const a = (this.L1 ** 2 - this.L2 ** 2 + dist ** 2) / (2 * dist);
      const h = Math.sqrt(Math.max(this.L1 ** 2 - a * a, 0));
      // côté du coude : perpendiculaire au bras dans le plan du corps, plus une ouverture latérale
      const left = v3(1, 0, 0).applyQuaternion(chest);
      const pole = d.clone().applyQuaternion(new Quaternion().setFromAxisAngle(left, Math.PI / 2)).multiplyScalar(Math.cos(rad(st.fl)));
      pole.addScaledVector(left, g * Math.sin(rad(st.fl)));
      pole.addScaledVector(d, -pole.dot(d));
      if (pole.lengthSq() < 1e-6) pole.copy(v3(0, 0, -1).applyQuaternion(chest)).addScaledVector(d, -pole.dot(d));
      pole.normalize();
      const E = Sp.clone().addScaledVector(d, a).addScaledVector(pole, h);
      const wrist = Sp.clone().addScaledVector(d, dist);
      J['lowerarm_' + s] = E;
      J['hand_' + s] = wrist;
      const u = E.clone().sub(Sp).normalize(), f = wrist.clone().sub(E).normalize();
      D['upperarm_' + s] = delta(o.up, AZ, u, pole.clone().negate());
      const freeQ = delta(o.hd, o.palm, f, v3(-g, 0, -.25).applyQuaternion(chest));
      const hq = freeQ.slerp(H[s].q, w);
      D['hand_' + s] = hq;
      D['lowerarm_' + s] = delta(o.fore, o.thumb, f, o.thumb.clone().applyQuaternion(hq));
      const fine = app.type === 'floor', grip = fine ? .28 - .22 * w : .28 + .72 * w, f2 = fine ? st.f2 * w : 0, fp = fine ? st.fp * w : 0;
      for (const fg of ['index', 'middle', 'ring', 'pinky', 'thumb']) {
        let ang = 0;
        for (let i = 1; i <= 3; i++) {
          ang += (fg === 'thumb' ? [16, 26, 32] : [58, 78, 58])[i - 1] * (fg === 'thumb' ? grip * (1 - fp) + f2 * .7 : grip + fp * .95 + (fg === 'ring' || fg === 'pinky' ? f2 * .9 : -f2 * grip));
          D[`${fg}_0${i}_${s}`] = hq.clone().multiply(new Quaternion().setFromAxisAngle(o.curl, rad(ang)));
        }
      }
    }
    return { D, J, root };
  }

  com(J) {
    const c = v3(0, 0, 0);
    const add = (p, q, t, m) => c.addScaledVector(p.clone().lerp(q, t), m);
    add(J.thigh_l.clone().lerp(J.thigh_r, .5), J.neck_01, .4862, MASS.trunk); // milieu des hanches à C7
    add(J.head, J.crown, .5, MASS.head);
    for (const s of ['l', 'r']) {
      add(J['upperarm_' + s], J['lowerarm_' + s], .5772, MASS.upper);
      add(J['lowerarm_' + s], J['hand_' + s], .4574, MASS.fore);
      add(J['hand_' + s], J['hand_' + s], 0, MASS.hand);
      add(J['thigh_' + s], J['calf_' + s], .4095, MASS.thigh);
      add(J['calf_' + s], J['foot_' + s], .4459, MASS.shank);
      add(J['foot_' + s], J['ball_' + s], .6, MASS.foot);
    }
    return c;
  }

  // résout l'angle des bras (et le décalage latéral à un bras) pour équilibrer le corps sur la prise
  balance(st, app, span = 62) {
    const s = { ...st };
    const single = s.gL < .5 !== s.gR < .5;
    for (let pass = 0; pass < (single ? 6 : 1); pass++) {
      const err = (th) => this.com(this.solve({ ...s, th }, app).J).z;
      const base = pass ? s.th : st.th, sp = pass ? 16 : span;
      let best = null, last = null;
      for (let th = base - sp; th <= base + sp; th += 4) {
        const e = err(th);
        if (last && last.e * e <= 0 && (!best || Math.abs(th - base) < Math.abs(best[1] - base))) best = [last.th, th, last.e];
        last = { th, e };
      }
      if (best) {
        let [a, b, ea] = best;
        for (let i = 0; i < 16; i++) {
          const m = (a + b) / 2, em = err(m);
          if (em * ea <= 0) b = m; else { a = m; ea = em; }
        }
        s.th = (a + b) / 2;
      }
      if (single) {
        const hx = s.gR > .5 ? -s.wR : s.wL;
        s.sx -= (this.com(this.solve(s, app).J).x - hx) * .9;
      }
    }
    return s;
  }

  // vol : le bassin est placé pour que le centre de gravité passe exactement où on le demande
  float(st, app, x, y, z) {
    const c = this.com(this.solve({ ...st, f: 1, fx: 0, fy: 0, fz: 0 }, app).J);
    return { ...st, f: 1, fx: x - c.x, fy: y - c.y, fz: z - c.z };
  }

  // hauteur du bassin pour que le pied le plus bas touche le sol
  stand(st, app) {
    const J = this.solve(st, app).J;
    return { ...st, fy: st.fy - Math.min(J.foot_l.y - .085, J.ball_l.y - .02, J.foot_r.y - .085, J.ball_r.y - .02) };
  }

  // flip : l'athlète est passé de l'autre côté de la barre, tout est tourné d'un demi-tour
  apply(st, app, offset, flip) {
    const { D, root, J } = this.solve(st, app);
    const done = new Map();
    for (const b of this.order) {
      const d = D[b.name];
      if (!d) continue;
      const q = d.clone().multiply(this.R[b.name].q);
      b.quaternion.copy(done.get(b.parent) || this.rootQ).invert().multiply(q);
      done.set(b, q);
    }
    // la racine du squelette est au sol : on convertit la position voulue du bassin
    this.root.position.copy(root).sub(this.R.pelvis.p);
    this.root.quaternion.set(0, flip ? 1 : 0, 0, flip ? 0 : 1);
    if (flip) { this.root.position.x *= -1; this.root.position.z *= -1; for (const k in J) { J[k].x *= -1; J[k].z *= -1; } }
    if (offset) this.root.position.add(offset);
    this.root.updateMatrixWorld(true);
    return J;
  }

  // distance libre entre le corps et la barre (négative = traversée) et hauteur minimale au sol
  clearance(J, app) {
    const caps = [['pelvis', 'spine_03', .105], ['spine_03', 'neck_01', .09], ['head', 'crown', .085]];
    for (const s of ['l', 'r']) caps.push(['thigh_' + s, 'calf_' + s, .068], ['calf_' + s, 'foot_' + s, .05], ['foot_' + s, 'ball_' + s, .04]);
    let bar = 9, floor = 9, who = '';
    for (const [a, b, rr] of caps) {
      for (let i = 0; i <= 8; i++) {
        const p = J[a].clone().lerp(J[b], i / 8);
        if (app.type === 'bar') {
          const d = Math.hypot(p.y - app.y, p.z) - rr;
          if (d < bar) { bar = d; who = a; }
        }
        floor = Math.min(floor, p.y - rr);
      }
    }
    return { bar, floor, who };
  }
}

// ---------- trajectoires ----------
// Interpolation d'Hermite monotone : vitesse continue aux points de passage, arrêt seulement au départ et à l'arrivée.
export class Track {
  // v0 : vitesse déjà acquise au départ, pour enchaîner sans marquer d'arrêt
  constructor(keys, v0, v1) {
    this.k = keys;
    this.end = keys[keys.length - 1].t;
    const n = keys.length;
    this.m = keys.map((key, i) => {
      const m = {};
      for (const p of KEYS) {
        if (i === 0 && v0) { const s = (keys[1].s[p] - key.s[p]) / (keys[1].t - key.t), v = v0[p] || 0; m[p] = v * s < 0 ? v : Math.sign(v) * Math.min(Math.abs(v), Math.max(3 * Math.abs(s), 30 * (p === 'th' || p === 'tp'))); continue; }
        if (i === 0 || i === n - 1) { m[p] = i && v1 ? v1[p] || 0 : 0; continue; }
        const a = (key.s[p] - keys[i - 1].s[p]) / (key.t - keys[i - 1].t);
        const b = (keys[i + 1].s[p] - key.s[p]) / (keys[i + 1].t - key.t);
        m[p] = a * b <= 0 ? 0 : Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b)));
      }
      return m;
    });
  }
  at(p, t) {
    const k = this.k;
    if (t <= 0) return k[0].s[p];
    if (t >= this.end) return k[k.length - 1].s[p];
    let i = 0;
    while (k[i + 1].t < t) i++;
    const h = k[i + 1].t - k[i].t, u = (t - k[i].t) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * k[i].s[p] + (u3 - 2 * u2 + u) * h * this.m[i][p]
      + (3 * u2 - 2 * u3) * k[i + 1].s[p] + (u3 - u2) * h * this.m[i + 1][p];
  }
  sample(t) {
    const s = {};
    for (const p of KEYS) s[p] = this.at(p, t);
    return s;
  }
}
