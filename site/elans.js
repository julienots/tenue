// Balanciers, lâchers, grands tours, sorties.
// Accroché : un pendule réel (gravité et poussée de l'athlète). En l'air : le centre de gravité suit une chute libre.
// Un élan est fait de morceaux : départ, F (bas du balancier, vers l'avant), figure, F encore, retour au calme.
// Deux élans s'enchaînent de F à F : la reprise de l'un lance l'autre, sans arrêt.
import { S, Track } from './rig.js';

const G = 9.81, K = 7.1, WF = 3.4, D = 180 / Math.PI;
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const bump = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
const lerp = (a, b, t) => a + (b - a) * t;
const mixS = (a, b, t) => { const o = {}; for (const k in a) o[k] = lerp(a[k], b[k], t); return o; };
let R = null;

// angle dans le temps entre deux points (angle, vitesse) : pendule avec un effort constant, calculé pour arriver juste
function leg([a, wa], [b, wb]) {
  const tq = (.5 * wb * wb - .5 * wa * wa + K * (Math.cos(a) - Math.cos(b))) / (b - a), dir = Math.sign(b - a), T = [[0, a, wa]];
  let p = a, w = wa, t = 0;
  const h = .004;
  while ((b - p) * dir > 1e-4 && t < 3) {
    w += (-K * Math.sin(p) + tq) * h;
    if (w * dir < .25) w = dir * .25 * Math.max(.25, Math.min(1, Math.abs(b - p) * 6));
    p += w * h; t += h; T.push([t, p, w]);
  }
  T[T.length - 1][1] = b;
  return T;
}
function path(pts) {
  const T = [], marks = [0];
  let t0 = 0;
  for (let i = 1; i < pts.length; i++) { const L = leg(pts[i - 1], pts[i]); for (const [t, p, w] of i > 1 ? L.slice(1) : L) T.push([t0 + t, p, w]); t0 += L[L.length - 1][0]; marks.push(t0); }
  const at = (t) => { let lo = 0, hi = T.length - 1; if (t <= 0) return T[0]; if (t >= T[hi][0]) return T[hi]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][0] <= t) lo = m; else hi = m; } const u = (t - T[lo][0]) / (T[hi][0] - T[lo][0]); return [t, lerp(T[lo][1], T[hi][1], u), lerp(T[lo][2], T[hi][2], u)]; };
  return { end: t0, marks, at };
}

// corps suspendu dans le prolongement des bras ; phi > 0 : derrière la barre. Cambré avant le bas, fermé après : c'est ce qui donne la vitesse
function hang(phi, w, o = {}) {
  let q = phi * D; q -= Math.round(q / 360) * 360;
  const f = .5 - .5 * Math.tanh(w * .9), b = 1 - f, low = bump(q, 0, 26);
  const arch = f * bump(q, 14, 24) + b * smooth(28, 80, q) * .7, kick = f * smooth(8, 58, -q) * (1 - smooth(95, 150, -q));
  const s = S({ th: -phi * D, tp: phi * D, gi: 1, w: .25, a: -2, pt: 1, sh: 17, pr: 2, hd: 6 * kick - 4 * arch,
    h: 4 - 13 * arch + 27 * kick + 9 * b * low, k: 5 + 20 * low + 10 * arch, sp: 4 - 13 * arch + 11 * kick, ...o });
  return s;
}
const comOf = (s, app) => R.com(R.solve(s, app).J);

// morceaux mis bout à bout ; chacun a son propre repère, rien n'est interpolé entre deux morceaux
export class Parts {
  constructor(parts) { let t = 0; this.p = parts.map((x) => { const o = { ...x, t0: t }; t += x.track.end; return o; }); this.end = t; }
  sample(t) { let i = this.p.length - 1; while (i && t < this.p[i].t0) i--; const p = this.p[i], s = p.track.sample(t - p.t0); s.flip = (s.flip || 0) ^ (p.flip ? 1 : 0); return s; }
  at(k, t) { return this.sample(t)[k]; }
}
const bake = (end, fn, step = .03) => { const n = Math.max(2, Math.ceil(end / step)), k = []; for (let i = 0; i <= n; i++) { const t = end * i / n; k.push({ t, s: fn(t) }); } return new Track(k, slope(fn, 0)); };
const slope = (fn, t) => { const a = fn(t), b = fn(t + .004), v = {}; for (const k in a) v[k] = (b[k] - a[k]) / .004; return v; };
// Track s'arrête en bout de course : on prolonge d'un cran pour garder la vitesse à la jointure
const cut = (end, fn, step = .03) => { const n = Math.max(2, Math.ceil(end / step)), k = []; for (let i = 0; i <= n + 1; i++) { const t = end * i / n; k.push({ t, s: fn(t) }); } const tr = new Track(k, slope(fn, 0)); tr.end = end; return tr; };

