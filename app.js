/* 黑太阳岛 · 小火刺的世界 —— 让孩子的蜡笔画活过来 */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[(Math.random() * arr.length) | 0];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LAVA = ['#e0245e', '#f0507a', '#ff7a3d', '#ffb02e', '#d8285a', '#ffd34d'];

/* ============ 蜡笔抖动：循环三套噪声滤镜 ============ */
let wobIdx = 0;
setInterval(() => {
  wobIdx = (wobIdx + 1) % 3;
  const f = `url(#wob${wobIdx})`;
  $$('.screen.active .wobble').forEach(el => (el.style.filter = f));
}, 150);

/* ============ 声音：全部用 WebAudio 现场合成 ============ */
const Sound = {
  ctx: null, master: null, noise: null, musicOn: true,
  init() {
    if (this.ctx) return;
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    this.ctx = new C();
    const comp = this.ctx.createDynamicsCompressor();
    comp.connect(this.ctx.destination);
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.9;
    this.master.connect(comp);
    const len = this.ctx.sampleRate * 2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.5 + last * 3; }
    this.ambient();
    this.music();
  },
  now() { return this.ctx ? this.ctx.currentTime : 0; },
  env(g, t, a, peak, dec) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  },
  noiseSrc(loop = false) { const s = this.ctx.createBufferSource(); s.buffer = this.noise; s.loop = loop; return s; },
  ambient() { // 火山低吼 + 噼啪声
    const s = this.noiseSrc(true), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 110; g.gain.value = 0.22;
    s.connect(f).connect(g).connect(this.master); s.start();
    const crackle = () => {
      if (Math.random() < 0.7) {
        const t = this.now(), n = this.noiseSrc(), hp = this.ctx.createBiquadFilter(), gg = this.ctx.createGain();
        hp.type = 'highpass'; hp.frequency.value = rand(1500, 4000);
        this.env(gg, t, 0.002, rand(0.03, 0.12), 0.05);
        n.connect(hp).connect(gg).connect(this.master); n.start(t, rand(0, 1.5), 0.1);
      }
      setTimeout(crackle, rand(60, 420));
    };
    crackle();
  },
  music() { // 八音盒五声音阶小曲
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
    const melody = [4, 5, 7, 5, 4, 2, 3, 2, 0, 2, 3, 4, 3, 2, 1, 0];
    let step = 0;
    const tick = () => {
      if (this.musicOn) {
        const t = this.now() + 0.05;
        const deg = melody[step % melody.length] + (Math.floor(step / 16) % 2 ? 2 : 0);
        this.note(57 + scale[deg % scale.length], t, 0.05);
        if (step % 4 === 0) this.note(45 + scale[[0, 3, 4, 2][(step / 4) % 4 | 0]], t, 0.035, 1.6);
      }
      step++;
      setTimeout(tick, 420);
    };
    setTimeout(tick, 1500);
  },
  note(midi, t, vol = 0.05, dur = 0.9) {
    const o = this.ctx.createOscillator(), o2 = this.ctx.createOscillator(), g = this.ctx.createGain();
    const fr = 440 * Math.pow(2, (midi - 69) / 12);
    o.type = 'triangle'; o.frequency.value = fr; o2.type = 'sine'; o2.frequency.value = fr * 2.01;
    this.env(g, t, 0.005, vol, dur);
    o.connect(g); o2.connect(g); g.connect(this.master);
    o.start(t); o2.start(t); o.stop(t + dur + 0.1); o2.stop(t + dur + 0.1);
  },
  erupt(big = 1) {
    if (!this.ctx) return;
    const t = this.now();
    const n = this.noiseSrc(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    f.type = 'lowpass'; f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(90, t + 2.8);
    this.env(g, t, 0.04, 1.4 * big, 2.8);
    n.connect(f).connect(g).connect(this.master); n.start(t); n.stop(t + 3.2);
    const o = this.ctx.createOscillator(), og = this.ctx.createGain();
    o.frequency.setValueAtTime(80, t); o.frequency.exponentialRampToValueAtTime(28, t + 1.5);
    this.env(og, t, 0.01, 0.9 * big, 1.6);
    o.connect(og).connect(this.master); o.start(t); o.stop(t + 1.8);
  },
  roar() {
    if (!this.ctx) return;
    const t = this.now(), o = this.ctx.createOscillator(), lfo = this.ctx.createOscillator(), lg = this.ctx.createGain();
    const f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(260, t); o.frequency.linearRampToValueAtTime(420, t + 0.25); o.frequency.exponentialRampToValueAtTime(150, t + 1.1);
    lfo.frequency.value = 28; lg.gain.value = 30; lfo.connect(lg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = 1400; f.Q.value = 4;
    this.env(g, t, 0.05, 0.5, 1.1);
    o.connect(f).connect(g).connect(this.master);
    o.start(t); lfo.start(t); o.stop(t + 1.3); lfo.stop(t + 1.3);
  },
  sparkle(n = 4) {
    if (!this.ctx) return;
    const t = this.now(), sc = [0, 2, 4, 7, 9];
    for (let i = 0; i < n; i++) this.note(84 + pick(sc) + 12 * (Math.random() < 0.3), t + i * 0.07, 0.04, 0.5);
  },
  chime() {
    if (!this.ctx) return;
    const t = this.now();
    [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.note(m, t + i * 0.11, 0.06, 1.4));
  },
  pop() {
    if (!this.ctx) return;
    const t = this.now(), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1300, t + 0.12);
    this.env(g, t, 0.005, 0.2, 0.15); o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.2);
  },
  crack() {
    if (!this.ctx) return;
    for (let i = 0; i < 3; i++) {
      const t = this.now() + i * 0.09, n = this.noiseSrc(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
      f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 2;
      this.env(g, t, 0.002, 0.6, 0.06); n.connect(f).connect(g).connect(this.master); n.start(t, rand(0, 1), 0.1);
    }
  },
  yawn() {
    if (!this.ctx) return;
    const t = this.now(), o = this.ctx.createOscillator(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(180, t); o.frequency.linearRampToValueAtTime(240, t + 0.5); o.frequency.linearRampToValueAtTime(120, t + 1.4);
    f.type = 'lowpass'; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1200, t + 0.6); f.frequency.linearRampToValueAtTime(300, t + 1.4);
    this.env(g, t, 0.2, 0.25, 1.2); o.connect(f).connect(g).connect(this.master); o.start(t); o.stop(t + 1.6);
  },
};

