// Lieux, matériel, public.
import * as THREE from 'three';
import { APPS } from './figures.js';

export const VENUES = {
  parc: { nom: 'Parc de la Cité', top: '#241a45', mid: '#9e3d5c', low: '#ff8a45', cloud: '#ff9a78', sun: [-.62, .16, -.76], sunC: '#ffd09a', key: '#ffab6e', keyI: 3.3, rim: '#8f9bff', rimI: 1.9, amb: '#c78ca8', ambI: .75, fog: '#a9584f', ground: '#574445', mat: '#2c2b33', city: .8, trees: 26, people: 210, graff: true },
  plage: { nom: 'Front de mer', top: '#2b6fb3', mid: '#7fb9dc', low: '#e8efe9', cloud: '#ffffff', sun: [-.5, .62, -.6], sunC: '#fff6df', key: '#fff1d8', keyI: 3.8, rim: '#bfe4ff', rimI: 1.2, amb: '#bcd9ea', ambI: 1.15, fog: '#cfe2e6', ground: '#c9ae84', mat: '#24485a', sea: true, palms: 9, people: 220 },
  toit: { nom: 'Toit-terrasse', top: '#05060f', mid: '#141a3a', low: '#3a2a5e', cloud: '#2b2f5c', sun: [.55, .5, -.66], sunC: '#dfe6ff', key: '#ffd2a6', keyI: 3.6, rim: '#ff4fa3', rimI: 2.6, amb: '#5a63a8', ambI: .75, fog: '#1b1a38', ground: '#33343d', mat: '#1c1d26', city: 2.4, tall: true, lamps: true, people: 220 },
  arene: { nom: 'Arena mondiale', top: '#020205', mid: '#06070d', low: '#0a0b14', cloud: '#0a0b14', sun: [0, -1, 0], sunC: '#000000', key: '#fff3e2', keyI: 4.4, rim: '#4c8dff', rimI: 3.4, amb: '#48507a', ambI: .55, fog: '#07080f', ground: '#15161d', mat: '#1d2a5a', arena: true, people: 420 },
};

const canvasTex = (w, h, draw, rep) => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  return t;
};