const clean = (s) => ({ ...s, f: 0 });
const START = [[0, 0], [.86, 0], [0, -WF]], BACK0 = [[0, 0], [-.8, 0]], BACKF = [[0, -WF], [-1.12, 0]];
const STOP = [[0, -WF], [-1.02, 0], [.62, 0], [-.24, 0], [0, 0]];
const from = (rest, fn) => (t) => { const s = fn(t), u = smooth(0, .3, t); return u < 1 ? { ...mixS(rest, s, u), gi: u } : s; };
// deux versions de chaque élan : depuis la suspension arrêtée (track) et dans la foulée d'un autre (flow)
const both2 = (make) => (rest, app) => { const a = make(rest, app, false), b = make(rest, app, true); return { ...a, flow: b }; };
const intro = (rest, flow) => { if (flow) return []; const P = path(START); return [{ track: cut(P.end, from(rest, (t) => { const [, p, w] = P.at(t); return hang(p, w); })) }]; };
const total = (L) => L.reduce((a, x) => a + x.track.end, 0);
function stopping(rest) {
  const P = path(STOP), e = P.end;
  return { end: e, track: bake(e, (t) => { const [, p, w] = P.at(t), s = hang(p, w), u = smooth(e - .75, e, t); return u ? { ...mixS(s, rest, u), gi: 1 - u } : s; }) };
}

