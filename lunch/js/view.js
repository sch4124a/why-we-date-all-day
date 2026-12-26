// 식탁 앞의 두 사람, 먹으러 가는 길, 첫 화면 그림. 규칙(sim)은 읽기만 해요.
// 골목 좌표: 가로 390, 세로 440. GY가 가게 바닥선, FOOT이 두 사람 발밑.
import { KIND, faceUp, kindOf, ownerOf, other } from './sim.js';
import { drawFood, drawLid, face } from './food.js';
import { couple, person, ell, fs, line, star, heart, rr, C } from './people.js';
import { cloud, shadow, drawPet, PET_KINDS } from '../../js/art.js';
import { cast } from '../../js/coats.js';

const TAU = Math.PI * 2, W = 390, H = 440, GY = 326, FOOT = 408, STEP = 470;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3);
const pick = (a) => a[(Math.random() * a.length) | 0];

// 음식 종류마다 가게 색: [벽, 차양]
export const TINT = {
  cn: ['#ffe2d6', '#d23a3a'], kr: ['#eef5e0', '#7fb257'], jp: ['#e4edf9', '#4f7fc0'], ws: ['#fff3d4', '#eaa52f'], sn: ['#ffe9f2', '#e58ab4'],
};
// 카드 색: [바탕, 테두리]. 중식은 모두 빨강, 중식이 아닌 음식은 모두 파랑 (사용자 결정). 꽝은 검정이에요 (사용자 결정)
const CARD = { man: ['#ffd5ca', '#dd4a3f'], crew: ['#d6e9fc', '#4a93dc'], '': ['#1c1a1d', '#454147'] };
export const cardTint = (id) => CARD[ownerOf(id)];
const SHOP_NAME = { cn: '중식당', kr: '한식당', jp: '일식당', ws: '양식당', sn: '분식집' };
const SAY = {
  man: { turn: ['난 중식!', '짜장면~', '어디더라?'], good: ['찾았다!', '중식 최고!', '야호!'], bad: ['앗, 아니네', '어라?', '여기 아닌데…'], pass: ['으, 시간이!'], boom: ['으악!'], glad: ['내 덕분이지~', '땡큐~'], win: ['중식이다!'], lose: ['내 짜장면…'] },
  crew: { turn: ['중식 말고!', '어디였지?', '음, 여기?'], good: ['찾았다!', '역시 나야!', '좋았어!'], bad: ['또 중식?!', '아이참~', '여기 아닌데…'], pass: ['앗, 시간이!'], boom: ['꺄악!'], glad: ['고마워~', '히히'], win: ['오늘은 내 맘!'], lose: ['또 중식이야?'] },
};

