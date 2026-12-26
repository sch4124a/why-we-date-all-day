// 화면 그리기: 좁은 침대에 누운 두 사람, 팡! 밀기, 찌부와 추락, 끝나는 장면, 첫 화면
import { FULL, EDGE, END, ROUND, force, full, tired, other, chargeT } from './sim.js';
import { C, ell, fs, line, rr, heart, star, cloud, shadow, drawMan, drawCrew, manHead, crewHead } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { onHead } from '../../js/props.js';
import { W, H, WALLX, BED, MID, bake, dent, quilt, backroom } from './room.js';

const TAU = Math.PI * 2, FONT = 'Jua, "Apple SD Gothic Neo", sans-serif', PX = 0.75, K = 2.3, HALF = 58, FY = 332, HEADY = FY - 55 * K; // PX: 자리 1이 몇 칸인지, K: 사람 크기, HALF: 어깨 너비의 반, FY: 발 높이
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], out3 = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3), mixn = (a, b, q) => a + (b - a) * q;
const draw = (who) => (who === 'man' ? drawMan : drawCrew);
const face = (g, who, R, o) => { (who === 'man' ? manHead : crewHead)(g, R, o); if (o.props?.length) onHead(g, R, o.props, who === 'man' ? 'man' : 'girl', o.fx || 0); };

const SAY = {
  nap: ['음냐음냐…', '좁아아~', '내 이불…', '쿨쿨…', '저리 가아…', '치킨… 냠…', '여긴 내 자리…'],
  hit: ['으앗!', '밀지 마~', '좁다구!', '아야!', '꾸엑'],
  press: ['찌… 찌부…!', '납작해져…!', '벽이랑 뽀뽀…', '숨 막혀~!'],
  hang: ['떨어진다아~!', '으아 바닥!', '살려 줘~!', '이불 잡아~!'],
};