// Vol entre un lâcher (repère d'avant) et une reprise (repère d'après).
// o : { off, v, land, air, flip, tp, tw, ro (angles d'arrivée), pose(u), arm(u), let: [gauche, droite] }
function flight(app, o) {
  const sg = o.flip ? -1 : 1, c0 = comOf(o.off, app), c1 = comOf(o.land, app), T = o.air;
  const off = o.flip ? { ...o.off, tp: -o.off.tp, tw: o.tw0 ?? 180, fx: 0 } : { ...o.off, tw: 0 };
  const A = { x: c0.x * sg, y: c0.y, z: c0.z * sg }, v = { x: 0, y: o.v.y, z: o.v.z * sg };
  const need = { y: (c1.y - A.y) / T + .5 * G * T, z: (c1.z - A.z) / T };
  const dv = { y: Math.max(-1.6, Math.min(1.6, v.y - need.y)), z: Math.max(-1.6, Math.min(1.6, v.z - need.z)) };
  // plus le corps est groupé, plus il tourne vite
  const N = 60, acc = [0]; for (let i = 0; i < N; i++) acc.push(acc[i] + 1 / (1.35 - (o.tuck ? o.tuck((i + .5) / N) : 0) * .8));
  const prog = (u) => { const x = Math.min(N, Math.max(0, u * N)), i = Math.min(N - 1, x | 0); return lerp(acc[i], acc[i + 1], x - i) / acc[N]; };
  const spin = o.spin || prog, a0 = freeArms(o.off, app), a1 = freeArms(o.land, app);
  const pose = (t) => {
    const u = Math.min(1, Math.max(0, t / T)), e = u * u * (3 - 2 * u), q = prog(u), s = mixS(off, o.land, e), p = o.pose(u);
    const w0 = 1 - smooth(0, .16, u), w1 = smooth(.72, .97, u), wm = Math.max(0, 1 - w0 - w1);
    for (const k in p) if (k in s) s[k] = s[k] * (w0 + w1) + p[k] * wm;
    s.tp = lerp(off.tp, o.tp, q); s.tw = lerp(off.tw, o.tw || 0, spin(u)); s.ro = lerp(0, o.ro || 0, q); s.gi = 1;
    for (const k of ['ax', 'ay', 'az', 'bx', 'by', 'bz']) s[k] = a0[k] * w0 + a1[k] * w1 + (p[k] ?? a1[k]) * wm;
    const gone = o.let || [.04, .04], back = smooth(.84, 1, u);
    s.gL = Math.max(1 - smooth(0, gone[0], u), back); s.gR = Math.max(1 - smooth(0, gone[1], u), back);
    const k = t * (1 - u) ** 2, y = A.y + need.y * t - .5 * G * t * t + dv.y * k, z = A.z + need.z * t + dv.z * k;
    return R.float(s, app, 0, y, z);
  };
  // premier instant dans le repère du lâcher : la main quitte la barre là où elle était
  const h = Math.max(...(o.let || [.04, .04])) * T;
  const flipBack = (s) => ({ ...s, tp: -s.tp, tw: s.tw - 180, fx: -s.fx, fz: -s.fz, ro: -s.ro });
  if (!o.flip) return [{ track: bake2(0, T, pose), flip: 0 }];
  return [{ track: bake2(0, h, (t) => flipBack(pose(t))), flip: 0 }, { track: bake2(h, T, pose), flip: 1 }];
}
const bake2 = (a, b, fn) => { const f = (t) => fn(a + t), n = Math.max(3, Math.ceil((b - a) / .022)), k = []; for (let i = 0; i <= n; i++) k.push({ t: (b - a) * i / n, s: f((b - a) * i / n) }); const v = slope(f, 0), tr = new Track(k, v); const e = f(b - a), e0 = f(b - a - .004), m = tr.m[n]; for (const p in m) m[p] = (e[p] - e0[p]) / .004; return tr; };
// direction des bras dans le repère du buste quand les mains tiennent la barre
function freeArms(s, app) {
  const { D: d, J } = R.solve(s, app), q = d.spine_03.clone().invert(), o = {};
  for (const [side, a] of [['l', 'a'], ['r', 'b']]) { const v = J['hand_' + side].clone().sub(J['upperarm_' + side]).multiplyScalar(1 / R.A).applyQuaternion(q); o[a + 'x'] = side === 'l' ? v.x : -v.x; o[a + 'y'] = v.y; o[a + 'z'] = v.z; }
  return o;
}
const TIGHT = { ax: -.02, ay: -.22, az: .42, bx: -.02, by: -.22, bz: .42 }, both = (x, y, z) => ({ ax: x, ay: y, az: z, bx: x, by: y, bz: z });

// reprise : les bras encaissent, le corps repart vers l'avant
function regrab(app, phi, w, r = .8) {
  const P = path([[phi, w], [0, -WF]]), fn = (t) => { const [, p, v] = P.at(t), k = 1 - smooth(0, .3, t); const s = hang(p, v); return { ...s, r: lerp(1, r, k), sh: 17 + 9 * Math.sin(Math.PI * smooth(.05, .5, t)), hL: s.hL + 14 * k, hR: s.hR + 16 * k, kL: s.kL + 16 * k, kR: s.kR + 20 * k, fl: 24 + 8 * k }; };
  return { land: { ...fn(0), gi: 1 }, end: P.end, track: cut(P.end, fn) };
}
const vel = (fn, t, app) => { const a = comOf(fn(t - .006), app), b = comOf(fn(t), app); return b.sub(a).multiplyScalar(1 / .006); };

