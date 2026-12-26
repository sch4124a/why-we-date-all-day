// 화면 그리기: 침대에서 자는 뽀글이, 깨우는 여자친구, 말풍선, 정답판, 끝나는 장면, 첫 화면
import { W, H, BX, SPOTS, FULL, FAST, QUILT, covered, span } from './sim.js';
import { C, ell, fs, line, rr, heart, star, cloud, shadow, drawMan, drawCrew, manHead, crewHead, varsity } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { onHead, handOf, shod } from '../../js/props.js';
import { cast } from '../../js/coats.js';
import { bake, bed, windowSky, wallClock, quilt, quiltBall, pig, pengu, flake, QUILT_COL, BEDX } from './room.js';

const TAU = Math.PI * 2, FONT = 'Jua, "Apple SD Gothic Neo", sans-serif', HEAD = { x: BX, y: 176, R: 48 }, GX = 344, GK = 1.72;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], out3 = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3);

const SAY = {
  man: ['이불이 날 안 놔줘~', '쿨쿨… 꿀꿀…', '꿈에서 치킨 먹는 중…', '눈은 떴어… 마음으로'],
  girl: ['일어나 이 뙈지야!', '해가 벌써 중천이야!', '밥 다 식는다~', '간질간질~', '뙈지야~ 꿀꿀아~'],
  tickle: ['푸흡!', '아하하!', '거긴 안 돼~', '간지러!', '으히히!'],
  hair: ['내 뽀글머리~', '머리는 반칙이야~', '헝클어져~!', '으히히!'],
  side: ['옆구리는 반칙!', '옆구리 간지러!', '으헤헤!'],
  thigh: ['다리 간지러!', '무릎은 안 돼~', '푸하하!'],
  block: ['막았다!', '어림없지~', '쏙!'],
};

// 늘어나는 팔: 어깨에서 손까지
function limb(g, x0, y0, x1, y1, w, sleeve, hand, o = {}) {
  const mx = (x0 + x1) / 2 + (o.bx || 0), my = (y0 + y1) / 2 + (o.by ?? 12), go = () => { g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(mx, my, x1, y1); };
  g.lineCap = 'round'; go(); g.strokeStyle = C.line; g.lineWidth = w + 5.4; g.stroke(); go(); g.strokeStyle = o.short ? C.skin : sleeve; g.lineWidth = w; g.stroke();
  if (o.short) { const q = 0.32, ax = x0 + (mx - x0) * q, ay = y0 + (my - y0) * q; g.beginPath(); g.moveTo(x0, y0); g.lineTo(ax, ay); g.strokeStyle = sleeve; g.stroke(); if (typeof o.short === 'string') { const u = Math.hypot(ax - x0, ay - y0) || 1, c = ((ay - y0) / u) * w * 0.42, d = ((ax - x0) / u) * w * 0.42, X = ax + ((ax - x0) / u) * w * 0.4, Y = ay + ((ay - y0) / u) * w * 0.4; g.beginPath(); g.moveTo(X - c, Y + d); g.lineTo(X + c, Y - d); g.strokeStyle = o.short; g.lineWidth = w * 0.28; g.stroke(); } } // 소매 끝단
  if (o.nohand) return;
  const a = Math.atan2(y1 - my, x1 - mx), r = w * 0.68;
  g.save(); g.translate(x1, y1); g.rotate(a);
  if (o.wig !== undefined) for (const [d, l] of [[-0.62, 0.9], [0, 1.2], [0.62, 0.95]]) { const wv = d + Math.sin(o.wig + d * 3) * 0.3; line(g, [0, 0, Math.cos(wv) * r * (1 + l), Math.sin(wv) * r * (1 + l)], r * 0.86 + 4); line(g, [0, 0, Math.cos(wv) * r * (1 + l), Math.sin(wv) * r * (1 + l)], r * 0.86, hand); }
  ell(g, 0, 0, r, r); fs(g, hand, C.line, 2.3); if (o.wig !== undefined) { ell(g, r * 0.25, 0, r * 0.72, r * 0.72); fs(g, hand, null); }
  g.restore();
}

