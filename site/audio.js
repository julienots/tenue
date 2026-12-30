// Musiques de battle, foule et speaker (pistes préparées), le reste est synthétisé en direct.
const TRACK = { parc: 'bitume', plage: 'beton', toit: 'beton', arene: 'arene' };
const LEN = { bitume: 16 * 4 * 60 / 91, beton: 32 * 4 * 60 / 142, arene: 32 * 4 * 60 / 172 };
export class Sound {
  constructor() { this.on = true; this.music = true; this.voice = true; this.ctx = null; this.buf = {}; this.want = ['bitume', .3]; this.busy = 0; this.lvl = 0; }
  start() {
    if (this.ctx) { if (this.ctx.state !== 'running' && !this.held) this.ctx.resume?.(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const c = (this.ctx = new C());
    this.master = c.createGain(); this.master.gain.value = this.on ? .9 : 0;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5;
    this.master.connect(comp).connect(c.destination);
    const len = c.sampleRate * 3, b = (this.noise = c.createBuffer(1, len, c.sampleRate)), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const ir = c.createBuffer(2, c.sampleRate * 1.6, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const x = ir.getChannelData(ch); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / x.length) ** 3.2; }
    this.rev = c.createConvolver(); this.rev.buffer = ir;
    const rg = c.createGain(); rg.gain.value = .3; this.rev.connect(rg).connect(this.master);
    // rumeur de fond
    this.crowd = c.createGain(); this.crowd.gain.value = .02; this.crowd.connect(this.master);
    for (const [f, q, r, g] of [[420, 1.1, .8, 1], [900, 1.6, 1.1, .7], [1900, 1.4, .93, .25]]) {
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.playbackRate.value = r;
      const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
      const v = c.createGain(); v.gain.value = g;
      const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = .3 + Math.random() * .5; lg.gain.value = g * .35; lfo.connect(lg).connect(v.gain); lfo.start();
      s.connect(bp).connect(v).connect(this.crowd); s.start();
    }
    // la musique passe par un filtre : étouffée dans les menus, ouverte en battle
    this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 900;
    this.duck = c.createGain(); this.mus = c.createGain(); this.mus.gain.value = 0;
    this.an = c.createAnalyser(); this.an.fftSize = 256; this.wave = new Uint8Array(128);
    this.mus.connect(this.lp).connect(this.duck).connect(this.master); this.lp.connect(this.an);
    this.mc = c.createGain(); this.mc.gain.value = 1.15; this.mc.connect(this.master);
    const echo = c.createDelay(.5), eg = c.createGain(); echo.delayTime.value = .13; eg.gain.value = .22; this.mc.connect(echo).connect(eg).connect(this.master); eg.connect(this.rev);
    this.load();
  }
  async load() {
    const get = async (u) => this.ctx.decodeAudioData(await (await fetch(u)).arrayBuffer());
    try { [this.sprite, this.idx] = await Promise.all([get('./son/voix.mp3'), fetch('./son/voix.json').then((r) => r.json())]); } catch { /* le jeu marche sans voix */ }
    for (const n of ['bitume', 'beton', 'arene']) try { this.buf[n] = await get(`./son/${n}.mp3`); if (this.want[0] === n) this.playing(...this.want); } catch { /* sans musique */ }
  }
  // lieu et intensité : 0 menu, 1 battle
  track(place, full) { const n = TRACK[place] || 'bitume'; this.want = [n, full]; if (this.ctx) this.playing(n, full); }
  playing(n, full) {
    const c = this.ctx, t = c.currentTime;
    if (this.buf[n] && this.cur !== n) {
      this.src?.stop(t + .5); this.srcG?.gain.setTargetAtTime(0, t, .15);
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[n]; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + LEN[n]; g.gain.value = 1;
      s.connect(g).connect(this.mus); s.start(t + .05, .15); this.src = s; this.srcG = g; this.cur = n;
    }
    this.mus.gain.setTargetAtTime(this.music ? (full ? .5 : .24) : 0, t, .3);
    this.lp.frequency.setTargetAtTime(full ? 15000 : 1100, t, .4);
  }
  hold(v) { this.held = v; if (this.ctx) v ? this.ctx.suspend?.() : this.ctx.resume?.(); }
  setOn(v) { this.on = v; if (this.ctx) this.master.gain.setTargetAtTime(v ? .9 : 0, this.ctx.currentTime, .05); }
  setMusic(v) { this.music = v; if (this.ctx) this.playing(...this.want); }
  // niveau des graves, pour faire bouger la sono
  level() { if (!this.ctx || !this.on || !this.music) return 0; this.an.getByteFrequencyData(this.wave); const v = (this.wave[0] + this.wave[1]) / 510; this.lvl += (v - this.lvl) * .5; return Math.max(0, this.lvl - .35) * 1.5; }
  clip(k, vol, to, rate = 1) {
    if (!this.ok() || !this.sprite || !this.idx?.[k]) return 0;
    const [o, d] = this.idx[k], s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = this.sprite; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(to); s.start(this.t, o, d); return d / rate;
  }
  // speaker : une phrase à la fois ; prio 2 coupe les commentaires en attente. Rend la durée.
  say(keys, prio = 1) {
    if (!this.voice || !this.ok()) return 0;
    keys = [].concat(keys).filter((k) => this.idx?.[k]);
    const now = this.t;
    if (!keys.length || (now < this.busy && prio < 2)) return 0;
    let at = Math.max(now + .02, prio > 1 ? this.busy : 0), tot = 0;
    for (const k of keys) {
      const [o, d] = this.idx[k], s = this.ctx.createBufferSource(); s.buffer = this.sprite; s.connect(this.mc); s.start(at, o, d); at += d + .1; tot += d + .1;
    }
    this.busy = at + (prio > 1 ? .2 : 1.4);
    this.duck.gain.cancelScheduledValues(now); this.duck.gain.setTargetAtTime(.42, now, .06); this.duck.gain.setTargetAtTime(1, at, .3);
    return at - now;
  }
  env(node, t, a, d, vol, to) { const g = this.ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); node.connect(g).connect(to || this.master); return g; }
  tone(f, t, d, vol, type = 'sine', to, bend) { const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + d); this.env(o, t, .006, d, vol, to); o.start(t); o.stop(t + d + .05); }
  hiss(t, d, vol, type, f, q, to, a = .004) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; const bp = this.ctx.createBiquadFilter(); bp.type = type; bp.frequency.value = f; bp.Q.value = q; s.connect(bp); this.env(bp, t, a, d, vol, to); s.start(t, Math.random() * 2); s.stop(t + a + d + .05); return bp; }
  get t() { return this.ctx.currentTime; }
  ok() { return this.ctx && this.on; }
  murmur(v) { if (this.ctx) this.crowd.gain.setTargetAtTime(.015 + v * .07, this.t, .35); }
  tap() { if (this.ok()) this.tone(520, this.t, .07, .12, 'triangle', null, 760); }
  tick(n) { if (this.ok()) this.tone(620 + n * 130, this.t, .1, .13, 'sine'); }
  good(n = 1) { if (this.ok()) [0, 4, 7, 12].slice(0, 2 + Math.min(n, 2)).forEach((k, i) => this.tone(523 * 2 ** (k / 12), this.t + i * .06, .35, .12, 'triangle', this.rev)); }
  bad() { if (this.ok()) { this.tone(190, this.t, .4, .25, 'triangle', null, 80); this.clip('c_aie', .5, this.master, .95 + Math.random() * .1); } }
  grip() { if (this.ok()) { this.hiss(this.t, .07, .35, 'bandpass', 900, 1); this.creak(); } }
  creak() { if (!this.ok()) return; const f = 300 + Math.random() * 220; for (let i = 0; i < 5; i++) this.tone(f * (1 + i * .015), this.t + i * .035, .05, .03, 'square', this.rev, f * .8); }
  breath(f) { if (this.ok()) this.hiss(this.t, .45, .05 + f * .10, 'bandpass', 1100 + Math.random() * 300, .8, null, .18); }
  step() { if (this.ok()) { this.tone(120, this.t, .06, .12, 'sine', null, 60); this.hiss(this.t, .05, .07, 'lowpass', 900, .5); } }
  whoosh(v = 1) { if (this.ok()) { const b = this.hiss(this.t, .4, .3 * v, 'bandpass', 500, .9, null, .16); b.frequency.linearRampToValueAtTime(1700, this.t + .3); } }
  land() { if (this.ok()) { this.tone(95, this.t, .22, .8, 'sine', null, 40); this.hiss(this.t, .1, .3, 'lowpass', 700, .5); } }
  clapping(v) { const n = 14 + v * 60; for (let i = 0; i < n; i++) this.hiss(this.t + Math.random() * (.9 + v * 1.5), .018, .05 + Math.random() * .09 * v, 'bandpass', 1300 + Math.random() * 1500, 1.4, i % 3 ? this.master : this.rev); }
  cheer(v) { if (!this.ok()) return; this.clapping(v); if (v > .3) this.clip(v > .75 ? 'c_ouais2' : 'c_ouais', .25 + v * .5, this.master, .94 + Math.random() * .12); }
  gasp() { this.clip('c_oh', .6, this.master, .94 + Math.random() * .12); }
  chant() { this.clip('c_allez', .42, this.master); }
  bell() { if (this.ok()) for (const k of [1, 2.76, 5.4]) this.tone(740 * k, this.t, 1.4 / k, .16 / k, 'sine', this.rev); }
}