/* ============ 朗读（温暖童话配音 MP3，系统语音兜底） ============ */
const VOICE_DURS = {
  live_01: 6.53, live_02: 7.82, live_03: 7.75,
  story_01: 15.89, story_02: 17.9, story_03: 16.7, story_04: 17.98, story_05: 19.8,
  menu_01: 9.29, atlas_intro: 5.71,
  atlas_firespike: 13.92, atlas_volcano: 12.17, atlas_sun: 11.04, atlas_egg: 10.06,
  atlas_friends: 12.96, atlas_river: 10.66, atlas_sunawake: 11.71,
  draw_01: 5.69, play_01: 9.26, play_02: 9.62,
};
const Voice = {
  on: true, voice: null, token: 0, el: null, doneFn: null, unlocked: false,
  init() {
    this.el = new Audio();
    this.el.preload = 'auto';
    if ('speechSynthesis' in window) {
      const choose = () => {
        const vs = speechSynthesis.getVoices();
        this.voice = vs.find(v => /zh[-_]CN/i.test(v.lang) && /Tingting|婷婷|Lili|Xiaoxiao|晓晓/i.test(v.name))
          || vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null;
      };
      choose(); speechSynthesis.onvoiceschanged = choose;
    }
  },
  unlock() {
    if (this.unlocked || !this.el) return;
    this.unlocked = true;
  },
  stop() {
    this.token++;
    if (this.el) { this.el.pause(); this.el.onended = null; this.el.onerror = null; }
    if (this.doneFn) { const fn = this.doneFn; this.doneFn = null; fn(false); }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  },
  say(text, key) {
    this.stop();
    const my = this.token, plain = text.replace(/<[^>]+>/g, '');
    const durMs = (VOICE_DURS[key] ? VOICE_DURS[key] * 1000 : plain.length * 250) + 600;
    return new Promise(res => {
      let done = false;
      const finish = (ok = my === this.token) => {
        if (done) return;
        done = true;
        if (this.doneFn === finish) this.doneFn = null;
        res(ok);
      };
      this.doneFn = finish;
      if (!this.on) { setTimeout(() => finish(my === this.token), durMs); return; }
      if (key && VOICE_DURS[key] && this.el) {
        const a = this.el;
        a.onended = () => finish(my === this.token);
        a.onerror = () => { if (my === this.token) this._fallbackSay(plain, my, durMs, finish); };
        a.src = `audio/${key}.mp3`;
        const p = a.play();
        if (p && p.catch) p.catch(err => {
          if (my !== this.token || err?.name === 'AbortError') return;
          if (err?.name === 'NotAllowedError') {
            const retry = () => { if (my === this.token && this.on) a.play().catch(() => {}); };
            document.addEventListener('pointerdown', retry, { once: true });
            return;
          }
          this._fallbackSay(plain, my, durMs, finish);
        });
        setTimeout(() => finish(my === this.token), durMs + 3500);
        return;
      }
      this._fallbackSay(plain, my, durMs, finish);
    });
  },
  _fallbackSay(plain, my, durMs, finish) {
    if (my !== this.token) return finish(false);
    if (!this.on || !('speechSynthesis' in window) || !this.voice) {
      setTimeout(() => finish(my === this.token), durMs);
      return;
    }
    const u = new SpeechSynthesisUtterance(plain);
    u.voice = this.voice; u.lang = this.voice.lang; u.rate = 0.92; u.pitch = 1.15;
    u.onend = () => finish(my === this.token); u.onerror = () => finish(my === this.token);
    speechSynthesis.speak(u);
    setTimeout(() => finish(my === this.token), plain.length * 420 + 4000);
  },
};

/* ============ 字幕：一字一字同步音频出现 ============ */
function caption(el, html, key) {
  el.innerHTML = '';
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const spans = [];
  const walk = (node, parent) => {
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) {
        [...n.textContent].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; parent.appendChild(s); spans.push(s); });
      } else if (n.nodeName === 'BR') parent.appendChild(document.createElement('br'));
      else { const e = document.createElement(n.nodeName); walk(n, e); parent.appendChild(e); }
    });
  };
  walk(tmp, el);
  const dur = VOICE_DURS[key] ? VOICE_DURS[key] * 920 : spans.length * 175;
  const stepMs = Math.max(45, Math.min(200, dur / Math.max(1, spans.length)));
  let i = 0;
  const id = setInterval(() => { if (i >= spans.length) return clearInterval(id); spans[i++].classList.add('on'); }, stepMs);
  el._stop = () => { clearInterval(id); spans.forEach(s => s.classList.add('on')); };
  return el._stop;
}