export class World {
  constructor(scene, publicScene) {
    this.scene = scene;
    this.time = 0;
    this.excite = 0;
    this.uTime = { value: 0 };
    this.uExcite = { value: 0 };
    this.skyU = { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, low: { value: new THREE.Color() }, cloud: { value: new THREE.Color() }, sunC: { value: new THREE.Color() }, sun: { value: new THREE.Vector3() }, t: this.uTime, stars: { value: 0 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(140, 32, 20), new THREE.ShaderMaterial({
      side: THREE.BackSide, fog: false, depthWrite: false, uniforms: this.skyU,
      vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;uniform vec3 top,mid,low,cloud,sunC,sun;uniform float t,stars;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*9.)*.08;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);
      vec3 c=mix(low,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.16,.7,y));
      float a=max(dot(v,normalize(sun)),0.);c+=sunC*(smoothstep(.9994,.9998,a)*1.4+pow(a,220.)*.5+pow(a,10.)*.22);
      vec2 p=v.xz/(y+.12)*.9+vec2(t*.004,0.);float k=smoothstep(.48,.82,fb(p));
      c=mix(c,cloud+sunC*pow(a,6.)*.3,k*smoothstep(.02,.16,y)*.6);
      vec2 s=floor(v.xz/(y+.3)*140.);c+=stars*step(.9965,h(s))*smoothstep(.1,.4,y)*(.5+.5*sin(t*2.+h(s+3.)*40.));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }));
    scene.add(this.sky);
    scene.fog = new THREE.Fog(0, 14, 70);
    this.key = new THREE.DirectionalLight(0xffffff, 3);
    this.key.position.set(4.5, 6.4, 3.4);
    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    Object.assign(this.key.shadow.camera, { left: -3.4, right: 3.4, top: 4.2, bottom: -3.4, near: .5, far: 18 });
    this.key.shadow.bias = -.0003;
    this.key.shadow.normalBias = .018;
    this.key.shadow.radius = 5;
    this.rim = new THREE.DirectionalLight(0xffffff, 2);
    this.rim.position.set(-4.5, 3.6, -5);
    this.fill = new THREE.DirectionalLight(0xffffff, .55);
    this.fill.position.set(5, 1, -2);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x2a2024, 1);
    scene.add(this.key, this.key.target, this.rim, this.fill, this.hemi);
    this.key.target.position.set(0, 1.3, 0);
    this.buildGear();
    this.crowd = {};
    publicScene.traverse((o) => { if (o.isMesh) this.crowd[o.parent && /^(p|f|a)_|^mc/.test(o.parent.name) ? o.parent.name : o.name] = o.geometry; });
    this.crowdGeo = Object.values(this.crowd);
    this.uLook = { value: new THREE.Vector3(0, 1.5, 0) };
    this.uTalk = { value: 0 };
    this.buildFx();
    this.set = null;
  }

  mesh(geo, mat, x = 0, y = 0, z = 0, parent = this.set, shadow = false) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    m.receiveShadow = shadow;
    parent.add(m);
    return m;
  }

  buildGear() {
    const brushed = canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#b9bcc2'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,255' : '60,62,70'},.10)`; g.fillRect(Math.random() * w, 0, 1, h); }
      g.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 120; i++) g.fillRect(70 + Math.random() * 116, Math.random() * h, 3, 2);
    });
    const steel = new THREE.MeshStandardMaterial({ map: brushed, roughness: .3, metalness: .85 });
    const paint = () => new THREE.MeshStandardMaterial({ color: 0x17181d, roughness: .42, metalness: .55, transparent: true });
    const wood = new THREE.MeshStandardMaterial({ color: 0xc79257, roughness: .55 });
    const strap = new THREE.MeshStandardMaterial({ color: 0x22242b, roughness: .9 });
    this.gear = {};
    this.fades = [];
    const G = (n) => { const g = new THREE.Group(); g.position.fromArray(APPS[n].pos); this.scene.add(g); this.gear[n] = g; return g; };
    const cyl = (r1, r2, h, s = 24) => new THREE.CylinderGeometry(r1, r2, h, s);

    const bar = G('bar'), by = APPS.bar.y;
    const b = this.mesh(cyl(.0165, .0165, 2.7), steel, 0, by, 0, bar, true);
    b.rotation.z = Math.PI / 2;
    this.barMesh = b;
    for (const x of [-1.35, 1.35]) {
      const m = paint();
      this.fades.push({ m, x, z: APPS.bar.pos[2] });
      this.mesh(cyl(.042, .042, by + .1), m, x, (by + .1) / 2, 0, bar, true);
      this.mesh(new THREE.SphereGeometry(.052, 20, 14), m, x, by + .1, 0, bar, true);
      this.mesh(cyl(.056, .056, .09), m, x, by, 0, bar, true);
      for (const s of [-1, 1]) {
        const leg = this.mesh(cyl(.028, .028, 1.25), m, x, .5, s * .36, bar, true);
        leg.rotation.x = -s * .62;
      }
      this.mesh(cyl(.1, .12, .03), m, x, .035, 0, bar, true);
    }

    const para = G('para'), py = APPS.para.y;
    for (const x of [-.25, .25]) {
      const h = this.mesh(cyl(.019, .019, .56), wood, x, py, 0, para, true);
      h.rotation.x = Math.PI / 2;
      for (const z of [-.2, .2]) {
        this.mesh(cyl(.014, .014, py - .04, 16), steel, x, py / 2, z, para, true);
        const foot = this.mesh(new THREE.CapsuleGeometry(.018, .22, 6, 14), strap, x, .042, z, para, true);
        foot.rotation.z = Math.PI / 2;
      }
    }

    G('sol');
    const rings = G('rings'), top = 5.2;
    this.ringParts = [];
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(s * .25, top, 0);
      rings.add(pivot);
      this.mesh(cyl(.011, .011, 1, 10), strap, 0, -.5, 0, pivot, true).name = 'strap';
      const ring = new THREE.Group();
      this.mesh(new THREE.TorusGeometry(.092, .0145, 16, 40), wood, 0, .092, 0, ring, true);
      rings.add(ring);
      this.ringParts.push({ s, pivot, ring });
    }
    const beam = this.mesh(cyl(.05, .05, 3.6), paint(), 0, top, 0, rings, true);
    beam.rotation.z = Math.PI / 2;
    for (const x of [-1.8, 1.8]) {
      const m = paint();
      this.fades.push({ m, x, z: APPS.rings.pos[2] });
      this.mesh(cyl(.05, .06, top + .06), m, x, top / 2, 0, rings, true);
      this.mesh(new THREE.SphereGeometry(.06, 20, 14), m, x, top + .03, 0, rings, true);
    }
  }
  // un agrès seul (fiche d'une figure) ou toute la scène (battle)
  show(app) { const L = [].concat(app); for (const k in this.gear) this.gear[k].visible = L.includes(k); }
  look(p) { this.uLook.value.copy(p); this.key.target.position.set(p.x, 1.3, p.z); this.key.position.set(p.x + 4.5, 6.4, p.z + 3.4); this.rim.position.set(p.x - 4.5, 3.6, p.z - 5); this.rim.target.position.copy(this.key.target.position); this.rim.target.updateMatrixWorld(); }

  // les anneaux suivent réellement les mains, les sangles s'inclinent
  updateRings(st, on) {
    for (const { s, pivot, ring } of this.ringParts) {
      const w = on ? (s > 0 ? st.wL * st.gL + .25 * (1 - st.gL) : st.wR * st.gR + .25 * (1 - st.gR)) : .25;
      const hang = on ? 0 : Math.sin(this.time * 1.4 + s) * .02;
      const p = new THREE.Vector3(s * w, APPS.rings.y, hang);
      ring.position.copy(p);
      const v = p.clone().add(new THREE.Vector3(0, .185, 0)).sub(pivot.position);
      const strap = pivot.children[0];
      strap.scale.y = v.length();
      strap.position.copy(v).multiplyScalar(.5);
      strap.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize());
      const lat = THREE.MathUtils.clamp((w - .3) / .47, 0, 1);
      ring.rotation.set(0, s * (Math.PI / 2 - .5) * (1 - lat * .2), 0);
    }
  }

  load(id) {
    const V = VENUES[id];
    this.id = id;
    if (this.set) {
      this.scene.remove(this.set);
      this.set.traverse((o) => { if (o.isMesh && !this.crowdGeo.includes(o.geometry)) o.geometry.dispose(); });
    }
    this.fans = []; this.woofers = [];
    const set = (this.set = new THREE.Group());
    this.scene.add(set);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const k of ['top', 'mid', 'low', 'cloud', 'sunC']) this.skyU[k].value.set(V[k]);
    this.skyU.sun.value.set(...V.sun);
    this.skyU.stars.value = id === 'toit' ? 1 : 0;
    this.scene.fog.color.set(V.fog);
    this.scene.fog.near = V.arena ? 12 : 16;
    this.scene.fog.far = V.arena ? 46 : V.sea ? 120 : 75;
    this.key.color.set(V.key); this.key.intensity = V.keyI;
    this.rim.color.set(V.rim); this.rim.intensity = V.rimI;
    this.fill.color.set(V.key);
    this.hemi.color.set(V.amb); this.hemi.intensity = V.ambI;
    this.hemi.groundColor.set(V.ground);

    const base = new THREE.Color(V.ground);
    const gtex = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#' + base.getHexString(); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 14000; i++) {
        const c = base.clone().multiplyScalar(.55 + Math.random() * .8);
        g.fillStyle = `rgba(${(c.r * 255) | 0},${(c.g * 255) | 0},${(c.b * 255) | 0},.35)`;
        const r = Math.random() * 2.2; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, 7); g.fill();
      }
    }, 40);
    const ground = this.mesh(new THREE.CircleGeometry(V.sea ? 34 : 80, 72), new THREE.MeshStandardMaterial({ map: gtex, roughness: .96 }), 0, -.012, 0, set);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    // praticable rond
    const mt = canvasTex(1024, 2048, (g, w, h) => {
      g.fillStyle = V.mat; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 52000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,255,255' : '0,0,0'},.055)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      // traces de magnésie sous les agrès
      const sy = (z) => h / 2 + (z - 1) / 13.1 * h;
      for (const a of ['bar', 'para', 'rings', 'sol']) { const y = sy(APPS[a].pos[2]), c = g.createRadialGradient(w / 2, y, 6, w / 2, y, 190); c.addColorStop(0, 'rgba(255,255,255,.30)'); c.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = c; g.fillRect(0, y - 200, w, 400); }
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * .12})`; g.beginPath(); g.ellipse(w / 2 + (Math.random() - .5) * 600, Math.random() * h, 3 + Math.random() * 16, 2 + Math.random() * 7, Math.random() * 3, 0, 7); g.fill(); }
      const cap = (inset) => { g.beginPath(); const R = w / 2 - inset, k = w / 2; g.arc(k, k, R, Math.PI, 0); g.lineTo(w - inset, h - k); g.arc(k, h - k, R, 0, Math.PI); g.closePath(); g.stroke(); };
      g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 7; cap(44); g.strokeStyle = 'rgba(255,122,61,.95)'; g.lineWidth = 15; g.setLineDash([520, 260]); cap(70); g.setLineDash([]);
      g.fillStyle = 'rgba(255,255,255,.2)'; g.font = 'italic 700 150px "Barlow Condensed",sans-serif'; g.textAlign = 'center';
      for (const [x, a] of [[150, -1], [w - 150, 1]]) { g.save(); g.translate(x, h / 2 + 60); g.rotate(a * Math.PI / 2); g.fillText('STREET WORKOUT', 0, 45); g.restore(); }
    });
    const st = new THREE.Shape(), hw = 2.9, hl = 3.6;
    st.absarc(0, hl, hw, 0, Math.PI); st.absarc(0, -hl, hw, Math.PI, Math.PI * 2);
    const sg = new THREE.ExtrudeGeometry(st, { depth: .035, bevelSize: .03, bevelThickness: .012, bevelSegments: 3, curveSegments: 40 }), uv = sg.attributes.uv, ps = sg.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, ps.getX(i) / (hw * 2.06) + .5, ps.getY(i) / ((hw + hl) * 2.02) + .5);
    const mat = this.mesh(sg, [new THREE.MeshStandardMaterial({ map: mt, roughness: .8 }), new THREE.MeshStandardMaterial({ color: 0x111116, roughness: .8 })], 0, -.049, 0, set);
    mat.rotation.x = -Math.PI / 2;
    mat.receiveShadow = true;
    set.position.z = 1;

    if (V.city) this.buildCity(set, rnd, V);
    if (V.trees) this.buildTrees(set, rnd, V.trees);
    if (V.sea) this.buildSea(set, rnd, V);
    if (V.arena) this.buildArena(set, rnd);
    if (V.lamps) this.buildLamps(set);
    this.buildJudges(set);
    this.buildEvent(set, rnd, V);
    this.buildCrowd(set, rnd, V);
  }

  buildCity(set, rnd, V) {
    const tex = [0, 1, 2].map((k) => canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      for (let y = 8; y < h - 8; y += 11 + k * 2) for (let x = 7; x < w - 8; x += 11 + k * 3) if (Math.random() > .62) {
        g.fillStyle = ['#ffb765', '#ffd9a0', '#ff9a5a', '#bcd4ff'][(Math.random() * (V.tall ? 4 : 3)) | 0];
        g.globalAlpha = .4 + Math.random() * .6; g.beginPath(); g.roundRect(x, y, 5 + k, 6, 1.5); g.fill(); g.globalAlpha = 1;
      }
    }));
    const mats = tex.map((t) => new THREE.MeshStandardMaterial({ color: V.tall ? 0x12142a : 0x33202c, roughness: .9, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: V.city }));
    const roof = new THREE.MeshStandardMaterial({ color: V.tall ? 0x0e1022 : 0x2a1b26, roughness: 1 });
    const drop = V.tall ? -9 : 0;
    for (let i = 0; i < 92; i++) {
      const a = i / 92 * Math.PI * 2 + rnd() * .05, r = 34 + rnd() * 26, h = (V.tall ? 12 : 4) + rnd() * rnd() * (V.tall ? 34 : 15), w = 2 + rnd() * 2.6;
      const round = rnd() > .55, x = Math.cos(a) * r, z = Math.sin(a) * r;
      const seg = round ? 28 : 6 + ((rnd() * 3) | 0) * 2;
      const m = this.mesh(new THREE.CylinderGeometry(w * .94, w, h, seg, 1), [mats[i % 3], roof, roof], x, h / 2 + drop, z, set);
      m.rotation.y = rnd() * 6;
      const cap = this.mesh(new THREE.CylinderGeometry(w * .5, w * .92, .7 + rnd() * 1.4, seg), roof, x, h + drop + .4, z, set);
      cap.rotation.y = m.rotation.y;
      if (rnd() > .7) this.mesh(new THREE.CylinderGeometry(.03, .07, 3, 6), roof, x, h + drop + 2, z, set);
    }
    if (V.tall) {
      const rail = new THREE.MeshStandardMaterial({ color: 0x3a3d4a, roughness: .4, metalness: .7 });
      const t = this.mesh(new THREE.TorusGeometry(17, .05, 10, 120), rail, 0, 1.1, 0, set); t.rotation.x = Math.PI / 2;
      const neon = this.mesh(new THREE.TorusGeometry(17, .035, 8, 120), new THREE.MeshBasicMaterial({ color: 0xff5aa8 }), 0, .16, 0, set); neon.rotation.x = Math.PI / 2;
    }
  }
  buildTrees(set, rnd, n) {
    const geo = new THREE.IcosahedronGeometry(1, 4), p = geo.attributes.position, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const k = 1 + .16 * Math.sin(v.x * 9 + v.y * 4) * Math.sin(v.y * 8 - v.z * 5) + .09 * Math.sin(v.z * 19 + v.x * 15) * Math.sin(v.y * 21);
      geo.attributes.normal.setXYZ(i, v.x, v.y, v.z);
      p.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    const trunk = new THREE.MeshStandardMaterial({ color: 0x2f221f, roughness: 1 });
    const leaves = [0x4d5b3c, 0x5e5f3a, 0x3d4f3c].map((c) => new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 1 }), n * 4));
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), cnt = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + rnd() * .12, r = 17 + rnd() * 9, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 2.1 + rnd() * .9;
      this.mesh(new THREE.CylinderGeometry(.08, .15, h, 10), trunk, x, h / 2, z, set);
      for (let k = 0; k < 10; k++) {
        const s = .42 + rnd() * .5, t = k % 3;
        m.compose(new THREE.Vector3(x + (rnd() - .5) * 1.7, h + rnd() * 1.6, z + (rnd() - .5) * 1.7), q, new THREE.Vector3(s, s * .85, s));
        leaves[t].setMatrixAt(cnt[t]++, m);
      }
    }
    leaves.forEach((l, i) => { l.count = cnt[i]; set.add(l); });
    const pole = new THREE.MeshStandardMaterial({ color: 0x1b1b20, roughness: .5, metalness: .5 }), glow = new THREE.MeshBasicMaterial({ color: 0xffdcae });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2 + .3, x = Math.cos(a) * 13.5, z = Math.sin(a) * 13.5;
      this.mesh(new THREE.CylinderGeometry(.04, .06, 4.4, 12), pole, x, 2.2, z, set);
      this.mesh(new THREE.SphereGeometry(.17, 20, 14), glow, x, 4.5, z, set);
    }
  }
  buildSea(set, rnd, V) {
    const sea = this.mesh(new THREE.RingGeometry(26, 140, 96, 1), new THREE.ShaderMaterial({
      uniforms: { t: this.uTime, a: { value: new THREE.Color('#1c6f8e') }, b: { value: new THREE.Color(V.low) }, s: { value: new THREE.Vector3(...V.sun).normalize() } },
      vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `varying vec3 w;uniform float t;uniform vec3 a,b,s;
      void main(){vec2 p=w.xz;float r=length(p);vec3 n=normalize(vec3(sin(p.x*1.7+t*1.3)*.09+sin(p.y*3.1-t*1.7+p.x)*.06,1.,cos(p.y*1.9+t*1.1)*.09+sin(p.x*3.7+t*2.)*.05));
      vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(dot(n,v),0.),3.);vec3 c=mix(a,b,clamp(f+smoothstep(50.,130.,r)*.6,0.,1.));
      c+=vec3(1.,.95,.8)*pow(max(dot(reflect(-s,n),v),0.),90.)*.9;float foam=smoothstep(.0,1.,sin(r*1.6-t*.9+sin(atan(p.y,p.x)*14.)*.7)*.5+.5)*(1.-smoothstep(33.,39.,r));c=mix(c,vec3(1.),foam*.55);
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`,
    }), 0, -.25, 0, set);
    sea.rotation.x = -Math.PI / 2;
    const bark = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 1 }), leaf = new THREE.MeshStandardMaterial({ color: 0x3f7a45, roughness: .8, side: THREE.DoubleSide });
    for (let i = 0; i < V.palms; i++) {
      const a = i / V.palms * Math.PI * 2 + rnd() * .3, r = 15 + rnd() * 5, x = Math.cos(a) * r, z = Math.sin(a) * r, h = 5 + rnd() * 1.6, lean = (rnd() - .5) * 1.6;
      const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0, z), new THREE.Vector3(x + lean * .2, h * .6, z), new THREE.Vector3(x + lean, h, z));
      this.mesh(new THREE.TubeGeometry(curve, 20, .13, 10), bark, 0, 0, 0, set);
      for (let k = 0; k < 11; k++) {
        const g = new THREE.PlaneGeometry(.5, 2.7, 4, 12), p = g.attributes.position;
        for (let j = 0; j < p.count; j++) { const u = (p.getY(j) + 1.35) / 2.7, w = p.getX(j) * Math.sin(Math.PI * Math.min(u * .95 + .05, 1)) * 1.3; p.setXYZ(j, w, .55 * u - 1.5 * u * u - Math.abs(w) * .5, u * 2.7); }
        g.computeVertexNormals();
        this.mesh(g, leaf, x + lean, h, z, set).rotation.y = k / 11 * Math.PI * 2 + rnd() * .3;
      }
    }
  }
  buildLamps(set) {
    const wire = new THREE.MeshBasicMaterial({ color: 0x111118 }), bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.055, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffd79a }), 120), m = new THREE.Matrix4();
    let n = 0;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2, b = a + 2.2, A = new THREE.Vector3(Math.cos(a) * 12, 6.2, Math.sin(a) * 12), B = new THREE.Vector3(Math.cos(b) * 12, 6.2, Math.sin(b) * 12);
      const c = new THREE.QuadraticBezierCurve3(A, A.clone().add(B).multiplyScalar(.5).setY(4.9), B);
      this.mesh(new THREE.TubeGeometry(c, 40, .012, 5), wire, 0, 0, 0, set);
      for (let k = 1; k < 20; k++) bulbs.setMatrixAt(n++, m.makeTranslation(...c.getPoint(k / 20).add(new THREE.Vector3(0, -.08, 0))));
      this.mesh(new THREE.CylinderGeometry(.05, .06, 6.3, 12), new THREE.MeshStandardMaterial({ color: 0x20222c, metalness: .6, roughness: .4 }), A.x, 3.15, A.z, set);
    }
    bulbs.count = n;
    set.add(bulbs);
  }
  buildArena(set, rnd) {
    const dark = new THREE.MeshStandardMaterial({ color: 0x14161f, roughness: .85 });
    for (let i = 0; i < 6; i++) this.mesh(new THREE.CylinderGeometry(10.6 + i * 1.35, 10.6 + i * 1.35, .01, 96, 1, true), dark, 0, 0, 0, set);
    for (let i = 0; i < 7; i++) {
      const r = 9.9 + i * 1.35;
      const step = this.mesh(new THREE.RingGeometry(r, r + 1.36, 96), dark, 0, i * .5, 0, set); step.rotation.x = -Math.PI / 2;
      const front = this.mesh(new THREE.CylinderGeometry(r, r, .5, 96, 1, true), new THREE.MeshStandardMaterial({ color: 0x0f1119, roughness: .8, side: THREE.DoubleSide }), 0, i * .5 - .25, 0, set);
      if (i === 0) front.visible = false;
    }
    const led = this.mesh(new THREE.CylinderGeometry(9.85, 9.85, .42, 128, 1, true), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: this.uTime, e: this.uExcite }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float t,e;void main(){float a=u.x*60.+t*(.6+e*3.);float s=smoothstep(.45,.5,abs(fract(a+u.y*.6)-.5));vec3 c=mix(vec3(.04,.10,.45),vec3(1.,.42,.16),s);gl_FragColor=vec4(c*(.9+e),1.);\n#include <colorspace_fragment>\n}' }), 0, .21, 0, set);
    led.renderOrder = 1;
    const truss = new THREE.MeshStandardMaterial({ color: 0x2a2d38, metalness: .8, roughness: .35 });
    for (const r of [5.2, 5.7]) { const t = this.mesh(new THREE.TorusGeometry(r, .045, 8, 90), truss, 0, 8.2, 0, set); t.rotation.x = Math.PI / 2; }
    const cone = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { e: this.uExcite },
      vertexShader: 'varying float h;varying vec3 n,v;void main(){h=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying float h;varying vec3 n,v;uniform float e;void main(){float f=pow(abs(dot(n,v)),2.);gl_FragColor=vec4(vec3(.65,.78,1.)*f*h*h*(.10+.10*e),1.);}' });
    this.beams = [];
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, x = Math.cos(a) * 5.45, z = Math.sin(a) * 5.45;
      this.mesh(new THREE.SphereGeometry(.17, 18, 12), new THREE.MeshBasicMaterial({ color: 0xeef4ff }), x, 8.05, z, set);
      const g = new THREE.ConeGeometry(1.15, 9, 32, 1, true); g.translate(0, -4.5, 0);
      const c = this.mesh(g, cone, x, 8.05, z, set);
      c.userData = { a, x, z };
      this.beams.push(c);
    }
  }
  personMaterial(kind) {
    const m = new THREE.MeshStandardMaterial({ roughness: .88, vertexColors: true });
    const clap = /clap/.test(kind) ? 1 : 0, calm = /sit|film|mc/.test(kind) ? .25 : /^a_/.test(kind) ? .5 : 1;
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uT: this.uTime, uE: this.uExcite, uLook: this.uLook, uTalk: this.uTalk });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
          uniform float uT,uE,uTalk;uniform vec3 uLook;attribute vec4 aLook;varying vec4 vLook;varying vec3 vMask;varying vec3 vFace;
          float turnTo(vec3 p){ mat4 im = modelMatrix*instanceMatrix; vec3 d = uLook-im[3].xyz; vec3 l = vec3(dot(d,normalize(im[0].xyz)),0.,dot(d,normalize(im[2].xyz)));
            float a = clamp(atan(l.x,l.z), -1.15, 1.15); return a*(.55*smoothstep(.75,1.25,p.y)+.45*smoothstep(1.42,1.56,p.y)); }`)
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n { vec2 fu = vec2(uv.x, 1.-uv.y); float hd = smoothstep(-3.4,-2.4,fu.y)*step(fu.y,4.)*step(abs(fu.x),3.6)*(1.-smoothstep(.3,.7,color.b)); objectNormal = normalize(mix(objectNormal, normalize(vec3(fu.x*.42, fu.y*.10, sign(objectNormal.z+.35)*1.)), hd*.72)); vFace = vec3(fu, hd*step(0.,objectNormal.z)); float a=turnTo(position),c=cos(a),s=sin(a); objectNormal.xz = mat2(c,-s,s,c)*objectNormal.xz; }')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vLook = aLook; vMask = color;
          float ph = aLook.w*6.283, E = uE*${calm.toFixed(2)};
          // applaudissements : les mains se rejoignent
          float hands = ${clap.toFixed(1)}*smoothstep(.20,.34,position.z)*smoothstep(.18,.5,uE);
          transformed.x += -sign(position.x)*hands*(.045+.045*sin(uT*(17.+aLook.w*5.)+ph));
          float a = turnTo(position), c = cos(a), s = sin(a); transformed.xz = mat2(c,-s,s,c)*transformed.xz;
          float jump = max(0., sin(uT*(7.+aLook.w*3.)+ph))*E*.13*step(.35, fract(aLook.w*5.7));
          float bend = smoothstep(.6,1.7,position.y);
          transformed.y += jump;
          transformed.x += sin(uT*(.9+aLook.w)+ph)*.022*bend; transformed.z += sin(uT*(2.+E*6.)+ph)*.012*bend*(1.+E*2.);
          transformed.y += smoothstep(1.35,2.,position.y)*sin(uT*11.+ph)*E*.05;
          ${kind === 'mc' ? 'transformed.y += uTalk*abs(sin(uT*7.))*.035; transformed.z += uTalk*sin(uT*3.5)*.05*bend; transformed.x += uTalk*sin(uT*2.3)*.06*bend;' : ''}`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec4 vLook;varying vec3 vMask;varying vec3 vFace;')
        .replace('#include <color_fragment>', `
          vec3 sk = mix(vec3(.62,.38,.27), vec3(.16,.08,.05), fract(vLook.w*7.3));
          vec3 pant = mix(vec3(.03,.035,.06), vec3(.16,.15,.14), fract(vLook.w*3.7));
          vec3 hr = mix(vec3(.012), vec3(.13,.07,.03), step(.62, fract(vLook.w*11.1)));
          vec2 F = vFace.xy; float ax = abs(F.x), fc = smoothstep(.55,.95,vFace.z);
          float wh = smoothstep(1.15,.8,length(vec2((ax-1.)/.50, F.y/.20))), ir = smoothstep(.20,.13,length(vec2(ax-1.,F.y)));
          float lid = smoothstep(.09,.02,abs(F.y-.21+.35*(ax-1.)*(ax-1.)))*smoothstep(.60,.5,abs(ax-1.));
          float brow = smoothstep(.13,.06,abs(F.y-.62+.30*(ax-1.05)*(ax-1.05)))*smoothstep(.72,.6,abs(ax-1.05));
          float lips = smoothstep(1.,.7,length(vec2(F.x/.92,(F.y+2.08)/.27))), line = smoothstep(.055,.015,abs(F.y+2.06-.05*F.x*F.x))*smoothstep(.95,.8,ax);
          float cheek = smoothstep(.9,0.,length(vec2((ax-1.5)/1.1,(F.y+1.2)/.9)));
          float bd = step(.72, fract(vLook.w*17.3))*${/^f_/.test(kind) ? '0.' : '1.'}*smoothstep(-1.35,-1.75,F.y-.35*max(0.,ax-.9))*(1.-lips);
          vec3 face = mix(sk, sk*vec3(1.12,.86,.82), cheek*.5); face = mix(face, hr+sk*.12, bd*.8);
          face = mix(face, sk*vec3(1.05,.62,.62), lips*.75); face = mix(face, sk*.28, line*.8);
          face = mix(face, vec3(.62), wh); face = mix(face, vec3(.02,.012,.01), ir*wh); face = mix(face, sk*.22, max(lid*.85, 0.)); face = mix(face, hr+sk*.10, brow*.85);
          sk = mix(sk, face, fc);
          float sh = vMask.r+vMask.g; vec3 cl = mix(vLook.rgb, ${/^a_/.test(kind) ? 'vLook.rgb' : 'pant'}, smoothstep(.42,.58,vMask.g/max(sh,.001)));
          diffuseColor.rgb = mix(mix(sk, cl, smoothstep(.35,.65,sh)), hr, smoothstep(.35,.65,vMask.b));`);
    };
    m.customProgramCacheKey = () => 'pers' + kind;
    return m;
  }
  people(set, list) {
    for (let i = list.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [list[i], list[j]] = [list[j], list[i]]; } // un public allégé reste réparti partout
    for (const kind in this.crowd) {
      const mine = list.filter((p) => p.g === kind);
      if (!mine.length) continue;
      const g = this.crowd[kind].clone(), look = new Float32Array(mine.length * 4);
      const im = new THREE.InstancedMesh(g, this.personMaterial(kind), mine.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      mine.forEach((p, i) => {
        q.setFromAxisAngle(up, p.ya);
        m.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.s, p.s, p.s));
        im.setMatrixAt(i, m);
        look.set([p.c.r, p.c.g, p.c.b, p.w], i * 4);
      });
      g.setAttribute('aLook', new THREE.InstancedBufferAttribute(look, 4));
      im.frustumCulled = false;
      im.castShadow = kind === 'mc';
      if (list.length > 60) { im.userData.full = mine.length; (this.fans ||= []).push(im); im.count = Math.ceil(mine.length * (this.density ?? 1)); }
      set.add(im);
    }
  }
  // téléphone modeste : moins de spectateurs, même ambiance
  lighten(k) { this.density = k; for (const im of this.fans || []) im.count = Math.ceil(im.userData.full * k); }
  buildFx() {
    const N = (this.N = 560), g = new THREE.BufferGeometry();
    this.fp = new Float32Array(N * 3).fill(-50); this.fc = new Float32Array(N * 4); this.fx = [...Array(N)].map(() => ({ life: 0 })); this.fi = 0;
    g.setAttribute('position', new THREE.BufferAttribute(this.fp, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.fc, 4)); g.setAttribute('size', new THREE.BufferAttribute((this.fs = new Float32Array(N)), 1));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uH: (this.uH = { value: 800 }) }, vertexShader: 'attribute vec4 color;attribute float size;varying vec4 vC;uniform float uH;void main(){vC=color;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=size*uH/max(.3,-p.z);}', fragmentShader: 'varying vec4 vC;void main(){vec2 q=gl_PointCoord-.5;float r=length(q);float a=vC.a>1.?step(abs(q.x)+.25*abs(q.y),.32):smoothstep(.5,.08,r);if(a<.02)discard;gl_FragColor=vec4(vC.rgb,a*min(vC.a,1.));#include <colorspace_fragment>\n}'.replace(';#include', ';\n#include') });
    this.dust = new THREE.Points(g, m); this.dust.frustumCulled = false; this.scene.add(this.dust);
  }
  spark(o) { const i = (this.fi = (this.fi + 1) % this.N); Object.assign(this.fx[i], { g: 0, drag: 1, spin: 0, ...o, max: o.life }); this.fp.set([o.x, o.y, o.z], i * 3); }
  // nuage de magnésie ou poussière de réception
  puff(x, y, z, n = 14, c = [.95, .93, .9], v = .5) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, k = Math.random() * v; this.spark({ x: x + Math.cos(a) * .04, y: y + Math.random() * .04, z: z + Math.sin(a) * .04, vx: Math.cos(a) * k, vy: Math.random() * v * .7, vz: Math.sin(a) * k, life: .7 + Math.random() * .7, c, a: .20, s: .05 + Math.random() * .09, grow: 2.6, drag: 3 }); } }
  confetti() { const P = [[1, .42, .18], [.18, .75, .7], [1, .8, .2], [.9, .25, .45], [.96, .94, .9]]; for (let i = 0; i < 380; i++) this.spark({ x: (Math.random() - .5) * 5, y: 1.9 + Math.random() * 3.4, z: (Math.random() - .5) * 5, vx: (Math.random() - .5) * 1.2, vy: Math.random() * .6, vz: (Math.random() - .5) * 1.2, life: 4 + Math.random() * 2, c: P[i % 5], a: 2, s: .04 + Math.random() * .03, grow: 0, g: 1.5, drag: 1.6, spin: 4 + Math.random() * 5 }); }
  flash() { const a = Math.random() * 6.28, r = 9 + Math.random() * 3; this.spark({ x: Math.cos(a) * r, y: 1.55 + Math.random() * .3, z: Math.sin(a) * r, vx: 0, vy: 0, vz: 0, life: .11, c: [1, 1, 1], a: .9, s: .5, grow: 0 }); }
  updateFx(dt) {
    if (this.excite > .45 && Math.random() < dt * 9 * this.excite) this.flash();
    for (let i = 0; i < this.N; i++) {
      const p = this.fx[i], j = i * 3; if (p.life <= 0) { this.fc[i * 4 + 3] = 0; continue; }
      p.life -= dt; const k = Math.max(0, p.life / p.max), d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt;
      this.fp[j] += (p.vx + (p.spin ? Math.sin(p.life * p.spin) * .4 : 0)) * dt; this.fp[j + 1] = Math.max(.01, this.fp[j + 1] + p.vy * dt); this.fp[j + 2] += p.vz * dt;
      this.fc.set([...p.c, p.a > 1 ? (k > .1 ? 1.5 : k * 10) : p.a * k], i * 4); this.fs[i] = p.s * (1 + p.grow * (1 - k)) * (p.spin ? .45 + .55 * Math.abs(Math.sin(p.life * p.spin * 1.3)) : 1);
    }
    for (const n of ['position', 'color', 'size']) this.dust.geometry.attributes[n].needsUpdate = true;
  }
  buildCrowd(set, rnd, V) {
    const cols = ['#b9382f', '#e0a03a', '#2f5d8f', '#e9e4da', '#23242b', '#3f7a5c', '#7a4a9a', '#d9738f', '#5b6b7a', '#17181d', '#8a8d94', '#c9643a'].map((c) => new THREE.Color(c));
    const list = [], rows = V.arena ? 7 : 4;
    const kinds = ['p_down', 'p_clap', 'f_clap', 'p_up', 'f_down', 'p_film', 'f_up', 'f_film', 'p_clap', 'f_clap'];
    for (let r = 0; r < rows; r++) {
      const rad = (V.arena ? 10.6 : 8.9) + r * (V.arena ? 1.35 : 1.05), y = V.arena ? r * .5 : 0;
      const n = Math.round(V.people / rows * (1 + (r - rows / 2) * .06));
      for (let i = 0; i < n; i++) {
        const a = (i + rnd() * .7) / n * Math.PI * 2, rr = rad + (rnd() - .5) * .45, x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        // premier rang assis par terre, comme sur un vrai contest
        const g = r === 0 && !V.arena && rnd() < .62 ? 'p_sit' : kinds[(rnd() * kinds.length) | 0];
        list.push({ x, y, z, ya: Math.atan2(-x, -z) + (rnd() - .5) * .3, s: (g[0] === 'f' ? .94 : .97) + rnd() * .1, c: cols[(rnd() * cols.length) | 0], w: rnd(), g });
      }
    }
    this.people(set, list);
  }
  // participants au bord de la scène, speaker, sono, banderole
  buildEvent(set, rnd, V) {
    const cols = ['#17181d', '#27375e', '#5b1f2a', '#2e4a3a', '#d9d5cc', '#6d4bb0', '#c79a2e', '#8f2f2f'].map((c) => new THREE.Color(c)), list = [];
    [-6.2, -5.4, -4.7, -3.9, -3.1, 3.2, 3.9, 4.7, 5.5, 6.3].forEach((z, i) => {
      const g = ['a_down', 'a_clap', 'a_sit'][(i * 7 + 1) % 3], x = -3.75 - (g === 'a_sit' ? -.25 : .15) - rnd() * .3 - Math.max(0, Math.abs(z) - 4.4) * -.5;
      list.push({ x, y: 0, z, ya: Math.PI / 2 + (rnd() - .5) * .4, s: .95 + rnd() * .08, c: cols[i % cols.length], w: rnd(), g });
    });
    list.push({ x: -3.35, y: 0, z: 1.9, ya: 1.75, s: 1.03, c: new THREE.Color('#ff7a3d'), w: .47, g: 'mc' });
    this.people(set, list);
    const black = new THREE.MeshStandardMaterial({ color: 0x14151a, roughness: .7 }), cone = new THREE.MeshStandardMaterial({ color: 0x2b2d35, roughness: .5, metalness: .2 }), rim = new THREE.MeshStandardMaterial({ color: 0x8a8d96, metalness: .8, roughness: .3 });
    this.woofers = [];
    const round = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, 0); s.lineTo(w / 2 - r, 0); s.quadraticCurveTo(w / 2, 0, w / 2, r); s.lineTo(w / 2, h - r); s.quadraticCurveTo(w / 2, h, w / 2 - r, h); s.lineTo(-w / 2 + r, h); s.quadraticCurveTo(-w / 2, h, -w / 2, h - r); s.lineTo(-w / 2, r); s.quadraticCurveTo(-w / 2, 0, -w / 2 + r, 0); return s; };
    for (const z of [-3.6, 3.6]) {
      const g = new THREE.Group(); g.position.set(-6.1, 0, z); g.rotation.y = Math.PI / 2 + z * .05; set.add(g);
      this.mesh(new THREE.ExtrudeGeometry(round(.74, 1.9, .09), { depth: .55, bevelSize: .02, bevelThickness: .02, bevelSegments: 3 }), black, 0, 0, -.5, g, true);
      for (const [y, r] of [[.48, .29], [1.12, .2], [1.58, .1]]) {
        const w = this.mesh(new THREE.CylinderGeometry(r, r * .35, .1, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0x33353f, roughness: .6, side: THREE.BackSide }), 0, y, .06, g); w.rotation.x = Math.PI / 2;
        const c = this.mesh(new THREE.SphereGeometry(r * .36, 20, 12), cone, 0, y, .03, g); c.scale.z = .5; this.woofers.push(c);
        this.mesh(new THREE.TorusGeometry(r, .014, 10, 48), rim, 0, y, .105, g);
      }
    }
    const tex = canvasTex(2048, 256, (g, w, h) => {
      const c = g.createLinearGradient(0, 0, w, 0); c.addColorStop(0, '#ff5a1f'); c.addColorStop(.5, '#ff8a3d'); c.addColorStop(1, '#c22f1a'); g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(20,10,20,${.05 + Math.random() * .12})`; g.lineWidth = 4 + Math.random() * 22; g.beginPath(); const x = Math.random() * w; g.moveTo(x, h + 10); g.lineTo(x + 130 + Math.random() * 60, -10); g.stroke(); }
      g.fillStyle = '#fff6ea'; g.font = 'italic 700 170px "Barlow Condensed","Arial Narrow",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((this.titre || 'STREET WORKOUT BATTLE').toUpperCase(), w / 2, h / 2 + 8);
    });
    const ban = this.mesh(new THREE.CylinderGeometry(8.1, 8.1, .95, 64, 1, true, Math.PI * 1.5 - .58, 1.16), new THREE.MeshStandardMaterial({ map: tex, roughness: .75, side: THREE.DoubleSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: V.arena || V.tall ? .55 : .12 }), 0, V.arena ? 5.6 : 3.25, 0, set);
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    if (!V.arena) for (const a of [-.58, .58]) this.mesh(new THREE.CylinderGeometry(.04, .05, 3.8, 14), rim, -8.1 * Math.cos(a), 1.9, 8.1 * Math.sin(a), set, false);
    if (V.graff) this.buildWall(set);
  }
  // mur peint derrière les juges
  buildWall(set) {
    const tex = canvasTex(2048, 512, (g, w, h) => {
      g.fillStyle = '#8d817c'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { g.fillStyle = `rgba(${Math.random() > .5 ? '255,240,230' : '40,30,40'},.07)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); }
      const P = ['#ff7a3d', '#2ec4b6', '#ffcf33', '#e63975', '#3d5af1', '#f6f1e7'];
      for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = h * (.25 + Math.random() * .7), r = 50 + Math.random() * 150; const c = g.createRadialGradient(x, y, r * .2, x, y, r); c.addColorStop(0, P[i % 6] + 'cc'); c.addColorStop(1, P[i % 6] + '00'); g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2); }
      const word = (t, x, y, s, a, c1, c2) => { g.save(); g.translate(x, y); g.rotate(a); g.font = `italic 700 ${s}px "Barlow Condensed","Arial Narrow",sans-serif`; g.textAlign = 'center'; g.lineJoin = 'round'; g.transform(1, 0, -.18, 1.25, 0, 0); g.strokeStyle = '#17121c'; g.lineWidth = s * .2; g.strokeText(t, 8, 8); g.strokeStyle = '#f6f1e7'; g.lineWidth = s * .09; g.strokeText(t, 0, 0); const q = g.createLinearGradient(0, -s * .7, 0, 0); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.fillText(t, 0, 0); g.restore(); };
      word('BARZ', 330, 380, 260, -.05, '#ffcf33', '#ff5a1f'); word('PLANCHE', 1010, 370, 210, .03, '#7df0e2', '#3d5af1'); word('TENUE', 1690, 385, 260, -.04, '#ff9ec4', '#e63975');
      for (let i = 0; i < 34; i++) { g.strokeStyle = P[i % 6]; g.lineWidth = 3 + Math.random() * 5; const x = Math.random() * w, y = 300 + Math.random() * 100; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.random() * 4, y + 30 + Math.random() * 120); g.stroke(); }
    });
    tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.offset.x = 1;
    this.mesh(new THREE.CylinderGeometry(14.5, 14.5, 3.1, 80, 1, true, Math.PI * 1.5 - .95, 1.9), new THREE.MeshStandardMaterial({ map: tex, roughness: .95, side: THREE.DoubleSide }), 0, 1.55, 0, set);
  }
  buildJudges(set) {
    const black = new THREE.Color('#15161c');
    this.people(set, [-1.1, 0, 1.1].map((z, i) => ({ x: -5.3 - Math.abs(z) * -.12, y: 0, z, ya: Math.PI / 2, s: 1, c: black, w: .13 + i * .31, g: i === 1 ? 'f_down' : 'p_down' })));
    const top = new THREE.Shape();
    top.absarc(0, 0, 1.9, -.92, .92); top.absarc(0, 0, 1.45, .92, -.92, true);
    const t = this.mesh(new THREE.ExtrudeGeometry(top, { depth: .05, bevelSize: .02, bevelThickness: .02, bevelSegments: 4, curveSegments: 40 }), new THREE.MeshStandardMaterial({ color: 0x23252e, roughness: .4, metalness: .3 }), -6.3, 1.0, 0, set, true);
    t.rotation.x = Math.PI / 2;
    this.mesh(new THREE.CylinderGeometry(1.78, 1.7, .92, 48, 1, true, .72, 1.7), new THREE.MeshStandardMaterial({ color: 0xff7a3d, roughness: .6, side: THREE.DoubleSide }), -6.3, .48, 0, set);
  }
  talk(v) { this.talking = v; }
  cheer(v) { this.excite = Math.min(1, Math.max(this.excite, v)); }
  update(dt, camera) {
    this.time += dt;
    this.uTime.value = this.time;
    this.excite = Math.max(0, this.excite - dt * .28);
    this.uExcite.value += (this.excite - this.uExcite.value) * Math.min(1, dt * 5);
    this.updateFx(dt);
    this.talking = Math.max(0, (this.talking || 0) - dt);
    this.uTalk.value += ((this.talking > 0 ? 1 : 0) - this.uTalk.value) * Math.min(1, dt * 7);
    const beat = Math.max(0, this.level || 0);
    for (const c of this.woofers || []) c.position.z = .03 + beat * .05;
    for (const f of this.fades) {
      const cz = camera.position.z - f.z, near = f.x * camera.position.x > 1.2 && Math.abs(cz) < Math.abs(camera.position.x) * 1.5;
      f.m.opacity += ((near ? .12 : 1) - f.m.opacity) * Math.min(1, dt * 6 + .02);
      f.m.depthWrite = f.m.opacity > .6;
    }
    if (this.id === 'arene') for (const b of this.beams) { const d = b.userData, s = Math.sin(this.time * .5 + d.a * 2) * .25; b.rotation.set(d.z * -.075 + s, 0, d.x * .075 + s * .6); }
  }
}