// ---------- figures lâchées ----------
// front : lâcher au bout du balancier avant ; sinon balancier avant, puis arrière, et lâcher derrière
function release(o) {
  return both2((rest, app, flow) => {
    const st = o.front ? intro(rest, flow) : [], P = path(o.front ? [[0, -WF], [o.at, -o.w]] : [...(flow ? BACKF : BACK0), [0, WF + .3], [o.at, o.w]]);
    const hold0 = (t) => { const [, p, w] = P.at(t), s = hang(p, w); return o.hold ? o.hold(s, t, P.end, p * D) : s; }, hold1 = o.front || flow ? hold0 : from(rest, hold0);
    const up = o.lift && o.lift(hold1(P.end), slope(hold1, P.end - .004)), TH = P.end + (up ? up.end : 0), hold = (t) => (up && t > P.end ? up.sample(t - P.end) : hold1(t));
    const off = clean(hold(TH)), v = vel(hold, TH, app), g = regrab(app, o.to, o.wc ?? -1, o.r ?? .8);
    const fl = flight(app, { ...o, off, v, land: { ...g.land, tp: g.land.tp }, tp: g.land.tp + (o.tp || 0) });
    const sp = stopping(rest), F = o.flip ? 1 : 0, t0 = total(st) + TH, t1 = t0 + o.air, tG = t1 + g.end;
    const track = new Parts([...st, { track: cut(P.end, hold1) }, ...(up ? [{ track: up }] : []), ...fl, { track: g.track, flip: F }, { track: sp.track, flip: F }]);
    return { track, hits: [t0, t1], catchAt: t1, free: true, tG, flip: !!o.flip };
  });
}
// traction derrière la barre : le buste passe au-dessus avant le lâcher (360, 720, alley-oop)
const uprise = (th, tp, r, h, kn = 8) => (s, v) => {
  const m = (o) => ({ ...s, sp: 8, fl: 26, hd: 6, sh: 2, pr: 4, ...o }), g = (h, k) => ({ hL: h, hR: h, kL: k, kR: k });
  const t = new Track([{ t: 0, s }, { t: .15, s: m({ th: -58, tp: 44, r: .78, ...g(14, 16) }) }, { t: .28, s: m({ th: -108, tp: 45, r: .64, ...g(14, 22) }) }, { t: .43, s: m({ th, tp, r, sh: -8, ...g(h, kn) }) }, { t: .5, s: m({ th: th - 8, tp: tp - 4, r: Math.min(1, r + .05), sh: -10, ...g(kn > 8 ? h + 8 : h, kn > 8 ? kn + 5 : 6) }) }], v);
  t.end = .43; return t;
};
const vrille = (turns, air) => release({ at: .3, w: 3, lift: uprise(-150, 28, .93, 6), air, to: .72, tp: 0, tw: 360 * turns, r: .82, wc: -.8,
  spin: (u) => smooth(0, 1, u) * .25 + u * .75, let: [.05, .07],
  pose: (u) => ({ h: 5, hL: 4, hR: 10, kL: 8, kR: 20, sp: 6, sh: -4, hd: -4, aL: -2, aR: -2, r: .8, ...TIGHT }) });
const demi = (turns, air) => release({ front: true, at: -1.42, w: 3.1, air, to: .92, flip: true, tp: 0, tw: 180 + 180 + 360 * turns, r: .78,
  hold: (s, t, e) => { const k = smooth(e - .16, e, t); return { ...s, r: 1 - .16 * k, fl: 30 }; }, spin: (u) => smooth(0, 1, u) * .2 + u * .8, let: [.04, .1],
  pose: () => ({ h: 6, hL: 6, hR: 12, kL: 8, kR: 22, sp: 6, sh: -2, aL: -2, aR: -2, r: .85, ...TIGHT }) });
const geinger = release({ front: true, at: -1.75, w: 3.0, air: .74, to: 1.0, flip: true, tp: 360, tw: 360, r: .86, let: [.04, .1], spin: (u) => smooth(.12, .8, u),
  tuck: (u) => smooth(.1, .3, u) * (1 - smooth(.6, .85, u)), pose: () => ({ hL: 82, hR: 82, kL: 74, kR: 74, sp: 22, hd: -6, sh: 0, r: .85, ...both(.3, -.35, .55) }) });
const frontflip = release({ at: 1.72, w: 2.7, air: .78, to: 1.12, tp: 360, r: .92, tuck: (u) => smooth(.06, .28, u) * (1 - smooth(.6, .88, u)),
  pose: () => ({ h: 118, hL: 118, hR: 118, kL: 126, kR: 126, sp: 36, hd: 20, sh: -4, ...both(.16, -.3, .72) }) });
