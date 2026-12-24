import { W, H, FLOOR, SEATS, SEAT_W, SEAT_H, BITE_TIME, COUNT_TIME, SKILL } from './sim.js';
import {
  C, rr, cloud, shadow, heart, drawMan, drawCrew, dizzyStars, drawMochi, drawCoffee, drawPet, drawSeat, drawSeatFront, drawBiteScene, PET_KINDS,
} from './art.js';

const TAU = Math.PI * 2;
const CHAR = 0.86;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LINES = {
  man: ['볼 한 입만~', '거기 서요~!', '말랑말랑…', '찹쌀떡 볼!', '앙 할 거야~'],
  crew: ['손님, 앉아 주세요!', '안 돼요~!', '좌석벨트 매세요!', '기내에서 뛰지 마세요!', '꺄아~!'],
  taunt: ['메롱~', '못 잡겠죠?', '여기예요~'],
  bitten: ['내 볼…!', '힝…', '볼 늘어나요!'],
  yum: ['말랑해!', '꿀맛!', '냠냠'],
  mochi: ['어? 떡이네?', '이건 찹쌀떡…'],
  bonk: ['쿵!', '아야야…'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.t = 0; this.parts = []; this.bubs = {}; this.shake = 0; this.tilt = 0; this.talk = 2;
    this.sky = Array.from({ length: 9 }, (_, i) => ({ x: (i * 0.37) % 1, y: (i * 0.618) % 1, s: 0.6 + ((i * 7) % 5) * 0.22, v: 0.012 + ((i * 3) % 4) * 0.006 }));
    this.pets = SEATS.map((_, i) => ({ k: PET_KINDS[(i * 5 + 1) % PET_KINDS.length], sleepy: i % 4 === 2, hop: 0, wow: 0 }));
    this.pads = { top: 0, bottom: 0 };
    this.resize();
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    this.dpr = dpr;
    const cs = getComputedStyle(document.documentElement);
    const top = 62 + (parseFloat(cs.getPropertyValue('--sat')) || 0), bot = 96 + (parseFloat(cs.getPropertyValue('--sab')) || 0);
    this.k = Math.min((this.vw - 6) / W, (this.vh - top - bot) / H, 1.7);
    this.wide = this.vh < 480 && this.vw > this.vh; // 가로로 눕힌 휴대폰
    if (this.wide) this.k = Math.min((this.vw - 300) / W, (this.vh - 12) / H);
    this.ox = (this.vw - W * this.k) / 2;
    this.oy = this.wide ? (this.vh - H * this.k) / 2 : top + Math.max(0, (this.vh - top - bot - H * this.k) * 0.4);
    this.bakeCabin();
  }

  bakeCabin() {
    const s = this.k * this.dpr;
    const c = (this.cabin = document.createElement('canvas'));
    c.width = Math.ceil(W * s); c.height = Math.ceil(H * s);
    const g = c.getContext('2d');
    g.scale(s, s);
    // 비행기 몸통
    rr(g, 3, 3, W - 6, H - 6, 44); g.fillStyle = '#fff8ec'; g.fill();
    g.save(); rr(g, 3, 3, W - 6, H - 6, 44); g.clip();
    // 벽
    g.fillStyle = '#ffeccf'; g.fillRect(0, 0, W, FLOOR.y0);
    g.fillStyle = '#ffdcae'; g.fillRect(0, 0, W, 22);
    g.fillStyle = '#f6c98e'; g.fillRect(0, 21, W, 3);
    // 짐칸 손잡이
    for (let x = 44; x < W; x += 78) { rr(g, x, 9, 30, 5, 2.5); g.fillStyle = '#f3c183'; g.fill(); }
    // 바닥 카펫
    g.fillStyle = '#dff2eb'; g.fillRect(0, FLOOR.y0, W, H);
    for (let y = 0; y < 13; y++) for (let x = 0; x < 11; x++) {
      const px = 20 + x * 37 + (y % 2) * 18, py = FLOOR.y0 + 18 + y * 33;
      g.fillStyle = '#cde8de';
      if ((x + y) % 3) { g.beginPath(); g.arc(px, py, 2.4, 0, TAU); g.fill(); } else { heart(g, px, py, 4.2); g.fill(); }
    }
    g.fillStyle = 'rgba(90,52,54,.10)'; g.fillRect(0, FLOOR.y0, W, 7);
    g.fillStyle = C.line; g.fillRect(0, FLOOR.y0 - 1.5, W, 2.5);
    // 옆 벽 띠
    for (const x of [3, W - 15]) { g.fillStyle = '#ffeccf'; g.fillRect(x, FLOOR.y0 + 1, 12, H); }
    g.fillStyle = C.line; g.fillRect(14, FLOOR.y0, 2, H); g.fillRect(W - 16, FLOOR.y0, 2, H);
    g.restore();
    rr(g, 3, 3, W - 6, H - 6, 44); g.strokeStyle = C.line; g.lineWidth = 4; g.stroke();
  }

  drawSky(night = 0) {
    const { g, vw, vh } = this;
    const gr = g.createLinearGradient(0, 0, 0, vh);
    gr.addColorStop(0, '#9fdcf2'); gr.addColorStop(0.55, '#cdeffa'); gr.addColorStop(1, '#ffe9ec');
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    g.globalAlpha = 0.85;
    for (const c of this.sky) {
      const span = vw + 220, x = ((((c.x - this.t * c.v) % 1) + 1) % 1) * span - 110;
      cloud(g, x, c.y * vh, c.s * 1.4);
    }
    g.globalAlpha = 1;
  }
  windows() {
    const { g } = this;
    for (const x of [58, 104, 150, 250, 296, 342]) {
      g.save();
      rr(g, x - 14, 31, 28, 38, 12);
      g.fillStyle = '#8fd6f0'; g.fill();
      g.clip();
      const p = ((((x * 1.7 - this.t * 26) % 120) + 120) % 120) - 40;
      cloud(g, x - 14 + p, 58, 0.5);
      g.restore();
      rr(g, x - 14, 31, 28, 38, 12); g.strokeStyle = C.line; g.lineWidth = 2.4; g.stroke();
      rr(g, x - 11, 34, 22, 32, 10); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke();
    }
  }
  beltSign(on) {
    const { g } = this;
    rr(g, 176, 30, 48, 30, 8); g.fillStyle = on ? '#ffd84d' : '#8a6a6a'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2.4; g.stroke();
    g.strokeStyle = on ? C.line : '#c9b3b0'; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(183, 47); g.lineTo(193, 47); g.moveTo(207, 47); g.lineTo(217, 47); g.stroke();
    rr(g, 193, 41, 14, 12, 3); g.stroke();
  }

  burst(x, y, k, n = 8, col = '#ff8a98') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 70;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, k, col, t: 0, d: 0.5 + Math.random() * 0.4, s: 3 + Math.random() * 3 });
    }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  say(who, text, d = 1.5) { this.bubs[who] = { text, t: 0, d }; }

  // 규칙에서 나온 사건을 화면 효과로
  event(e, s) {
    const { man, crew } = s;
    if (e.k === 'dash') { const c = s[e.who]; this.burst(c.x, c.y, 'dust', 6, '#fff'); if (e.who === 'man') this.say('man', '앙~!', 0.7); }
    if (e.k === 'bonk') { this.burst(man.x, man.y - 50, 'star', 6, '#ffd84d'); this.say('man', pick(LINES.bonk), 1); this.shake = 0.25; }
    if (e.k === 'bite') { this.bubs = {}; this.shake = 0.3; this.pets.forEach((p) => { p.wow = 3; p.hop = Math.random() * 0.4 + 0.3; }); }
    if (e.k === 'item') { this.burst(e.x, e.y - 8, 'heart', 7, e.i === 'mochi' ? '#ffb3c0' : '#59b5a8'); if (e.who === 'man' && e.i === 'mochi') this.say('man', '냠! 떡이다', 1); }
    if (e.k === 'mochi') { this.burst(e.x, e.y - 40, 'heart', 12, '#ffd9df'); this.say('man', pick(LINES.mochi), 1.5); this.say('crew', '휴~', 1.2); }
    if (e.k === 'turb') this.say('crew', '좌석벨트 매세요!', 1.6);
    if (e.k === 'afterbite') { this.say('crew', pick(LINES.bitten), 1.5); this.say('man', pick(LINES.yum), 1.3); }
  }

  step(dt, s) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s) return;
    const on = s.phase === 'play' && s.turb.on > 0;
    const target = on ? s.turb.dx * 0.035 + Math.sin(this.t * 17) * 0.008 : 0;
    this.tilt += (target * (calm ? 0.3 : 1) - this.tilt) * Math.min(1, dt * 5);
    for (const p of this.pets) { p.hop = Math.max(0, p.hop - dt); p.wow = Math.max(0, p.wow - dt); }
    if (s.phase !== 'play') return;
    const { man, crew } = s, d = Math.hypot(man.x - crew.x, man.y - crew.y);
    this.talk -= dt;
    if (this.talk <= 0) {
      this.talk = 3.5 + Math.random() * 3;
      if (d < 130) { const w = Math.random() < 0.5 ? 'man' : 'crew'; this.say(w, pick(LINES[w])); }
      else if (d > 230 && Math.random() < 0.5) this.say('crew', pick(LINES.taunt), 1.3);
    }
    if (man.boost > 0 && Math.random() < dt * 14) this.parts.push({ x: man.x, y: man.y - 4, vx: 0, vy: -10, k: 'dust', col: '#fff', t: 0, d: 0.4, s: 4 });
    if (crew.boost > 0 && Math.random() < dt * 14) this.parts.push({ x: crew.x, y: crew.y - 4, vx: 0, vy: -10, k: 'dust', col: '#fff', t: 0, d: 0.4, s: 4 });
    SEATS.forEach((q, i) => { if (Math.hypot(q.x + SEAT_W / 2 - crew.x, q.y + 14 - crew.y) < 50 && this.pets[i].hop <= 0 && Math.random() < dt * 2) { this.pets[i].hop = 0.35; this.pets[i].wow = 0.9; } });
  }

  // o: {me:'man'|'crew'|null, taunt:bool}
  game(s, o) {
    const { g, dpr, k } = this, t = this.t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawSky();
    const sh = this.shake > 0 && !calm ? this.shake * 14 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy + Math.cos(t * 63) * sh);
    g.scale(k, k);
    if (this.tilt) { g.translate(W / 2, H / 2); g.rotate(this.tilt); g.translate(-W / 2, -H / 2); }
    g.drawImage(this.cabin, 0, 0, W, H);
    this.windows();
    this.beltSign(s.turb.warn > 0 ? Math.sin(t * 16) > -0.3 : s.turb.on > 0);

    // 바닥 아이템
    for (const it of s.items) {
      if (it.t < 2.5 && Math.sin(it.t * 18) < -0.2) continue;
      shadow(g, it.x, it.y + 6, 11);
      g.save(); g.translate(it.x, it.y - 6 + Math.sin(t * 4 + it.id) * 2.5);
      it.k === 'mochi' ? drawMochi(g, 1, t) : drawCoffee(g, 0.92, t);
      g.restore();
    }

    const { man, crew } = s, d = Math.hypot(man.x - crew.x, man.y - crew.y);
    const list = SEATS.map((q, i) => ({ y: q.y + SEAT_H, f: () => this.seat(q, i) }));
    list.push({ y: man.y, f: () => this.man(s, man, d, o) }, { y: crew.y, f: () => this.crew(s, crew, d, o) });
    list.sort((a, b) => a.y - b.y).forEach((e) => e.f());

    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6);
      g.fillStyle = p.col;
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
      else if (p.k === 'star') { g.beginPath(); g.arc(p.x, p.y, p.s * 0.8, 0, TAU); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.s * (0.6 + p.t / p.d), 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
    if (o.me && (s.phase === 'count' || s.time > 54)) this.marker(s[o.me]);
    const near = this.bubs.man && this.bubs.crew && Math.abs(man.x - crew.x) < 130 && Math.abs(man.y - crew.y) < 34;
    const up = near ? (man.y < crew.y ? 'man' : 'crew') : ''; // 말풍선이 겹치면 한 명은 위로
    for (const who of ['man', 'crew']) if (this.bubs[who]) this.bubble(s[who], this.bubs[who], who === up ? 28 : 0);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s.phase === 'play' && s.turb.warn > 0) this.banner('난기류예요! 꽉 잡아요~', '#ffd84d');
    if (s.phase === 'count') this.count(s.pt, o.me);
    if (s.phase === 'play' && s.time > 59.2) this.big(o.me === 'crew' ? '도망가!' : '시작!', (60 - s.time) / 0.8);
    if (s.phase === 'bite') {
      const q = 1 - s.pt / BITE_TIME;
      g.fillStyle = `rgba(90,52,54,${0.28 * Math.min(1, q * 8) * Math.min(1, (1 - q) * 8)})`; g.fillRect(0, 0, this.vw, this.vh);
      const cy = this.oy + H * k * 0.5, ch = Math.min(420, Math.max(250, this.vw * 0.77));
      g.save(); g.translate(0, cy - ch / 2);
      const w = Math.min(this.vw, 900);
      g.translate((this.vw - w) / 2, 0);
      drawBiteScene(g, w, ch, q, t, 3 - s.lives, s.lives <= 0);
      g.restore();
    }
  }
  seat(q, i) {
    const { g } = this, p = this.pets[i];
    drawSeat(g, q.x, q.y, SEAT_W, SEAT_H);
    g.save();
    g.translate(q.x + SEAT_W / 2, q.y + 3 - Math.sin((p.hop / 0.35) * Math.PI) * 5 * (p.hop > 0 ? 1 : 0));
    drawPet(g, p.k, 13.5, { eye: p.wow > 0 ? 'wow' : p.sleepy ? 'sleep' : 'dot', t: this.t + i });
    g.restore();
    drawSeatFront(g, q.x, q.y, SEAT_W, SEAT_H);
    if (p.sleepy && p.wow <= 0) {
      const z = (this.t * 0.5 + i * 0.3) % 1;
      g.globalAlpha = 1 - z; g.fillStyle = C.jade; g.font = `${8 + z * 5}px ${FONT}`; g.textAlign = 'center';
      g.fillText('z', q.x + SEAT_W - 6 + z * 6, q.y - 12 - z * 14); g.globalAlpha = 1;
    }
  }
  man(s, c, d, o) {
    const { g, t } = this;
    shadow(g, c.x, c.y, 16);
    g.save(); g.translate(c.x, c.y); g.scale(CHAR, CHAR);
    const v = Math.hypot(c.vx, c.vy);
    const mood = s.phase === 'over' ? (s.winner === 'man' ? 'win' : 'sad') : c.stun > 0.75 && s.crew.inv > 1.4 ? 'chew' : d < 130 && s.crew.inv <= 0.4 ? 'hunt' : '';
    drawMan(g, { t, moving: v > 16, walk: c.walk, fx: c.fx, fy: c.fy, dash: c.dash > 0, stun: (c.stun > 0 && mood !== 'chew') || c.bonk > 0, mood, blink: (t * 0.9) % 3 < 0.12 });
    if ((c.stun > 0 && mood !== 'chew') || c.bonk > 0) { g.translate(0, -92); dizzyStars(g, t, 24); }
    g.restore();
  }
  crew(s, c, d, o) {
    const { g, t } = this;
    shadow(g, c.x, c.y, 15);
    g.save(); g.translate(c.x, c.y); g.scale(CHAR, CHAR);
    const v = Math.hypot(c.vx, c.vy);
    const mood = s.phase === 'over' ? (s.winner === 'crew' ? 'win' : 'cover') : c.inv > 1.2 && !c.shield && s.phase === 'play' ? 'cover' : d < 120 ? 'scared' : o.taunt || this.bubs.crew?.text === '메롱~' ? 'taunt' : v < 16 ? 'happy' : '';
    if (c.inv > 0 && s.phase === 'play') g.globalAlpha = 0.62 + 0.38 * Math.sin(t * 22);
    drawCrew(g, { t, moving: v > 16, walk: c.walk, fx: c.fx, fy: c.fy, dash: c.dash > 0, mood, bitten: 3 - s.lives, puff: 0.15 + (3 - s.lives) * 0.3, blink: ((t + 1.2) * 0.8) % 3 < 0.12 });
    g.globalAlpha = 1;
    if (mood === 'scared') { // 땀방울
      g.fillStyle = '#8fd3f5';
      for (const i of [0, 1]) { const q = (t * 1.6 + i * 0.5) % 1, sx = i ? 1 : -1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(sx * (26 + q * 12), -80 - Math.sin(q * 3) * 10, 2.4, 3.8, sx * 0.5, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    if (c.shield) {
      g.beginPath(); g.ellipse(0, -44, 39, 53, 0, 0, TAU);
      g.fillStyle = 'rgba(255,190,205,.22)'; g.fill(); g.strokeStyle = 'rgba(255,140,165,.8)'; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.lineDashOffset = -t * 20; g.stroke(); g.setLineDash([]);
      g.save(); g.translate(28, -84 + Math.sin(t * 5) * 2); drawMochi(g, 0.85, t); g.restore();
    }
    g.restore();
  }
  marker(c) {
    const { g, t } = this, y = c.y - 100 * CHAR - 8 + Math.sin(t * 6) * 3;
    g.font = `15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    rr(g, c.x - 15, y - 11, 30, 20, 10); g.fillStyle = '#ff5f74'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(c.x - 5, y + 9); g.lineTo(c.x + 5, y + 9); g.lineTo(c.x, y + 15); g.fill();
    g.fillStyle = '#fff'; g.fillText('나', c.x, y);
  }
  bubble(c, b, lift = 0) {
    const { g } = this, pop = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12);
    if (pop <= 0) return;
    g.font = `14px ${FONT}`;
    const w = g.measureText(b.text).width + 18, x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, c.x)), y = Math.max(16, c.y - 106 * CHAR - 6 - lift);
    g.save(); g.translate(x, y); g.scale(pop, pop);
    g.beginPath(); g.moveTo(c.x - x - 5, 9); g.lineTo(c.x - x + 5, 9); g.lineTo(c.x - x, 17); g.closePath();
    g.fillStyle = '#fff'; g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
    rr(g, -w / 2, -12, w, 23, 11.5); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(c.x - x - 4, 9); g.lineTo(c.x - x + 4, 9); g.lineTo(c.x - x, 14.5); g.closePath(); g.fill();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 0.5);
    g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') {
    const { g } = this;
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = out; g.lineWidth = size * 0.34; g.strokeText(txt, x, y);
    g.strokeStyle = C.line; g.lineWidth = size * 0.17; g.strokeText(txt, x, y);
    g.fillStyle = fill; g.fillText(txt, x, y);
  }
  banner(txt, col) {
    const { g } = this, y = this.oy + 118 * this.k;
    g.font = `20px ${FONT}`; const w = g.measureText(txt).width + 36;
    rr(g, this.vw / 2 - w / 2, y - 19, w, 38, 19); g.fillStyle = col; g.fill(); g.strokeStyle = C.line; g.lineWidth = 3; g.stroke();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, this.vw / 2, y + 1);
  }
  count(pt, me) {
    const { g } = this, n = Math.max(1, Math.ceil(Math.min(pt, COUNT_TIME) - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001));
    const cx = this.vw / 2, cy = this.oy + H * this.k * 0.5;
    g.save(); g.translate(cx, cy); const s = 1.35 - 0.35 * Math.min(1, q * 5); g.scale(s, s);
    this.outlined(String(n), 0, 0, 92); g.restore();
    if (!me) return;
    const L = me === 'man' ? ['60초 안에', '볼을 3번 깨물어요!'] : ['60초 동안', '볼을 지켜요!'];
    g.font = `27px ${FONT}`;
    const w = g.measureText(L[1]).width + 44;
    rr(g, cx - w / 2, cy - 142, w, 76, 24); g.fillStyle = '#fff8ec'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = C.line; g.font = `18px ${FONT}`; g.fillText(L[0], cx, cy - 122);
    g.fillStyle = '#d8455d'; g.font = `27px ${FONT}`; g.fillText(L[1], cx, cy - 93);
    const h = matchMedia('(pointer: coarse)').matches ? '화면을 끌면 움직여요' : '방향키로 움직이고 스페이스로 기술';
    g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30;
    rr(g, cx - hw / 2, cy + 66, hw, 34, 17); g.fillStyle = 'rgba(90,52,54,.82)'; g.fill();
    g.fillStyle = '#fff'; g.fillText(h, cx, cy + 84);
  }
  big(txt, q) {
    const { g } = this;
    g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.vw / 2, this.oy + H * this.k * 0.5);
    const s = 0.6 + Math.min(1, q * 6) * 0.5; g.scale(s, s); this.outlined(txt, 0, 0, 72); g.restore();
  }

  // 첫 화면: 구름 위의 추격전
  title(showLogo) {
    const { g, dpr, vh, t } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawSky();
    const vw = this.wide ? this.vw * 0.55 : this.vw;
    const s = Math.min(vw / 390, vh / (this.wide ? 400 : 760), 1.5);
    const y = vh * (this.wide ? 0.84 : 0.545);
    cloud(g, vw * 0.5, y + 26 * s, 5.4 * s, '#ffffff');
    cloud(g, vw * 0.5 - 130 * s, y + 34 * s, 3 * s, '#fff');
    cloud(g, vw * 0.5 + 120 * s, y + 30 * s, 3.2 * s, '#fff');
    const sway = Math.sin(t * 1.1) * 12 * s;
    const lunge = Math.max(0, Math.sin(t * 1.7) - 0.75) * 4;
    const mx = vw / 2 + 82 * s + sway - lunge * 26 * s, cx = vw / 2 - 74 * s + sway * 0.6 - lunge * 10 * s, fy = y + 10 * s;
    shadow(g, cx, fy, 34 * s); shadow(g, mx, fy, 36 * s);
    g.save(); g.translate(cx, fy); g.scale(2.05 * s, 2.05 * s);
    drawCrew(g, { t, moving: true, walk: t * 13, fx: -0.75, mood: 'scared', puff: 0.5 }); g.restore();
    g.save(); g.translate(mx, fy); g.scale(2.05 * s, 2.05 * s);
    drawMan(g, { t, moving: true, walk: t * 12, fx: -0.85, mood: 'hunt', dash: lunge > 0.4 }); g.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.9; heart(g, mx + (30 + i * 16) * s, fy - 150 * s - q * 60 * s, 8 * s); g.fillStyle = '#ff8a98'; g.fill(); }
    g.globalAlpha = 1;
    if (!showLogo) return;
    const top = Math.max(vh * 0.165, 92 * s);
    const L = [...'볼깨물기'], sz = 74 * s, gap = 80 * s;
    // 겉 테두리를 먼저 모두 그려야 글자끼리 안 잘려요
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const pos = L.map((_, i) => [vw / 2 + (i - 1.5) * gap, top + Math.sin(t * 2.4 + i * 0.7) * 5 * s, [-0.08, 0.05, -0.04, 0.08][i]]);
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) L.forEach((ch, i) => { const [x, yy, r] = pos[i]; g.save(); g.translate(x, yy); g.rotate(r); g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); g.restore(); });
    L.forEach((ch, i) => { const [x, yy, r] = pos[i]; g.save(); g.translate(x, yy); g.rotate(r); g.fillStyle = ['#ff7d8c', '#ffb347', '#59c3b5', '#ff7d8c'][i]; g.fillText(ch, 0, 0); g.restore(); });
    g.save(); g.translate(vw / 2 + 168 * s, top - 42 * s); g.rotate(0.2); drawMochi(g, 1.7 * s, t); g.restore();
    this.outlined('앙! 찹쌀떡 볼을 지켜라', vw / 2, top + 66 * s, 22 * s, '#fff', 'rgba(0,0,0,0)');
  }
}

// 카드 속 작은 그림
export function portrait(cv, who, mood, t, o = {}) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (!r.width) return;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  g.scale(dpr, dpr);
  const s = r.height / 112;
  if (who === 'both') { // 결과 화면
    const manWin = mood === 'man';
    g.translate(r.width / 2, r.height - 9 * s);
    for (const [x, f] of [[-40, 0], [40, 1]]) {
      g.save(); g.translate(x * s, 0); g.scale(s, s); shadow(g, 0, 0, 17);
      if (f) drawCrew(g, { t, mood: manWin ? 'cover' : 'win', bitten: o.bitten, puff: 0.2 + o.bitten * 0.3, fx: -0.25 });
      else drawMan(g, { t, mood: manWin ? 'win' : 'sad', fx: 0.25 });
      g.restore();
    }
    for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4) % 1; g.globalAlpha = 1 - q; heart(g, (manWin ? -40 : 40) * s + Math.sin(i * 2.1) * 34 * s, (-78 - q * 30) * s, 5 * s); g.fillStyle = '#ff8a98'; g.fill(); }
    g.globalAlpha = 1;
    return;
  }
  g.translate(r.width / 2, r.height - 9 * s); g.scale(s, s);
  shadow(g, 0, 0, 17);
  (who === 'man' ? drawMan : drawCrew)(g, { t, mood, moving: o.moving, walk: t * 10, fx: Math.sin(t * 1.2) * 0.35, puff: 0.3, blink: t % 3 < 0.12 });
}
export { SKILL };