export class View {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.reset(); this.resize(); }
  reset() { Object.assign(this, { parts: [], pops: [], bubs: {}, shake: 0, talk: 1.5, zt: 0, banner: null, overT: null, jab: { wall: 0, floor: 0 }, ouch: { wall: 0, floor: 0 }, pow: { wall: 0, floor: 0 }, top: 'wall' }); }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr; this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0, top = 64 + px('--sat'), bot = px('--push') + 22 + px('--sab'); // 아래쪽은 '꾹!' 버튼 자리
    this.wide = this.vh < 480 && this.vw > this.vh;
    const k = this.wide ? Math.min((this.vw * 0.56) / W, (this.vh - 10) / H) : Math.min((this.vw - 6) / W, (this.vh - top - bot) / H, 1.7);
    this.box = { k, x: this.wide ? (this.vw * 0.58 - W * k) / 2 : (this.vw - W * k) / 2, y: this.wide ? (this.vh - H * k) / 2 : top + Math.max(0, (this.vh - top - bot - H * k) * 0.45) }; this.baked = null;
  }
  floor(k) {
    if (this.baked && this.bakedK === k) return this.baked;
    const s = k * this.dpr, c = (this.baked = document.createElement('canvas')); this.bakedK = k; c.width = Math.max(1, Math.ceil(W * s)); c.height = Math.max(1, Math.ceil(H * s));
    const g = c.getContext('2d'); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; bake(g); return c;
  }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n, col, v0 = 40) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = v0 + Math.random() * 80; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, k, col, t: 0, d: 0.4 + Math.random() * 0.4, s: 3.4 + Math.random() * 4 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  pop(x, y, text, col, size = 18) { this.pops.push({ x: clamp(x, 46, W - 46), y, text, col, size, t: 0, r: (Math.random() - 0.5) * 0.24 }); if (this.pops.length > 6) this.pops.shift(); }
  say(r, text, d = 1.2) { this.bubs[r] = { text, t: 0, d }; }
  event(e, s) {
    if (e.k === 'push') {
      const o = other(e.r), x = MID + s.x * PX, big = e.p >= 1; this.jab[e.r] = 1; this.pow[e.r] = e.p; this.top = e.r; if (e.p < 0.3) return;
      this.ouch[o] = 0.25 + e.p * 0.3; this.shake = Math.max(this.shake, e.p * 0.24); this.burst(x, 262, 'star', big ? 10 : 5, big ? '#ffd84d' : '#fff', big ? 80 : 40);
      this.pop(x, 290 - Math.random() * 16, big ? '팡!!' : e.p > 0.6 ? '팡!' : '툭', big ? '#ff5f74' : e.p > 0.6 ? '#ffb347' : '#fff', big ? 38 : e.p > 0.6 ? 28 : 20);
      if (big && Math.random() < 0.5 && !this.bubs[o]) this.say(o, pick(SAY.hit), 0.9);
    }
    if (e.k === 'press') this.say('wall', pick(SAY.press), 1.3);
    if (e.k === 'hang') this.say('floor', pick(SAY.hang), 1.3);
    if (e.k === 'last') this.banner = { text: '막판 10초! 더 세게 밀려요', t: 0, d: 1.8 };
    if (e.k === 'over') { this.bubs = {}; this.banner = null; this.overT = this.t; this.shake = 0.45; this.x0 = s.x; if (e.w === 'floor') this.burst(WALLX, HEADY + 20, 'star', 14, '#fff3a8', 110); }
  }
  step(dt, s) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    for (const r of ['wall', 'floor']) { this.jab[r] = Math.max(0, this.jab[r] - dt / 0.32); this.ouch[r] = Math.max(0, this.ouch[r] - dt); }
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'z' ? -16 : 170) * dt; p.vx *= 1 - dt * 2; } this.parts = this.parts.filter((p) => p.t < p.d);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < 0.8);
    if (this.banner && (this.banner.t += dt) > this.banner.d) this.banner = null;
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s || s.phase === 'over') return;
    if ((this.zt -= dt) <= 0) { this.zt = 0.55; const r = Math.random() < 0.5 ? 'wall' : 'floor', x = MID + s.x * PX; if (!s[r].on && !this.ouch[r]) this.parts.push({ x: r === 'wall' ? Math.max(70, x - 40) : x + 88, y: 122, vx: 12, vy: -18, k: 'z', col: '#8d8be0', t: 0, d: 1.5, s: 11 + Math.random() * 6 }); }
    if (s.phase === 'play' && (this.talk -= dt) <= 0) { this.talk = 2.4 + Math.random() * 1.8; const r = Math.random() < 0.5 ? 'wall' : 'floor', bad = r === 'wall' ? s.x < -EDGE : s.x > EDGE; this.say(r, pick(bad ? (r === 'wall' ? SAY.press : SAY.hang) : SAY.nap), 1.3); }
  }

  // ───────────── 침대 위 ─────────────
  // 한 사람의 자리와 모양. 벽 쪽은 자리가 좁으면 납작해지고, 바닥 쪽은 끝에서 기울어요
  place(s, r) {
    const left = r === 'wall', X = MID + s.x * PX, over = s.phase === 'over', el = over ? this.t - (this.overT ?? -9) : 0;
    if (over && s.winner === r) { const q = out3((el - 0.25) / 0.5); const p = this.place({ ...s, phase: 'play', x: this.x0 ?? s.x }, r); return { x: mixn(p.x, MID, q), y: mixn(p.y, FY, q), sx: mixn(p.sx, 1.04, q), sy: mixn(p.sy, 1.02, q), rot: p.rot * (1 - q), win: q }; }
    if (over && left) { const q = clamp((el - 0.08) / 0.3, 0, 1); return { x: WALLX + 26 * (1 - q) - 10 * q, y: FY, sx: 0.46 * (1 - q) + 0.02, sy: 1.12 + q * 0.12, rot: 0, gone: q }; }
    if (over) { const q = clamp((el - 0.02) / 0.42, 0, 1), b = Math.abs(Math.sin(clamp((el - 0.44) / 0.3, 0, 1) * Math.PI)) * 8, p = this.place({ ...s, phase: 'play', x: Math.max(this.x0 ?? 100, 40) }, r); return { x: mixn(p.x, 341, q), y: mixn(p.y, FY + 6, q) - Math.sin(q * Math.PI) * 22 - b, sx: 1 - 0.17 * q, sy: 1 - 0.17 * q, rot: p.rot * (1 - q) + 0.1 * q, roll: calm ? 0 : q * TAU, fell: q }; } // 한 바퀴 굴러서 쿵
    if (left) { const room = X - WALLX - 1, sx = clamp(room / (HALF * 2), 0.4, 1); return { x: sx < 1 ? WALLX + 1 + HALF * sx : X - HALF, y: FY, sx, sy: 1 + (1 - sx) * 0.17, rot: 0, near: clamp((-s.x - EDGE + 12) / (END - EDGE), 0, 1) }; }
    const q = clamp((s.x - 34) / (END - 34), 0, 1); return { x: X + HALF, y: FY + q * 9, sx: 1, sy: 1, rot: q * 0.24, hang: q };
  }
  person(s, r, me) {
    const { g, t } = this, c = s[r], left = r === 'wall', d = left ? 1 : -1, p = this.place(s, r), f = c.on ? force(c) : 0, over = s.phase === 'over', won = over && s.winner === r;
    if (p.gone >= 1) return;
    const j = this.jab[r], push = j > 0 ? Math.sin(Math.min(1, (1 - j) * 1.6) * Math.PI) * (6 + this.pow[r] * 13) : 0, ouch = this.ouch[r] > 0, spent = tired(c), hot = full(c), shiver = calm ? 0 : hot ? Math.sin(t * 46) * 1.5 : spent ? Math.sin(t * 20) * 2 : ouch ? Math.sin(t * 50) * 2.2 : p.near > 0.3 || p.hang > 0.4 ? Math.sin(t * 34) * 1.1 : 0;
    const x = p.x + d * (push - f * 6) + shiver, sy = p.sy * (1 - f * 0.06), sx = p.sx * (1 + f * 0.03);
    // 힘이 모이는 만큼 침대가 환해져요
    if (f > 0.05 && !over) { g.globalAlpha = 0.25 + f * 0.45; ell(g, x, 226, (40 + f * 34) * p.sx, 62 + f * 58); fs(g, spent ? '#c9c3d8' : hot ? '#ff9fb2' : '#ffe27a', null); g.globalAlpha = 1; }
    const down = p.fell > 0, spread = p.win || 0;
    let look = { eye: 'closed', mo: c.who === 'man' ? 'o' : 'smile' };
    if (won) look = { eye: 'closed', mo: 'cat' }; else if (p.gone > 0) look = { eye: 'squeeze', mo: 'eek' }; else if (down) look = p.fell < 1 ? { eye: 'scared', mo: 'eek' } : { eye: 'dizzy', mo: 'eek' };
    else if (ouch || p.near > 0.3) look = { eye: 'squeeze', mo: 'eek' }; else if (j > 0.2) look = { eye: 'happy', mo: this.pow[r] > 0.6 ? 'open' : 'cat' }; else if (p.hang > 0.4) look = { eye: 'scared', mo: 'eek' }; else if (spent) look = { eye: 'dizzy', mo: 'eek' }; else if (hot) look = { eye: 'happy', mo: 'cat' }; else if (c.on) look = { eye: 'squeeze', mo: 'cat' };
    const q = { t: t * 0.6, wear: c.wear, props: c.props, fx: won ? 0 : d * (c.on ? 0.5 : 0.25), face: look, puff: p.near > 0 ? 0.6 + p.near * 0.6 : 0.35 };
    const inn = left ? 'ra' : 'la', out = left ? 'la' : 'ra';
    if (won) { q.la = 0.4 + spread * 1.5; q.ra = -q.la; } else if (down) { q.la = 2 + Math.sin(t * 9) * 0.2; q.ra = -2; } else if (j > 0) { q[inn] = -d * (1.45 - (1 - j) * 0.5); q[out] = d * 0.5; } else if (c.on) { q[inn] = -d * (0.5 + f * 0.25); q[out] = d * (0.4 + f * 0.9); } else if (p.hang > 0.4) { q[inn] = -d * 1.7; q[out] = d * (1.7 + Math.sin(t * 17) * 0.4); } else if (p.near > 0.3) { q[inn] = -d * 0.9; q[out] = d * 0.15; }
    g.save(); g.translate(x, p.y); g.rotate(p.rot + d * (push * 0.007 - f * 0.05)); if (p.roll) { g.translate(0, -90); g.rotate(p.roll); g.translate(0, 90); } g.scale(K * sx, K * sy);
    draw(c.who)(g, q);
    if (look.eye === 'closed') { const b = 1.2 + (Math.sin(t * 1.9 + (left ? 0 : 2)) + 1) * 1.7; g.translate(q.fx * 3 + 3.4, c.who === 'man' ? -47.5 : -46.5); ell(g, b * 0.8, b * 0.5, b, b); fs(g, 'rgba(190,230,250,.85)', '#7fb6d6', 0.9); ell(g, b * 0.45, b * 0.2, b * 0.24, b * 0.18, -0.6); fs(g, '#fff', null); } // 콧물 방울
    if (p.near > 0.3 || p.hang > 0.4) for (const k of [-1, 1]) { const u = (t * 1.7 + (k > 0 ? 0.5 : 0)) % 1; g.globalAlpha = 1 - u; ell(g, k * (26 + u * 7), -72 - u * 7, 1.6, 2.6, k * 0.5); fs(g, '#9fd8f5', '#5fa8cf', 0.7); g.globalAlpha = 1; } // 식은땀
    g.restore();
    if (me && !over && s.phase === 'count') { const y = 84 + Math.sin(t * 6) * 4; g.beginPath(); g.moveTo(p.x, y + 26); g.lineTo(p.x - 11, y + 12); g.lineTo(p.x + 11, y + 12); g.closePath(); fs(g, '#ff7d8c', C.line, 2.6); this.outlined('나', p.x, y, 24); }
  }
  room(s, o, box) {
    const { g, dpr, t } = this, { k, x, y } = box, X = MID + s.x * PX, over = s.phase === 'over', sh = this.shake > 0 && !calm ? this.shake * 15 : 0;
    g.save(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.translate(x + Math.sin(t * 71) * sh * k, y + Math.cos(t * 63) * sh * k); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    const frame = () => rr(g, 3, 3, W - 6, H - 6, 34); g.save(); frame(); g.clip(); g.drawImage(this.floor(k), 0, 0, W, H);
    const w = this.place(s, 'wall'), f = this.place(s, 'floor'); dent(g, over && s.winner === 'floor' ? 1 : s.squash / FULL, over ? 0 : w.near || 0, HEADY + 26, t);
    // 미는 사람이 위로 오게 그려요. 이긴 사람은 맨 마지막에
    const last = over ? s.winner : this.top; const list = [other(last), last];
    if (over && s.winner === 'wall') { this.person(s, 'wall', false); this.cover(s, X, w, f); this.person(s, 'floor', false); } else { for (const r of list) this.person(s, r, r === o.me); this.cover(s, X, w, f); }
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.7); if (p.k === 'star') { star(g, p.x, p.y, p.s + 1.5, p.t * 5); fs(g, p.col, C.line, 1.2); } else if (p.k === 'z') { g.save(); g.translate(p.x, p.y); g.rotate(-0.2 + Math.sin(p.t * 4) * 0.2); this.outlined('Z', 0, 0, p.s * (0.7 + p.t * 0.4), p.col); g.restore(); }
    } g.globalAlpha = 1;
    for (const p of this.pops) { const q = Math.min(1, p.t / 0.08), a = Math.min(1, (0.8 - p.t) * 5); g.save(); g.globalAlpha = a; g.translate(p.x, p.y - p.t * 18); g.rotate(p.r); g.scale(q * (1.25 - 0.25 * q), q); this.outlined(p.text, 0, 0, p.size, p.col); g.restore(); }
    if (over) { const el = t - (this.overT ?? t); if (s.winner === 'floor' && el > 0.1 && el < 1.6) { g.globalAlpha = Math.min(1, (1.6 - el) * 4); this.outlined('뿅!', 92, HEADY - 20 - el * 12, 36, '#ffe27a'); g.globalAlpha = 1; } if (s.winner === 'wall' && el > 0.4) { this.outlined('쿵!', 344, 112, 36 * Math.min(1, (el - 0.4) * 8)); for (let i = 0; i < 3; i++) { const a = t * 3 + (i * TAU) / 3; star(g, 341 + Math.cos(a) * 32, 160 + Math.sin(a) * 9, 6, a); fs(g, '#ffd84d', C.line, 1.4); } } if (el > 0.7) for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); this.outlined('Z', MID + 56 + u * 26, 140 - u * 56, 16 + u * 14, '#8d8be0'); } g.globalAlpha = 1; }
    if (!over) for (const r of ['wall', 'floor']) if (this.bubs[r]) this.bubble(r === 'wall' ? w.x : f.x, 104, this.bubs[r]);
    g.restore(); frame(); fs(g, null, C.line, 4); g.restore();
  }
  cover(s, X, w, f) { const b = [], up = (r) => (this.jab[r] > 0 ? Math.sin((1 - this.jab[r]) * Math.PI) * 15 : 0) + (s[r].on ? force(s[r]) * 6 : 0); if (!(w.gone > 0.5)) b.push([w.x, 40 * w.sx, up('wall')]); if (!f.fell) b.push([f.x, 40, up('floor')]); quilt(this.g, (X - MID) * 0.12, b, this.t); }

  // ───────────── 게임 화면 ─────────────
  game(s, o) {
    const { g, dpr, box: B, t } = this; this.backdrop(); this.room(s, o, B); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.banner && s.phase === 'play') this.strip(this.banner);
    if (s.phase === 'count') this.count(s, o.me);
    if (s.phase === 'play' && s.time > ROUND - 0.8) this.big('밀어!', (ROUND - s.time) / 0.8);
    if (s.phase === 'over') this.over(s, t - (this.overT ?? t));
  }
  bubble(x0, y, b) {
    const { g } = this, q = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (q <= 0) return;
    g.font = `17px ${FONT}`; const w = g.measureText(b.text).width + 24, h = 30, x = clamp(x0, w / 2 + 9, W - w / 2 - 9), tx = clamp(x0 - x, -w / 2 + 14, w / 2 - 14);
    g.save(); g.translate(x, y); g.scale(q, q); const tail = () => { g.beginPath(); g.moveTo(tx - 6, h / 2 - 3); g.lineTo(tx + 6, h / 2 - 3); g.lineTo(tx, h / 2 + 8); g.closePath(); };
    tail(); fs(g, '#fff', C.line, 2.4); rr(g, -w / 2, -h / 2, w, h, h / 2); fs(g, '#fff', C.line, 2.4); g.save(); tail(); g.translate(0, -2.4); fs(g, '#fff', null); g.restore(); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', outer = '#fff') {
    const { g } = this; if (size <= 0) return; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = outer; g.lineWidth = size * 0.36; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * (size < 32 ? 0.14 : 0.19); g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  pill(txt, x, y, size, fill, col = C.line, k = 1) { const { g } = this; g.save(); g.translate(x, y); g.scale(k, k); g.font = `${size}px ${FONT}`; const w = g.measureText(txt).width + size * 1.7, h = size * 1.95, s = Math.min(1, (this.vw - 20) / w); g.scale(s, s); rr(g, -w / 2, -h / 2, w, h, h / 2); fs(g, fill, fill[0] === '#' ? C.line : null, 3); g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 1); g.restore(); }
  get mid() { const B = this.box; return [B.x + (W * B.k) / 2, B.y, B.k]; }
  strip(b) { const q = Math.min(1, b.t / 0.15) * Math.min(1, (b.d - b.t) / 0.2), [x, y, k] = this.mid; if (q > 0) this.pill(b.text, x, y + 372 * k, 20, '#ffe27a', C.line, q); }
  count(s, me) {
    const { g } = this, pt = Math.min(s.pt, 3), n = Math.max(1, Math.ceil(pt - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001)), [x, y, k] = this.mid, u = Math.min(1, k * 1.05);
    this.pill(me === 'wall' ? '벽에 찌부되면 져요!' : '바닥에 떨어지면 져요!', x, y + 262 * k, 23 * u, '#fff8ec', '#d8455d'); this.pill('꾹 눌러 모으고, 꽉 차면 떼요', x, y + 398 * k, 18 * u, 'rgba(90,52,54,.88)', '#fff');
    g.save(); g.translate(x, y + 330 * k); const z = (1.35 - 0.35 * Math.min(1, q * 5)) * u; g.scale(z, z); this.outlined(String(n), 0, 0, 76); g.restore();
  }
  big(txt, q) { const { g } = this, [x, y, k] = this.mid; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(x, y + 250 * k); const s = (0.6 + Math.min(1, q * 6) * 0.5) * Math.min(1, k * 1.1); g.scale(s, s); this.outlined(txt, 0, 0, 66); g.restore(); }
  over(s, el) { // 침대 장면을 먼저 보여 주고, 그다음 둘로 나눈 그림이 들어와요
    const { g, vw, vh, t } = this, inn = out3((el - 1.15) / 0.3); if (inn <= 0) return; const q = Math.min(vw / 390, vh / 560, 1.6), bh = 260 * q;
    g.fillStyle = `rgba(60,40,70,${0.4 * inn})`; g.fillRect(0, 0, vw, vh); g.save(); g.translate(vw / 2, vh * 0.45); g.rotate(-0.04); g.scale(1, inn); g.beginPath(); g.rect(-vw, -bh / 2, vw * 2, bh); g.save(); g.clip(); g.translate(-vw / 2, -bh / 2); ending(g, vw, bh, s, t, el - 1.2); g.restore();
    g.fillStyle = C.line; g.fillRect(-vw, -bh / 2 - 5 * q, vw * 2, 6 * q); g.fillRect(-vw, bh / 2 - q, vw * 2, 6 * q); const z = out3((el - 1.6) / 0.2), who = s[s.winner].who === 'man' ? '뽀글이' : '여자친구'; if (z > 0) { g.translate(0, -bh / 2 - 4 * q); g.scale(z * (1.3 - 0.3 * z), z); this.outlined(`${who} 침대 독차지!`, 0, 0, 33 * q, '#ffe27a'); } g.restore();
  }
  backdrop() {
    const { g, dpr, vw, vh, t } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
    const gr = g.createLinearGradient(0, 0, 0, vh); ['#8f93dc', '#b9a8e6', '#f0c9dc'].forEach((q, i) => gr.addColorStop(i / 2, q)); g.fillStyle = gr; g.fillRect(-20, 0, vw + 40, vh);
    for (let i = 0; i < 12; i++) { const y = ((((i * 0.618 + t * (0.008 + (i % 3) * 0.003)) % 1) + 1) % 1) * (vh + 80) - 40, x = ((i * 0.37 + 0.05) % 1) * vw; g.globalAlpha = 0.7; if (i % 3) { star(g, x + Math.sin(t + i) * 8, vh - y, 4 + (i % 4) * 2.2, t * 0.3 + i); fs(g, i % 2 ? '#fff6c9' : '#fff', null); } else cloud(g, x, vh - y, 0.5 + (i % 2) * 0.24, 'rgba(255,255,255,.6)'); } g.globalAlpha = 1;
  }

  // ───────────── 첫 화면: 컴퓨터끼리 밀어내는 모습을 보여 줘요 ─────────────
  title(logo, floor, s) {
    const { g, dpr, vh, t } = this; this.backdrop(); const vw = this.wide ? this.vw * 0.56 : this.vw, u = Math.min(vw / 390, vh / (this.wide ? 400 : 700), 1.5), top = Math.max(vh * 0.075, 46 * u), cx = vw / 2, y = top + 126 * u, k = clamp(((this.wide ? vh - 8 : floor || vh * 0.62) - 12 - y) / H, 0.3, Math.min(1.3, (vw - 20) / W));
    this.room(s, {}, { k, x: cx - (W * k) / 2, y: y + Math.max(0, ((this.wide ? vh - 8 : floor || vh * 0.62) - 12 - y - H * k) * 0.4) }); g.setTransform(dpr, 0, 0, dpr, 0, 0); if (!logo) return;
    const put = []; let size = 0; [['자는데 찌부해서', 37, ['#ffe27a']], ['백룸에 가뒀어', 55, ['#ff7d8c', '#ffb347', '#59c3b5']]].forEach(([w, z, col], r) => { z *= u; const L = [...w], ws = L.map((c) => (c === ' ' ? 0.34 : 0.98) * z), all = ws.reduce((a, b) => a + b, 0); let x = cx - all / 2; L.forEach((ch, i) => { if (ch !== ' ') put.push([ch, x + ws[i] / 2, top + (r ? 58 : 4) * u + Math.sin(t * 2.4 + i * 0.7 + r) * 3 * u, [-0.06, 0.05, -0.04, 0.06][i % 4], col[i % col.length], z, r === 0 && (i === 4 || i === 5)]); x += ws[i]; }); size = z; });
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const each = (fn) => put.forEach(([ch, x, yy, a, col, z, flat]) => { g.save(); g.translate(x, yy); g.rotate(a); if (flat) g.scale(0.72 + Math.sin(t * 3) * 0.06, 1.16); g.font = `${z}px ${FONT}`; fn(ch, col, z); g.restore(); }); // '찌부' 두 글자는 납작하게
    for (const [st, lw] of [['#fff', 0.4], [C.line, 0.2]]) each((ch, _c, z) => { g.strokeStyle = st; g.lineWidth = z * lw; g.strokeText(ch, 0, 0); }); each((ch, col) => { g.fillStyle = col; g.fillText(ch, 0, 0); });
  }
}