const frisbee = release({ at: 1.5, w: 2.6, air: .74, to: 1.2, tp: 0, ro: 360, r: .92, tuck: (u) => smooth(.06, .3, u) * (1 - smooth(.6, .88, u)),
  pose: () => ({ hL: 104, hR: 104, kL: 112, kR: 112, sp: 26, aL: 10, aR: 10, hd: 0, sh: 0, ...both(.22, -.2, .6) }) });
const alley = release({ at: .3, w: 3, lift: uprise(-146, 32, .95, 108, 138), air: .84, to: .95, flip: true, tp: 0, tw: 360, tw0: 180, r: .84, wc: -.8, let: [.05, .3],
  tuck: (u) => smooth(.04, .25, u) * (1 - smooth(.6, .9, u)), pose: () => ({ hL: 128, hR: 126, kL: 136, kR: 133, sp: 30, hd: -4, sh: -4, ...both(.3, -.5, .45) }) });

// skin the cat lancé, sans vrille : les pieds passent sous la barre entre les bras, le corps se déplie vers le ciel, reprise derrière
const shrimp = both2((rest, app, flow) => {
  const st = intro(rest, flow), a = hang(0, -WF), v0 = slope((t) => { const [, p, w] = Q.at(t); return hang(p, w); }, 0);
  const pose = ({ h, k, ...o }) => ({ ...hang(0, -WF), aL: 0, aR: 0, hL: h, hR: h, kL: k, kR: k, ...o });
  const keys = [{ t: 0, s: a }, { t: .2, s: pose({ th: 14, tp: -36, h: 58, k: 70, sp: 16, sh: 12 }) }, { t: .4, s: pose({ th: -8, tp: -96, h: 134, k: 148, sp: 42, sh: 0 }) }, { t: .56, s: pose({ th: -20, tp: -150, h: 138, k: 144, sp: 52, sh: 0 }) }, { t: .7, s: pose({ th: -26, tp: -184, h: 74, k: 66, sp: 26, sh: -2, r: .97 }) }, { t: .84, s: pose({ th: -38, tp: -200, h: 4, k: 4, sp: 0, sh: -10, r: .9 }) }, { t: .87, s: pose({ th: -41, tp: -203, h: 0, k: 2, sp: -3, sh: -11, r: .885 }) }];
  const h = new Track(keys, v0); h.end = .84;
  const hold = (t) => h.sample(t), off = clean(hold(.84)), v = vel(hold, .84, app), g = regrab(app, 1.36, -.6, .98), air = .6;
  const fl = flight(app, { off, v, land: g.land, air, tp: g.land.tp - 360, pose: (u) => ({ hL: -8, hR: -8, kL: 4, kR: 4, sp: -12, hd: -8, sh: 0, r: .95, ...both(.34, lerp(-.75, .8, smooth(.1, .75, u)), -.35) }) });
  const sp = stopping(rest), t0 = total(st) + .84, t1 = t0 + air;
  return { track: new Parts([...st, { track: h }, ...fl, { track: g.track }, { track: sp.track }]), hits: [t0, t1], catchAt: t1, free: true, tG: t1 + g.end };
});
const Q = path([[0, -WF], [-1.1, 0]]);