/* ============ 蜡笔粒子系统 ============ */
class FX {
  constructor(canvas, logicalW, logicalH) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.p = []; this.resize(logicalW, logicalH);
  }
  resize(w, h) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = w; this.h = h; this.c.width = w * dpr; this.c.height = h * dpr;
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  add(o) { this.p.push(Object.assign({ life: 1, age: 0, vx: 0, vy: 0, g: 0, drag: 0.99, size: 4, rot: rand(0, 6.28), vr: rand(-0.1, 0.1) }, o)); }
  spark(x, y, n, opt = {}) {
    for (let i = 0; i < n; i++) {
      const a = (opt.angle ?? -Math.PI / 2) + rand(-1, 1) * (opt.spread ?? 0.6);
      const sp = rand(opt.min ?? 2, opt.max ?? 7);
      this.add({ type: 'spark', x: x + rand(-6, 6), y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: opt.g ?? 0.12,
        color: pick(opt.colors || LAVA), size: rand(2, opt.size ?? 6), life: rand(0.8, 1.8) * (opt.life ?? 1) });
    }
  }
  smoke(x, y, n = 1, color = 'rgba(40,30,32,') {
    for (let i = 0; i < n; i++) this.add({ type: 'smoke', x: x + rand(-15, 15), y, vx: rand(-0.4, 0.4), vy: rand(-1.4, -0.6), g: 0, size: rand(10, 20), life: rand(2.5, 4), color });
  }
  star(x, y, n = 1, colors = ['#ffd34d', '#ff7a3d', '#f0507a', '#ffffff']) {
    for (let i = 0; i < n; i++) this.add({ type: 'star', x: x + rand(-10, 10), y: y + rand(-10, 10), vx: rand(-2.5, 2.5), vy: rand(-3, 1), g: 0.04, size: rand(5, 11), life: rand(0.8, 1.6), color: pick(colors) });
  }
  text(x, y, str, color = '#d8285a', size = 34) { this.add({ type: 'text', x, y, vy: -0.6, g: 0, drag: 1, str, color, size, life: 2.2, vr: 0, rot: rand(-0.2, 0.2) }); }
  ring(x, y, color = '#ff7a3d', max = 120) { this.add({ type: 'ring', x, y, g: 0, size: 5, max, color, life: 1.1 }); }
  zzz(x, y) { this.add({ type: 'text', x, y, vx: rand(0.2, 0.6), vy: -0.5, g: 0, drag: 1, str: 'Z', color: '#5a3d2e', size: rand(18, 30), life: 3, vr: 0, rot: rand(-0.3, 0.3) }); }
  step(dt) {
    const g = this.g, k = dt * 60;
    g.clearRect(0, 0, this.w, this.h);
    for (let i = this.p.length - 1; i >= 0; i--) {
      const p = this.p[i];
      p.age += dt;
      if (p.age > p.life) { this.p.splice(i, 1); continue; }
      p.vy += p.g * k; p.vx *= Math.pow(p.drag, k); p.vy *= Math.pow(p.drag, k);
      p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
      const t = p.age / p.life, a = Math.max(0, 1 - t);
      g.save(); g.globalAlpha = a; g.translate(p.x, p.y); g.rotate(p.rot);
      switch (p.type) {
        case 'spark': { // 蜡笔短线
          g.strokeStyle = p.color; g.lineCap = 'round';
          const L = p.size * 1.6;
          for (let j = 0; j < 2; j++) { g.lineWidth = p.size * (j ? 0.45 : 0.8); g.beginPath(); g.moveTo(-L, rand(-1, 1)); g.lineTo(L, rand(-1, 1)); g.stroke(); }
          break;
        }
        case 'smoke': {
          g.globalAlpha = a * 0.5; g.strokeStyle = p.color + '0.55)'; g.lineWidth = 2;
          const r = p.size * (1 + t * 2);
          g.beginPath();
          for (let s = 0; s < 3; s++) { g.moveTo(r, 0); for (let q = 0; q <= 16; q++) { const an = q / 16 * 6.28; const rr = r * (0.75 + 0.25 * Math.sin(an * 3 + s + p.rot)); g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr); } }
          g.stroke(); break;
        }
        case 'star': {
          g.strokeStyle = p.color; g.lineWidth = 2.5; g.lineCap = 'round';
          const s = p.size * (0.6 + 0.4 * Math.sin(p.age * 12));
          g.beginPath();
          for (let q = 0; q < 4; q++) { g.moveTo(0, 0); g.lineTo(Math.cos(q * 1.57) * s, Math.sin(q * 1.57) * s); }
          g.stroke(); break;
        }
        case 'text': {
          g.font = `${p.size}px 'ZCOOL KuaiLe','Hannotate SC','Kaiti SC',sans-serif`;
          g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.strokeText(p.str, 0, 0);
          g.fillStyle = p.color; g.fillText(p.str, 0, 0); break;
        }
        case 'ring': {
          const r = p.size + (p.max - p.size) * t;
          g.strokeStyle = p.color; g.lineWidth = 4 * a + 1;
          g.beginPath();
          for (let q = 0; q <= 24; q++) { const an = q / 24 * 6.28; const rr = r + Math.sin(an * 5 + p.rot) * 4; q ? g.lineTo(Math.cos(an) * rr, Math.sin(an) * rr) : g.moveTo(rr, 0); }
          g.stroke(); break;
        }
      }
      g.restore();
    }
  }
}
// 画一个蜡笔光环（太阳醒来）
function drawSunRays(g, x, y, r, t, alpha = 1) {
  g.save(); g.translate(x, y); g.globalAlpha = alpha;
  const grad = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 2.1);
  grad.addColorStop(0, 'rgba(255,200,60,.55)'); grad.addColorStop(0.5, 'rgba(255,120,60,.25)'); grad.addColorStop(1, 'rgba(255,80,100,0)');
  g.fillStyle = grad; g.beginPath(); g.arc(0, 0, r * 2.1, 0, 6.28); g.fill();
  g.rotate(t * 0.25); g.lineCap = 'round';
  const N = 22;
  for (let i = 0; i < N; i++) {
    const a = i / N * 6.28, len = r * (0.45 + 0.18 * Math.sin(t * 3 + i * 1.7));
    g.strokeStyle = ['#ffb02e', '#ff7a3d', '#f0507a', '#ffd34d'][i % 4]; g.lineWidth = 4;
    g.beginPath(); g.moveTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1); g.lineTo(Math.cos(a) * (r * 1.1 + len), Math.sin(a) * (r * 1.1 + len)); g.stroke();
  }
  g.restore();
}
function drawEyes(g, x, y, r, t) { // 在太阳上画一对眨巴的眼睛
  const blink = (t % 3.5) > 3.3 ? 0.15 : 1;
  [[-0.32, -0.05], [0.32, -0.08]].forEach(([dx, dy]) => {
    g.save(); g.translate(x + dx * r, y + dy * r); g.scale(1, blink);
    g.fillStyle = '#fff'; g.strokeStyle = '#1d1416'; g.lineWidth = 3;
    g.beginPath(); g.ellipse(0, 0, r * 0.17, r * 0.21, 0, 0, 6.28); g.fill(); g.stroke();
    g.fillStyle = '#1d1416'; g.beginPath(); g.arc(r * 0.03, r * 0.03, r * 0.09, 0, 6.28); g.fill();
    g.restore();
  });
  g.save(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.arc(x, y + r * 0.25, r * 0.22, 0.2, Math.PI - 0.2); g.stroke(); g.restore();
}

/* ============ 屏幕管理 ============ */
const screens = {};
let current = null;
function show(id) {
  Voice.stop();
  if (current && screens[current]?.leave) screens[current].leave();
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  current = id;
  screens[id]?.enter?.();
}
let lastT = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  screens[current]?.tick?.(dt, now / 1000);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('show'), 2200); }