export class View {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.bot = 14; this.reset(); this.resize(); }
  reset() { Object.assign(this, { parts: [], pops: [], bubs: {}, shake: 0, wob: 0, talk: 3, zt: 0, gy: 0, banner: null, blockT: 0 }); }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0, top = 64 + px('--sat');
    this.wide = this.vh < 480 && this.vw > this.vh;
    this.k = this.wide ? Math.min((this.vw * 0.5) / W, (this.vh - 10) / H) : Math.min((this.vw - 6) / W, (this.vh - top - this.bot - 4) / H, 1.7);
    this.ox = this.wide ? (this.vw * 0.56 - W * this.k) / 2 : (this.vw - W * this.k) / 2;
    this.oy = this.wide ? (this.vh - H * this.k) / 2 : top + Math.max(0, (this.vh - top - this.bot - H * this.k) * 0.4);
    this.baked = null;
  }
  at(x, y) { return [(x - this.ox) / this.k, (y - this.oy) / this.k]; } // 화면 위치를 방 안의 위치로
  floor() {
    if (this.baked) return this.baked;
    const s = this.k * this.dpr, c = (this.baked = document.createElement('canvas')); c.width = Math.max(1, Math.ceil(W * s)); c.height = Math.max(1, Math.ceil(H * s));
    const g = c.getContext('2d'), box = () => rr(g, 3, 3, W - 6, H - 6, 36); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    g.save(); box(); g.clip(); bake(g); g.restore(); box(); fs(g, null, C.line, 4); return c;
  }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n, col) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 70; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, k, col, t: 0, d: 0.45 + Math.random() * 0.4, s: 3.4 + Math.random() * 4 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  pop(x, y, text, col, size = 18) { this.pops.push({ x: clamp(x, 46, W - 46), y, text, col, size, t: 0, r: (Math.random() - 0.5) * 0.24 }); if (this.pops.length > 8) this.pops.shift(); }
  say(r, text, d = 1.5) { this.bubs[r] = { text, t: 0, d }; }
  event(e, s) {
    if (e.k === 'go') this.say('man', `${span(s.say)}만~`, 2.4);
    if (e.k === 'block' && this.t - this.blockT > 0.5) { this.blockT = this.t; this.wob = 0.5; this.pop(BX + 96, s.man.y - 20, pick(SAY.block), '#59c3b5', 24); }
    if (e.k === 'last') this.banner = { text: '10초 남았어요!', t: 0, d: 1.6 };
    if (e.k === 'over') { this.bubs = {}; this.overT = this.t; if (e.w === 'girl') this.shake = 0.4; }
  }
  step(dt, s) {
    this.t += dt;
    for (const k of ['shake', 'wob']) this[k] = Math.max(0, this[k] - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'dust' || p.k === 'z' ? -20 : 190) * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < 0.9);
    if (this.banner && (this.banner.t += dt) > this.banner.d) this.banner = null;
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s) return;
    const G = s.girl, hot = s.phase === 'play' && s.man.giggle > 0;
    this.gy += (clamp(G.y + 74, 276, 436) - this.gy) * (this.gy ? 1 - Math.exp(-dt * 9) : 1);
    if (s.phase !== 'play') return;
    if (hot && Math.random() < dt * 11) this.parts.push({ x: G.x + (Math.random() - 0.5) * 50, y: G.y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 60, vy: -50, k: 'star', col: pick(['#ffe27a', '#ff9fb2', '#9fe0d3']), t: 0, d: 0.5, s: 4 });
    if (!hot && (this.zt -= dt) <= 0) { this.zt = 0.75; this.parts.push({ x: BX + 42, y: 140, vx: 16 + Math.random() * 10, vy: -20, k: 'z', col: '#8d9ae0', t: 0, d: 1.7, s: 12 + Math.random() * 7 }); }
    if ((this.talk -= dt) <= 0) {
      this.talk = 2.2 + Math.random() * 1.6;
      if (hot) this.say('man', pick(SAY[G.spot] || SAY.tickle), 1.1); else if (Math.random() < 0.6) this.say('man', Math.random() < 0.7 ? `${span(s.time * FAST)}만~` : pick(SAY.man), 1.8); else this.say('girl', pick(SAY.girl), 1.7); // 남은 시간을 잠꼬대로 알려 줘요
    }
  }

  // ───────────── 게임 화면 ─────────────
  game(s, o) {
    const { g, dpr, k, t } = this, over = s.phase === 'over', me = o.role;
    this.backdrop();
    const sh = this.shake > 0 && !calm ? this.shake * 16 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy + Math.cos(t * 63) * sh); g.scale(k, k);
    g.drawImage(this.floor(), 0, 0, W, H);
    windowSky(g, 1 - s.time / s.round, t);
    wallClock(g, 226, 38, 25, 7 * 60 + ((s.round - s.time) * FAST) / 60, t); // 뽀글이가 말한 만큼 바늘이 가요
    this.spots(s, me);
    this.sleeper(s, t);
    this.girl(s, t);
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6); g.fillStyle = p.col;
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s + 1); fs(g, p.col, C.line, 1.2); } else if (p.k === 'star') { star(g, p.x, p.y, p.s + 1, p.t * 5); fs(g, p.col, C.line, 1.1); } else if (p.k === 'z') { g.save(); g.translate(p.x, p.y); g.rotate(-0.2 + Math.sin(p.t * 4) * 0.2); this.outlined('Z', 0, 0, p.s * (0.7 + p.t * 0.4), p.col); g.restore(); } else { ell(g, p.x, p.y, p.s * (0.6 + p.t / p.d), p.s * (0.6 + p.t / p.d)); g.fill(); }
    }
    g.globalAlpha = 1;
    for (const p of this.pops) { const q = Math.min(1, p.t / 0.1), a = Math.min(1, (0.9 - p.t) * 5); g.save(); g.globalAlpha = a; g.translate(p.x, Math.max(18, p.y) - p.t * 16); g.rotate(p.r); g.scale(q * (1.2 - 0.2 * q), q); this.outlined(p.text, 0, 0, p.size, p.col); g.restore(); }
    if (!over) { if (this.bubs.man) this.bubble(104, 106, this.bubs.man, 40); if (this.bubs.girl) this.bubble(GX - 14, Math.max(140, (this.gy || 360) - 98 * GK), this.bubs.girl, 0); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.banner && s.phase === 'play') this.strip(this.banner);
    if (s.phase === 'count') this.count(s, me);
    if (s.phase === 'play' && s.time > s.round - 0.8) this.big(me === 'man' ? '막아!' : '간질간질!', (s.round - s.time) / 0.8);
    if (over) this.over(s);
  }

  // 자는 뽀글이와 이불
  sleeper(s, t) {
    const { g } = this, M = s.man, G = s.girl, len = QUILT.len, hot = M.giggle > 0 && s.phase === 'play', over = s.phase === 'over', woke = over && s.winner === 'girl';
    const suit = manSuit(M.wear), animal = suit && !suit.short && !suit.boots, sleeve = suit?.sleeve || C.cream, hand = handOf(M.props, suit?.hand || C.skin), short = suit?.short, leg = suit?.leg || '#4b5a7a', hem = M.y - len / 2;
    const jig = hot && !calm ? Math.sin(t * 34) * 2.6 : 0;
    g.save(); g.translate(jig, 0);
    // 다리와 발바닥
    const feet = hot && (G.spot === 'feet' || G.spot === 'thigh');
    for (const d of [-1, 1]) {
      const x = BX + d * 25, y = 390, w = feet ? Math.sin(t * 30 + d) * 5 : Math.sin(t * 1.4 + d) * 0.8;
      line(g, [BX + d * 17, 272, x + w * 0.4, 372], 27); line(g, [BX + d * 17, 272, x + w * 0.4, 372], 21.4, leg);
      const f = { shoes: '#ffd84d', cleats: '#ff6b5e', flats: '#b9784a' }[shod(M.props)] || (animal ? suit.shoe : C.skin); g.save(); g.translate(x + w, y); g.rotate(d * 0.16 + w * 0.03);
      if (!animal && f === C.skin) for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.42; ell(g, Math.cos(a) * 14.5, -3 + Math.sin(a) * 19, i === 2 - d * 2 ? 5.4 : 4, i === 2 - d * 2 ? 5.4 : 4); fs(g, f, C.line, 2.2); }
      ell(g, 0, 0, 16.5, 20); fs(g, f, C.line, 2.6); ell(g, 0, 7, 8.6, 6.4); fs(g, 'rgba(255,140,150,.5)', null); if (animal) for (const q of [-1, 0, 1]) { ell(g, q * 7.4, -7 + Math.abs(q) * 2, 3, 3.6); fs(g, 'rgba(255,140,150,.5)', null); }
      g.restore();
    }
    // 몸
    g.save(); g.translate(BX, 306); g.scale(2.3, 2.6); suit ? suit.body(g, t, 0) : varsity(g); g.restore();
    const open = hem > 206; // 어깨가 보이는지
    const sx = 28, sy = 226;
    if (open && !woke) for (const d of [-1, 1]) limb(g, BX + d * sx, sy, BX + d * 52, hem + 3, 17, sleeve, hand, { short, by: 0, bx: d * 12, nohand: true });
    // 얼굴
    const low = s.wake > FULL * 0.7 && !over;
    const face = woke ? { eye: 'normal', mo: 'o' } : over ? { eye: 'happy', mo: 'cat' } : hot ? { eye: 'squeeze', mo: 'open' } : low && t % 1.7 < 0.5 ? { eye: 'normal', mo: 'eek' } : { eye: 'closed', mo: 'o' };
    g.save(); g.translate(HEAD.x, HEAD.y + Math.sin(t * 1.7) * 1.2); g.rotate(hot ? Math.sin(t * 17) * 0.07 : Math.sin(t * 0.9) * 0.035);
    manHead(g, HEAD.R, { ...face, wear: M.wear, t: hot ? t : t * 0.3 }); if (M.props.length) onHead(g, HEAD.R, M.props, 'man', 0);
    if (face.eye === 'closed') { const r = 4 + (Math.sin(t * 1.7) + 1) * 5.4; ell(g, 9 + r * 0.8, 17 + r * 0.55, r, r); fs(g, 'rgba(190,230,250,.8)', '#7fb6d6', 1.8); ell(g, 9 + r * 0.45, 17 + r * 0.2, r * 0.24, r * 0.18, -0.6); fs(g, '#fff', null); } // 콧물 방울
    g.restore();
    g.restore();
    // 이불
    const wob = this.wob > 0 ? this.wob * 1.4 : hot ? 0.5 : 0;
    if (woke) quiltBall(g, 60, 424, t, 1.05);
    else quilt(g, M.y, len, t, wob, hand);
    if (hot && G.spot) for (const d of [-1, 1]) { const p = SPOTS[G.spot], up = G.spot === 'hair'; g.save(); g.translate(BX + d * (up ? 84 : p.k > 1 ? 92 : 72), p.y + (up ? 20 : -8)); g.rotate(d * 0.2 + Math.sin(t * 20) * 0.1); this.outlined(d < 0 ? '간질' : '간질', 0, 0, 13 + G.heat * 7, G.heat > 0.8 ? '#ff5f74' : '#ffb347'); g.restore(); }
  }
  // 이불 밖으로 나온 곳을 알려 줘요. 간지러움이 잘 통하는 가운데일수록 진해요
  spots(s, me) {
    if (s.phase === 'over') return; const { g, t } = this, hot = s.man.giggle > 0 ? s.girl.spot : '';
    for (const k in SPOTS) {
      if (k === 'side' || covered(s, k)) continue; // 옆구리는 배와 한 덩어리로 보여 줘요
      const p = SPOTS[k], on = hot === k || (k === 'belly' && hot === 'side'), best = p.k > 1;
      g.globalAlpha = on ? 0.85 : (best ? 0.62 : 0.4) + Math.sin(t * 5) * 0.12;
      for (const d of p.d ? [-1, 1] : [0]) { ell(g, BX + d * (p.d || 0), p.y, p.d ? p.rx + 8 : k === 'hair' ? p.rx + 18 : 96, p.ry + 6); fs(g, me === 'girl' ? (best ? '#ffc93c' : '#ffeaa0') : best ? '#ffa0b0' : '#ffd0d7', null); }
      g.globalAlpha = 1;
    }
  }

  // 침대 옆의 여자친구
  girl(s, t) {
    const { g } = this, c = s.girl, over = s.phase === 'over', fy = this.gy || 360, tick = s.man.giggle > 0 && c.on, suit = crewSuit(c.wear), sleeve = suit?.sleeve || C.red, hand = handOf(c.props, suit?.hand || C.skin), short = suit?.short;
    const lean = c.on ? -0.1 : 0, x = GX;
    const bob = tick ? Math.abs(Math.sin(t * 13)) * 3 : 0;
    shadow(g, x, fy, 28);
    g.save(); g.translate(x, fy - bob); g.rotate(lean); g.scale(GK, GK);
    const p = { t, wear: c.wear, props: c.props, fx: -0.55, fy: 0.3, blink: (t * 0.9 + 1.3) % 3 < 0.12, puff: 0.4 };
    p.mood = over ? (s.winner === 'girl' ? 'win' : 'happy') : tick ? 'taunt' : '';
    const free = !over && (c.on || c.x < 296); if (free) { p.la = 1.25; p.ra = tick ? -0.9 : -0.4; }
    drawCrew(g, p); g.restore();
    if (!free) return;
    // 어깨에서 손끝까지 쭈욱
    const a = lean, lx = (-11.5 - Math.sin(1.25) * 11) * GK, ly = (-29 + Math.cos(1.25) * 11) * GK, x0 = x + lx * Math.cos(a) - ly * Math.sin(a), y0 = fy - bob + lx * Math.sin(a) + ly * Math.cos(a), far = Math.hypot(c.x - x0, c.y - y0) > 16;
    if (far) limb(g, x0, y0, c.x, c.y, 13.5, sleeve, hand, { short, by: 14, wig: t * (tick ? 26 : 5) });
  }

  bubble(x0, y, b, lean) {
    const { g } = this, q = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (q <= 0) return; const big = 17;
    g.font = `${big}px ${FONT}`; const w = g.measureText(b.text).width + 24, h = big + 13, x = clamp(x0, w / 2 + 9, W - w / 2 - 9), tx = clamp(x0 + lean - x, -w / 2 + 14, w / 2 - 14);
    g.save(); g.translate(x, y); g.scale(q, q); const tail = () => { g.beginPath(); g.moveTo(tx - 6, h / 2 - 3); g.lineTo(tx + 6, h / 2 - 3); g.lineTo(tx + lean * 0.1, h / 2 + 8); g.closePath(); };
    tail(); fs(g, '#fff', C.line, 2.4); rr(g, -w / 2, -h / 2, w, h, h / 2); fs(g, '#fff', C.line, 2.4); g.save(); tail(); g.translate(0, -2.4); fs(g, '#fff', null); g.restore();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', outer = '#fff') {
    const { g } = this; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = outer; g.lineWidth = size * 0.36; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * (size < 32 ? 0.14 : 0.19); g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  strip(b) {
    const { g } = this, q = Math.min(1, b.t / 0.15) * Math.min(1, (b.d - b.t) / 0.2), y = this.oy + 330 * this.k; if (q <= 0) return;
    g.save(); g.translate(this.ox + (W * this.k) / 2, y); g.scale(q, q); g.font = `20px ${FONT}`; const w = g.measureText(b.text).width + 36; rr(g, -w / 2, -20, w, 40, 20); fs(g, '#ffe27a', C.line, 3); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  count(s, role) {
    const { g } = this, pt = Math.min(s.pt, 3), n = Math.max(1, Math.ceil(pt - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001)), cx = this.ox + (W * this.k) / 2, cy = this.oy + H * this.k * 0.6;
    const T = [`"${span(s.say)}만~"`, role === 'man' ? `${s.round}초 동안 막아요!` : `${s.round}초 안에 깨워요!`], h = role === 'man' ? '이불을 위아래로 끌어요' : '이불 밖을 문질문질!';
    g.font = `26px ${FONT}`; const w = Math.max(g.measureText(T[0]).width, g.measureText(T[1]).width) + 44, k = Math.min(1, (W * this.k - 24) / w);
    g.save(); g.translate(cx, cy - 104 * k); g.scale(k, k); rr(g, -w / 2, -44, w, 84, 24); fs(g, '#fff8ec', C.line, 3.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.line; g.font = `22px ${FONT}`; g.fillText(T[0], 0, -21); g.fillStyle = '#d8455d'; g.font = `26px ${FONT}`; g.fillText(T[1], 0, 13); g.restore();
    g.save(); g.translate(cx, cy + 72 * k); g.scale(k, k); g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30; rr(g, -hw / 2, -17, hw, 34, 17); fs(g, 'rgba(90,52,54,.86)', null); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h, 0, 1); g.restore();
    g.save(); g.translate(cx, cy); const z = (1.35 - 0.35 * Math.min(1, q * 5)) * k; g.scale(z, z); this.outlined(String(n), 0, 0, 84); g.restore();
  }
  big(txt, q) { const { g } = this; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.ox + (W * this.k) / 2, this.oy + H * this.k * 0.54); const s = (0.6 + Math.min(1, q * 6) * 0.5) * Math.min(1, this.k * 1.1); g.scale(s, s); this.outlined(txt, 0, 0, 62); g.restore(); }
  over(s) {
    const { g, vw, vh, t } = this, el = t - (this.overT ?? t), q = Math.min(vw / 390, vh / 480, 1.7), inn = out3((el - 0.35) / 0.25), girl = s.winner === 'girl', bh = 250 * q * inn; if (inn <= 0) return;
    g.fillStyle = `rgba(90,52,54,${0.34 * inn})`; g.fillRect(0, 0, vw, vh);
    g.save(); g.translate(vw / 2, Math.min(vh * 0.46, this.oy + H * this.k * 0.5));
    g.save(); g.rotate(-0.05); g.beginPath(); g.rect(-vw, -bh / 2, vw * 2, bh); g.clip(); g.fillStyle = girl ? '#fff0b8' : '#d5dcf7'; g.fillRect(-vw, -bh, vw * 2, bh * 2);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.15; g.fillStyle = i % 2 ? 'rgba(255,255,255,.6)' : 'rgba(255,255,255,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * vw * 1.4, Math.sin(a) * vw * 1.4); g.lineTo(Math.cos(a + 0.13) * vw * 1.4, Math.sin(a + 0.13) * vw * 1.4); g.fill(); } g.restore();
    g.save(); g.rotate(-0.05); g.fillStyle = C.line; g.fillRect(-vw, -bh / 2 - 4 * q, vw * 2, 6 * q); g.fillRect(-vw, bh / 2 - 2 * q, vw * 2, 6 * q); g.restore();
    const side = (1 - inn) * vw * 0.6, up = girl ? Math.abs(Math.sin(t * 7)) * 8 * q : 0, z = out3((el - 0.75) / 0.2), T = girl ? '벌떡!' : '쿨쿨…';
    g.save(); g.translate(-78 * q - side, 34 * q - up); g.rotate(girl ? 0 : 0.16); manHead(g, 50 * q, { wear: s.man.wear, t, eye: girl ? 'scared' : 'closed', mo: girl ? 'eek' : 'cat', fx: 0.3 }); g.restore();
    g.save(); g.translate(84 * q + side, 38 * q); g.rotate(girl ? 0 : -0.16); crewHead(g, 48 * q, { wear: s.girl.wear, props: s.girl.props, t, eye: girl ? 'happy' : 'closed', mo: girl ? 'tongue' : 'smile', puff: 0.5, fx: -0.3 }); g.restore();
    if (!girl) for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); this.outlined('Z', (8 + i * 14) * q, (10 - u * 90) * q, (18 + i * 5) * q, '#8d9ae0'); g.globalAlpha = 1; }
    if (z > 0) { g.save(); g.translate(0, -78 * q); g.scale(z * (1.3 - 0.3 * z), z); this.outlined(T, 0, 0, 46 * q, girl ? '#ff7d8c' : '#8d9ae0'); g.restore(); }
    g.restore();
  }
  backdrop() {
    const { g, dpr, vw, vh, t } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
    const gr = g.createLinearGradient(0, 0, 0, vh); ['#cfd3f7', '#f3def0', '#ffe9cf'].forEach((q, i) => gr.addColorStop(i / 2, q)); g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 11; i++) { const y = ((((i * 0.618 + t * (0.01 + (i % 3) * 0.004)) % 1) + 1) % 1) * (vh + 80) - 40, x = ((i * 0.37 + 0.05) % 1) * vw; g.globalAlpha = 0.75; if (i % 3) { star(g, x + Math.sin(t + i) * 8, vh - y, 5 + (i % 4) * 2.4, t * 0.3 + i); fs(g, '#fff', null); } else cloud(g, x, vh - y, 0.5 + (i % 2) * 0.24, 'rgba(255,255,255,.8)'); } g.globalAlpha = 1;
  }

  // ───────────── 첫 화면 ─────────────
  title(logo, floor, hair) { // 두 사람은 늘 양복에 롱코트와 승무원 복장, 색만 게임마다 달라요 (사용자 요청). 뽀글이는 옷도 안 벗고 잠들었어요
    const { g, vh, t } = this, look = cast('wake', hair), coat = manSuit(look.man.wear), uni = crewSuit(look.crew.wear); this.backdrop();
    const vw = this.wide ? this.vw * 0.56 : this.vw, s = Math.min(vw / 390, vh / (this.wide ? 380 : 700), 1.5), top = Math.max(vh * 0.1, 56 * s), cx = vw / 2;
    const y = top + (this.wide ? 110 : 128) * s, k = this.wide ? 0.62 * s : clamp(((floor || vh * 0.62) - y) / 268, 0.7 * s, Math.min(1.16 * s, vw / 372)), press = Math.max(0, Math.sin(t * 5)) * 0.5;
    g.save(); g.translate(cx - (BX + 34) * k, y - 82 * k); g.scale(k, k);
    bed(g, 900); const hot = t % 6 > 3.4, hx = BX + 40 + Math.sin(t * (hot ? 19 : 2)) * (hot ? 12 : 3), hy = 196 + Math.cos(t * (hot ? 14 : 2)) * 5;
    g.save(); g.translate(BX, 306); g.scale(2.3, 2.6); coat.body(g, t, 0); g.restore(); for (const d of [-1, 1]) limb(g, BX + d * 28, 226, BX + d * 52, 268, 17, coat.sleeve, coat.hand, { by: 0, bx: d * 12, nohand: true }); // 이불 위로 보이는 양복과 코트
    g.save(); g.translate(HEAD.x, HEAD.y + Math.sin(t * 1.7) * 1.4); g.rotate(hot ? Math.sin(t * 17) * 0.06 : 0); manHead(g, HEAD.R, { eye: hot ? 'squeeze' : 'closed', mo: hot ? 'open' : 'o', t: hot ? t : t * 0.3 }); if (!hot) { const r = 5 + (Math.sin(t * 1.7) + 1) * 6; ell(g, 9 + r * 0.8, 17 + r * 0.55, r, r); fs(g, 'rgba(190,230,250,.8)', '#7fb6d6', 1.8); ell(g, 9 + r * 0.45, 17 + r * 0.2, r * 0.24, r * 0.18, -0.6); fs(g, '#fff', null); } g.restore();
    quilt(g, 268 + 420, 860, t, hot ? 0.5 : 0, C.skin);
    g.save(); g.translate(BEDX[0] + 26, 262); pig(g, 19, { lw: 2.6 }); g.restore();
    g.save(); g.translate(GX - 8, 356); g.rotate(-0.08); g.scale(1.72, 1.72); shadow(g, 0, 0, 16); drawCrew(g, { t, ...look.crew, fx: -0.6, mood: hot ? 'taunt' : '', puff: 0.5 + press * 0.3, la: 1.25, ra: -0.6 }); g.restore();
    limb(g, GX - 48, 296, hx, hy, 13.5, uni.sleeve, uni.hand, { by: 18, wig: t * (hot ? 26 : 4) });
    const b = Math.min(1, Math.sin(t * 1.2) * 4 + 2.4); if (b > 0.05) { g.save(); g.translate(0, 0); this.bubble(BX - 34, 104, { text: ['7분 14초만~', '6분 15초만~', '8분 8초만~'][Math.floor(t / 5.236) % 3], t: 0.12 * clamp(b, 0, 1), d: 9 }, 26); g.restore(); }
    if (!hot) for (let i = 0; i < 3; i++) { const u = (t * 0.35 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); this.outlined('Z', BX + 60 + u * 34, 128 - u * 46, 13 + u * 13, '#8d9ae0'); } g.globalAlpha = 1;
    g.restore();
    if (!logo) return;
    const sz = 58 * s, put = []; [['일어나', ['#ffb347', '#ffb347', '#ffb347'], 0], ['이 뙈지야!', ['#ff7d8c', '', '#ff7d8c', '#ff7d8c', '#ff7d8c', '#ffb347'], 0]].forEach(([w, col], r) => { const L = [...w], ws = L.map((c) => (c === ' ' ? 22 : c === '!' ? 32 : 57) * s), all = ws.reduce((a, b) => a + b, 0); let x = cx - all / 2; L.forEach((ch, i) => { if (ch !== ' ') put.push([ch, x + ws[i] / 2, top + (r * 68 - 14) * s + Math.sin(t * 2.4 + i * 0.7 + r) * 4 * s, [-0.08, 0.05, -0.04, 0.07, -0.05, 0.1][i], col[i]]); x += ws[i]; }); });
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const each = (fn) => put.forEach(([ch, x, yy, a, col]) => { g.save(); g.translate(x, yy); g.rotate(a); fn(ch, col); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((ch) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); });
    each((ch, col) => { g.fillStyle = col; g.fillText(ch, 0, 0); });
  }
}