// ---------- grands tours ----------
// arrière, paumes devant : on monte par l'avant, on passe à l'équilibre, on redescend par derrière
const giant = (n) => both2((rest, app, flow) => {
  const st = intro(rest, flow), sp = stopping(rest), pts = [[0, -WF]];
  for (let i = 0; i < n; i++) pts.push([-Math.PI * (2 * i + 1), -1.75], [-Math.PI * (2 * i + 2), i === n - 1 ? -4.3 : -5.4]);
  const P = path(pts), T = P.end;
  const track = new Parts([...st, { track: cut(T, (t) => { const [, p, w] = P.at(t); return hang(p, w); }) }, { track: sp.track }]);
  return { track, hits: P.marks.slice(1).filter((_, i) => i % 2 === 0).map((t) => total(st) + t), free: false, tG: total(st) + T, boost: 4.3 / WF };
});
// avant, paumes vers soi : on monte par l'arrière. Les mains se retournent une par une avant de partir
const giantAv = (rest, app) => {
  const P = path([[0, 0], [-.85, 0], [Math.PI, 1.75], [2 * Math.PI, 4.6], [2 * Math.PI + 1.05, 0], [2 * Math.PI, -2.2], [2 * Math.PI - .6, 0], [2 * Math.PI + .2, 0], [2 * Math.PI, 0]]), T = P.end;
  const turn = (t, k) => { const a = smooth(.05, .4, t), b = smooth(.4, .75, t), lift = (x) => .06 * Math.sin(Math.PI * x); return { ...rest, unL: k ? 1 - a : a, unR: k ? 1 - b : b, yL: lift(a), yR: lift(b), sx: .03 * (Math.sin(Math.PI * b) - Math.sin(Math.PI * a)) }; };
  const un = { unL: 1, unR: 1 }, r1 = { ...rest, ...un };
  const m = P.marks[3], up = (t) => { const [, p, w] = P.at(t), s = { ...hang(p, w), ...un }, u = smooth(0, .25, t); return u < 1 ? { ...mixS(r1, s, u), gi: u } : s; };
  const calm = (t) => { const [, p, w] = P.at(m + t), s = { ...hang(p - 2 * Math.PI, w), ...un }, z = smooth(T - m - .6, T - m, t); return z ? { ...mixS(s, r1, z), gi: 1 - z } : s; };
  const track = new Parts([{ track: bake(.8, (t) => turn(t, 0)) }, { track: cut(m, up) }, { track: bake(T - m, calm) }, { track: bake(.8, (t) => turn(t, 1)) }]);
  return { track, hits: [.8 + P.marks[2]], free: false };
};

// un élan lancé plus vite que d'habitude (sortie de grand tour) : il démarre à la vitesse reçue puis revient à la normale
export function warped(e, k, d = .28) {
  if (Math.abs(k - 1) < .02) return e;
  const f = (t) => t + (k - 1) * d * (1 - Math.exp(-t / d)), inv = (x) => { if (x === undefined) return x; let a = 0, b = x + 1; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (f(m) < x) a = m; else b = m; } return (a + b) / 2; };
  return { ...e, track: { end: inv(e.track.end), sample: (t) => e.track.sample(f(t)) }, hits: e.hits.map(inv), catchAt: inv(e.catchAt), tG: inv(e.tG) };
}

// élan choisi pendant que le corps se balance encore : on rejoint le départ là où il en est, en fondu
export function joined(prev, t0, fig) {
  const a = prev.sample(t0), b = prev.sample(t0 + .02), at = phase(a, (b.th - a.th) / .02), std = fig.track, m = (t) => (t === undefined ? t : Math.max(0, t - at));
  return { ...fig, hits: fig.hits.map(m), catchAt: m(fig.catchAt), tG: m(fig.tG), track: { end: std.end - at, sample: (t) => {
    const s = std.sample(at + t), u = smooth(0, .4, t); if (u >= 1) return s;
    const p = prev.sample(Math.min(t0 + t, prev.end)), o = mixS({ ...s, ...p }, s, u); o.flip = s.flip; return o; } } };
}

// ---------- départ d'un élan depuis n'importe quelle figure ----------
// depuis l'équilibre au-dessus de la barre : on se laisse tomber par derrière, le demi-tour donne la vitesse
export const DESC = { boost: 4.3 / WF, make: (hs) => {
  const P = path([[-Math.PI, -.85], [-2 * Math.PI, -4.3]]), s0 = { ...hs, th: hs.th + 360, tp: hs.tp - 360 };
  return cut(P.end, (t) => { const [, p, w] = P.at(t), s = hang(p, w), u = smooth(0, .4, t); return u < 1 ? { ...mixS(s0, s, u), gi: u } : s; });
} };
// depuis une figure sous la barre : le corps descend, part en arrière et revient. keys : chemin jusqu'à la suspension
export function dropIn(keys, dur, v0) {
  const w = 2.3, a = hang(0, w), b = hang(.004 * w, w), v1 = {}; for (const k in a) v1[k] = (b[k] - a[k]) / .004;
  const t = keys[keys.length - 1].t + dur, P = path([[0, w], [.8, 0], [0, -WF]]);
  return [{ track: new Track([...keys, { t, s: a }], v0, v1) }, { track: cut(P.end, (x) => { const [, p, q] = P.at(x); return hang(p, q); }) }];
}
// balancier au repos : instant du départ arrêté où le corps est au même endroit, à la même vitesse
export function phase(s, vel) {
  const P = path(START), phi = -s.th / D, w = -vel / D;
  let best = 0, cost = 9;
  for (let t = 0; t < P.end; t += .02) { const [, p, q] = P.at(t), c = Math.abs(p - phi) + .3 * Math.abs(q - w); if (c < cost) { cost = c; best = t; } }
  return best;
}