/* ============ 第 0 页：原画活过来 ============ */
screens.live = (() => {
  const stage = $('#stage'), cap = $('#liveCaption'), next = $('#liveNext');
  const fx = new FX($('.fx', stage), 1000, 760); // 原点偏移 (-200,-260)
  const OX = 200, OY = 260;
  const hairCv = $('.hairCanvas', stage), hg = hairCv.getContext('2d');
  const hairImg = new Image(); hairImg.src = 'img/layer_hair.png';
  const tmp = document.createElement('canvas'); tmp.width = 600; tmp.height = 464; const tg = tmp.getContext('2d');
  const creature = $('.creature', stage), head = $('.headWrap', stage), sunWrap = $('.sunWrap', stage), sunEyes = $('.sunEyes', stage);
  let alive = false, hairAmp = 3, emit = 0, run = 0, tapped = new Set();

  function fit() {
    const wrap = $('.stageWrap', $('#live')).getBoundingClientRect();
    const s = Math.min(wrap.width / 600, wrap.height / 464) * 0.9;
    stage.style.transform = `scale(${s})`;
  }
  window.addEventListener('resize', fit);

  function erupt(big = 1) {
    Sound.erupt(big);
    stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
    hairAmp = 14 * big;
    fx.spark(OX + 245, OY + 45, 170 * big, { spread: 0.9, min: 4, max: 13, g: 0.17, size: 7 });
    fx.smoke(OX + 245, OY + 35, 8);
    fx.text(OX + 330, OY + 72, pick(['轰隆隆！', '火山奶奶甩头发啦！', '哗——火花雨！']), '#d8285a', 34);
  }
  function wakeSun() {
    Sound.yawn(); setTimeout(() => Sound.chime(), 700);
    sunEyes.classList.add('on'); sunWrap.classList.add('lit');
    fx.star(OX + 533, OY + 75, 24);
    fx.text(OX + 520, OY + 175, pick(['哈——欠，谁叫我？', '我不是坏太阳哦', '嘘…我还想睡一会儿']), '#1d1416', 26);
    clearTimeout(wakeSun.h); wakeSun.h = setTimeout(() => { sunEyes.classList.remove('on'); sunWrap.classList.remove('lit'); }, 5000);
  }
  let cIdx = 0;
  function poke() {
    const kind = cIdx++ % 3;
    if (kind === 0) { // 吼
      Sound.roar(); head.classList.remove('roar'); void head.offsetWidth; head.classList.add('roar');
      fx.spark(OX + 560, OY + 330, 40, { angle: 0, spread: 0.5, min: 3, max: 9, g: 0.03, colors: ['#ff7a3d', '#ffb02e', '#e0245e'] });
      fx.text(OX + 540, OY + 230, '嗷呜——！', '#d8285a', 38);
    } else if (kind === 1) { // 跳
      Sound.pop(); creature.classList.remove('jump'); void creature.offsetWidth; creature.classList.add('jump');
      setTimeout(() => { fx.smoke(OX + 350, OY + 460, 5, 'rgba(90,61,46,'); Sound.crack(); }, 560);
      fx.text(OX + 380, OY + 200, '嘿咻！', '#1d1416', 32);
    } else { // 火刺发光 + 踏步
      Sound.sparkle(6); creature.classList.add('walking'); setTimeout(() => creature.classList.remove('walking'), 1600);
      for (let x = 60; x < 520; x += 22) fx.spark(OX + x, OY + 245 + Math.abs(x - 330) * 0.08, 2, { spread: 0.3, min: 1.5, max: 4, g: 0.02, colors: ['#ff3d6e', '#ffb02e', '#ffd34d'] });
      fx.text(OX + 330, OY + 210, '背上的火刺亮啦！', '#ff7a3d', 30);
    }
    creature.addEventListener('animationend', () => creature.classList.remove('jump'), { once: true });
  }
  $$('.hit', stage).forEach(h => h.addEventListener('pointerdown', e => {
    if (!alive) return;
    const k = h.dataset.hit; tapped.add(k);
    $$(`.hint[data-for="${k}"]`, stage).forEach(x => x.classList.remove('show'));
    if (k === 'volcano') erupt(1); else if (k === 'sun') wakeSun(); else poke();
    if (tapped.size >= 3) next.classList.add('show');
  }));

  async function script() {
    const my = ++run;
    const lines = [
      '嘘——这是一张蜡笔画。<br>可是，你仔细看……它好像在<b>呼吸</b>？',
      '<b>火山奶奶</b>甩起了她红红的岩浆头发，<b>黑太阳</b>轻轻晃了晃，<b>小火刺</b>……睁开了眼睛！',
      '现在，用手指点一点：点<b>火山</b>，点<b>黑太阳</b>，点<b>小火刺</b>，看看会发生什么！',
    ];
    caption(cap, lines[0], 'live_01'); await Voice.say(lines[0], 'live_01'); if (my !== run) return;
    // 魔法扫过
    Sound.sparkle(8);
    for (let x = 0; x <= 600; x += 25) setTimeout(() => fx.star(OX + x, OY + 230 + Math.sin(x / 60) * 120, 3), x * 2.5);
    await sleep(1600); if (my !== run) return;
    stage.classList.add('alive'); alive = true;
    caption(cap, lines[1], 'live_02');
    setTimeout(() => erupt(0.7), 900);
    setTimeout(() => { Sound.roar(); head.classList.add('roar'); setTimeout(() => head.classList.remove('roar'), 1000); }, 3600);
    await Voice.say(lines[1], 'live_02'); if (my !== run) return;
    caption(cap, lines[2], 'live_03');
    $$('.hint', stage).forEach(h => h.classList.add('show'));
    await Voice.say(lines[2], 'live_03'); if (my !== run) return;
    setTimeout(() => my === run && next.classList.add('show'), 6000);
  }

  return {
    enter() {
      fit(); alive = false; tapped.clear(); stage.classList.remove('alive'); next.classList.remove('show');
      $$('.hint', stage).forEach(h => h.classList.remove('show'));
      script();
    },
    leave() { run++; cap._stop?.(); },
    tick(dt, t) {
      // 红发（岩浆）飘动：按列做纵向波动，再按行做横向波动
      if (hairImg.complete) {
        hairAmp += ((alive ? 3.2 : 0) - hairAmp) * Math.min(1, dt * 1.2);
        tg.clearRect(0, 0, 600, 464);
        for (let x = 0; x < 600; x += 3) {
          const w = Math.min(1, Math.abs(x - 245) / 140);
          tg.drawImage(hairImg, x, 0, 3, 230, x, Math.sin(x * 0.035 - t * 2.7) * hairAmp * w, 3, 230);
        }
        hg.clearRect(0, 0, 600, 464);
        for (let y = 0; y < 230; y += 3) {
          const w = Math.min(1, y / 60);
          hg.drawImage(tmp, 0, y, 600, 3, Math.sin(y * 0.07 - t * 3.3) * hairAmp * 0.5 * w, y, 600, 3);
        }
      }
      if (alive) {
        emit += dt;
        if (emit > 0.07) { emit = 0; fx.spark(OX + rand(205, 285), OY + 48, 1, { spread: 0.7, min: 2, max: 5.5, g: 0.09 }); }
        if (Math.random() < dt * 1.3) fx.smoke(OX + rand(215, 275), OY + 40, 1);
        if (Math.random() < dt * 0.6) fx.star(OX + rand(470, 600), OY + rand(10, 150), 1, ['#1d1416', '#5a3d2e']);
      }
      fx.step(dt);
    },
  };
})();
$('#liveNext').onclick = () => { Sound.pop(); story.go(0); };