// 끝 그림: 왼쪽은 침대를 독차지하고 쿨쿨, 오른쪽은 백룸에서 울면서 일어나는 사람. el: 시작하고 지난 시간
export function ending(g, w, h, s, t, el = 9) {
  const win = s[s.winner], lose = s[other(s.winner)], m = w * 0.52, k = h / 170;
  g.save(); g.beginPath(); g.rect(-w, 0, w + m + h * 0.06, h); g.clip(); // 이긴 쪽: 달밤의 침대
  g.fillStyle = '#7f82d2'; g.fillRect(-w, 0, w * 2, h); for (let i = 0; i < 9; i++) { star(g, ((i * 0.383) % 1) * m, ((i * 0.29 + 0.06) % 0.5) * h, (2.4 + (i % 3)) * k, t * 0.4 + i); fs(g, i % 2 ? '#fff' : '#ffe9a0', null); }
  g.translate(m * 0.5, h * 0.56); const b = Math.min(k, m / 172); g.scale(b, b); rr(g, -84, -58, 168, 120, 22); fs(g, '#c98a55', C.line, 2.8); rr(g, -76, -30, 152, 130, 18); fs(g, '#fffdf7', C.line, 2.6); rr(g, -58, -40, 116, 62, 22); fs(g, '#ffe1e8', C.line, 2.4);
  const suit = win.who === 'man' ? manSuit(win.wear) : crewSuit(win.wear), sleeve = suit?.sleeve || (win.who === 'man' ? C.cream : C.red);
  for (const d of [-1, 1]) { const y = 22 + Math.sin(t * 1.5) * 1.5; line(g, [d * 22, 40, d * 52, y], 17); line(g, [d * 22, 40, d * 52, y], 12, suit?.short ? C.skin : sleeve); if (suit?.short) line(g, [d * 22, 40, d * 38, 40 + (y - 40) * 0.53], 12, sleeve); ell(g, d * 57, y - 3, 7, 7); fs(g, suit?.hand || C.skin, C.line, 2); }
  g.save(); g.translate(0, -8 + Math.sin(t * 1.7)); g.rotate(Math.sin(t * 0.9) * 0.04); face(g, win.who, 30, { eye: 'closed', mo: 'cat', wear: win.wear, props: win.props, puff: 0.5, t: 0 }); g.restore();
  g.beginPath(); g.moveTo(-88, 44); g.quadraticCurveTo(0, 25 - Math.sin(t * 1.7) * 2, 88, 44); g.lineTo(90, 200); g.lineTo(-90, 200); g.closePath(); fs(g, '#bcd9fb', C.line, 2.6); g.save(); g.clip(); for (let i = 0; i < 9; i++) { g.save(); g.translate(-68 + (i % 5) * 34, 62 + ((i / 5) | 0) * 22 + (i % 2) * 6); if (i % 2) cloud(g, 0, 0, 0.24, '#fff'); else { star(g, 0, 0, 5, i); fs(g, '#ffe9a0', null); } g.restore(); } g.restore();
  for (let i = 0; i < 3; i++) { const u = (t * 0.4 + i / 3) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = `${15 + u * 10}px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = C.line; g.strokeText('Z', 34 + u * 22, -34 - u * 32); g.fillStyle = '#fff'; g.fillText('Z', 34 + u * 22, -34 - u * 32); } g.globalAlpha = 1; g.restore();
  // 진 쪽: 백룸에서 울면서 일어나요
  g.save(); g.beginPath(); g.moveTo(m + h * 0.05, 0); g.lineTo(w * 2, 0); g.lineTo(w * 2, h); g.lineTo(m - h * 0.05, h); g.closePath(); g.save(); g.clip(); g.translate(m - h * 0.05, 0); backroom(g, w - m + h * 0.05 + w * 0.12, h, t);
  const up = out3((el - 0.35) / 0.55), z = Math.min(k * 1.45, (w - m) / 72); g.translate((w - m) * 0.53, h * 0.93); shadow(g, 0, 0, 17 * z); g.rotate((1 - up) * 1.35); g.scale(z, z); if (up >= 1) g.translate(Math.sin(t * 22) * 0.5, 0);
  draw(lose.who)(g, { t, wear: lose.wear, props: lose.props, mood: 'sad', fx: -0.3, puff: 0.4, ...(up < 1 ? {} : { la: 0.7 + Math.sin(t * 8) * 0.12, ra: -0.7 - Math.sin(t * 8) * 0.12 }) });
  for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const u = (t * 1.3 + i / 2 + (d > 0 ? 0.25 : 0)) % 1; g.globalAlpha = 1 - u; ell(g, d * (17 + u * 13), -50 - Math.sin(u * Math.PI) * 9 + u * 14, 1.8, 2.6, -d * 0.6); fs(g, '#9fd8f5', '#5fa8cf', 0.8); } g.globalAlpha = 1; g.restore();
  g.beginPath(); g.moveTo(m + h * 0.05, 0); g.lineTo(m - h * 0.05, h); g.strokeStyle = C.line; g.lineWidth = 5 * k; g.stroke(); g.restore();
}

// ───────────── 카드 속 작은 그림 ─────────────
export function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); g.lineCap = g.lineJoin = 'round'; return { g, w: r.width, h: r.height };
}
// 자리마다: 벽 쪽은 노란 벽 옆에서, 바닥 쪽은 침대 끝에서 자요
export function portrait(cv, role, look, t, live) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / 118; if (!live) t *= 0.3; g.translate(w / 2, h); g.scale(s, s); const x = w / 2 / s;
  g.save(); rr(g, -x + 2, -116, x * 2 - 4, 112, 15); g.clip(); const wall = role === 'wall';
  g.fillStyle = '#fffdf7'; g.fillRect(-x, -118, x * 2, 118); g.fillStyle = 'rgba(196,186,240,.28)'; for (let y = -34; y < 0; y += 16) g.fillRect(-x, y, x * 2, 7); rr(g, wall ? -46 : -x - 20, -104, wall ? x + 80 : x + 58, 62, 18); fs(g, '#ffe1e8', C.line, 2);
  if (wall) { g.fillStyle = '#f0dc84'; g.fillRect(-x, -118, x - 38, 118); for (let a = -x - 4; a < -40; a += 12) for (let b = -118; b < 0; b += 13) line(g, [a, b + 4, a + 4, b, a + 8, b + 4], 1.4, '#e2c964'); line(g, [-38, -118, -38, 0], 2.6); }
  else { g.fillStyle = '#d9b592'; g.fillRect(40, -118, x, 118); for (let b = -108; b < 0; b += 22) { g.fillStyle = 'rgba(120,76,60,.3)'; g.fillRect(40, b, x, 1.4); } line(g, [40, -118, 40, 0], 2.6); }
  const a = Math.sin(t * 2.4), sx = wall ? 0.86 + a * 0.08 : 1; g.save(); g.translate(wall ? -37 + 34 * sx : 8 + a * 3, 4); g.rotate(wall ? 0 : 0.07 + a * 0.05); g.scale(sx * 1.26, (1 + (1 - sx) * 0.25) * 1.26); draw(look.who)(g, { t: t * 0.6, wear: look.wear, props: look.props, fx: wall ? 0.3 : -0.3, puff: 0.5, face: { eye: 'closed', mo: look.who === 'man' ? 'o' : 'smile' } }); g.restore(); g.restore();
  const u = (t * 0.4) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.fillStyle = '#8d8be0'; g.font = `${14 + u * 8}px ${FONT}`; g.fillText('Z', (wall ? 22 : 34) + u * 9, -90 - u * 14); g.globalAlpha = 1;
}
export function resultPic(cv, s, t) { const q = fit(cv); if (!q) return; const { g, w, h } = q; g.save(); rr(g, 2, 2, w - 4, h - 4, 20); g.clip(); ending(g, w, h, s, t); g.restore(); rr(g, 2, 2, w - 4, h - 4, 20); fs(g, null, C.line, 3); }
// 위쪽 눈금: 벽 쪽 사람이 얼마나 찌부됐는지. 다 차면 백룸행이에요
export function gauge(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, x0 = 24, x1 = w - 5, y = h / 2 + 2, f = clamp(s.squash / FULL, 0, 1), hot = s.phase === 'play' && s.x < -EDGE, low = f > 0.7 && Math.sin(t * 14) > 0, n = (x1 - x0) * f + (f ? 18 * (1 - f) : 0);
  rr(g, x0, y - 14, x1 - x0, 28, 14); fs(g, low ? '#ffd0d4' : '#fff8ec', C.line, 3); g.save(); rr(g, x0 + 1.5, y - 12.5, x1 - x0 - 3, 25, 12.5); g.clip(); g.fillStyle = f < 0.5 ? '#ffe07a' : f < 0.75 ? '#ffb055' : '#ff7d8c'; g.fillRect(x0, y - 14, n, 28); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x0, y - 10, n, 5); g.restore();
  g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#fff8ec'; g.fillStyle = C.line; g.font = `16px ${FONT}`; g.textAlign = 'right'; g.lineWidth = 4.5; g.strokeText('백룸행', x1 - 11, y + 1.5); g.fillText('백룸행', x1 - 11, y + 1.5); if (w > 170) { g.textAlign = 'left'; g.strokeText('찌부', x0 + 23, y + 1.5); g.fillText('찌부', x0 + 23, y + 1.5); }
  const c = s.wall; g.save(); g.translate(21 + (hot && !calm ? Math.sin(t * 40) * 1.8 : 0), y + 1); g.scale(1 - f * 0.45, 1 + f * 0.12); face(g, c.who, 15, { eye: hot ? 'squeeze' : f > 0.6 ? 'scared' : 'closed', mo: hot || f > 0.6 ? 'eek' : 'smile', wear: c.wear, props: c.props.filter((p) => p.startsWith('hair')), t: 0 }); g.restore();
}
// '꾹!' 버튼에 적을 말
export const pushWord = (c) => (c.cool > 0.05 ? '팡!' : tired(c) ? '힘 빠져!' : full(c) ? '떼요!' : c.on ? '모으는 중' : '꾹!');
export const pushTurn = (c) => (c.on ? Math.min(1, c.q / chargeT(c)) : 0);