// ---------- sorties ----------
// o : { front, at, w, tours, vrille, vy }
const sortie = (o) => both2((rest, app, flow) => {
  const st = o.front ? intro(rest, flow) : [], P = path(o.front ? [[0, -WF], [o.at, -o.w]] : [...(flow ? BACKF : BACK0), [0, WF + .2], [o.at, o.w]]);
  const hold0 = (t) => { const [, p, w] = P.at(t); return hang(p, w); }, hold = o.front || flow ? hold0 : from(rest, hold0);
  const off = clean(hold(P.end)), v = vel(hold, P.end, app), c0 = comOf(off, app), way = o.front ? -1 : 1, off0 = { ...off, tw: 0 };
  const lp = { tp: 14, hL: 30, hR: 30, kL: 34, kR: 34, sp: 8, pt: .12, a: 4, ax: .55, ay: -.35, az: .5, bx: .55, by: -.35, bz: .5 };
  const land = R.stand(standing(lp), app), low = standing({ ...lp, tp: 34, hL: 88, hR: 88, kL: 94, kR: 94, sp: 14, pt: 0 }), up = standing({ a: 4, tp: 0, h: 0, k: 2, ax: .2, ay: -.95, az: .1, bx: .2, by: -.95, bz: .1 });
  const cl = R.com(R.solve(land, app).J), H = c0.y - cl.y, vy = Math.max(o.vy, v.y * .8), T = (vy + Math.sqrt(vy * vy + 2 * G * H)) / G, vz = Math.max(-1.4, Math.min(1.4, v.z)), z1 = c0.z + vz * T;
  const tuck = (u) => smooth(.04, o.tours > 1 ? .26 : .34, u) * (1 - smooth(o.tours > 1 ? .7 : .52, .84, u)), N = 60, acc = [0];
  for (let i = 0; i < N; i++) acc.push(acc[i] + 1 / (1.35 - tuck((i + .5) / N) * (o.vrille ? .3 : .85)));
  const prog = (u) => { const x = Math.min(N, u * N), i = Math.min(N - 1, x | 0); return lerp(acc[i], acc[i + 1], x - i) / acc[N]; };
  const goal = way * 360 * (o.tours || 1) + 14, long = !!o.vrille, a0 = freeArms(off, app);
  const air = (t) => {
    const u = Math.min(1, t / T), k = tuck(u), e = smooth(.7, 1, u), s = mixS(off0, land, smooth(0, 1, u)), w0 = 1 - smooth(0, .2, u);
    const deep = long ? { h: 8, k: 6, sp: 4 } : { h: 116, k: 124, sp: 32 }, base = (a, b) => a * (1 - e) + b * e;
    s.hL = s.hR = base(4, 30) * (1 - k) + deep.h * k; s.kL = s.kR = base(4, 34) * (1 - k) + deep.k * k; s.sp = lerp(base(0, 8), deep.sp, k); s.hd = -12 * (1 - k); s.sh = lerp(17, 0, smooth(0, .3, u)); s.aL = s.aR = lerp(-2, 4, e) + (long ? 0 : 8 * k);
    s.tp = lerp(off.tp, goal, prog(u)); s.tw = o.vrille ? o.vrille * smooth(.08, .86, u) : 0; s.gi = 1; s.pt = 1 - .88 * e;
    const arm = long ? TIGHT : both(.2, -.35, .7);
    for (const a of ['ax', 'ay', 'az', 'bx', 'by', 'bz']) s[a] = a0[a] * w0 + (1 - w0) * lerp(arm[a], lp[a], e);
    s.gL = s.gR = 1 - smooth(0, .035, u);
    return R.float(s, app, 0, c0.y + vy * t - .5 * G * t * t + Math.max(-1, Math.min(1, v.y - vy)) * t * (1 - u) ** 2, c0.z + vz * t);
  };
  const put = (s) => { const f = R.float(s, app, 0, 0, z1); return { ...R.stand({ ...f, gL: 0, gR: 0 }, app) }; };
  const A = put(land), B = put(low), C = put(up), B2 = { ...B, tp: B.tp + 2 };
  const soft = new Track([{ t: 0, s: A }, { t: .17, s: B }, { t: .36, s: B2 }, { t: 1.05, s: C }], { fy: -Math.sqrt(vy * vy + 2 * G * H), tp: 40, hL: 200, hR: 200, kL: 220, kR: 220 });
  const down = bake(1.05, (t) => R.stand(soft.sample(t), app));
  const t0 = total(st) + P.end, t1 = t0 + T;
  return { track: new Parts([...st, { track: cut(P.end, hold) }, { track: bake2(0, T, air) }, { track: down }]), hits: [t0, t1], free: true, exit: true };
});
const standing = (o) => S({ f: 1, gL: 0, gR: 0, sx: 0, ...o });