// 카드 한 장 (게임 방법 그림에 써요). q: 0 뒷면, 1 앞면
export function cardPic(g, x, y, w, id, q = 1, t = 0) {
  const up = q > 0.5, h = w * 1.12, [bg, edge] = cardTint(id);
  g.save(); g.translate(x, y); g.scale(Math.max(0.04, Math.abs(q * 2 - 1)), 1); rr(g, -w / 2, -h / 2, w, h, w * 0.2); fs(g, up ? bg : '#ff9fab', C.line, 2.4); rr(g, -w / 2 + 3, -h / 2 + 3, w - 6, h - 6, w * 0.15); g.strokeStyle = up ? edge : '#ffd0d6'; g.lineWidth = 2.2; g.stroke();
  up ? drawFood(g, id, w * 0.36, { t }) : drawLid(g, w * 0.32); g.restore();
}

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0;
    this.sky = Array.from({ length: 8 }, (_, i) => ({ x: (i * 0.37) % 1, y: 0.04 + ((i * 0.618) % 1) * 0.5, s: 0.5 + ((i * 7) % 5) * 0.2, v: 0.006 + ((i * 3) % 4) * 0.004 }));
    this.reset(); this.resize();
  }
  reset() { this.bubs = {}; this.parts = []; this.mood = {}; this.shake = 0; this.cam = 0; }
  // 아래(또는 옆) 식탁을 뺀 자리에 두 사람을 그려요
  resize(panel) {
    const dpr = (this.dpr = Math.min(devicePixelRatio || 1, 2.5));
    this.vw = innerWidth; this.vh = innerHeight;
    const w = Math.round(this.vw * dpr), h = Math.round(this.vh * dpr);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    this.beside = !!panel && panel.left > this.vw * 0.3;
    this.sw = this.beside ? panel.left : this.vw; this.sh = panel ? (this.beside ? this.vh : panel.top + 2) : this.vh; // 장면이 차지하는 크기
    this.wide = this.vh < 480 && this.vw > this.vh; this.sat ??= parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sat')) || 0;
  }
  say(who, text, d = 1.5) { this.bubs = { [who]: { text, t: 0, d } }; } // 말풍선은 한 번에 하나만
  // 두 사람 자리와 크기 (화면 좌표)
  spot() {
    const top = 58, room = this.sh - top, z = clamp(Math.min(room / 78, this.sw / 180), 0.9, 2.6), gap = Math.min(this.sw * 0.29, 78 * z);
    return { z, y: this.beside ? Math.min(this.sh - 18, this.sh * 0.5 + 60 * z) : this.sh + 20 * z, x: { man: this.sw / 2 - gap, crew: this.sw / 2 + gap }, head: 74 * z };
  }
  burst(who, k, n, col) {
    const p = this.spot(), x = p.x[who], y = p.y - p.head * 0.8;
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 60 + Math.random() * 90; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, k, col, t: 0, d: 0.6 + Math.random() * 0.5, s: 5 + Math.random() * 4, r: Math.random() * 6 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }

  event(e) {
    const w = e.who, m = (who, k, d = 1.5) => { this.mood[who] = { k, t: d }; };
    if (e.k === 'pass') { this.say(w, pick(SAY[w].pass), 1.3); m(w, 'bad', 1.2); }
    if (e.k === 'flip') {
      m(w, e.r, e.r === 'boom' ? 9 : 1.5);
      setTimeout(() => this.say(w, pick(SAY[w][e.r]), e.r === 'boom' ? 2 : 1.3), 260);
      if (e.r === 'good') this.burst(w, 'star', 9, '#ffd84d');
      if (e.r === 'bad') m(other(w), 'glad');
      if (e.r === 'boom') { this.shake = 0.6; this.burst(w, 'dust', 12, '#5f5b62'); m(other(w), 'o', 1.6); }
    }
    if (e.k === 'end') { const l = other(e.winner); m(e.winner, 'win', 99); m(l, 'lose', 99); this.say(e.winner, SAY[e.winner].win[0], 1.5); setTimeout(() => { if (this.mood[l]?.k === 'lose') this.say(l, SAY[l].lose[0], 1.6); }, 1500); this.burst(e.winner, 'heart', 10, '#ff8a98'); }
  }
  turn(who) { if (!this.bubs[who]) this.say(who, pick(SAY[who].turn), 1.3); }

  step(dt) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    for (const k in this.mood) if ((this.mood[k].t -= dt) <= 0) delete this.mood[k];
  }

  drawSky() {
    const { g, vw, vh } = this, gr = g.createLinearGradient(0, 0, 0, vh);
    gr.addColorStop(0, '#9fdcf2'); gr.addColorStop(0.6, '#d6f1fa'); gr.addColorStop(1, '#fff1e4');
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    g.globalAlpha = 0.9;
    for (const c of this.sky) { const span = vw + 220, x = ((((c.x - this.t * c.v) % 1) + 1) % 1) * span - 110; cloud(g, x, c.y * vh, c.s * 1.3); }
    g.globalAlpha = 1;
  }

  // ───────── 식탁 앞 ─────────
  pose(s, who) {
    const t = this.t, ph = s.phase, side = who === 'man' ? 1 : -1, my = s.turn === who, md = this.mood[who]?.k;
    const p = { t, wear: s.wear[who], props: s.prop[who], la: 0.35, ra: -0.35, fx: 0.3 * side, fy: 0.2, eye: 'normal', mo: who === 'man' ? 'cat' : 'smile', blink: ((t + (my ? 0 : 1.3)) * 0.85) % 3 < 0.12, puff: 0.15 };
    if (faceUp(s, who)) { p.eye = 'sparkle'; p.fy = 0.9; p.fx = Math.sin(t * 2.3 + side) * 0.7; p.mo = 'o'; }
    if (ph === 'pick') { if (my) { p.fy = 0.9; p.fx = Math.sin(t * 1.7) * 0.7; p.mo = 'o'; p.sweat = s.pt < 2; } else p.fx = 0.7 * side; }
    if (md === 'good' || md === 'win') { p.eye = 'happy'; p.mo = 'open'; p.la = 2; p.ra = -2; p.up = 1; p.fy = 0; p.puff = 0.5; }
    if (md === 'glad') { p.eye = 'happy'; p.mo = who === 'man' ? 'tongue' : 'smile'; }
    if (md === 'bad') { p.eye = 'squeeze'; p.mo = 'eek'; p.fy = 0; }
    if (md === 'boom') { p.eye = 'dizzy'; p.mo = 'eek'; p.la = 2; p.ra = -2; p.up = 1; p.fy = 0; }
    if (md === 'o') { p.eye = 'scared'; p.mo = 'o'; p.fx = 0.8 * side; }
    if (md === 'lose') { p.eye = 'cry'; p.mo = 'sad'; }
    return p;
  }
  game(s, me) {
    if (s.phase === 'go' || s.phase === 'over') return this.walk(s);
    const { g, dpr, t, sw, sh } = this, P = this.spot();
    g.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawSky();
    if (this.shake > 0 && !calm) g.translate(Math.sin(t * 71) * this.shake * 9, 0);
    // 언덕과 나무
    const base = this.beside ? P.y - 26 * P.z : sh;
    for (const [x, r, c] of [[0.12, 0.42, '#c4e6a6'], [0.9, 0.46, '#b6dd98'], [0.5, 0.5, '#d3eeb4']]) { ell(g, x * sw, base + r * sw * 0.3, r * sw, r * sw * 0.5); g.fillStyle = c; g.fill(); }
    if (this.beside) { g.fillStyle = '#c4e6a6'; g.fillRect(0, base + 20, sw, sh); }
    for (const who of ['man', 'crew']) {
      const my = s.turn === who && (s.phase === 'pick' || s.phase === 'open'), p = this.pose(s, who), md = this.mood[who]?.k, hop = calm ? 0 : md === 'good' || md === 'win' ? Math.abs(Math.sin(t * 9)) * 6 : my ? Math.abs(Math.sin(t * 4)) * 2.4 : 0;
      if (this.beside) { g.save(); g.translate(P.x[who], P.y); g.scale(P.z, P.z); shadow(g, 0, 0, 16); g.restore(); }
      g.save(); g.translate(P.x[who], P.y - hop * P.z); g.scale(P.z, P.z); person(g, who, p); g.restore();
    }
    this.drawParts();
    const cy = 58 + (sh - 58) * (this.beside ? 0.16 : s.phase === 'end' ? 0.26 : 0.42);
    if (s.phase === 'end') { g.save(); g.translate(sw / 2, this.beside ? sh * 0.44 : sh - 28); const z = ease((s.pd - s.pt) / 0.3); g.scale(z, z); const [w, z2, c] = { boom: ['꽝!', 38, '#ffd84d'], out: ['세 번 땡!', 34, '#ff5f74'], all: ['다 찾았다!', 34, '#ffb347'] }[s.how]; this.outlined(w, 0, 0, Math.min(z2, sw * 0.08), c); g.restore(); }
    if (faceUp(s, me)) { const n = Math.max(1, Math.ceil(s.pt)), q = s.pt % 1; this.outlined(`${n}`, sw / 2, cy + 6, 46 + (n <= 3 ? q * 14 : 0), n <= 3 ? '#ff5f74' : '#ffb347'); }
    for (const who of ['man', 'crew']) if (this.bubs[who]) this.bubble(P, who, this.bubs[who], cy);
  }
  drawParts() {
    const { g } = this;
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6);
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); fs(g, p.col, C.line, 1.2); } else if (p.k === 'star') { star(g, p.x, p.y, p.s, p.r + p.t * 4); fs(g, p.col, C.line, 1.2); } else { ell(g, p.x, p.y, p.s * (0.8 + p.t / p.d), p.s * (0.8 + p.t / p.d)); fs(g, p.col, null); }
    }
    g.globalAlpha = 1;
  }
  bubble(P, who, b, cy) { // 두 사람 사이에서 말한 쪽으로 꼬리가 나와요
    const { g, sw } = this, z = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12), d = who === 'man' ? -1 : 1; if (z <= 0) return;
    g.font = `17px ${FONT}`; const w = g.measureText(b.text).width + 24, x = clamp(sw / 2 + d * 8, w / 2 + 8, sw - w / 2 - 8);
    const tail = (e) => { g.beginPath(); g.moveTo(d * (w / 2 - 15), 8); g.lineTo(d * (w / 2 - 4), 5); g.lineTo(d * (w / 2 + 7 - e), 21 - e); g.closePath(); };
    g.save(); g.translate(x, cy); g.scale(z, z); g.lineJoin = 'round'; const col = who === 'man' ? '#fff' : '#fff1f3'; tail(0); fs(g, col, C.line, 2.4); rr(g, -w / 2, -16, w, 32, 16); fs(g, col, C.line, 2.4); tail(3); fs(g, col, null);
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') {
    const { g } = this; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = out; g.lineWidth = size * 0.34; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * 0.17; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }

  // ───────── 골목 ─────────
  street(half, at) { // at(n): n번째 자리에 있는 가게들 [[x, 음식, 문 열린 정도], …], 없으면 집
    const { g } = this, x0 = W / 2 - half, x1 = W / 2 + half, cam = this.cam * STEP;
    g.fillStyle = '#c3e3ea';
    for (let i = Math.floor((x0 + cam * 0.4) / 70) - 1; i * 70 - cam * 0.4 < x1; i++) { const h = 92 + ((((i * 53) % 7) + 7) % 7) * 20, x = i * 70 - cam * 0.4; rr(g, x, GY - 70 - h, 64, h + 80, 8); g.fill(); }
    g.fillStyle = '#f3e2cb'; g.fillRect(x0, GY, x1 - x0, H - GY + 400);
    for (let i = Math.floor((x0 + cam) / 52) - 1; i * 52 - cam < x1; i++) { const x = i * 52 - cam; line(g, [x + 10, GY + 3, x - 12, H + 30], 1.6, '#e2cba9'); }
    for (const y of [GY + 26, GY + 58, GY + 94]) line(g, [x0, y, x1, y], 1.6, '#e2cba9');
    line(g, [x0, GY, x1, GY], 3);
    for (let n = Math.floor((x0 - W / 2 + cam) / STEP) - 1; n * STEP - cam < half + STEP; n++) {
      const cx = W / 2 + n * STEP - cam, shops = at(n);
      if (cx < x0 - STEP || cx > x1 + STEP) continue;
      if (shops) for (const [x, id, open] of shops) this.shop(cx + x, id, open); else for (const i of [0, 1]) this.house(cx + (i ? 98 : -98), n * 2 + i);
      this.tree(cx + STEP / 2, n);
    }
  }
  house(x, n) {
    const { g } = this, c = ['#ffe3e6', '#e2f3ec', '#fff0cf', '#e6e8f7'][((n % 4) + 4) % 4], r = ['#f0a3ae', '#86c7b7', '#eebd6b', '#a4a9d9'][((n % 4) + 4) % 4];
    rr(g, x - 84, GY - 170, 168, 172, 12); fs(g, c, C.line, 2.6); rr(g, x - 92, GY - 186, 184, 24, 10); fs(g, r, C.line, 2.6);
    for (const d of [-44, 44]) { rr(g, x + d - 22, GY - 138, 44, 48, 8); fs(g, '#cfeefa', C.line, 2.2); line(g, [x + d, GY - 138, x + d, GY - 90], 2); }
    rr(g, x - 20, GY - 70, 40, 70, 8); fs(g, r, C.line, 2.4); ell(g, x + 11, GY - 34, 2.4, 2.4); fs(g, '#fff', C.line, 1.2);
  }
  tree(x, n) {
    const { g, t } = this, w = calm ? 0 : Math.sin(t * 1.3 + n) * 1.6;
    rr(g, x - 5, GY - 66, 10, 72, 4); fs(g, '#b98563', C.line, 2.4);
    for (const [a, b, r, c] of [[-15, -84, 22, '#9bd07c'], [15, -86, 22, '#9bd07c'], [0, -108, 25, '#aedd8c']]) { ell(g, x + a + w, GY + b, r, r * 0.94); fs(g, c, C.line, 2.4); }
    ell(g, x + w, GY - 90, 22, 17); fs(g, '#a5d784', null); face(g, x + w, GY - 92, 1.3, n % 2 ? 'happy' : '');
    ell(g, x, GY + 7, 17, 5.4); fs(g, '#d8b98f', C.line, 2);
  }
  shop(x, id, near = 0) { // 손님을 기다리는 가게. near: 문이 열린 정도
    const { g, t } = this, kind = kindOf(id), [wall, col] = TINT[kind], seed = id.length * 7 + id.charCodeAt(0);
    g.lineJoin = 'round';
    rr(g, x - 88, GY - 150, 176, 152, 8); fs(g, wall, C.line, 2.8);
    // 문
    rr(g, x - 27, GY - 88, 54, 88, 7); fs(g, '#fff1c9', C.line, 2.4);
    g.save(); rr(g, x - 26, GY - 87, 52, 87, 6); g.clip();
    g.globalAlpha = 0.35 + near * 0.5; const gl = g.createRadialGradient(x, GY - 44, 4, x, GY - 44, 52); gl.addColorStop(0, '#ffcf5c'); gl.addColorStop(1, 'rgba(255,207,92,0)'); g.fillStyle = gl; g.fillRect(x - 30, GY - 90, 60, 90); g.globalAlpha = 1;
    for (const d of [-1, 1]) { const dx = d * near * 20; rr(g, x + (d < 0 ? -26 : 0) + dx, GY - 87, 26, 88, 2); fs(g, '#cfe9f2', C.line, 2); line(g, [x + d * 13 - 5 + dx, GY - 50, x + d * 13 + 5 + dx, GY - 66], 2, '#fff'); ell(g, x + d * 5 + dx, GY - 40, 1.8, 1.8); fs(g, C.line, null); }
    g.restore();
    // 창문 속 손님과 화분
    const px = x + 57; rr(g, px - 22, GY - 82, 44, 46, 8); fs(g, '#ffe9b8', C.line, 2.4);
    g.save(); rr(g, px - 21, GY - 81, 42, 44, 7); g.clip(); g.translate(px, GY - 46 + Math.max(0, Math.sin(t * 3 + seed)) * -2.4); drawPet(g, PET_KINDS[seed % PET_KINDS.length], 13.5, { eye: near > 0.3 ? 'wow' : 'dot', t: t + seed }); g.restore();
    rr(g, px - 25, GY - 39, 50, 7, 3); fs(g, col, C.line, 2);
    const fx = x - 58; rr(g, fx - 13, GY - 17, 26, 17, 4); fs(g, '#e8a06a', C.line, 2.2); for (const d of [-8, 0, 8]) { line(g, [fx + d, GY - 17, fx + d, GY - 28 - (d ? 0 : 6)], 2.4, '#6fae5a'); ell(g, fx + d, GY - 31 - (d ? 0 : 6), 5, 5); fs(g, d ? '#ff9db0' : '#ffe27a', C.line, 1.8); }
    // 차양, 간판, 지붕 위 음식
    const aw = 184, n = 8, top = GY - 152;
    for (let j = 0; j < n; j++) { const a = x - aw / 2 + (j * aw) / n, w = aw / n; g.beginPath(); g.moveTo(a, top); g.lineTo(a + w, top); g.lineTo(a + w, top + 17); g.arc(a + w / 2, top + 17, w / 2, 0, Math.PI); g.closePath(); fs(g, j % 2 ? '#fffaf0' : col, C.line, 2); }
    rr(g, x - 76, GY - 194, 152, 40, 13); fs(g, '#fffaf0', C.line, 3); rr(g, x - 71.5, GY - 189.5, 143, 31, 9); g.strokeStyle = col; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = C.line; g.font = `24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SHOP_NAME[kind], x, GY - 172.6);
    const b = calm ? 0 : Math.sin(t * 2.6 + seed) * 2; g.save(); g.translate(x, GY - 222 + b); ell(g, 0, 2, 40, 33); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); drawFood(g, id, 31, { t: t + seed, mood: near > 0.35 ? 'happy' : '' }); g.restore();
  }

  // ───────── 이긴 사람이 고른 음식을 먹으러 가요 ─────────
  walk(s) {
    const { g, dpr, vw, vh, t } = this, q = s.phase === 'go' ? 1 - s.pt / s.pd : 1, go = ease(q / 0.62), into = clamp((q - 0.68) / 0.2, 0, 1), k = Math.min(vw / W, vh / 600, 1.7), base = Math.min(vh - 40, vh * 0.5 + 200 * k);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawSky(); this.cam = go - 1;
    g.save(); g.translate(vw / 2 - (W / 2) * k, base - FOOT * k); g.scale(k, k);
    this.street(vw / k / 2, (n) => (n ? null : [[0, s.food, clamp((q - 0.55) / 0.12, 0, 1) * (1 - clamp((q - 0.9) / 0.08, 0, 1))]]));
    if (into < 1) {
      const m = q < 0.62, win = s.winner, z = 1.3 * (1 - into * 0.5), p = (who) => ({ t, wear: s.wear[who], props: s.prop[who], moving: q < 0.88, walk: t * 11, la: 0.35, ra: -0.35, eye: who === win ? 'happy' : 'normal', mo: who === win ? 'open' : who === 'man' ? 'cat' : 'smile', drool: who === 'man' && win === 'man', puff: who === win ? 0.4 : 0.1, fx: m ? 0.7 : 0 });
      const lead = 26, man = { ...p('man'), x: win === 'man' ? lead : -lead }, crew = { ...p('crew'), x: win === 'man' ? -lead : lead };
      g.save(); g.globalAlpha = 1 - into * into; g.translate(W / 2 - (1 - go) * 40, FOOT - into * 78); g.scale(z, z); couple(g, { link: true, man, crew }); g.restore();
    }
    g.restore();
    const z = Math.min(1, ease(q / 0.12)), u = Math.min(vw / 390, 1.4, vh / 420), y = Math.max(44, base - 420 * k); g.save(); g.translate(vw / 2, this.wide ? 34 : y); g.scale(z, z); this.outlined(`${KIND[s.kind].name} 먹으러 가요!`, 0, 0, 36 * u, '#ff5f74'); g.restore();
  }

  // ───────── 게임 첫 화면 ─────────
  title(logo, hair, floor) { // 두 사람은 늘 양복에 롱코트와 승무원 복장, 색만 게임마다 달라요 (사용자 요청). floor: 버튼이 시작하는 높이. 발이 버튼에 가리지 않게 그 위에 세워요
    const { g, dpr, vh, t } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawSky();
    const vw = this.wide ? this.vw * 0.55 : this.vw, k = Math.min(vw / W, vh / (this.wide ? 400 : 740), 1.6), u = Math.min(vw / 390, vh / 740, 1.5), top = this.wide ? 40 * u : Math.max(46 * u, vh * 0.075), base0 = this.wide ? vh - 24 : Math.min(vh * 0.6, vh - 262), base = floor && !this.wide ? Math.min(base0, Math.max(floor - 15 * k, top + 145 * u + 132 * k)) : base0;
    const gear = cast('lunch', hair), A = KIND.cn.foods, B = ['bibimbap', 'sushi', 'pizza', 'kimbap', 'burger', 'udon', 'kimchi', 'tteok']; this.cam = t * 0.09;
    g.save(); g.translate(vw / 2 - (W / 2) * k, base - FOOT * k); g.scale(k, k);
    this.street((this.wide ? this.vw * 1.5 : this.vw) / k / 2, (n) => [[-98, A[((n % 6) + 6) % 6]], [98, B[((n % 8) + 8) % 8]]]); g.restore();
    const fr = g.createLinearGradient(0, base, 0, vh); fr.addColorStop(0, 'rgba(255,241,228,0)'); fr.addColorStop(1, 'rgba(255,241,228,.9)'); g.fillStyle = fr; g.fillRect(0, base, this.vw, vh - base);
    g.save(); g.translate(vw / 2, base + 6 * k); g.scale(1.5 * k, 1.5 * k);
    couple(g, { link: true, man: { x: -25, t, ...gear.man, moving: true, walk: t * 9, la: 1.5 + Math.sin(t * 5) * 0.2, ra: 0, fx: Math.sin(t * 1.4) * 0.6 - 0.3, eye: 'sparkle', mo: 'open', drool: true }, crew: { x: 25, t, ...gear.crew, moving: true, walk: t * 9 + 1, la: 0, ra: -1.5 - Math.sin(t * 5) * 0.2, fx: 0.4, eye: 'normal', mo: 'eek', puff: 0.4, blink: t % 3 < 0.12 } });
    // 남친은 오늘도 중식, 여친은 중식만 아니면 돼요
    const n = Math.floor(t / 1.1);
    for (const [d, list] of [[-1, A], [1, B]]) { const q = (t / 1.1) % 1, z = 1 + Math.max(0, 1 - q * 5) * 0.2; for (const [a, b, r] of [[40, -98, 3], [46, -106, 4.6]]) { ell(g, d * a, b, r, r); fs(g, '#fff', C.line, 2); } g.save(); g.translate(d * 62, -132); ell(g, 0, 0, 29, 24); fs(g, '#fff', C.line, 2.2); g.scale(z, z); drawFood(g, list[n % list.length], 17, { t, mood: 'happy' }); g.restore(); }
    g.restore();
    if (!logo) return;
    const top2 = top + 145 * u, sk = g.createLinearGradient(0, 0, 0, top2 + 30 * u); sk.addColorStop(0, 'rgba(165,223,243,.96)'); sk.addColorStop(0.72, 'rgba(180,229,246,.86)'); sk.addColorStop(1, 'rgba(190,233,247,0)'); if (!this.wide) { g.fillStyle = sk; g.fillRect(0, 0, this.vw, top2 + 30 * u); } // 글자 뒤가 어지럽지 않게
    this.outlined('변덕쟁이 남자친구의', vw / 2, top, 30 * u, '#fff', '#fff'); this.outlined('변덕쟁이 남자친구의', vw / 2, top, 30 * u, '#ffe27a', 'rgba(0,0,0,0)');
    const rows = [['점심 메뉴를', 47, 54], ['맞춰라', 54, 112]], col = ['#ff7d8c', '#ffb347', '#59c3b5'];
    g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const all = rows.flatMap(([txt, sz, dy]) => { g.font = `${sz * u}px ${FONT}`; const ws = [...txt].map((ch) => g.measureText(ch).width + 3 * u), sum = ws.reduce((a, b) => a + b, 0); let x = vw / 2 - sum / 2; return [...txt].map((ch, i) => { const o = { ch, sz: sz * u, x: x + ws[i] / 2, y: top + dy * u + Math.sin(t * 2.4 + i * 0.7) * 3 * u, r: [-0.05, 0.04, -0.03, 0.05][i % 4] }; x += ws[i]; return o; }); }).filter((o) => o.ch !== ' ');
    const each = (fn) => all.forEach((o, i) => { g.save(); g.translate(o.x, o.y); g.rotate(o.r); g.font = `${o.sz}px ${FONT}`; fn(o, i); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((o) => { g.strokeStyle = st; g.lineWidth = o.sz * lw; g.strokeText(o.ch, 0, 0); }); each((o, i) => { g.fillStyle = col[i % 3]; g.fillText(o.ch, 0, 0); });
  }
}

// 카드 속 작은 그림
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(dpr, dpr); return { g, w: r.width, h: r.height };
}
export function portrait(cv, who, t, o = {}) {
  const f = fit(cv); if (!f) return; const { g } = f, s = f.h / 124;
  g.translate(f.w / 2, f.h - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  const man = who === 'man', on = o.on;
  person(g, who, { t, ...o.fit, moving: on, walk: t * 10, la: on && man ? 1.7 + Math.sin(t * 8) * 0.15 : 0.35, ra: on && !man ? -1.7 - Math.sin(t * 8) * 0.15 : -0.35, up: on, fx: Math.sin(t * 1.2) * 0.35, eye: on ? (man ? 'sparkle' : 'happy') : 'normal', mo: on && man ? 'open' : man ? 'cat' : 'smile', drool: on && man, blink: t % 3 < 0.12, puff: 0.3 });
}
export function ending(cv, s, t) { // 가게 안에 나란히 앉아서 냠냠
  const f = fit(cv); if (!f) return; const { g, w, h } = f, k = h / 150, [wall, col] = TINT[s.kind], hw = w / k / 2, win = s.winner;
  rr(g, 2, 2, w - 4, h - 4, 20); g.save(); g.clip(); g.translate(w / 2, h); g.scale(k, k); g.fillStyle = wall; g.fillRect(-hw, -150, hw * 2, 150);
  for (let i = 0; i < 13; i++) { const x = -hw + (i / 12) * hw * 2, y = -150 + 34 * (i / 12) * (1 - i / 12); g.beginPath(); g.moveTo(x - 13, y); g.lineTo(x + 13, y); g.lineTo(x, y + 21); g.closePath(); fs(g, i % 2 ? col : '#fff', C.line, 1.6); }
  for (const [who, x] of [['man', -78], ['crew', 78]]) {
    const on = who === win; g.save(); g.translate(x, 6 - (on && !calm ? Math.abs(Math.sin(t * 6)) * 5 : 0)); g.scale(1.42, 1.42);
    person(g, who, { t, wear: s.wear[who], props: s.prop[who], la: on ? 2 : 0.5, ra: on ? -2 : -0.5, up: on, fx: who === 'man' ? 0.4 : -0.4, fy: on ? 0 : 0.4, eye: on ? 'happy' : t % 4 < 2 ? 'cry' : 'normal', mo: 'chew', chew: 1, puff: 0.3 }); g.restore();
  }
  rr(g, -hw - 8, -34, hw * 2 + 16, 60, 10); fs(g, '#e8b57c', C.line, 3); line(g, [-hw, -14, hw, -14], 2, '#d79f63');
  g.save(); g.translate(0, -44 + Math.sin(t * 3) * 1.5); drawFood(g, s.food, 31, { t, mood: 'happy' }); g.restore();
  for (let i = 0; i < 5; i++) { const q = (t * 0.45 + i / 5) % 1; g.globalAlpha = 1 - q; heart(g, Math.sin(i * 2.1) * hw * 0.8, -60 - q * 60, 6); fs(g, '#ff8a98', null); } g.globalAlpha = 1;
  g.restore(); rr(g, 2, 2, w - 4, h - 4, 20); g.strokeStyle = C.line; g.lineWidth = 3; g.stroke();
}
export function still(cv, fn, r = 26) { // 버튼 속 그림 (한 번만)
  const dpr = Math.min(devicePixelRatio || 1, 2.5), w = Math.round((cv.clientWidth || 44) * dpr); cv.width = cv.height = w; const g = cv.getContext('2d'); g.scale(w / (2 * r), w / (2 * r)); g.translate(r, r); fn(g);
}
export { drawFood, drawLid, C };
