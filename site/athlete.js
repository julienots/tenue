// Un athlète à l'écran : apparence, déplacements entre figures, micro-mouvements.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { Rig, S, Track } from './rig.js';
import { APPS, FIGS, RESTS, route, mount, dismount, standing, gait, STRIDE } from './figures.js';

const skinShader = (u) => (sh) => {
  Object.assign(sh.uniforms, u);
  sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vRest;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;');
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vRest; uniform vec3 uSkin, uHair, uCloth, uPant; uniform float uPump, uSweat; uniform vec4 uKind; // coupe, barbe, tatouage, bas long
    float hh(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    float nz(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
      return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),
                 mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
    // relief des abdominaux et des obliques, défini sur le corps au repos
    float groove(float x, float w){ return exp(-x*x/(w*w)); }
    float absH(vec3 p){
      float ax = abs(p.x), front = smoothstep(.02,.07,p.z);
      float zone = smoothstep(1.00,1.05,p.y)*(1.-smoothstep(1.225,1.26,p.y))*(1.-smoothstep(.072,.095,ax));
      float curveY = p.y + ax*ax*2.2;
      float g = groove(ax,.007)*1.1 + groove(ax-.072,.012)*.9;
      g += (groove(curveY-1.215,.008)+groove(curveY-1.165,.008)+groove(curveY-1.115,.008)+.7*groove(curveY-1.055,.010))*(1.-smoothstep(.06,.075,ax));
      float side = smoothstep(.085,.10,ax)*(1.-smoothstep(.15,.17,ax))*smoothstep(1.12,1.15,p.y)*(1.-smoothstep(1.27,1.30,p.y));
      g += side*.34*pow(.5+.5*sin((p.y+ax*.55)*150.),3.);
      return -g*front*max(zone,side);
    }`)
    .replace('#include <color_fragment>', `
      float ab = absH(vRest)*(.55+.45*uPump); float relief = vColor.g + ab*.10, n1 = nz(vRest*38.), n2 = nz(vRest*420.), strands = nz(vRest*vec3(520.,90.,520.));
      vec3 skin = uSkin * (.93 + .1*n1 + .05*n2);
      vec3 deep = uSkin * vec3(.44,.27,.23);
      skin = mix(deep, skin, smoothstep(.10 + .10*uPump, .62, relief));
      skin *= 1. + (.10 + .16*uPump) * smoothstep(.58, .85, relief);
      skin = mix(skin, skin*vec3(1.10,.86,.82), .35*uPump);
      vec3 P = vRest; float arm = step(.215, abs(P.x))*step(.8, P.y), lg = 1.-arm;
      // tatouages : manchette ou épaule, encre légèrement délavée
      if (uKind.z > .5) {
        float sd = uKind.z > 1.5 ? 1. : step(0., P.x), zone = uKind.z > 2.5 ? smoothstep(.17,.20,abs(P.x))*smoothstep(1.22,1.26,P.y) : arm*sd*smoothstep(.215,.225,abs(P.x));
        vec3 q = P*vec3(26.,26.,26.); float w = nz(q*.8), a = nz(q+w*3.);
        float ink = smoothstep(.030,.0,abs(a-.5)-.018)*.9 + smoothstep(.62,.66,nz(q*.55+7.))*.75 + smoothstep(.02,.0,abs(sin(P.y*46.+w*3.))-.05)*.5;
        skin = mix(skin, mix(vec3(.035,.045,.06), skin*.25, .35), clamp(ink,0.,1.)*zone*.86);
      }
      // barbe : joues, menton et moustache
      float ax = abs(P.x), edge = .006*(nz(P*160.)-.5), top = 1.547 + smoothstep(.018,.034,ax)*.020 + max(0.,ax-.03)*1.15 + edge;
      float jaw = smoothstep(top+.006,top-.006,P.y)*smoothstep(1.503,1.530,P.y+edge)*smoothstep(.045,.09,P.z);
      jaw = max(jaw, smoothstep(.0055,.002,abs(ax-.0275-(1.58-P.y)*.12))*smoothstep(1.586,1.578,P.y)*step(1.545,P.y)*step(.12,P.z)*.8);
      float stache = smoothstep(.0068,.0015,abs(P.y-1.5800+ax*ax*9.)+edge*.4)*smoothstep(.138,.148,P.z)*smoothstep(.033,.018,ax)*(.55+.45*smoothstep(.0,.006,ax));
      float side = smoothstep(.050,.058,ax)*smoothstep(1.665,1.640,P.y)*smoothstep(1.53,1.55,P.y)*smoothstep(.052,.062,P.z)*smoothstep(.100,.082,P.z);
      float beard = clamp(max(max(jaw,stache),side),0.,1.)*min(uKind.y,1.)*(1.-smoothstep(1.67,1.68,P.y));
      skin = mix(skin, uHair*(.5+.9*strands), beard*(uKind.y > 1.5 ? .72+.24*strands : .42+.25*strands));
      vec3 hairC = uHair * (.55 + .9*strands);
      float hr = vColor.r;
      if (uKind.x > 2.5) hr = smoothstep(.03,.2,hr);                                     // bonnet
      else if (uKind.x > 1.5) hr *= .0;                                                    // crâne rasé
      else if (uKind.x > .5) hr *= mix(.30, 1., smoothstep(1.672,1.712,P.y));                 // dégradé
      float hm = smoothstep(.12, .75, hr + (strands-.5)*.35*step(.05, hr));
      if (uKind.x > 1.5 && uKind.x < 2.5) skin = mix(skin, uHair*.5+skin*.4, vColor.r*.28);
      if (uKind.x > 2.5) { float rib = .8+.2*sin(atan(P.x,P.z)*90.); float bord = 1.680 + P.z*.10, rev = smoothstep(bord+.034, bord+.030, P.y);
        hairC = uCloth*rib*(.8+.3*n2)*mix(1.,.72,rev)*(1.-.5*smoothstep(.0035,.0,abs(P.y-bord-.032))); hm = smoothstep(bord-.001, bord+.001, P.y);
        skin *= 1.-.35*smoothstep(bord-.016, bord, P.y); }
      float pant = uKind.w*lg*smoothstep(.60,.59,P.y)*step(.09,P.y);
      skin = mix(skin, uPant*(.75+.3*n2)*(.7+.5*relief), pant);
      diffuseColor.rgb = mix(mix(skin, hairC, hm), uHair*.7, vColor.b*.85);
      // gouttes de sueur : la peau brille par plaques puis perle
      float wet = uSweat*(1.-hm)*(1.-pant), drops = smoothstep(.70,.80,nz(vRest*150.))*wet;`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor - .10*uPump + .12*n2 - .20*wet*(.4+.6*nz(vRest*24.)) - .25*drops, .82, max(hm, max(pant, beard*.7)));')
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float hgt = drops*.0005 + ab*.0027 + n2*.00006 + n1*.00015; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1)*faceDirection;
        vec3 gr = sign(det)*(dFdx(hgt)*r1 + dFdy(hgt)*r2); normal = normalize(abs(det)*normal - gr); }`);
};