/* ============ 故事章节 ============ */
const SCENES = [
  {
    img: 'img/01_island.jpg', kb: 'kb1', tag: '第 1 页 · 黑太阳岛',
    text: '在很远很远的大海中间，有一座<b>黑太阳岛</b>。岛上的太阳是黑色的，像一团毛线球；岛中间住着<b>火山奶奶</b>，她的头发是滚烫的红岩浆，一甩头，就是满天的火花。',
    crater: [0.36, 0.235], sun: [0.735, 0.19, 0.065],
    tick(fx, W, H, t, dt) {
      if (Math.random() < dt * 12) fx.spark(W * rand(0.34, 0.38), H * 0.24, 1, { min: 2, max: 5, g: 0.08, spread: 0.8 });
      if (Math.random() < dt * 6) fx.star(W * rand(0.02, 0.98), H * rand(0.72, 0.97), 1, ['#4a90d9', '#9fd0ff', '#ffffff']);
    },
  },
  {
    img: 'img/02_birth.jpg', kb: 'kb2', tag: '第 2 页 · 带刺的蛋',
    text: '有一天，火山奶奶打了一个大大的喷嚏——“阿嚏！”一颗带刺的蛋滚了出来。咔嚓、咔嚓……一个小脑袋钻了出来，背上长满了红红的小火刺。“你就叫<b>小火刺</b>吧！”火山奶奶笑着说。',
    crater: [0.39, 0.05], sun: [0.77, 0.14, 0.07], egg: [0.6, 0.78],
    enter(fx, W, H) {
      let n = 0;
      const id = setInterval(() => {
        if (current !== 'story' || story.idx !== 1 || n++ > 6) return clearInterval(id);
        Sound.crack(); fx.star(W * 0.6, H * 0.74, 14); fx.ring(W * 0.6, H * 0.76, '#ffb02e', W * 0.12);
        if (n === 3) fx.text(W * 0.72, H * 0.45, '咔嚓！', '#d8285a', 40);
      }, 2600);
    },
    tick(fx, W, H, t, dt) {
      if (Math.random() < dt * 8) fx.spark(W * rand(0.33, 0.36), H * rand(0.3, 0.9), 1, { min: 0.5, max: 1.5, g: 0.05, angle: Math.PI / 2, spread: 0.3 });
      if (Math.random() < dt * 5) fx.star(W * rand(0.5, 0.72), H * rand(0.5, 0.95), 1);
    },
  },
  {
    img: 'img/03_journey.jpg', kb: 'kb3', tag: '第 3 页 · 岩浆河',
    text: '小火刺一点也不怕烫。它在岩浆河上跳石头，认识了三只<b>火焰小鸟</b>和一只慢吞吞的<b>岩石龟</b>。小鸟问：“你知道太阳为什么是黑色的吗？”小火刺摇摇头：“我要去问问它！”',
    crater: [0.16, 0.19], sun: [0.62, 0.13, 0.07],
    tick(fx, W, H, t, dt) {
      if (Math.random() < dt * 10) { // 岩浆泡泡
        const x = W * rand(0, 1), y = H * rand(0.76, 0.99);
        fx.add({ type: 'ring', x, y, g: 0, size: 2, max: rand(8, 18), color: pick(['#ff7a3d', '#ffb02e', '#e0245e']), life: 0.8 });
      }
      if (Math.random() < dt * 4) fx.spark(W * rand(0.8, 0.95), H * rand(0.55, 0.65), 1, { colors: ['#ff9a3d', '#ffb02e'], min: 0.5, max: 2, g: -0.01 });
      if (Math.random() < dt * 8) fx.spark(W * rand(0.12, 0.2), H * 0.2, 1, { min: 2, max: 4, g: 0.07 });
    },
  },
  {
    img: 'img/04_sky.jpg', kb: 'kb1', tag: '第 4 页 · 飞向黑太阳',
    text: '“奶奶，送我上天吧！”火山奶奶深吸一口气——<b>轰隆隆！</b>一股红红的岩浆喷泉，把小火刺一直送到了黑太阳身边。原来，黑太阳不是坏太阳，它只是太困了，忘记了怎么发光。',
    crater: [0.23, 0.58], sun: [0.9, 0.13, 0.08],
    enter(fx, W, H) {
      setTimeout(() => {
        if (current !== 'story' || story.idx !== 3) return;
        Sound.erupt(1.2); $('#flash').classList.remove('go'); void $('#flash').offsetWidth; $('#flash').classList.add('go');
        fx.spark(W * 0.23, H * 0.56, 260, { angle: -1.0, spread: 0.45, min: 6, max: 18, g: 0.14, size: 8 });
        fx.text(W * 0.4, H * 0.5, '轰隆隆！', '#d8285a', 54);
      }, 4200);
    },
    tick(fx, W, H, t, dt) {
      if (Math.random() < dt * 30) fx.spark(W * rand(0.21, 0.25), H * 0.57, 1, { angle: -1.0, spread: 0.35, min: 5, max: 11, g: 0.1 });
      if (Math.random() < dt * 5) fx.star(W * rand(0.62, 0.82), H * rand(0.15, 0.4), 1);
    },
  },
  {
    img: 'img/05_light.jpg', kb: 'kb2', tag: '第 5 页 · 会发光的黑太阳',
    text: '小火刺把背上最亮的一根火刺，轻轻送给了黑太阳。黑太阳一下子暖和起来，长出了一圈金红色的光。从那以后，黑太阳晚上为大家点亮星星；小火刺呢，就趴在火山奶奶的头发里，做着暖暖的梦。',
    crater: [0.42, 0.33], sun: [0.75, 0.18, 0.075], rays: true,
    enter() { setTimeout(() => current === 'story' && story.idx === 4 && Sound.chime(), 1200); },
    tick(fx, W, H, t, dt) {
      if (Math.random() < dt * 7) fx.star(W * rand(0.03, 0.97), H * rand(0.02, 0.5), 1, ['#ffd34d', '#ff7a3d', '#f0507a']);
      if (Math.random() < dt * 0.9) fx.zzz(W * 0.48, H * 0.28);
    },
  },
];