// ───────────── 카드 속 작은 그림 ─────────────
export function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); g.lineCap = g.lineJoin = 'round'; return { g, w: r.width, h: r.height };
}
export function nap(g, wear, props, t, live) { // 베개를 베고 이불 덮은 얼굴. 원점은 얼굴 가운데
  g.save(); rr(g, -46, -30, 92, 58, 20); fs(g, '#d3e6fb', C.line, 2.4); g.save(); g.rotate(Math.sin(t * 0.9) * 0.04); manHead(g, 27, { eye: 'closed', mo: 'o', wear, t: 0 }); if (props?.length) onHead(g, 27, props, 'man', 0); if (live) { const r = 2.6 + (Math.sin(t * 1.7) + 1) * 3.2; ell(g, 6 + r * 0.8, 10 + r * 0.5, r, r); fs(g, 'rgba(190,230,250,.8)', '#7fb6d6', 1.3); } g.restore();
  g.beginPath(); g.moveTo(-50, 27); g.quadraticCurveTo(0, 19, 50, 27); g.lineTo(54, 60); g.lineTo(-54, 60); g.closePath(); fs(g, QUILT_COL.base, C.line, 2.4); g.save(); g.clip(); for (const x of [-34, 34]) { g.save(); g.translate(x, 42); pengu(g, 0.4, { head: true, sleep: x < 0, hat: x < 0 ? '#ffc94d' : undefined }); g.restore(); } flake(g, 0, 37, 4); g.fillStyle = QUILT_COL.hem; g.fillRect(-60, 15, 120, 11.5); line(g, [-60, 27.5, 0, 25.5, 60, 27.5], 1.6); g.restore();
  for (const s of [-1, 1]) { ell(g, s * 25, 26, 6.4, 5.6); fs(g, handOf(props, manSuit(wear)?.hand || C.skin), C.line, 1.9); } g.restore();
}
export function portrait(cv, role, kit, t, live) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / 118; if (!live) t *= 0.3;
  if (role === 'man') { g.beginPath(); g.rect(0, 0, w, h - 4 * s); g.clip(); g.translate(w / 2, h - (cv.closest('.nx') ? 63 : 55) * s); g.scale(s * 1.02, s * 1.02); nap(g, kit.wear, kit.props, t, live); const u = (t * 0.4) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = '#8d9ae0'; g.font = `${14 + u * 8}px ${FONT}`; g.fillText('Z', 30 + u * 12, -34 - u * 16); g.globalAlpha = 1; return; }
  g.translate(w / 2, h - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17); drawCrew(g, { t, wear: kit.wear, props: kit.props, fx: -0.4, blink: t % 3 < 0.12, puff: 0.4, mood: t % 4 > 2.6 && live ? 'taunt' : '', la: 1.3 + Math.sin(t * 9) * 0.2, ra: -0.6 });
}
export function resultPic(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, k = h / 132, girl = s.winner === 'girl'; g.translate(w / 2, h - 10 * k); g.scale(k, k);
  if (girl) {
    for (let i = 0; i < 6; i++) { const u = (t * 0.45 + i / 6) % 1; g.globalAlpha = Math.sin(u * Math.PI); star(g, [-96, 92, -76, 104, -110, 74][i], -20 - i * 14, 5.4, t); fs(g, '#ffe27a', C.line, 1.3); } g.globalAlpha = 1;
    g.save(); g.translate(-42, -Math.abs(Math.sin(t * 6)) * 5); shadow(g, 0, 0, 18); drawMan(g, { t, puff: 0.4, wear: s.man.wear, props: s.man.props, fx: 0.3, mood: 'sad' }); g.restore(); g.save(); g.translate(-92, -4); quiltBall(g, 0, -12, t, 0.62); g.restore();
    g.save(); g.translate(42, 0); shadow(g, 0, 0, 17); drawCrew(g, { t, puff: 0.4, wear: s.girl.wear, props: s.girl.props, fx: -0.3, mood: 'win' }); g.restore();
  } else { // 결국 둘이 같이 쿨쿨
    rr(g, -100, -84, 200, 62, 24); fs(g, '#d3e6fb', C.line, 2.6);
    g.save(); g.translate(-34, -52); g.rotate(0.12); manHead(g, 27, { eye: 'closed', mo: 'cat', wear: s.man.wear, t: 0 }); g.restore(); g.save(); g.translate(34, -50); g.rotate(-0.12); crewHead(g, 26, { eye: 'closed', mo: 'smile', wear: s.girl.wear, props: s.girl.props, t: 0, puff: 0.5 }); g.restore();
    g.save(); g.beginPath(); g.moveTo(-108, -26); g.quadraticCurveTo(0, -36 - Math.sin(t * 1.7) * 2, 108, -26); g.lineTo(112, 14); g.lineTo(-112, 14); g.closePath(); fs(g, QUILT_COL.base, C.line, 2.6); g.clip(); for (let i = 0; i < 7; i++) { const x = -99 + i * 33, y = -5 + (i % 2) * 4; if (i % 2) { g.save(); g.translate(x, y); pengu(g, 0.56, { head: true, sleep: i !== 3, hat: ['#ff8fa5', '#ffc94d', '#8fd6c2'][(i / 2) | 0] }); g.restore(); } else flake(g, x, y - 4, 5.4, i); } g.restore();
    for (let i = 0; i < 3; i++) { const u = (t * 0.35 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = '#8d9ae0'; g.font = `${15 + u * 9}px ${FONT}`; g.textAlign = 'center'; g.fillText('Z', 4 + u * 26 + i * 6, -84 - u * 30); } g.globalAlpha = 1;
  }
}
// 위쪽 눈금: 얼마나 깼는지. 꽉 차면 벌떡!
export function gauge(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, x0 = 24, x1 = w - 5, y = h / 2 + 2, f = clamp(s.wake / FULL, 0, 1), col = f < 0.4 ? '#ffd77a' : f < 0.75 ? '#ffb055' : '#ff7d8c', hot = s.man.giggle > 0 && s.phase === 'play', low = f > 0.8 && Math.sin(t * 14) > 0;
  rr(g, x0, y - 14, x1 - x0, 28, 14); fs(g, low ? '#ffd0d4' : '#fff8ec', C.line, 3); g.save(); rr(g, x0 + 1.5, y - 12.5, x1 - x0 - 3, 25, 12.5); g.clip(); g.fillStyle = col; g.fillRect(x0, y - 14, (x1 - x0) * f + (f ? 18 * (1 - f) : 0), 28); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x0, y - 10, (x1 - x0) * f + (f ? 18 * (1 - f) : 0), 5); g.restore();
  g.save(); g.translate(22 + (hot && !calm ? Math.sin(t * 40) * 1.6 : 0), y); g.rotate(Math.sin(t * 2) * 0.06); pig(g, 15, { lw: 2.4, awake: f > 0.6 }); g.restore();
  g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#fff8ec'; g.fillStyle = C.line; g.font = `17px ${FONT}`; g.textAlign = 'right'; g.lineWidth = 4.5; g.strokeText('벌떡!', x1 - 11, y + 1.5); g.fillText('벌떡!', x1 - 11, y + 1.5);
}
