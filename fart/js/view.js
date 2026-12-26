// 화면 그리기: 거실, 방구, 먹는 장면, 맞는 장면, 첫 화면
import { W, H, BAND, YARD, EAT_TIME, BITES, COUNT_TIME, HIT_TIME, RUSH, bodyY } from './sim.js';
import { hasPower } from '../../js/goods.js';
import { C, rr, cloud, shadow, heart, dizzyStars, drawMochi, drawPet } from '../../js/art.js';
import { cast } from '../../js/coats.js';
import { ell, fs, ln, drawDodger, drawPuffer, head } from './chars.js';
import { pic, puffy, drawGas, GAS } from './food.js';
import { FOOD } from './data.js';
import { wearOf, propOf } from '../../js/goods.js';
import { propIcon } from '../../js/props.js';

const TAU = Math.PI * 2, CHAR = 0.84, PUFFER = 0.98;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const pick = (a) => a[(Math.random() * a.length) | 0];

const LINES = {
  ready: ['꾸르륵…', '나온다 나온다', '으으…', '못 참겠어'],
  relief: ['휴~ 시원해', '내가 안 그랬어요', '의자 소리예요', '후련~', '히히'],
  dodge: ['창문 열어!', '또 뀌었어?!', '누구야!', '안 맞지롱~', '저리 가~!'],
  near: ['휴~', '아슬아슬!', '큰일 날 뻔'],
  after: ['머리카락에 배었어…', '내 코…!', '너무해!'],
  block: ['떡이 대신 맞았다', '고마워 떡아'],
};
const POP = { potato: '뿌우웅~', beans: '뽕뽕뽕!', egg: '부르르륵', soda: '뿍!', tteok: '뿌다다닥!', milk: '뽀옹~', pizza: '빠바방!', stew: '…스으윽' };

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.t = 0; this.parts = []; this.pops = []; this.bubs = {}; this.shake = 0; this.talk = 3; this.pet = 0; this.rush = 0;
    this.resize();
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0;
    const top = 62 + px('--sat'), bot = 100 + px('--sab');
    this.k = Math.min((this.vw - 6) / W, (this.vh - top - bot) / H, 1.7);
    this.wide = this.vh < 480 && this.vw > this.vh;
    if (this.wide) this.k = Math.min((this.vw - 300) / W, (this.vh - 12) / H);
    this.ox = (this.vw - W * this.k) / 2;
    this.oy = this.wide ? (this.vh - H * this.k) / 2 : top + Math.max(0, (this.vh - top - bot - H * this.k) * 0.4);
    this.bakeRoom();
  }

  // ───────────── 거실 ─────────────
  bakeRoom() {
    const s = this.k * this.dpr, c = (this.room = document.createElement('canvas'));
    c.width = Math.ceil(W * s); c.height = Math.ceil(H * s);
    const g = c.getContext('2d'); g.scale(s, s);
    const box = () => rr(g, 3, 3, W - 6, H - 6, 40);
    g.save(); box(); g.clip();
    // 벽지
    g.fillStyle = '#ffe3d3'; g.fillRect(0, 0, W, 116);
    for (let x = 10; x < W; x += 26) { g.fillStyle = 'rgba(255,255,255,.34)'; g.fillRect(x, 0, 11, 116); }
    g.fillStyle = '#fff6ea'; g.fillRect(0, 106, W, 11); g.fillStyle = C.line; g.fillRect(0, 105, W, 2); g.fillRect(0, 116, W, 2.4);
    // 마루
    g.fillStyle = '#f6d8ab'; g.fillRect(0, 118, W, H);
    for (let y = 0, r = 0; y < H; y += 30, r++) {
      g.fillStyle = r % 2 ? 'rgba(235,190,130,.28)' : 'rgba(255,240,210,.3)'; g.fillRect(0, 118 + y, W, 30);
      g.fillStyle = 'rgba(176,120,72,.28)'; g.fillRect(0, 118 + y, W, 1.4);
      for (let x = (r % 3) * 47 + 18; x < W; x += 142) g.fillRect(x, 118 + y, 1.4, 30);
    }
    // 창문
    rr(g, 26, 16, 84, 70, 10); fs(g, '#9fdcf2', C.line, 3);
    // 액자
    rr(g, 296, 20, 38, 34, 6); fs(g, '#fff', C.line, 2.6); rr(g, 301, 25, 28, 24, 3); fs(g, '#ffd3d8', null); heart(g, 315, 36, 7); fs(g, '#ff7d8c', C.line, 1.6);
    rr(g, 344, 34, 28, 30, 6); fs(g, '#fff', C.line, 2.6); g.save(); g.translate(358, 50); cloud(g, 0, 2, 0.3, '#9fdcf2'); g.restore();
    // 소파
    rr(g, 116, 52, 168, 60, 20); fs(g, '#6fc7b8', C.line, 3); rr(g, 130, 60, 68, 34, 12); fs(g, '#86d6c8', C.line, 2); rr(g, 202, 60, 68, 34, 12); fs(g, '#86d6c8', C.line, 2);
    rr(g, 122, 88, 156, 28, 10); fs(g, '#59b5a8', C.line, 2.6); for (const x of [104, 266]) { rr(g, x, 70, 30, 48, 13); fs(g, '#6fc7b8', C.line, 3); }
    // 화분
    for (const [x, y, q] of [[54, 112, 1], [372, 114, 0.8]]) { g.save(); g.translate(x, y); g.scale(q, q); for (const a of [-0.8, -0.3, 0.25, 0.8]) { g.save(); g.translate(0, -14); g.rotate(a); ell(g, 0, -13, 5.6, 14); fs(g, a > 0 ? '#86c96a' : '#6fb457', C.line, 1.8); g.restore(); } rr(g, -11, -15, 22, 17, 5); fs(g, '#ffb48a', C.line, 2.2); g.restore(); }
    // 무대 러그
    rr(g, 24, BAND.y - 17, W - 48, 34, 17); fs(g, '#ff9fae', C.line, 2.6); rr(g, 30, BAND.y - 11.5, W - 60, 23, 11.5); g.setLineDash([7, 6]); fs(g, null, '#fff', 2); g.setLineDash([]);
    // 넘어오지 마세요 줄
    g.save(); g.lineCap = 'butt'; rr(g, 20, 193, W - 40, 9, 4.5); g.save(); g.clip(); g.fillStyle = '#ffe27a'; g.fillRect(0, 190, W, 16); g.fillStyle = '#ff9f7a'; for (let x = -10; x < W; x += 24) { g.beginPath(); g.moveTo(x, 204); g.lineTo(x + 12, 204); g.lineTo(x + 22, 191); g.lineTo(x + 10, 191); g.fill(); } g.restore(); rr(g, 20, 193, W - 40, 9, 4.5); fs(g, null, C.line, 2.2); g.restore();
    // 동그란 러그
    ell(g, W / 2, 392, 148, 108); fs(g, '#fff3df', C.line, 2.6); ell(g, W / 2, 392, 134, 96); g.setLineDash([9, 8]); fs(g, null, '#ffb9a8', 2.4); g.setLineDash([]); ell(g, W / 2, 392, 84, 58); fs(g, '#ffe3dc', null);
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; heart(g, W / 2 + Math.cos(a) * 110, 392 + Math.sin(a) * 78, 5); fs(g, '#ffb9b9', null); }
    heart(g, W / 2, 392, 20); fs(g, '#ffc6c9', null);
    g.restore();
    box(); g.strokeStyle = C.line; g.lineWidth = 4; g.stroke();
    // 팻말
    g.save(); g.translate(336, 186); g.rotate(0.05); ln(g, [0, 6, 0, 24], 5); ln(g, [0, 6, 0, 24], 2.4, '#d9a066'); rr(g, -31, -12, 62, 23, 7); fs(g, '#fffdf4', C.line, 2.2); g.fillStyle = '#d8455d'; g.font = `13px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('방구 조심', 0, 0.5); g.restore();
  }
  roomLive() {
    const { g, t } = this;
    g.save(); rr(g, 28, 18, 80, 66, 8); g.clip(); for (const [i, y] of [30, 58].entries()) { const p = (((t * (7 + i * 4) + i * 60) % 140) + 140) % 140; cloud(g, 6 + p, y + 6, 0.5); } g.restore();
    ln(g, [68, 18, 68, 84], 2.4); ln(g, [28, 52, 108, 52], 2.4);
    const blow = Math.sin(t * 1.5) * 1.2;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(68 + s * 48, 12); g.lineTo(68 + s * 22, 12); g.quadraticCurveTo(68 + s * 30 + blow, 50, 68 + s * 42 + blow, 92); g.lineTo(68 + s * 50, 92); g.closePath(); fs(g, '#ffb9c0', C.line, 2.2); }
    rr(g, 14, 8, 108, 7, 3.5); fs(g, '#fff6ea', C.line, 2.2);
    // 소파 위 강아지와 고양이
    const hop = Math.sin(clamp(this.pet, 0, 0.4) / 0.4 * Math.PI) * 7;
    for (const [x, k, i] of [[152, 'cat', 0], [250, 'shiba', 1]]) { g.save(); g.translate(x, 78 - hop); drawPet(g, k, 14, { eye: this.pet > 0 ? 'dot' : 'sleep', t: t + i }); g.restore(); }
  }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n, col) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 70; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, k, col, t: 0, d: 0.45 + Math.random() * 0.4, s: 3 + Math.random() * 4 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  say(r, text, d = 1.4) { this.bubs[r] = { text, t: 0, d }; }
  event(e, s) {
    const { puff: P, dodge: D } = s;
    if (e.k === 'puff') {
      const G = GAS[e.f]; this.burst(e.x, BAND.y + 6, 'dust', 7, G.c); this.pet = e.p > 0.8 || e.b ? 1.6 : 0.4;
      if (e.p > 0.9 || e.b) this.shake = 0.22;
      this.pops.push({ x: clamp(e.x + (e.x > W / 2 ? -58 : 58), 60, W - 60), y: BAND.y + 34, text: e.b ? '뿌와아앙!!' : POP[e.f], col: G.c, size: (e.f === 'stew' ? 15 : 17) + e.p * 7 + (e.b ? 7 : 0), t: 0, r: (Math.random() - 0.5) * 0.3 });
      if (Math.random() < 0.3) this.say('puff', pick(LINES.relief), 1.1);
    }
    if (e.k === 'hold') this.say('dodge', '흡!', 0.8);
    if (e.k === 'hit') { this.bubs = {}; this.pops = []; this.shake = 0.3; }
    if (e.k === 'after') this.say('dodge', pick(LINES.after), 1.5);
    if (e.k === 'block') { this.burst(e.x, e.y, 'heart', 12, '#ffd9df'); this.say('dodge', pick(LINES.block), 1.3); }
    if (e.k === 'rush') this.rush = 2;
  }
  step(dt, s) {
    this.t += dt;
    for (const k of ['shake', 'pet', 'rush']) this[k] = Math.max(0, this[k] - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'dust' ? -20 : 150) * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < 0.95);
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s || s.phase !== 'play') return;
    const D = s.dodge, P = s.puff, by = bodyY(D);
    for (const f of s.farts) { // 아슬아슬하게 피하면 휴~
      if (f.on || f.out) continue;
      const gap = Math.hypot(f.x - D.x, f.y - by) - f.r * 0.8 - 14;
      f.near = Math.min(f.near ?? 99, gap);
      if (!f.sigh && f.y > by + f.r && f.near < 11) { f.sigh = 1; if (!this.bubs.dodge) { this.say('dodge', pick(LINES.near), 0.9); this.burst(D.x, by - 30, 'star', 4, '#ffe27a'); } }
    }
    if ((this.talk -= dt) <= 0) { this.talk = 3 + Math.random() * 3; if (Math.random() < 0.5) { if (!this.bubs.puff && P.gas > 0.6) this.say('puff', pick(LINES.ready), 1.2); } else if (!this.bubs.dodge) this.say('dodge', pick(LINES.dodge), 1.3); }
    if (s.time <= RUSH && (D.foods.includes('bungeo') || hasPower(D.perk, 'late')) && Math.random() < dt * 14) this.parts.push({ x: D.x, y: D.y - 4, vx: 0, vy: -10, k: 'dust', col: '#fff', t: 0, d: 0.4, s: 4 });
    if (P.gas > 0.93 && Math.random() < dt * 9) for (const d of [-1, 1]) this.parts.push({ x: P.x + d * 16, y: P.y - 66, vx: d * 34, vy: -16, k: 'dust', col: '#fff', t: 0, d: 0.45, s: 3.4 }); // 콧김
  }

  // ───────────── 게임 화면 ─────────────
  game(s, o) {
    const { g, dpr, k, t } = this, { puff: P, dodge: D } = s;
    this.backdrop();
    const sh = this.shake > 0 && !calm ? this.shake * 13 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy + Math.cos(t * 63) * sh); g.scale(k, k);
    g.drawImage(this.room, 0, 0, W, H);
    this.roomLive();
    for (const f of s.farts) if (f.on) drawGas(g, f, t);
    this.actor(s, 'puff'); this.actor(s, 'dodge');
    for (const f of [...s.farts].sort((a, b) => a.y - b.y)) if (!f.on) drawGas(g, f, t, Math.sign(D.x - f.x));
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6); g.fillStyle = p.col;
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); fs(g, p.col, C.line, 1); } else { ell(g, p.x, p.y, p.s * (0.6 + p.t / p.d), p.s * (0.6 + p.t / p.d)); g.fill(); if (p.k === 'star') fs(g, null, C.line, 1); }
    }
    g.globalAlpha = 1;
    for (const p of this.pops) { const q = Math.min(1, p.t / 0.1), a = Math.min(1, (0.95 - p.t) * 4); g.save(); g.globalAlpha = a; g.translate(p.x, p.y - p.t * 12); g.rotate(p.r); g.scale(q * (1.2 - 0.2 * q), q); this.outlined(p.text, 0, 0, p.size, p.col); g.restore(); }
    if (o.role && (s.phase === 'count' || (s.phase === 'play' && s.time > s.round - 5))) this.marker(s[o.role]);
    for (const r of ['puff', 'dodge']) if (this.bubs[r]) this.bubble(s[r], this.bubs[r], r);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s.phase === 'play' && this.rush > 0) this.banner('막판 뿡뿡 타임!', '#ffd84d');
    if (s.phase === 'eat') this.eat(s, o.role, o.tip);
    if (s.phase === 'count') this.count(s.pt, o.role);
    if (s.phase === 'play' && s.time > s.round - 0.8 && s.lives === 3) this.big(o.role === 'dodge' ? '피해!' : '뿡!', (s.round - s.time) / 0.8);
    if (s.phase === 'hit') this.hit(s);
  }
  backdrop() {
    const { g, dpr, vw, vh, t } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gr = g.createLinearGradient(0, 0, 0, vh); gr.addColorStop(0, '#bfe8dc'); gr.addColorStop(0.55, '#e6f4d8'); gr.addColorStop(1, '#ffeec2');
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    if (!this.puffs) this.puffs = ['#ffffff', '#fff6c4'].map((c) => { const q = document.createElement('canvas'); q.width = q.height = 200; puffy(q.getContext('2d'), 100, 100, 84, c, 0.6, 7, c, 0); return q; });
    for (let i = 0; i < 8; i++) { // 둥실둥실 떠다니는 냄새 구름
      const sp = vw + 200, x = ((((i * 0.37 - t * (0.01 + (i % 4) * 0.004)) % 1) + 1) % 1) * sp - 100, y = ((i * 0.618) % 1) * vh + Math.sin(t + i) * 6, r = 24 + (i * 13) % 26;
      g.globalAlpha = 0.55; g.save(); g.translate(x, y); g.rotate(Math.sin(t * 0.4 + i) * 0.3); g.drawImage(this.puffs[i % 2], -r * 1.2, -r * 1.2, r * 2.4, r * 2.4); g.restore();
    }
    g.globalAlpha = 1;
  }
  actor(s, r) {
    const { g, t } = this, c = s[r], v = Math.hypot(c.vx, c.vy), over = s.phase === 'over', won = s.winner === r;
    shadow(g, c.x, c.y, r === 'puff' ? 19 : 15);
    const z = r === 'puff' ? PUFFER : CHAR;
    g.save(); g.translate(c.x, c.y); g.scale(z, z);
    const blink = (t * 0.9 + (r === 'puff' ? 0 : 1.3)) % 3 < 0.12;
    if (r === 'puff') {
      drawPuffer(g, { who: c.who, wear: c.wear, props: c.props, t, moving: v > 16, walk: c.walk, fx: c.fx, gas: s.phase === 'play' ? c.gas : s.phase === 'count' ? 0.5 : 0.1, kick: c.kick, mood: over ? (won ? 'win' : 'sad') : '', blink });
      if (c.jumbo > 0) pic(g, 'gogu', 27, -84 + Math.sin(t * 5) * 2, 0.62, t);
    } else {
      const near = s.farts.some((f) => !f.out && Math.hypot(f.x - c.x, f.y - bodyY(c)) < f.r + 62);
      const mood = over ? (won ? 'win' : 'sad') : c.inv > 1.15 && s.phase === 'play' && s.lives < 3 ? 'sick' : near ? 'scared' : '';
      if (c.inv > 0 && s.phase === 'play') g.globalAlpha = 0.62 + 0.38 * Math.sin(t * 22);
      drawDodger(g, { who: c.who, wear: c.wear, props: c.props, t, moving: v > 16, walk: c.walk, fx: c.fx, hold: c.hold > 0, mood, blink });
      g.globalAlpha = 1;
      if (mood === 'sick') { g.save(); g.translate(0, -90); dizzyStars(g, t, 23); g.restore(); }
      if (c.hold > 0) { ell(g, 0, -44, 38 + Math.sin(t * 18) * 1.5, 52); g.setLineDash([8, 7]); g.lineDashOffset = -t * 40; fs(g, 'rgba(190,240,255,.28)', '#6fc9e6', 2.6); g.setLineDash([]); }
      for (let i = 0; i < c.shield; i++) { g.save(); g.translate(28, -84 + i * 20 + Math.sin(t * 5 + i) * 2); drawMochi(g, 0.8, t); g.restore(); }
    }
    g.restore();
  }
  marker(c) {
    const { g, t } = this, y = Math.max(28, c.y - 100 * (c.y === BAND.y ? PUFFER : CHAR) - 6 + Math.sin(t * 6) * 3);
    g.font = `15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    rr(g, c.x - 15, y - 11, 30, 20, 10); fs(g, '#ff5f74', '#fff', 2); g.beginPath(); g.moveTo(c.x - 5, y + 9); g.lineTo(c.x + 5, y + 9); g.lineTo(c.x, y + 15); g.fillStyle = '#ff5f74'; g.fill();
    g.fillStyle = '#fff'; g.fillText('나', c.x, y);
  }
  bubble(c, b, r) {
    const { g } = this, q = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12);
    if (q <= 0) return;
    g.font = `14px ${FONT}`;
    const w = g.measureText(b.text).width + 18, x = clamp(c.x, w / 2 + 9, W - w / 2 - 9), y = Math.max(18, c.y - 104 * (r === 'puff' ? PUFFER : CHAR) - 5), tx = clamp(c.x - x, -w / 2 + 12, w / 2 - 12);
    g.save(); g.translate(x, y); g.scale(q, q);
    g.beginPath(); g.moveTo(tx - 5, 9); g.lineTo(tx + 5, 9); g.lineTo(tx, 17); g.closePath(); fs(g, '#fff', C.line, 2);
    rr(g, -w / 2, -12, w, 23, 11.5); fs(g, '#fff', C.line, 2); g.beginPath(); g.moveTo(tx - 4, 9); g.lineTo(tx + 4, 9); g.lineTo(tx, 14.5); g.closePath(); fs(g, '#fff', null);
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 0.5); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') {
    const { g } = this;
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = out; g.lineWidth = size * 0.36; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * (size < 32 ? 0.13 : 0.19); g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  banner(txt, col) {
    const { g } = this, y = this.oy + 222 * this.k; g.font = `21px ${FONT}`; const w = g.measureText(txt).width + 38;
    rr(g, this.vw / 2 - w / 2, y - 20, w, 40, 20); fs(g, col, C.line, 3); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, this.vw / 2, y + 1);
  }
  count(pt, role) {
    const { g } = this, n = Math.max(1, Math.ceil(Math.min(pt, COUNT_TIME) - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001)), cx = this.vw / 2, cy = this.oy + H * this.k * 0.56;
    g.save(); g.translate(cx, cy); const s = 1.35 - 0.35 * Math.min(1, q * 5); g.scale(s, s); this.outlined(String(n), 0, 0, 92); g.restore();
    if (!role) return;
    const T = role === 'puff' ? ['45초 안에', '방구를 3번 맞혀요!'] : ['45초 동안', '방구를 피해요!'];
    g.font = `27px ${FONT}`; const w = g.measureText(T[1]).width + 44;
    rr(g, cx - w / 2, cy - 142, w, 76, 24); fs(g, '#fff8ec', C.line, 3.5); g.fillStyle = C.line; g.font = `18px ${FONT}`; g.fillText(T[0], cx, cy - 122); g.fillStyle = '#d8455d'; g.font = `27px ${FONT}`; g.fillText(T[1], cx, cy - 93);
    const touch = matchMedia('(pointer: coarse)').matches, h = role === 'puff' ? (touch ? '끌어서 움직이고, 참았다가 뿡!' : '좌우 방향키와 스페이스로 뿡!') : (touch ? '끌어서 움직이고, 급하면 흡!' : '방향키로 피하고 스페이스로 흡!');
    g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30; rr(g, cx - hw / 2, cy + 66, hw, 34, 17); fs(g, 'rgba(90,52,54,.84)', null); g.fillStyle = '#fff'; g.fillText(h, cx, cy + 84);
  }
  big(txt, q) { const { g } = this; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.vw / 2, this.oy + H * this.k * 0.54); const s = 0.6 + Math.min(1, q * 6) * 0.5; g.scale(s, s); this.outlined(txt, 0, 0, 72); g.restore(); }

  // 먹고 시작하기: 냠, 냠, 냠, 꾸르륵…
  eat(s, role, tip) { // tip: 내 옷의 효과 한 줄
    const { g, vw, vh, t } = this, el = EAT_TIME - s.pt, a = Math.min(1, el / 0.2) * Math.min(1, s.pt / 0.2);
    g.fillStyle = `rgba(90,52,54,${0.34 * a})`; g.fillRect(0, 0, vw, vh);
    const k = Math.min((vw - 28) / 340, (vh - 24) / 330, 1.3); g.save(); g.translate(vw / 2, vh * 0.47 - 18 * k); g.scale(k * (0.8 + 0.2 * a), k * (0.8 + 0.2 * a)); g.globalAlpha = a;
    rr(g, -168, -140, 336, 262, 28); g.save(); g.fillStyle = '#ffeccf'; g.fill(); g.clip(); for (let i = -8; i < 9; i++) { g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * 26, -140, 12, 170); } g.restore();
    rr(g, -168, -140, 336, 262, 28); fs(g, null, C.line, 4);
    this.outlined(el < 2.2 ? '잘 먹겠습니다!' : '꾸르르륵…', 0, -112, 25, el < 2.2 ? '#ff9f43' : '#8fbf4d');
    for (const [i, r] of ['puff', 'dodge'].entries()) {
      const c = s[r], x = i ? 82 : -82, chew = el > BITES[c.foods.length][0] && el < 2.25, late = el > 2.3;
      g.save(); g.translate(x + (late && !i ? Math.sin(t * 40) * 1.4 : 0), 46); g.scale(1.22, 1.22);
      drawDodger(g, { who: c.who, wear: c.wear, props: c.props, t, fx: i ? -0.2 : 0.2, mood: chew ? 'chew' : late ? (i ? 'scared' : 'sad0') : 'happy', blink: false }); g.restore();
      if (late && !i) { g.save(); g.globalAlpha = a * clamp((el - 2.3) * 4, 0, 1); for (const d of [-1, 1]) for (const j of [0, 1]) { const e = Math.sin(t * 18 + j) * 1.5; ln(g, [x + d * (27 + j * 8), 6 + e, x + d * (33 + j * 8), 13, x + d * (27 + j * 8), 21 + e], 3, '#8fbf4d'); } g.restore(); }
      g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle';
    }
    // 상
    rr(g, -158, 34, 316, 66, 18); fs(g, '#e8a86c', C.line, 3); rr(g, -150, 39, 300, 50, 13); fs(g, '#f6c690', null);
    for (const [i, r] of ['puff', 'dodge'].entries()) s[r].foods.forEach((f, j) => {
      const n = s[r].foods.length, x = (i ? 80 : -80) + (j - (n - 1) / 2) * (n > 3 ? 36 : 47), at = BITES[n][j], z = n > 3 ? 0.8 : 1;
      ell(g, x, 72, 21 * z, 9 * z); fs(g, '#fff', C.line, 2); if (el < at) pic(g, f, x, 72 - 14 * z + Math.sin(t * 5 + j) * 1.2, 0.98 * z, t);
      const q = (el - at) / 0.5; if (q > 0 && q < 1) { g.save(); g.globalAlpha = a * (1 - q); g.translate(x, 34 - q * 24); this.outlined('냠!', 0, 0, 20, '#ff7d8c'); g.restore(); }
    });
    g.font = `16px ${FONT}`; g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const [i, r] of ['puff', 'dodge'].entries()) { const me = role === r; g.font = `15px ${FONT}`; const txt = (me ? '나 · ' : '') + (i ? '피하는 사람' : '뀌는 사람'); g.fillText(txt, i ? 82 : -82, 109); }
    if (tip) { // 무슨 힘으로 하는지: 내 옷과 효과, 챙긴 소품
      const c = s[role], name = wearOf(c.who, c.wear).name, P = c.props.filter(propOf);
      rr(g, -168, 130, 336, 54, 20); fs(g, '#ffe27a', C.line, 3.5); g.fillStyle = C.line; g.font = `15px ${FONT}`;
      const nw = g.measureText(name).width, x0 = -(nw + P.length * 24 + (P.length ? 6 : 0)) / 2; g.textAlign = 'left'; g.fillText(name, x0, 146);
      P.forEach((p, i) => { g.save(); g.translate(x0 + nw + 18 + i * 24, 145); g.scale(0.62, 0.62); propIcon(g, p); g.restore(); });
      g.fillStyle = '#a3223a'; g.font = `17px ${FONT}`; const w = g.measureText(tip).width; g.save(); g.translate(0, 168); g.scale(Math.min(1, 312 / w), 1); g.textAlign = 'center'; g.fillText(tip, 0, 0); g.restore();
    }
    g.restore();
  }

  // 맞았다! 컷신
  hit(s) {
    const { g, vw, vh, t } = this, k = 1 - s.pt / HIT_TIME, e = [...s.ev].reverse().find((q) => q.k === 'hit'), food = this.lastHit || e?.f || 'potato', G = GAS[food];
    g.fillStyle = `rgba(90,52,54,${0.3 * Math.min(1, k * 8) * Math.min(1, (1 - k) * 8)})`; g.fillRect(0, 0, vw, vh);
    const w = Math.min(vw, 900), q = Math.min(w / 390, vh / 420), inn = 1 - Math.pow(1 - clamp(k / 0.14, 0, 1), 3), out = clamp((k - 0.9) / 0.1, 0, 1), bh = 236 * q * inn;
    g.save(); g.translate(vw / 2 + out * out * vw * 1.15, this.oy + H * this.k * 0.52 - out * out * vw * 0.0575);
    g.save(); g.rotate(-0.05); g.beginPath(); g.rect(-vw, -bh / 2, vw * 2, bh); g.clip(); g.fillStyle = '#eef6c8'; g.fillRect(-vw, -bh, vw * 2, bh * 2);
    for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + t * 0.12; g.fillStyle = i % 2 ? '#f8fbe0' : G.c; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * vw * 1.5, Math.sin(a) * vw * 1.5); g.lineTo(Math.cos(a + 0.125) * vw * 1.5, Math.sin(a + 0.125) * vw * 1.5); g.fill(); }
    g.globalAlpha = 1; g.restore();
    g.save(); g.rotate(-0.05); g.fillStyle = C.line; g.fillRect(-vw, -bh / 2 - 4 * q, vw * 2, 6 * q); g.fillRect(-vw, bh / 2 - 2 * q, vw * 2, 6 * q); g.restore();
    const boom = k > 0.2, sick = k > 0.42;
    // 왼쪽: 뀌는 사람
    g.save(); g.translate(-104 * q - (1 - inn) * w * 0.6, 88 * q); g.scale(1.85 * q, 1.85 * q); drawPuffer(g, { who: s.puff.who, wear: s.puff.wear, props: s.puff.props, t, gas: boom ? 0 : 1, kick: boom ? clamp(1 - (k - 0.2) * 1.6, 0.4, 1) : 0, fx: 0.5, mood: sick ? 'win' : '' }); g.restore();
    // 오른쪽: 맞은 사람
    const R = 56 * q;
    g.save(); g.translate(92 * q + (1 - inn) * w * 0.6 + (sick ? Math.sin(t * 34) * 2 * q : 0), 26 * q); g.rotate(sick ? Math.sin(t * 7) * 0.07 : 0);
    head(g, s.dodge.who, R, sick ? { eye: s.lives > 0 ? 'dizzy' : 'cry', mo: 'eek', sick: 1, t, wear: s.dodge.wear, props: s.dodge.props, puff: 0.4 } : boom ? { eye: 'scared', mo: 'o', t, wear: s.dodge.wear, props: s.dodge.props } : { eye: 'normal', mo: s.dodge.who === 'man' ? 'cat' : 'smile', t: 0, wear: s.dodge.wear, props: s.dodge.props }); g.restore();
    if (boom) { // 구름이 얼굴로 뭉게뭉게
      const m = clamp((k - 0.2) / 0.24, 0, 1);
      const u = clamp((k - 0.4) / 0.12, 0, 1); // 얼굴에 닿으면 머리 둘레를 빙빙
      for (let i = 0; i < 6; i++) {
        const o = t * 1.7 + (i / 6) * TAU, x0 = -70 + (130 + i * 9) * m, y0 = 60 - i * 20 + Math.sin(t * 6 + i) * 5, x1 = 92 + Math.cos(o) * 74, y1 = 18 + Math.sin(o) * 66;
        puffy(g, (x0 + (x1 - x0) * u) * q, (y0 + (y1 - y0) * u) * q, (12 + (i % 3) * 4) * q * (0.5 + m * 0.6), G.c, t * 2 + i, 7, G.l, 2 * q);
      }
    }
    const txt = sick ? (s.lives > 0 ? '으악 냄새!' : '기절…!') : boom ? POP[food].replace('…', '') : '';
    if (txt) { const p = clamp((k - (sick ? 0.42 : 0.2)) / 0.06, 0, 1); g.save(); g.translate((sick ? 30 : 34) * q, -94 * q); g.rotate(-0.08 + Math.sin(t * 28) * 0.012); g.scale(p * (1.25 - 0.25 * p) || 0.01, p || 0.01); this.outlined(txt, 0, 0, 44 * q, sick ? '#7fb84a' : '#ff9f43'); g.restore(); }
    g.restore();
  }

  // ───────────── 첫 화면 ─────────────
  title(logo, floor, hair) { // 두 사람은 늘 양복에 롱코트와 승무원 복장, 색만 게임마다 달라요 (사용자 요청). floor: 버튼이 시작하는 높이. 발이 버튼에 가리지 않게 그 위에 세워요
    const { g, vh, t } = this; this.backdrop();
    const vw = this.wide ? this.vw * 0.55 : this.vw, s = Math.min(vw / 390, vh / (this.wide ? 420 : 760), 1.5), top = Math.max(vh * 0.15, 84 * s), y0 = vh * (this.wide ? 0.86 : 0.56), y = floor && !this.wide ? Math.min(y0, Math.max(floor - 45 * s, top + 244 * s)) : y0, turn = Math.floor(t / 5) % 2, A = turn ? 'crew' : 'man', B = turn ? 'man' : 'crew', look = cast('fart', hair);
    duet(g, vw / 2, y, s, t, { who: A, ...look[A] }, { who: B, ...look[B] }, turn === 0);
    if (!logo) return;
    const word = [...'방구 피하기'], sz = 62 * s, col = ['#ffb347', '#8fbf4d', '', '#ff7d8c', '#59c3b5', '#ff7d8c'];
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const wd = word.map((ch) => (ch === ' ' ? 20 * s : 60 * s)), sum = wd.reduce((a, b) => a + b, 0); let x = vw / 2 - sum / 2;
    const pos = word.map((_, i) => { const cx = x + wd[i] / 2; x += wd[i]; return [cx, top + Math.sin(t * 2.4 + i * 0.7) * 5 * s, [-0.09, 0.06, 0, -0.05, 0.05, 0.08][i]]; });
    const each = (fn) => word.forEach((ch, i) => { if (ch === ' ') return; g.save(); g.translate(pos[i][0], pos[i][1]); g.rotate(pos[i][2]); fn(ch, i); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((ch) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); });
    each((ch, i) => { g.fillStyle = col[i]; g.fillText(ch, 0, 0); });
    g.font = `${19 * s}px ${FONT}`; g.lineWidth = 6 * s; g.strokeStyle = '#fff'; g.strokeText('먹은 만큼 뀐다! 냄새 구름을 피해라', vw / 2, top + 60 * s); g.fillStyle = C.line; g.fillText('먹은 만큼 뀐다! 냄새 구름을 피해라', vw / 2, top + 60 * s);
  }
}