// [id, nom, agrès, difficulté /10, construction, critère]
export const DYN = [
  ['d_front', 'Front flip', 'bar', 3, sortie({ at: 1.45, w: 2.2, tours: 1, vy: 1.6 }), 'Salto avant groupé derrière la barre, réception sur deux pieds.'],
  ['d_salto', 'Flyaway', 'bar', 2, sortie({ front: true, at: -1.2, w: 3, tours: 1, vy: 2.0 }), 'Lâcher en fin de balancier avant, salto arrière, réception un à deux mètres devant.'],
  ['d_giant_av', 'Grand tour avant', 'bar', 3, giantAv, 'Paumes vers soi, bras tendus, passage à l’équilibre.'],
  ['d_360', 'Swing 360', 'bar', 4, vrille(1, .7), 'Buste au-dessus de la barre, un tour serré, reprise bras fléchis.'],
  ['d_geinger', 'Geinger', 'bar', 6, geinger, 'Salto arrière et demi-vrille, reprise face à la barre.'],
  ['d_giant', 'Grand tour arrière', 'bar', 5, giant(1), 'Bras tendus, corps aligné au passage de l’équilibre.'],
  ['d_shrimp', 'Shrimp flip', 'bar', 6, shrimp, 'Pieds entre les bras, le corps se déplie vers le ciel, reprise derrière la barre.'],
  ['d_alley', 'Alley-oop', 'bar', 6, alley, 'Passage groupé par-dessus la barre, demi-tour, reprise de l’autre côté.'],
  ['d_giant2', 'Double grand tour arrière', 'bar', 6, giant(2), 'Deux tours complets sans plier les bras.'],
  ['d_vrille', 'Flyaway vrillé', 'bar', 7, sortie({ front: true, at: -1.3, w: 3.2, tours: 1, vrille: 360, vy: 2.9 }), 'Salto arrière tendu et vrille complète, réception sans pas.'],
  ['d_540', 'Swing 540', 'bar', 7, demi(1, .74), 'Lâcher au balancier avant, un tour et demi, reprise face à la barre.'],
  ['d_frisbee', 'Frisbee', 'bar', 7, frisbee, 'Salto latéral en fin de balancier arrière, reprise bras tendus.'],
  ['d_double', 'Double flyaway', 'bar', 7, sortie({ front: true, at: -1.35, w: 3.3, tours: 2, vy: 3.5 }), 'Deux rotations groupées, réception sans pas.'],
  ['d_720', 'Swing 720', 'bar', 9, vrille(2, .84), 'Deux tours en l’air avant de reprendre la barre.'],
  ['d_jaeger', 'Frontflip regrab', 'bar', 9, frontflip, 'Lâcher au sommet du balancier arrière, salto avant groupé, reprise.'],
  ['d_900', 'Swing 900', 'bar', 10, demi(2, .9), 'Deux tours et demi depuis le balancier avant, reprise face à la barre.'],
];
export const bindRig = (rig) => { R = rig; };