const story = (() => {
  const frame = $('#frame'), kb = $('#kb'), pic = $('#pic'), cap = $('#storyCaption'), next = $('#storyNext'), tag = $('#storyTag');
  const cv = $('#storyFx');
  const fx = new FX(cv, 100, 100);
  let W = 100, H = 100, run = 0, sunAwake = 0;
  const api = { idx: 0 };
  function size() { const r = frame.getBoundingClientRect(); W = r.width; H = r.height; fx.resize(W, H); }
  window.addEventListener('resize', () => current === 'story' && size());

  api.go = i => {
    if (i >= SCENES.length) return show('menu');
    if (i < 0) return show('live');
    api.idx = i;
    if (current !== 'story') show('story'); else screens.story.enter();
  };
  screens.story = {
    enter() {
      size();
      const S = SCENES[api.idx], my = ++run;
      Voice.stop(); fx.p.length = 0; sunAwake = 0;
      tag.textContent = S.tag; next.classList.remove('show');
      next.textContent = api.idx === SCENES.length - 1 ? '故事讲完啦 ➜' : '下一页 ➜';
      pic.style.backgroundImage = `url(${S.img})`;
      kb.className = 'kb'; void kb.offsetWidth; kb.classList.add(S.kb);
      Sound.sparkle(3);
      S.enter?.(fx, W, H);
      const vkey = `story_0${api.idx + 1}`;
      caption(cap, S.text, vkey);
      Voice.say(S.text, vkey).then(() => { if (my === run) next.classList.add('show'); });
    },
    leave() { run++; cap._stop?.(); },
    tick(dt, t) {
      const S = SCENES[api.idx];
      S.tick?.(fx, W, H, t, dt);
      fx.step(dt);
      const g = fx.g;
      const [sx, sy, sr] = S.sun;
      if (S.rays) drawSunRays(g, sx * W, sy * H, sr * W, t, 0.75 + 0.25 * Math.sin(t * 2));
      if (sunAwake > 0) {
        sunAwake -= dt;
        const a = Math.min(1, sunAwake);
        if (!S.rays) drawSunRays(g, sx * W, sy * H, sr * W, t, a);
        g.save(); g.globalAlpha = a; drawEyes(g, sx * W, sy * H, sr * W, t); g.restore();
      }
    },
  };
  // 点画面：哪里都有惊喜
  frame.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const S = SCENES[api.idx];
    const d = (p) => Math.hypot((x - p[0]) * 1.78, y - p[1]);
    if (d(S.sun) < S.sun[2] * 2.2) {
      sunAwake = 4; Sound.yawn(); setTimeout(() => Sound.chime(), 600);
      fx.text(S.sun[0] * W, (S.sun[1] + S.sun[2] * 2.6) * H, pick(['哈——欠~', '谁在叫我？', '嘿嘿，被你发现了']), '#1d1416', 26);
    } else if (d(S.crater) < 0.12) {
      Sound.erupt(0.8);
      fx.spark(S.crater[0] * W, S.crater[1] * H, 120, { spread: 0.8, min: 4, max: 12, g: 0.15, size: 7 });
      fx.smoke(S.crater[0] * W, S.crater[1] * H, 5);
    } else {
      Sound.sparkle(3);
      fx.star(x * W, y * H, 12); fx.ring(x * W, y * H, pick(LAVA), 50);
    }
  });
  next.onclick = () => { Sound.pop(); api.go(api.idx + 1); };
  return api;
})();

/* ============ 结尾菜单 / 图鉴 ============ */
screens.menu = {
  enter() {
    const t = '这个世界，是你画出来的！小火刺、火山奶奶和黑太阳都在等你。你想先做什么？';
    Voice.say(t, 'menu_01'); Sound.chime();
  },
};
const CARDS = [
  { key: 'atlas_firespike', img: 'card_firespike', name: '小火刺', tags: '熔岩刺背龙 · 宝宝 · 勇敢又好奇', text: '背上的红色火刺会一根根发光，尾巴像一把火焰锯子。一点也不怕烫，最爱在岩浆河里泡澡。开心的时候会“嗷呜——”地叫。' },
  { key: 'atlas_volcano', img: 'card_volcano', name: '火山奶奶', tags: '岛上最老的居民 · 脾气暖暖的', text: '红红的头发其实是滚烫的岩浆，她一甩头，天上就下起火花雨。打一个大喷嚏，就会滚出一颗带刺的蛋。' },
  { key: 'atlas_sun', img: 'card_sun', name: '黑太阳', tags: '毛线球一样的太阳 · 爱睡觉', text: '它不是坏太阳，只是太困了，忘记了怎么发光。轻轻叫醒它，它会眨眨眼睛，跟你说悄悄话。' },
  { key: 'atlas_egg', img: 'card_egg', name: '带刺的蛋', tags: '火山奶奶的喷嚏变的', text: '摸起来热乎乎的，里面会传出“咚、咚”的心跳声。每一颗蛋里，都住着一个新的小火刺。' },
  { key: 'atlas_friends', img: 'card_friends', name: '火焰小鸟和岩石龟', tags: '小火刺的好朋友', text: '三只火焰小鸟叽叽喳喳，飞过的地方会留下小火星。岩石龟走得很慢很慢，但它记得岛上的每一条路。' },
  { key: 'atlas_river', img: 'card_river', name: '岩浆河', tags: '红红的、暖暖的河', text: '河里漂着圆圆的石头，只有小火刺敢在上面一跳一跳地过河。河水会“咕嘟咕嘟”冒泡泡。' },
  { key: 'atlas_sunawake', img: 'card_sunawake', name: '醒来的黑太阳', tags: '戴着金红色光环', text: '收到小火刺送的火刺以后，黑太阳长出了一圈金红色的光。白天它睡觉，晚上帮大家点亮星星。' },
];
screens.atlas = {
  enter() {
    const box = $('#cards');
    if (!box.children.length) {
      CARDS.forEach(c => {
        const el = document.createElement('div'); el.className = 'card';
        el.innerHTML = `<div class="thumb" style="background-image:url(img/${c.img}.jpg)"></div><h3>${c.name}</h3><div class="tags">${c.tags}</div><p>${c.text}</p>`;
        el.onclick = () => { Sound.sparkle(4); Voice.say(`${c.name}。${c.text}`, c.key); };
        box.appendChild(el);
      });
    }
    Voice.say('这是黑太阳岛图鉴。点一点卡片，听听它们的故事。', 'atlas_intro');
  },
};