const noise = (t, s) => Math.sin(t * 1.7 + s) * .5 + Math.sin(t * 2.9 + s * 2.3) * .3 + Math.sin(t * 5.3 + s * 4.1) * .2;

export class Athlete {
  constructor(source, look, scene) {
    this.group = clone(source);
    scene.add(this.group);
    this.u = { uSkin: { value: new THREE.Color() }, uHair: { value: new THREE.Color() }, uPump: { value: 0 }, uSweat: { value: 0 }, uCloth: { value: new THREE.Color() }, uPant: { value: new THREE.Color() }, uKind: { value: new THREE.Vector4() } };
    this.mats = {};
    this.group.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      o.frustumCulled = false;
      const n = o.material.name.split('.')[0];
      if (n === 'peau') {
        o.material = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .54, sheen: .22, sheenRoughness: .5, sheenColor: new THREE.Color(.5, .3, .22), specularIntensity: .7 });
        o.material.onBeforeCompile = skinShader(this.u);
        // les couleurs de sommet servent de masques, on ne les multiplie pas
      } else {
        o.material = this.mats[n] || o.material.clone();
        if (n === 'oeil') { o.material.vertexColors = true; o.material.roughness = .1; }
        this.mats[n] = o.material;
      }
    });
    this.rig = new Rig(this.group);
    this.offset = new THREE.Vector3();
    this.setLook(look);
    this.time = Math.random() * 20;
    this.err = 0; this.effort = 0; this.tension = 0; this.fatigue = 0; this.speed = 1;
    this.flip = 0; // 1 : passé de l'autre côté de la barre, dos au public
    this.idle(0, 0, 0);
  }
  setLook(l) {
    this.look = l;
    this.u.uSkin.value.set(l.skin);
    this.u.uHair.value.set(l.hair);
    this.u.uKind.value.set(l.cut || 0, l.beard || 0, l.ink || 0, l.long ? 1 : 0);
    this.u.uCloth.value.set(l.band); this.u.uPant.value.set(l.short).multiplyScalar(.8);
    this.mats.short?.color.set(l.short);
    this.mats.ceinture?.color.set(l.band);
    this.mats.chaussure?.color.set(l.shoe || '#d8d4cc');
    this.mats.poignet?.color.set(l.wrap || '#18181b');
  }
  idle(x, z, ya) {
    this.mode = 'idle'; this.flip = 0;
    this.app = 'bar';
    this.fig = RESTS.bar;
    this.offset.set(x, 0, z);
    this.stand = standing(this.rig, { ya, ax: .17, ay: -.95, az: .1, bx: .17, by: -.95, bz: .1 });
    this.state = this.stand;
    this.cheerT = 0;
  }
  cheer() { this.cheerT = 1.6; }
  start(app) {
    this.app = app; this.flip = 0;
    this.offset.fromArray(APPS[app].pos);
    this.play(mount(this.rig, app), RESTS[app], 'mount');
  }
  leave() { this.play(dismount(this.rig, this.app, this.base()), RESTS[this.app], 'leave'); }
  base() { const s = this.track ? this.track.sample(this.t) : this.fig.s; return s.flip ? { ...s, flip: 0 } : s; }
  // vitesse du corps à cet instant : le mouvement suivant part avec, il ne s'arrête pas pour repartir
  get vel() {
    if (!this.track || !/dyn|move/.test(this.mode)) return undefined;
    const h = .012, a = this.track.sample(Math.max(0, this.t - h)), b = this.track.sample(this.t), v = {}; if ((a.flip || 0) !== (b.flip || 0)) return undefined;
    for (const k in b) v[k] = (b[k] - a[k]) / h * this.speed; return v;
  }
  // fin d'un élan : si la reprise s'est faite de l'autre côté, l'athlète y reste
  turn() { if (this.mode === 'dyn') { this.flip ^= this.track.sample(this.t).flip || 0; this.fig = RESTS[this.app]; } }
  play(track, fig, mode) { this.track = track; this.t = 0; this.next = fig; this.mode = mode; this.since = 0; }
  go(fig, speed = 1) {
    const s = this.base(), v = this.vel;
    this.turn(); this.speed = speed;
    this.play(route(this.fig, s, fig, v), fig, 'move');
  }
  // élan, lâcher ou sortie : le mouvement est joué tel quel
  launch(fig, e = fig, t = 0) { this.turn(); this.speed = 1; this.play(e.track, fig, 'dyn'); this.t = t; }
  // lâcher raté : on retombe sur ses pieds
  drop() {
    const s = this.state, w = APPS[this.app], J = this.rig.solve(s, w).J, y0 = J.pelvis.y, z = Math.max(-1.5, Math.min(1.5, J.pelvis.z * 1.15));
    const turn = Math.round(s.tp / 360) * 360, ya = Math.round(s.ya / 360) * 360;
    const land = { ...standing(this.rig, { fz: z, tp: 40, h: 104, k: 112, sp: 22, ax: .5, ay: -.5, az: .7, bx: .5, by: -.5, bz: .7 }) }, st = standing(this.rig, { fz: z });
    const air = Math.max(.18, Math.sqrt(2 * Math.max(y0 - land.fy, .05) / 9.81)), a = { ...s, f: 1, fx: 0, fy: y0, fz: J.pelvis.z, gL: 0, gR: 0 }, off = { tp: turn, ya };
    const mid = { ...a, fy: y0 - (y0 - land.fy) * .25, tp: s.tp + (turn + 12 - s.tp) * .6, ya, ax: .7, ay: .2, az: .5, bx: .7, by: .2, bz: .5 };
    this.turn();
    this.play(new Track([{ t: 0, s: a }, { t: air * .5, s: mid }, { t: air, s: { ...land, fy: land.fy + .12, tp: turn + 18, hL: 40, hR: 40, kL: 42, kR: 42, ya } }, { t: air + .2, s: { ...land, tp: land.tp + turn, ya } }, { t: air + .75, s: { ...land, tp: land.tp + turn, ya } }, { t: air + 1.35, s: { ...st, tp: st.tp + turn, ya } }]), RESTS[this.app], 'leave');
    this.falling = true;
  }
  // position au sol, dans le monde
  get ground() { const J = this.rig.solve(this.state, APPS[this.app]).J, k = this.flip ? -1 : 1; return [this.offset.x + J.pelvis.x * k, this.offset.z + J.pelvis.z * k]; }
  // marche jusqu'à l'agrès, en contournant ce qui gêne
  walk(app, toFace = 0) {
    const [x0, z0] = this.ground, P = Array.isArray(app) ? app : APPS[app].pos, low = app === 'para' || app === 'sol';
    const x1 = P[0], z1 = P[2] + (Array.isArray(app) ? 0 : low ? -.32 : -.04);
    const side = x0 < -.4 ? -1 : 1, pz = APPS.para.pos[2], cross = Math.min(z0, z1) < pz - .5 && Math.max(z0, z1) > pz + .5;
    const pts = [[x0, z0], ...(cross ? [[side * .95, pz + (z0 > z1 ? .75 : -.75)], [side * .95, pz + (z0 > z1 ? -.75 : .75)]] : []), [x1, z1]];
    // courbe lissée puis relevé des distances
    const C = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const half = this.flip ? 180 : 0, ya = this.mode === 'idle' ? this.stand.ya : half;
    this.path = { C, len: Math.max(C.getLength(), .05), d: 0, v: 0, ya, ph: 0, face: toFace, from: { ...this.state, fx: 0, fz: 0, ya: ((this.state.ya + half + 180) % 360 + 360) % 360 - 180, tp: ((this.state.tp + 180) % 360 + 360) % 360 - 180 }, t: 0, app, z1: Array.isArray(app) ? 0 : low ? -.32 : -.04 };
    this.offset.set(x0, 0, z0); this.app = 'bar'; this.flip = 0; this.mode = 'walk'; this.track = null; this.since = 0; this.falling = false;
  }
  walking(dt) {
    const w = this.path, left = w.len - w.d;
    w.t += dt;
    const near = left < .35, dir = near && w.v < .5 ? null : w.C.getTangentAt(Math.min(1, (w.d + .12) / w.len));
    const want = dir && left > .05 ? Math.atan2(dir.x, dir.z) * 180 / Math.PI : w.face;
    let da = ((want - w.ya + 540) % 360) - 180;
    w.ya += Math.sign(da) * Math.min(Math.abs(da), dt * 420);
    const ok = Math.max(0, Math.cos(Math.min(90, Math.abs(da)) * Math.PI / 180)) ** 2, goal = left < .02 ? 0 : 2.15 * ok * Math.min(1, .25 + left / .6);
    w.v += (goal - w.v) * Math.min(1, dt * 7);
    w.d = Math.min(w.len, w.d + w.v * dt);
    const k = Math.min(1, .25 * Math.min(1, Math.abs(da) / 40) + w.v / 1.7);
    w.ph += (w.v / Math.max(.45, k) + Math.min(60, Math.abs(da)) / 60 * .5) / STRIDE * dt;
    const p = w.C.getPointAt(w.d / w.len);
    this.offset.set(p.x, 0, p.z);
    let s = { ...gait(this.rig, w.ph, k), ya: w.ya };
    const u = Math.min(1, w.t / .28);
    if (u < 1) { const o = {}; for (const key in s) o[key] = w.from[key] + (s[key] - w.from[key]) * u; o.ya = w.ya; s = o; }
    const done = left < .03 && Math.abs(((w.face - w.ya + 540) % 360) - 180) < 3;
    return [s, done];
  }
  get busy() { return this.mode === 'move' || this.mode === 'mount' || this.mode === 'leave'; }
  fall() {
    const rest = RESTS[this.app];
    this.go(rest, this.fig.zone === rest.zone ? 1.75 : 1.5);
    this.mode = 'move';
    this.falling = true;
  }
  startRep() { this.mode = 'rep'; this.phase = 'down'; this.track = this.fig.down; this.t = 0; }
  // mouvement piloté : la position sur la trajectoire est donnée de l'extérieur
  drive(track) { this.mode = 'drive'; this.track = track; this.t = 0; }
  settle(fig) { this.mode = 'hold'; this.track = null; if (fig) this.fig = fig; this.since = 0; this.falling = false; }
  repUp() { this.phase = 'up'; this.track = this.fig.up; this.t = 0; }

  update(dt) {
    this.time += dt;
    let ev = null, st;
    if (this.mode === 'idle') {
      st = { ...this.stand };
      const b = Math.sin(this.time * 1.5);
      st.sp += b * 1.6; st.sh += b * 1.4; st.hd += noise(this.time * .4, 3) * 7;
      st.sx = 0;
      this.cheerT = Math.max(0, this.cheerT - dt);
      const c = Math.min(1, this.cheerT * 3) * Math.min(1, (1.6 - this.cheerT) * 6 + .01);
      if (c > 0) {
        const clap = .10 + .07 * Math.sin(this.time * 19);
        for (const [k, v] of Object.entries({ ax: clap - .28, ay: -.12, az: .72, bx: clap - .28, by: -.12, bz: .72 })) st[k] += (v - st[k]) * c;
      }
    } else if (this.mode === 'walk') {
      const [s, done] = this.walking(dt);
      st = s;
      if (done) { ev = 'there'; this.mode = 'stay'; this.stayState = { ...st, ya: this.path.face }; }
    } else {
      if (this.track && this.mode === 'drive') st = this.track.sample(this.t);
      else if (this.track) {
        this.t += dt * (this.mode === 'mount' || this.mode === 'leave' ? 1 : this.speed);
        const end = this.t >= this.track.end;
        st = this.track.sample(Math.min(this.t, this.track.end));
        // les jambes suivent le bassin avec un léger retard : le mouvement ondule au lieu de tourner d'un bloc
        if (!end && this.mode === 'move') {
          for (const k of ['kL', 'kR', 'pt']) st[k] = this.track.at(k, this.t - .035);
          for (const k of ['hd']) st[k] = this.track.at(k, this.t + .09);
        }
        if (end) {
          if (this.mode === 'rep') { ev = this.phase === 'down' ? 'low' : 'top'; if (this.phase === 'down') this.phase = 'wait'; else { this.track = null; this.mode = 'hold'; } }
          else {
            const was = this.mode;
            if (was === 'dyn') { this.flip ^= st.flip || 0; st.flip = 0; }
            this.fig = this.next; this.track = null; this.since = 0;
            const out = was === 'leave' || (was === 'dyn' && this.fig.exit);
            if (was === 'dyn') this.fig = RESTS[this.app];
            this.mode = out ? 'left' : 'hold';
            ev = was === 'mount' ? 'ready' : out ? 'left' : was === 'dyn' ? 'caught' : 'arrive';
            this.falling = false; this.speed = 1;
            if (out) this.leftState = { ...st, tp: st.tp - Math.round(st.tp / 360) * 360, ya: st.ya - Math.round(st.ya / 360) * 360 };
          }
        }
      }
      if (!st) st = this.mode === 'stay' ? { ...this.stayState } : this.mode === 'left' ? { ...this.leftState } : { ...this.fig.s };
      if (this.mode !== 'left' && this.mode !== 'stay' && this.mode !== 'dyn' && st.f < .01) {
        this.since += dt;
        const T = this.tension, f = this.fatigue, tt = this.time;
        // amorti d'arrivée, respiration, tremblement qui monte avec la fatigue, défaut d'équilibre visible
        const settle = this.mode === 'hold' ? Math.exp(-this.since * 4.2) * Math.sin(this.since * 10.5) * 1.5 : 0;
        const shake = T * (.10 + .55 * f * f + .5 * this.effort);
        const e = this.err;
        st.tp += settle + noise(tt * 1.3, 1) * .5 + Math.sin(tt * 53) * shake * .5 + e * 6;
        st.hL += Math.sin(tt * 47) * shake + noise(tt, 5) * .6 - Math.abs(e) * 7 + Math.abs(e) * 3;
        st.hR += Math.sin(tt * 44 + 1) * shake + noise(tt, 9) * .6 - Math.abs(e) * 4;
        st.th += noise(tt * 1.1, 2) * .4 + e * 2.2;
        st.sp += Math.sin(tt * (1.8 + f * 2)) * (.7 + f * .8) - Math.abs(e) * 5;
        st.aL += Math.sin(tt * 39) * shake * .4; st.aR += Math.sin(tt * 41) * shake * .4;
        // la forme se dégrade avec la fatigue : les jambes tombent, le gainage lâche, genoux et coudes plient
        const D = T * f ** 1.4 * (this.mode === 'move' ? .5 : 1);
        if (D > .01) {
          const inv = Math.abs(st.tp % 360), flat = Math.max(0, Math.cos((Math.abs(inv - 90) < 91 ? inv - 90 : inv - 270) * Math.PI / 180));
          const low = /malt|vic/.test(this.fig.id) ? .5 : 1, L = this.app === 'para' ? .7 : 1;
          if (st.tp > 40 && st.tp < 130) { st.tp -= 12 * D * flat * low * (this.app === 'sol' ? .6 : 1); st.sp -= 15 * D * low; st.hL += 6 * D * low; st.hR += 10 * D * low; }
          else if (st.tp < -45 && st.tp > -135) { st.tp += 13 * D * flat * low; st.hL += 13 * D * low; st.hR += 17 * D * low; }
          else if (st.tp < -225 && st.tp > -315) { st.tp -= 10 * D * flat; st.hL += 9 * D; st.hR += 13 * D; }
          else if (inv > 135) { st.sp -= 13 * D; st.hL -= 8 * D; st.hR += 7 * D; }
          else if (st.hL > 45) { st.hL -= 11 * D * L; st.hR -= 15 * D * L; }
          else { st.hL += 7 * D; st.hR += 11 * D; }
          st.kL += 9 * D; st.kR += 17 * D;
          st.aL += 3 * D; st.aR += 4 * D;
          st.pt -= 24 * D; st.hd += 6 * D;
          if (st.r > .97) st.r -= .022 * D;
        }
        if (st.r > .97) st.r = Math.min(1, st.r - Math.max(0, Math.abs(e) - .55) * .06);
      }
    }
    const pump = /idle|left|walk|stay/.test(this.mode) ? .3 : .35 + .65 * this.tension;
    this.u.uSweat.value += ((this.mode === 'idle' ? .12 : Math.min(1, .15 + this.fatigue * 1.3)) - this.u.uSweat.value) * Math.min(1, dt * .8);
    this.u.uPump.value += (pump - this.u.uPump.value) * Math.min(1, dt * 2.5);
    this.state = st;
    // pieds jamais sous le sol pendant le saut, l'appui et la réception
    if (this.mode === 'mount' || this.mode === 'leave' || this.mode === 'left' || (this.mode === 'dyn' && st.f > .5)) {
      const J = this.rig.solve(st, APPS[this.app]).J, y = Math.min(J.foot_l.y - .085, J.ball_l.y - .02, J.foot_r.y - .085, J.ball_r.y - .02);
      if (y < 0) { const fix = Math.min(-y, .12) / Math.max(st.f, .3); st = { ...st, fy: st.fy + fix }; }
    }
    this.J = this.rig.apply(st, APPS[this.app], this.offset, this.flip ^ (st.flip || 0));
    return ev;
  }
}