// 첫 화면의 두 사람: 분홍 러그 위에서 왼쪽은 뿡, 오른쪽은 요리조리. 대기실에도 같은 그림이 나와요
const MIX = ['potato', 'tteok', 'beans', 'milk', 'stew', 'soda'];
function duet(g, cx, y, s, t, A, B, hold, F = MIX) {
  const c = (t % 1.7) / 1.7, gas = c < 0.72 ? c / 0.72 : 0, kick = c >= 0.72 ? 1 - (c - 0.72) / 0.28 : 0;
  ell(g, cx, y + 8 * s, 176 * s, 34 * s); fs(g, '#ff9fae', C.line, 3 * s); ell(g, cx, y + 7 * s, 158 * s, 26 * s); g.setLineDash([9 * s, 8 * s]); fs(g, null, '#fff', 2.4 * s); g.setLineDash([]);
  const px = cx - 78 * s, dx = cx + 92 * s + Math.sin(t * 1.3) * 10 * s;
  if (A) { shadow(g, px, y + 6 * s, 40 * s); g.save(); g.translate(px, y + 6 * s); g.scale(1.95 * s, 1.95 * s); drawPuffer(g, { ...A, t, gas, kick, fx: 0.5 }); g.restore(); }
  if (B) { shadow(g, dx, y + 6 * s, 30 * s); g.save(); g.translate(dx, y + 6 * s); g.scale(1.75 * s, 1.75 * s); drawDodger(g, { ...B, t, moving: true, walk: t * 13, fx: 0.4, mood: 'scared', hold: hold && c > 0.72 }); g.restore(); }
  if (!A) return;
  const n = Math.floor(t / 1.7), age = c >= 0.72 ? (c - 0.72) * 1.7 : (c + 0.28) * 1.7, fk = F[(c >= 0.72 ? n : n - 1 + F.length) % F.length];
  if (age < 1.15) drawGas(g, { k: fk, x: px + (36 + age * 78) * s, y: y - (34 + Math.sin(age * 2.2) * 34) * s, r: (17 + age * 13) * s, age, on: 0, out: age > 0.9 ? (age - 0.9) * 1.2 : 0, vx: 60, vy: -10, id: 1 }, t);
}
// 대기실에 뜨는 메인 화면 그림 (사용자 요청). p: { puff, dodge } 차림. 아직 안 온 친구 자리는 비워 두고 물음표를 띄워요
export function mainPic(cv, p, foods, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q;
  const tall = (c, k) => (c ? Math.max(112, TALL[c.wear] || 0) * k : 0), s = Math.min(h / (Math.max(tall(p.puff, 1.95), tall(p.dodge, 1.75), 200) + 44), w / 370), y = h - 44 * s;
  const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe8dc'); gr.addColorStop(0.6, '#e6f4d8'); gr.addColorStop(1, '#ffeec2'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.globalAlpha = 0.6; for (let i = 0; i < 5; i++) { const x = ((((i * 0.37 - t * (0.012 + (i % 3) * 0.005)) % 1) + 1) % 1) * (w + 80) - 40; puffy(g, x, h * (0.16 + ((i * 0.618) % 1) * 0.5), 11 + (i * 7) % 12, i % 2 ? '#fff6c4' : '#ffffff', i, 7, i % 2 ? '#fff6c4' : '#ffffff', 0); } g.globalAlpha = 1;
  duet(g, w / 2, y, s, t, p.puff, p.dodge, true, foods?.length ? foods : MIX);
  for (const [r, x] of [['puff', -78], ['dodge', 92]]) if (!p[r]) { const b = Math.sin(t * 3) * 5; g.font = `${96 * s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = 16 * s; g.strokeStyle = C.line; g.strokeText('?', w / 2 + x * s, y - (74 + b) * s); g.fillStyle = '#fff'; g.fillText('?', w / 2 + x * s, y - (74 + b) * s); }
}
// 음식 고르기 버튼 속 접시: 고른 음식은 그림으로, 남은 자리는 빈 접시로
export function plates(cv, foods, n, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, d = Math.min(w / n, h + 3), r = h / 2 - 2;
  for (let i = 0; i < n; i++) {
    const x = w / 2 + (i - (n - 1) / 2) * d, y = h / 2;
    if (foods[i]) pic(g, foods[i], x, y + 0.5, h / 46, t);
    else { g.beginPath(); g.arc(x, y, r - 1, 0, TAU); g.setLineDash([3.2, 3]); fs(g, '#fdf3e2', '#c9a98f', 1.8); g.setLineDash([]); }
  }
}

// 카드 속 작은 그림
export function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); return { g, w: r.width, h: r.height };
}
// 귀나 잎이 높이 솟은 옷은 잘리지 않게 조금 작게 그려요
const TALL = { bunny: 130, leaf: 118 };
export function portrait(cv, role, p) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / (TALL[p.wear] || 112);
  g.translate(w / 2, h - 8 * s); g.scale(s, s); shadow(g, 0, 0, role === 'puff' ? 20 : 16); (role === 'puff' ? drawPuffer : drawDodger)(g, p);
}
export function resultPic(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, k = h / Math.max(122, TALL[s.puff.wear] || 0, TALL[s.dodge.wear] || 0), pw = s.winner === 'puff';
  g.translate(w / 2, h - 9 * k); g.scale(k, k);
  if (!pw) for (let i = 0; i < 4; i++) { const u = (t * 0.45 + i / 4) % 1; g.globalAlpha = 1 - u; heart(g, 46 + [-34, 30, -24, 38][i], -62 - u * 34, 5); fs(g, '#ff8a98', null); } g.globalAlpha = 1;
  for (const [r, x] of [['puff', -46], ['dodge', 46]]) { const c = s[r]; g.save(); g.translate(x, 0); shadow(g, 0, 0, 18); (r === 'puff' ? drawPuffer : drawDodger)(g, { who: c.who, wear: c.wear, props: c.props, t, gas: 0.2, fx: x < 0 ? 0.3 : -0.3, mood: s.winner === r ? 'win' : r === 'dodge' ? 'sick' : 'sad' }); g.restore(); }
  if (pw) for (let i = 0; i < 4; i++) puffy(g, 46 + Math.cos(t * 1.5 + i * 1.57) * 36, -92 + Math.sin(t * 1.5 + i * 1.57) * 10, 7 + (i % 2) * 3, GAS[s.puff.foods[i % 3]].c, t + i, 6, GAS[s.puff.foods[i % 3]].l, 1.5);
}
export { FOOD, pic, RUSH, YARD };