/* ============ 画一个新朋友 ============ */
const friends = []; // dataURL 列表
screens.draw = (() => {
  const cv = $('#drawCanvas'), g = cv.getContext('2d'), pal = $('#palette');
  const colors = ['#d8285a', '#1d1416', '#5a3d2e', '#ff7a3d', '#ffc928', '#3d7fd9', '#3aa655', '#b05ad8'];
  let color = colors[0], drawing = false, last = null, inked = false;
  colors.forEach((c, i) => {
    const b = document.createElement('div'); b.className = 'crayon' + (i ? '' : ' sel'); b.style.background = c;
    b.onclick = () => { color = c; $$('.crayon').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); Sound.pop(); };
    pal.appendChild(b);
  });
  function size() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width === Math.round(r.width * dpr)) return;
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); inked = false;
  }
  function crayon(x0, y0, x1, y1) { // 蜡笔质感：沿路径撒很多小颗粒
    const dist = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, dist / 1.2);
    g.fillStyle = color;
    for (let i = 0; i < n; i++) {
      const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      for (let k = 0; k < 10; k++) {
        g.globalAlpha = rand(0.35, 0.85);
        const a = rand(0, 6.28), r = rand(0, 7);
        g.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, rand(1.5, 3), rand(1.5, 3));
      }
    }
    g.globalAlpha = 1;
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', e => { drawing = true; last = pos(e); crayon(...last, ...last); inked = true; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); crayon(...last, ...p); last = p; });
  ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, () => (drawing = false)));
  $('#clearBtn').onclick = () => { g.clearRect(0, 0, cv.width, cv.height); inked = false; Sound.pop(); };
  $('#aliveBtn').onclick = () => {
    if (!inked) return toast('先用蜡笔画一画吧 🖍️');
    // 裁出画的部分
    const d = g.getImageData(0, 0, cv.width, cv.height).data;
    let x0 = cv.width, y0 = cv.height, x1 = 0, y1 = 0;
    for (let y = 0; y < cv.height; y += 2) for (let x = 0; x < cv.width; x += 2) if (d[(y * cv.width + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return toast('先用蜡笔画一画吧 🖍️');
    const pad = 12; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(cv.width, x1 + pad); y1 = Math.min(cv.height, y1 + pad);
    const out = document.createElement('canvas'); out.width = x1 - x0; out.height = y1 - y0;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    friends.push({ src: out.toDataURL('image/png'), ratio: out.width / out.height, fresh: true });
    g.clearRect(0, 0, cv.width, cv.height); inked = false;
    Sound.chime();
    show('play');
  };
  return {
    enter() { requestAnimationFrame(size); Voice.say('给小火刺画一个新朋友吧！画好了，就点让它活过来。', 'draw_01'); },
  };
})();

/* ============ 岛上乐园 ============ */
screens.play = (() => {
  const world = $('#world'), fx = new FX($('#playFx'), 100, 100);
  const CRATER = [0.27, 0.31], SUN = [0.763, 0.2, 0.06];
  const GROUND = { x0: 0.35, x1: 0.86, y0: 0.70, y1: 0.78 };
  let W = 100, H = 100, walkers = [], sunAwake = 0, built = false;
  const SAYS = ['你好呀！', '一起玩吧！', '好烫好烫~', '我们去找黑太阳！', '嘿嘿', '小火刺是我的好朋友', '跳一个！'];

  function size() { const r = world.getBoundingClientRect(); W = r.width; H = r.height; fx.resize(W, H); walkers.forEach(layout); }
  window.addEventListener('resize', () => current === 'play' && size());

  function makeCreature() { // 用原画图层拼出能走路的小火刺
    const el = document.createElement('div'); el.className = 'walker alive';
    el.innerHTML = `<div class="bob"><div class="flip"><div class="cview"><div class="creature">
      <img class="tail wobble" src="img/layer_tail.png"><img class="legsB wobble" src="img/layer_legsB.png">
      <img class="legsA wobble" src="img/layer_legsA.png"><img class="body wobble" src="img/layer_body.png?v=3">
      <div class="headWrap"><img class="wobble" src="img/layer_head.png?v=3">
      <div class="eyes on"><div class="eye blink" style="left:508px;top:262px;width:17px;height:19px"><i></i></div></div></div>
      </div></div></div></div>`;
    return { el, ratio: 542 / 247, hFrac: 0.17, isHero: true, face: 1 };
  }
  function makeFriend(f) {
    const el = document.createElement('div'); el.className = 'walker';
    el.innerHTML = `<div class="bob"><div class="flip"><img class="sprite wobble" src="${f.src}"></div></div>`;
    return { el, ratio: f.ratio, hFrac: 0.16, isHero: false, face: 1 };
  }
  function layout(w) {
    const h = (W < 640 ? (w.isHero ? 0.22 : 0.20) : w.hFrac) * H, wd = h * w.ratio;
    w.w = wd; w.h = h;
    w.el.style.width = wd + 'px'; w.el.style.height = h + 'px';
    w.el.style.left = (w.x * W - wd / 2) + 'px'; w.el.style.top = (w.y * H - h) + 'px';
    w.el.style.zIndex = Math.round(w.y * 100);
    if (w.isHero) $('.cview', w.el).style.transform = `scale(${wd / 542})`;
    $('.flip', w.el).style.transform = `scaleX(${w.face})`;
  }
  function addWalker(w, x, y) {
    w.x = x; w.y = y; w.tx = x; w.ty = y; w.speed = rand(0.05, 0.08); w.wait = rand(0.5, 2);
    world.appendChild(w.el); walkers.push(w); layout(w);
    w.el.addEventListener('pointerdown', e => { e.stopPropagation(); poke(w); });
  }
  function hop(w) { w.el.classList.remove('hop'); void w.el.offsetWidth; w.el.classList.add('hop'); setTimeout(() => w.el.classList.remove('hop'), 720); }
  function say(w, text) {
    w._bubble?.remove();
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = text;
    b.style.left = Math.max(16, Math.min(W - 180, w.x * W - 20)) + 'px';
    b.style.top = Math.max(16, w.y * H - w.h - 48) + 'px';
    b.style.zIndex = 200;
    w._bubble = b; world.appendChild(b);
    setTimeout(() => { b.remove(); if (w._bubble === b) w._bubble = null; }, 2400);
  }
  function poke(w) {
    hop(w);
    if (w.isHero) { Sound.roar(); say(w, pick(['嗷呜——！', '我是小火刺！', '背上的刺亮啦！'])); fx.spark(w.x * W, (w.y - 0.1) * H, 30, { spread: 1.2, min: 2, max: 6, g: 0.05 }); }
    else { Sound.pop(); say(w, pick(SAYS)); fx.star(w.x * W, (w.y - 0.1) * H, 10); }
  }
  function erupt() {
    Sound.erupt(1.1);
    world.animate([{ translate: '0 0' }, { translate: '-8px 4px' }, { translate: '6px -5px' }, { translate: '-4px 2px' }, { translate: '0 0' }], { duration: 600 });
    fx.spark(CRATER[0] * W, CRATER[1] * H, 220, { spread: 0.9, min: 5, max: 16, g: 0.16, size: 8 });
    fx.smoke(CRATER[0] * W, CRATER[1] * H, 10);
    walkers.forEach((w, i) => setTimeout(() => { hop(w); if (i < 2) say(w, pick(['哇！火花雨！', '火山奶奶好厉害！', '好暖和呀'])); }, 300 + i * 350));
  }
  function wakeSun() {
    sunAwake = 6; Sound.yawn(); setTimeout(() => Sound.chime(), 700);
    fx.star(SUN[0] * W, SUN[1] * H, 30);
    walkers.forEach((w, i) => setTimeout(() => { w.face = SUN[0] > w.x ? 1 : -1; layout(w); if (i < 2) say(w, pick(['黑太阳醒啦！', '它在对我眨眼睛！'])); }, 500 + i * 150));
  }
  $('#eruptBtn').onclick = erupt;
  $('#sunBtn').onclick = wakeSun;
  world.addEventListener('pointerdown', e => {
    const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    if (Math.hypot((x - SUN[0]) * 1.78, y - SUN[1]) < 0.13) return wakeSun();
    if (Math.hypot((x - CRATER[0]) * 1.78, y - CRATER[1]) < 0.14) return erupt();
    if (y > GROUND.y0 - 0.04 && x > GROUND.x0 - 0.05) { // 点地面：小火刺走过去
      const hero = walkers.find(w => w.isHero);
      if (hero) { hero.tx = Math.min(GROUND.x1, Math.max(GROUND.x0, x)); hero.ty = Math.min(GROUND.y1, Math.max(GROUND.y0, y)); hero.wait = 0; }
      fx.ring(x * W, y * H, '#5a3d2e', 30);
    } else { Sound.sparkle(3); fx.star(x * W, y * H, 12); }
  });

  return {
    enter() {
      requestAnimationFrame(() => {
        size();
        if (!built) { built = true; addWalker(makeCreature(), 0.55, 0.75); }
        friends.filter(f => f.fresh).forEach(f => {
          f.fresh = false;
          const w = makeFriend(f), x = rand(GROUND.x0 + 0.1, GROUND.x1), y = rand(GROUND.y0, GROUND.y1);
          addWalker(w, x, y);
          fx.star(x * W, (y - 0.08) * H, 40); fx.ring(x * W, (y - 0.08) * H, '#ffb02e', 120);
          setTimeout(() => { hop(w); say(w, '我活过来啦！'); Sound.sparkle(6); }, 500);
          const hero = walkers.find(q => q.isHero);
          if (hero) setTimeout(() => { hero.tx = Math.min(GROUND.x1, Math.max(GROUND.x0, x - 0.12)); hero.ty = y; hero.wait = 0; say(hero, '新朋友，你好！'); }, 1400);
        });
      });
      Voice.say(
        friends.length ? '新朋友来到黑太阳岛啦！点点它们，点点火山和黑太阳，或者点地面，让小火刺走过去。' : '欢迎来到黑太阳岛！点地面，小火刺就会走过去；点火山和黑太阳，看看会发生什么。',
        friends.length ? 'play_02' : 'play_01'
      );
    },
    tick(dt, t) {
      walkers.forEach(w => {
        const dx = w.tx - w.x, dy = w.ty - w.y, dist = Math.hypot(dx, dy);
        if (dist > 0.005) {
          const s = Math.min(dist, w.speed * dt);
          w.x += dx / dist * s; w.y += dy / dist * s;
          const f = dx > 0 ? 1 : -1; if (Math.abs(dx) > 0.002) w.face = f;
          w.el.classList.add('moving', 'walking'); layout(w);
        } else {
          w.el.classList.remove('moving', 'walking');
          w.wait -= dt;
          if (w.wait <= 0) { w.tx = rand(GROUND.x0, GROUND.x1); w.ty = rand(GROUND.y0, GROUND.y1); w.wait = rand(1.5, 4); }
        }
      });
      if (Math.random() < dt * 14) fx.spark(W * (CRATER[0] + rand(-0.03, 0.03)), H * CRATER[1], 1, { min: 3, max: 7, g: 0.1, spread: 0.8 });
      if (Math.random() < dt * 1.5) fx.smoke(W * CRATER[0], H * (CRATER[1] - 0.02), 1);
      if (Math.random() < dt * 5) fx.star(W * rand(0, 1), H * rand(0.9, 1), 1, ['#4a90d9', '#9fd0ff', '#fff']);
      fx.step(dt);
      if (sunAwake > 0) {
        sunAwake -= dt; const a = Math.min(1, sunAwake);
        drawSunRays(fx.g, SUN[0] * W, SUN[1] * H, SUN[2] * W, t, a);
        fx.g.save(); fx.g.globalAlpha = a; drawEyes(fx.g, SUN[0] * W, SUN[1] * H, SUN[2] * W, t); fx.g.restore();
      }
    },
  };
})();

/* ============ 按钮 ============ */
document.addEventListener('click', e => {
  const go = e.target.closest('[data-go]');
  if (go) { Sound.pop(); show(go.dataset.go); return; }
  const act = e.target.closest('[data-act]');
  if (!act) return;
  const a = act.dataset.act;
  if (a === 'home') show('title');
  if (a === 'prev') story.go(story.idx - 1);
  if (a === 'voice') {
    Voice.on = !Voice.on; if (!Voice.on) Voice.stop();
    $$('[data-act="voice"]').forEach(b => (b.textContent = Voice.on ? '🔊' : '🔇'));
    toast(Voice.on ? '朗读已打开' : '朗读已关闭');
  }
});
document.addEventListener('pointerdown', () => { Sound.init(); Sound.ctx?.resume(); Voice.unlock(); }, { once: true });
$('#startBtn').onclick = () => { Sound.init(); Sound.ctx?.resume(); Voice.unlock(); Sound.sparkle(6); show('live'); };
Voice.init();
// 调试 / 直达：index.html#play 、#story3 等
const goHash = () => {
  const h = location.hash.slice(1);
  if (!h) return;
  Sound.init();
  if (/^story\d$/.test(h)) story.go(+h.slice(5) - 1); else show(h);
};
if (location.hash) setTimeout(goHash, 300);
window.addEventListener('hashchange', goHash);
