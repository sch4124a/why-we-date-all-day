// 화면 그리기: 밤의 작업실, 몰래 보는 사람과 다가가는 사람, 두 가지 엔딩, 첫 화면, 카드 속 작은 그림
import { facing, chill } from './sim.js';
import { stander, sitter, actOf, actProp, C, ell, fs, rr, line, star, TAU } from './people.js';
import { shadow, heart, manHead, crewHead } from '../../js/art.js';
import { cast } from '../../js/coats.js';
import { W, H, CHAIR, FONT, road, bake, screen, badge, mosaic } from './room.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], out3 = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3), back = (q) => { q = clamp(q, 0, 1) - 1; return 1 + 2.7 * q * q * q + 1.7 * q * q; };
const SK = 1.55; // 다가가는 사람의 크기

const SAY = {
  watch: ['아무도 없지?', 'ㅋㅋㅋ', '집중 집중…', '문은 닫았고…', '조금만 더…'],
  sneak: ['살금살금…', '쉿!', '거의 다 왔어…', '뭘 보는 거야…'],
  stare: ['흐음…?', '수상한데…', '빤히…', '방금 뭐였지?'],
  cold: ['등골이 오싹…', '누가 있나…?', '왜 이리 서늘해…'],
};
// 한 번 봐주는 힘이 나올 때 하는 말
const HIDE = { 'man-leaf': '저는 화분인데요', 'man-duke': '바람이었나…', 'man-sky': '야옹~', 'girl-crop': '배달 왔는데요~', 'girl-navy': '손님, 안전벨트요~' };
const BLOCK = { 'man-leaf': '따끔! 가시다!', 'man-duke': '무엄하다!', 'man-sky': '헤딩! 통!', 'girl-crop': '뱃살 통!', 'girl-navy': '착석해 주세요!' };
const idOf = (c) => `${c.who === 'man' ? 'man' : 'girl'}-${c.wear}`;

export class View {
  constructor(canvas) { this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.bot = 104; this.reset(); this.resize(); }
  reset() { Object.assign(this, { parts: [], pops: [], bubs: {}, shake: 0, jolt: 0, talk: 2.4, d: null, foot: 0, ghost: null, banner: null, open: 0, fake: null, overT: null, bump: 0, st: '', stare: 0, wob: 0, cold: 0 }); }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5); this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0, top = 62 + px('--sat');
    this.wide = this.vh < 480 && this.vw > this.vh;
    const bot = this.wide ? 4 : this.bot + px('--sab') - Math.max(0, 700 - this.vh) * 0.1;
    this.k = this.wide ? (this.vh - 8) / H : Math.min(this.vw / W, (this.vh - top - bot) / H, 1.6);
    this.ox = (this.vw - W * this.k) / 2; this.oy = this.wide ? 4 : top + Math.max(0, (this.vh - top - bot - H * this.k) * 0.45);
    this.baked = {};
  }
  // 화면 전체를 채우는 방. 자리(k, ox, oy)마다 한 번만 그려 둬요
  floor(name, k, ox, oy, path) {
    const b = this.baked[name]; if (b && b.k === k && b.ox === ox && b.oy === oy) return b.c;
    const c = document.createElement('canvas'); c.width = this.cv.width; c.height = this.cv.height; const g = c.getContext('2d'), s = k * this.dpr; g.setTransform(s, 0, 0, s, ox * this.dpr, oy * this.dpr);
    bake(g, -ox / k - 2, (this.vw - ox) / k + 2, -oy / k - 2, (this.vh - oy) / k + 2, path); this.baked[name] = { c, k, ox, oy }; return c;
  }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n, col) { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.5, v = 60 + Math.random() * 90; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, k, col, t: 0, d: 0.45 + Math.random() * 0.35, s: 4 + Math.random() * 5 }); } if (this.parts.length > 80) this.parts.splice(0, this.parts.length - 80); }
  pop(x, y, text, col, size = 18, d = 0.8) { this.pops.push({ x: clamp(x, 40, W - 40), y, text, col, size, t: 0, d, r: (Math.random() - 0.5) * 0.22 }); if (this.pops.length > 10) this.pops.shift(); }
  say(r, text, d = 1.4) { this.bubs[r] = { text, t: 0, d }; }
  event(e, s, me) {
    const L = s.look, S = s.sneak;
    if (e.k === 'go') this.say('look', '아무도 없지?', 1.6);
    if (e.k === 'turn') { this.jolt = 0.12; delete this.bubs.look; if (me === 'sneak') this.pop(CHAIR.x, 118, '휙!', '#ff5f74', 40, 0.7); }
    if (e.k === 'itch') { this.jolt = 0.34; if (me === 'sneak') this.pop(CHAIR.x + 62, 176, pick(['움찔', 'ㅋㅋ', '킁킁']), '#ffb347', 22, 0.7); }
    if (e.k === 'save') { this.fake = { t: 0, d: 1.5 }; this.say('sneak', HIDE[idOf(S)] || '야옹~', 1.7); const p = road((this.d ?? S.d) / s.len); this.burst(p.x, p.y - 50, 'star', 10, '#ffe27a'); this.pop(CHAIR.x, 96, '봐줬다!', '#59c3b5', 28, 1.1); }
    if (e.k === 'boing') { this.bump = 0.5; this.shake = 0.2; this.say('look', BLOCK[idOf(L)] || '통!', 1.3); this.burst(CHAIR.x + 50, 300, 'star', 12, '#ffe27a'); this.pop(CHAIR.x + 70, 262, '통!', '#59c3b5', 46, 0.8); }
    if (e.k === 'last') this.banner = { text: s.time > 5 ? '영상이 곧 끝나요!' : '', t: 0, d: 1.6 };
    if (e.k === 'over') { this.bubs = {}; this.pops = []; this.overT = this.t; this.did = {}; }
  }
  // 발소리. loud: 0~1.4. 몰래 보는 쪽은 이 글자로만 눈치채요
  step1(s, loud, me) {
    const p = road(s.sneak.d / s.len), q = s.sneak.d / s.len;
    if (me === 'look') { if (this.open < 0.4) this.pop(p.x + (Math.random() - 0.5) * 70, p.y - 34 + (Math.random() - 0.5) * 30, pick(['사각', '사각', '삐걱', '바스락']), '#fff', (13 + q * 15) * (0.75 + loud * 0.4), 0.75); return; }
    this.parts.push({ x: p.x, y: p.y, vx: -p.dx * 20, vy: -10, k: 'dust', col: 'rgba(255,255,255,.7)', t: 0, d: 0.4, s: 3 + loud * 3 });
  }
  step(dt, s) {
    this.t += dt; for (const k of ['shake', 'jolt', 'bump', 'wob']) this[k] = Math.max(0, this[k] - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'dust') p.vy += 220 * dt; p.vx *= 1 - dt * 2; } this.parts = this.parts.filter((p) => p.t < p.d);
    for (const p of this.pops) p.t += dt; this.pops = this.pops.filter((p) => p.t < p.d);
    if (this.banner && (this.banner.t += dt) > this.banner.d) this.banner = null; if (this.fake && (this.fake.t += dt) > this.fake.d) this.fake = null;
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s) return;
    const S = s.sneak; this.d = this.d == null || Math.abs(S.d - this.d) < 0.6 ? S.d : this.d + (S.d - this.d) * (1 - Math.exp(-dt * 7)); // 튕기거나 물러날 때는 쪼르르
    this.foot += ((s.phase === 'play' && S.v > 0.25 ? 1 : 0) - this.foot) * (1 - Math.exp(-dt * 14));
    const a = facing(s.look); this.open = s.phase === 'over' ? Math.min(1, this.open + dt * 5) : s.phase === 'count' ? 0 : clamp((a - 0.3) / 0.5, 0, 1); this.cold += ((s.phase === 'play' ? chill(s) : 0) - this.cold) * (1 - Math.exp(-dt * 4));
    const st = s.phase === 'play' ? s.look.st : ''; if (st !== this.st) { this.st = st; this.stare = 0; if (st === 'look' && !this.fake) { this.say('sneak', actOf(s).say, 1.2); this.talk = 2.4; if (S.v > 0.12) { const q = road(this.d / s.len); this.wob = 0.55; this.pop(q.x + (q.x > 230 ? -74 : 74), q.y - 34, '비틀!', '#ffb347', 27, 0.8); } } } // 겨우 멈췄으면 비틀!
    if (st === 'look' && this.stare < 0.85 && (this.stare += dt) >= 0.85) this.say('look', pick(SAY.stare), 1.3); // 오래 노려보면 한마디
    if (s.phase === 'play' && this.open > 0.9) this.ghost = this.d;
    if (s.phase === 'play' && (this.talk -= dt) <= 0) { this.talk = 2.6 + Math.random() * 2; const a0 = s.look.st; if (a0 === 'watch') Math.random() < 0.5 ? this.say('look', pick(this.cold > 0 ? SAY.cold : SAY.watch), 1.3) : this.say('sneak', S.d / s.len > 0.6 ? '거의 다 왔어…' : pick(SAY.sneak), 1.3); }
  }

  // ───────────── 게임 화면 ─────────────
  // o.me: 내 역할. 몰래 보는 쪽 화면에서는 등 뒤가 깜깜해요
  game(s, o) {
    const { g, dpr, k, t } = this, over = s.phase === 'over', el = over ? t - (this.overT ?? t) : 0, me = o.me, dark = me === 'look' ? 1 - this.open : 0;
    const sh = this.shake > 0 && !calm ? this.shake * 22 : 0, sx = Math.sin(t * 71) * sh, sy = Math.cos(t * 63) * sh;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.floor('game', k, this.ox, this.oy, true), 0, 0);
    g.setTransform(dpr * k, 0, 0, dpr * k, (this.ox + sx * k) * dpr, (this.oy + sy * k) * dpr); g.lineCap = g.lineJoin = 'round';
    const E = over ? this.ending(s, el) : null;
    this.monitor(E ? E.scr : 'show', E ? E.q : 1 - s.time / s.round);
    const a = E ? E.a : facing(s.look), p = road(this.d / s.len ?? 0), show = dark < 0.98;
    if (!over && me === 'sneak' && s.look.st === 'look') this.beam(1);
    if (show && !(E && E.front)) this.sneaker(s, p, E);
    if (dark > 0) this.night(dark, s);
    if (!over && me === 'look' && this.cold > 0) this.shiver(dark);
    this.watcher(s, a, E);
    if (E && E.front) this.sneaker(s, p, E);
    this.sparks();
    if (!over) {
      if (this.bubs.look) this.bubble(CHAIR.x + (a > 0.5 ? 0 : 84), a > 0.5 ? 158 : 186, this.bubs.look, a > 0.5 ? 0 : -34);
      if (this.bubs.sneak && show) this.bubble(p.x, p.y - 148, this.bubs.sneak, 0);
    } else for (const b of E.say) this.bubble(b.x, b.y, { text: b.text, t: b.t, d: 99 }, b.lean || 0, b.size);
    if (E?.big) { const q = E.big.t; if (q > 0) { g.save(); g.translate(W / 2, E.big.y); g.rotate(-0.03); const z = back(q / 0.28) * (1 + Math.sin(t * 9) * 0.012); g.scale(z, z); E.big.text.forEach((x, i) => this.outlined(x, 0, i * 50, E.big.size, E.big.col)); g.restore(); } }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.banner?.text && s.phase === 'play') this.strip(this.banner);
    if (s.phase === 'count') this.count(s, me);
    if (s.phase === 'play' && s.time > s.round - 0.8) this.big(me === 'sneak' ? '살금살금!' : '눈치 봐!', (s.round - s.time) / 0.8);
  }
  monitor(mode, q) {
    const { g, t } = this; screen(g, mode, t, q); if (mode === 'off') return;
    const c = mode === 'show' ? '255,190,170' : '210,240,255', gl = g.createRadialGradient(200, 120, 40, 200, 170, 230); gl.addColorStop(0, `rgba(${c},.34)`); gl.addColorStop(1, `rgba(${c},0)`); g.fillStyle = gl; g.fillRect(-40, 0, 480, 400);
  }
  beam(q) { const { g, t } = this, gr = g.createLinearGradient(0, 215, 0, 560); gr.addColorStop(0, 'rgba(255,240,150,.62)'); gr.addColorStop(1, 'rgba(255,240,150,.12)'); g.globalAlpha = q * (0.85 + Math.sin(t * 20) * 0.08); g.fillStyle = gr; g.beginPath(); g.moveTo(178, 214); g.lineTo(222, 214); g.lineTo(520, 620); g.lineTo(-120, 620); g.closePath(); g.fill(); g.globalAlpha = 1; }
  // 등골이 오싹: 상대가 가까이 왔어요. 등 뒤가 빨갛게 두근거리고, 가까울수록 빨리 뛰어요
  get beat() { return Math.pow(Math.max(0, Math.sin(this.t * (6 + this.cold * 7))), 3); }
  shiver(q) {
    const { g, t } = this, b = calm ? 0.5 : this.beat, c = 0.35 + this.cold * 0.65, x0 = -this.ox / this.k - 20, x1 = (this.vw - this.ox) / this.k + 20, y1 = (this.vh - this.oy) / this.k + 20, gr = g.createLinearGradient(0, y1, 0, y1 - 330);
    gr.addColorStop(0, `rgba(255,74,104,${(0.3 + b * 0.4) * c * q})`); gr.addColorStop(1, 'rgba(255,74,104,0)'); g.fillStyle = gr; g.fillRect(x0, y1 - 330, x1 - x0, 330);
    for (const s of [-1, 1]) for (const i of [0, 1]) { const x = CHAIR.x + s * (62 + i * 15 + Math.sin(t * 30 + i) * 1.4), y = CHAIR.y - 148 + i * 9; g.globalAlpha = q * c; line(g, [x, y, x + s * 6, y + 9, x, y + 18, x + s * 6, y + 27], 6.5); line(g, [x, y, x + s * 6, y + 9, x, y + 18, x + s * 6, y + 27], 3, '#9fdcff'); }
    g.save(); g.translate(CHAIR.x - 88, CHAIR.y - 58); g.scale(1 + b * 0.3, 1 + b * 0.3); heart(g, 0, 0, 19); fs(g, '#ff5f74', C.line, 3); g.restore(); g.globalAlpha = 1;
  }
  // 몰래 보는 쪽의 등 뒤: 깜깜하고, 마지막으로 본 자리만 어렴풋해요
  night(q, s) {
    const { g } = this, x0 = -this.ox / this.k - 20, x1 = (this.vw - this.ox) / this.k + 20, y1 = (this.vh - this.oy) / this.k + 20, gr = g.createRadialGradient(200, 150, 120, 200, 190, 330);
    gr.addColorStop(0, 'rgba(36,32,66,0)'); gr.addColorStop(0.5, 'rgba(36,32,66,.55)'); gr.addColorStop(1, 'rgba(36,32,66,.93)'); g.globalAlpha = q; g.fillStyle = gr; g.fillRect(x0, -this.oy / this.k - 20, x1 - x0, y1 + this.oy / this.k + 40);
    if (this.ghost != null && s.phase === 'play') { const p = road(this.ghost / s.len); g.globalAlpha = q * 0.26; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x, p.y - 84, 36, 0.35 * Math.PI, 0.65 * Math.PI, true); g.quadraticCurveTo(p.x - 27, p.y - 30, p.x - 21, p.y - 8); g.quadraticCurveTo(p.x, p.y + 4, p.x + 21, p.y - 8); g.quadraticCurveTo(p.x + 27, p.y - 30, p.x + 36 * Math.cos(0.35 * Math.PI), p.y - 84 + 36 * Math.sin(0.35 * Math.PI)); g.closePath(); g.fill(); g.globalAlpha = q * 0.75; g.font = `30px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', p.x, p.y - 84); }
    g.globalAlpha = 1;
  }

  watcher(s, a, E) {
    const { g, t } = this, c = s.look, j = this.jolt > 0;
    const p = { t, wear: c.wear, props: c.props, jolt: j && !calm, blink: c.st !== 'look' && (t * 0.9) % 3 < 0.12, puff: 0.3, fx: Math.sin(t * 3.4) * 0.8, fy: 0.3, eye: 'normal', mo: 'o', tilt: 0 };
    if (!E && c.st === 'watch') { p.nod = Math.max(0, Math.sin(t * 1.6)) * 0.2; p.fx = 0; }
    if (E) Object.assign(p, E.look);
    shadow(g, CHAIR.x, CHAIR.y - 2, 48); g.save(); g.translate(CHAIR.x + (this.bump > 0 ? Math.sin(t * 40) * this.bump * 9 : 0), CHAIR.y); g.scale(CHAIR.k, CHAIR.k); sitter(g, c.who, a, p); g.restore();
  }
  sneaker(s, p, E) {
    const { g, t } = this, c = s.sneak, L = s.look, seen = !E && L.st === 'look', warn = !E && L.st === 'turn', fast = c.v > 2.4, w = this.d * 2.7, fx = clamp(p.dx * 0.75, -0.75, 0.75);
    const o = { t, wear: c.wear, props: c.props, walk: w, step: this.foot, fx, fy: 0, blink: (t * 0.8 + 1) % 3 < 0.12, puff: 0.35, la: 2.0 + Math.sin(w) * 0.16, ra: -2.0 + Math.sin(w) * 0.16, over: true, lean: this.foot * 0.07 * Math.sign(p.dx || 1), eye: 'normal', mo: c.who === 'man' ? 'cat' : 'smile' };
    if (s.phase === 'count') { o.la = 0.3; o.ra = -1.9 + Math.sin(t * 5) * 0.1; }
    if (fast) { o.mo = 'open'; o.eye = 'squeeze'; } if (warn) { o.eye = 'scared'; o.mo = 'eek'; } const act = seen && !this.fake ? actOf(s) : null; if (seen) { o.sweat = true; o.fx = 0; act ? Object.assign(o, act.p) : ((o.eye = 'closed'), (o.mo = 'smile')); if (this.wob > 0) o.tilt = Math.sin(t * 22) * this.wob * 0.5; }
    let { x, y } = p, hop = 0; if (seen && !calm) x += Math.sin(t * 46) * (0.5 + this.stare * 1.3); // 오래 노려보면 더 부들부들
    if (E) { Object.assign(o, E.sneak); x += E.dx || 0; y += E.dy || 0; hop = E.hop || 0; }
    shadow(g, x, y, 26); g.save(); g.translate(x, y - hop); g.scale(SK, SK); if (this.wob > 0 && seen) g.rotate(Math.sin(t * 20) * this.wob * 0.22); stander(g, c.who, o); if (act) actProp(g, act, t); g.restore();
    if (this.fake && !E) for (const s1 of [-1, 1]) { g.save(); g.translate(x + s1 * 44, y - 40 + Math.sin(t * 5) * 3); g.rotate(s1 * 0.3); star(g, 0, 0, 8, t); fs(g, '#ffe27a', C.line, 1.6); g.restore(); }
  }

  // ───────────── 엔딩 ─────────────
  // 톡: 도착해서 뒤통수를 살짝. 시치미: 들켰거나 영상이 끝나서 화면을 끄고 일하는 척
  ending(s, el) {
    const once = (k, at, f) => { if (el >= at && !this.did?.[k]) { (this.did ||= {})[k] = 1; f(); } };
    if (s.winner === 'sneak') {
      const up = out3(el / 0.3), hit = el >= 0.42, after = el - 0.42, spin = out3((el - 0.95) / 0.35), head = { x: CHAIR.x + 24, y: 204 };
      once('hit', 0.42, () => { this.shake = 0.26; this.burst(head.x + 6, head.y - 16, 'star', 14, '#ffe27a'); this.pop(CHAIR.x - 58, 172, '톡!', '#ffd84d', 58, 0.6); this.onHit?.(); }); once('off', 0.8, () => this.onOff?.());
      const nod = hit ? Math.max(0, 1 - after * 2.4) : 0, air = el < 0.42 ? out3(el / 0.34) : 1 - Math.pow(clamp((after - 0.12) / 0.24, 0, 1), 2), swing = hit ? 1.42 : 1.9 + up * 0.95; // 폴짝 뛰어서 팔을 들었다가 살짝 톡
      return { scr: el < 0.8 ? 'show' : 'off', q: el < 0.8 ? 1 - s.time / s.round : (el - 0.8) / 0.3, a: spin, front: true, dx: -6 * up - (hit ? 6 : 0), dy: 0, hop: 138 * air,
        look: { nod, hold: el > 0.62, eye: el > 1 ? 'squeeze' : 'scared', mo: 'eek', sweat: el > 1.2, fx: 0.1, tilt: el > 1 ? Math.sin(this.t * 10) * 0.04 : 0 },
        sneak: { eye: el < 0.42 ? 'normal' : 'squeeze', mo: 'open', la: after < 0.5 ? swing : 1.5 + Math.sin(this.t * 13) * 0.22, ra: -0.6, over: true, step: 0, fx: -0.6, lean: -0.08, puff: 0.9 },
        big: { t: el - 0.72, y: 66, size: 47, col: '#ff5f74', text: ['누가 이상한거', '보래!!'] }, say: el > 1.7 ? [{ x: CHAIR.x - 92, y: 196, lean: 44, t: el - 1.7, text: '아얏! 안 볼게…' }] : [] };
    }
    const late = s.why === 'time', b = late ? 0.35 : 0.5, a = late ? 0 : 1 - out3((el - b) / 0.3), off = b + 0.4, work = off + 0.35;
    once('off', off, () => this.onOff?.()); once('work', work, () => this.onWork?.());
    const say = []; if (!late && el < b + 0.15) say.push({ x: CHAIR.x, y: 156, t: el, text: '헉, 언제 왔어!' }); if (late && el < off) say.push({ x: CHAIR.x + 92, y: 190, lean: -44, t: el, text: '다 봤다~!' }); if (el > work + 0.25) say.push({ x: CHAIR.x + 6, y: 168, t: el - work - 0.25, lean: 0, text: '저 일하고 있었는데요?', size: 19 }); const p = road(this.d / s.len); if (el > work + 1.1) say.push({ x: p.x, y: p.y - 150, t: el - work - 1.1, text: '…수상한데?' });
    return { scr: el < off ? 'show' : el < work ? 'off' : 'work', q: el < off ? 1 - s.time / s.round : el < work ? (el - off) / 0.25 : clamp((el - work) / 0.25, 0, 1), a, front: false,
      look: { eye: 'scared', mo: 'open', fx: 0, sweat: el < off + 0.2, type: el > work - 0.1, nod: el > work ? 0.12 + Math.sin(this.t * 13) * 0.08 : 0 },
      sneak: el < work + 0.6 ? { eye: 'scared', mo: 'eek', step: 0, sweat: !late } : { eye: 'closed', mo: 'eek', step: 0, la: 0.75, ra: -0.75, over: false, puff: 1, fx: -0.3, tilt: Math.sin(this.t * 2) * 0.06 + 0.1 },
      big: { t: el - work - 0.55, y: 512, size: 45, col: '#59c3b5', text: ['시치미 성공!'] }, say };
  }

  // ───────────── 글자와 말풍선 ─────────────
  sparks() {
    const { g } = this;
    for (const p of this.parts) { g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6); if (p.k === 'star') { star(g, p.x, p.y, p.s + 1, p.t * 5); fs(g, p.col, C.line, 1.4); } else { ell(g, p.x, p.y, p.s * (0.7 + p.t / p.d), p.s * (0.7 + p.t / p.d)); fs(g, p.col, null); } } g.globalAlpha = 1;
    for (const p of this.pops) { const q = Math.min(1, p.t / 0.1); g.save(); g.globalAlpha = Math.min(1, (p.d - p.t) * 5); g.translate(p.x, Math.max(24, p.y) - p.t * 14); g.rotate(p.r); g.scale(q * (1.2 - 0.2 * q), q); this.outlined(p.text, 0, 0, p.size, p.col, p.col === '#fff' ? 'rgba(255,255,255,0)' : '#fff'); g.restore(); }
  }
  bubble(x0, y, b, lean = 0, size = 17) {
    const { g } = this, q = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (q <= 0) return;
    g.font = `${size}px ${FONT}`; const w = g.measureText(b.text).width + 24, h = size + 13, x = clamp(x0, w / 2 + 6, W - w / 2 - 6), tx = clamp(x0 + lean - x, -w / 2 + 14, w / 2 - 14);
    g.save(); g.translate(x, y); g.scale(q, q); const tail = () => { g.beginPath(); g.moveTo(tx - 6, h / 2 - 3); g.lineTo(tx + 6, h / 2 - 3); g.lineTo(tx + lean * 0.15, h / 2 + 8); g.closePath(); };
    tail(); fs(g, '#fff', C.line, 2.4); rr(g, -w / 2, -h / 2, w, h, h / 2); fs(g, '#fff', C.line, 2.4); g.save(); tail(); g.translate(0, -2.4); fs(g, '#fff', null); g.restore(); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', outer = '#fff') {
    const { g } = this; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = outer; g.lineWidth = size * 0.38; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * (size < 32 ? 0.16 : 0.19); g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  strip(b) { const { g } = this, q = Math.min(1, b.t / 0.15) * Math.min(1, (b.d - b.t) / 0.2); if (q <= 0) return; g.save(); g.translate(this.vw / 2, this.oy + 172 * this.k); g.scale(q, q); g.font = `20px ${FONT}`; const w = g.measureText(b.text).width + 36; rr(g, -w / 2, -20, w, 40, 20); fs(g, '#ffe27a', C.line, 3); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore(); }
  count(s, me) {
    const { g } = this, pt = Math.min(s.pt, 3), n = Math.max(1, Math.ceil(pt - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001)), cx = this.vw / 2, cy = this.oy + H * this.k * 0.6, k = Math.min(1, this.vw / 350, (H * this.k) / 380);
    const T = me === 'sneak' ? ['뒤돌아보면 얼음!', '의자까지 몰래 가요'] : ['누가 몰래 와요!', '발소리 나면 휙!'], h = me === 'sneak' ? '짧게 누르면 살금, 오래 누르면 우다다!' : '톡 누르면 휙! 꾹 누르면 계속 노려봐요';
    g.font = `27px ${FONT}`; const w = Math.max(g.measureText(T[1]).width, 200) + 44;
    g.save(); g.translate(cx, cy - 96 * k); g.scale(k, k); rr(g, -w / 2, -44, w, 84, 24); fs(g, '#fff8ec', C.line, 3.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.line; g.font = `21px ${FONT}`; g.fillText(T[0], 0, -21); g.fillStyle = '#d8455d'; g.font = `27px ${FONT}`; g.fillText(T[1], 0, 13); g.restore();
    g.save(); g.translate(cx, cy + 74 * k); g.scale(k, k); g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30; rr(g, -hw / 2, -17, hw, 34, 17); fs(g, 'rgba(90,52,54,.88)', null); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h, 0, 1); g.restore();
    g.save(); g.translate(cx, cy + 4 * k); const z = (1.35 - 0.35 * Math.min(1, q * 5)) * k; g.scale(z, z); this.outlined(String(n), 0, 0, 84); g.restore();
  }
  big(txt, q) { const { g } = this; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.vw / 2, this.oy + H * this.k * 0.6); const s = (0.6 + Math.min(1, q * 6) * 0.5) * Math.min(1, this.k * 1.1); g.scale(s, s); this.outlined(txt, 0, 0, 60); g.restore(); }

  // ───────────── 첫 화면 ─────────────
  title(logo, floor, hair) { // 여자친구는 다른 게임처럼 승무원 복장, 몰래 보는 뽀글이만 까만 쫄쫄이 내복이에요 (사용자 결정)
    const { g, dpr, t, wide } = this, look = cast('peek', hair), vw = wide ? this.vw * 0.56 : this.vw, s = Math.min(vw / 390, this.vh / (wide ? 400 : 700), 1.5), top = Math.max(this.vh * (wide ? 0.14 : 0.085), 50 * s), y0 = top + (wide ? 84 : 102) * s, bottom = wide ? this.vh - 6 : (floor || this.vh * 0.64) - 8, k = Math.min((bottom - y0) / 408, vw / 340), ox = vw / 2 - 200 * k, oy = y0 - 8 * k;
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(this.floor('title', k, ox, oy, false), 0, 0); g.setTransform(dpr * k, 0, 0, dpr * k, ox * dpr, oy * dpr); g.lineCap = g.lineJoin = 'round';
    const u = t % 6.4, a = u < 2.6 ? 0 : u < 3.1 ? out3((u - 2.6) / 0.5) : u < 4.8 ? 1 : 1 - out3((u - 4.8) / 0.35), go = u < 2.7 ? u / 2.7 : 1, fade = u > 5.6 ? 1 - (u - 5.6) / 0.5 : u < 0.3 ? u / 0.3 : 1;
    this.monitor('show', (t * 0.02) % 1); if (a > 0.98) this.beam(0.8);
    const c = CHAIR; shadow(g, c.x, c.y - 2, 48); g.save(); g.translate(c.x, c.y); g.scale(c.k, c.k); sitter(g, 'man', a, { t, wear: 'naebok', props: [], fx: Math.sin(t * 3.4) * 0.8, fy: 0.3, eye: 'normal', mo: 'o', puff: 0.3, nod: Math.max(0, Math.sin(t * 1.6)) * 0.2 }); g.restore();
    const x = 336 - go * 26, y = 414 - go * 22, seen = a > 0.6; g.globalAlpha = clamp(fade, 0, 1); shadow(g, x, y, 26); g.save(); g.translate(x + (seen && !calm ? Math.sin(t * 46) * 0.6 : 0), y); g.scale(1.45, 1.45); stander(g, 'crew', { t, ...look.crew, walk: go * 11, step: go < 1 ? 1 : 0, fx: seen ? 0 : -0.6, la: 2, ra: -2, over: true, eye: seen ? 'scared' : 'normal', mo: seen ? 'eek' : 'smile', sweat: seen, puff: 0.4 }); g.restore(); g.globalAlpha = 1;
    if (seen && u < 4.7) this.bubble(c.x, 152, { text: '…누구야?', t: Math.min(1, u - 2.8), d: 9 }); else if (u > 0.6 && u < 2.4) this.bubble(c.x - 104, 196, { text: '아무도 없지?', t: Math.min(1, u - 0.6), d: 2.4 - 0.6 + 1 - Math.max(0, u - 1.6) }, 48);
    if (!logo) return; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const sz = 52 * s, put = []; [['이상한거', ['#ff7d8c', '#ff7d8c', '#ff7d8c', '#ffb347']], ['봤어 안봤어?', ['#7ed0c4', '#7ed0c4', '', '#ffd35c', '#ffd35c', '#ffd35c', '#ff7d8c']]].forEach(([w, col], r) => { const L = [...w], ws = L.map((c) => (c === ' ' ? 16 : c === '?' ? 32 : 51) * s), all = ws.reduce((a, b) => a + b, 0); let x = vw / 2 - all / 2; L.forEach((ch, i) => { if (ch !== ' ') put.push([ch, x + ws[i] / 2, top + (r * 60 - 10) * s + Math.sin(t * 2.4 + i * 0.7 + r) * 3.4 * s, [-0.08, 0.05, -0.04, 0.07, -0.05, 0.05, 0.12][i], col[i]]); x += ws[i]; }); });
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const each = (fn) => put.forEach(([ch, x, yy, a1, col]) => { g.save(); g.translate(x, yy); g.rotate(a1); fn(ch, col); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((ch) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); }); each((ch, col) => { g.fillStyle = col; g.fillText(ch, 0, 0); });
  }
}

// ───────────── 카드 속 작은 그림 ─────────────
export function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5), W1 = cv.clientWidth || r.width, H1 = cv.clientHeight || r.height; if (!W1) return null;
  const w = Math.round(W1 * dpr), h = Math.round(H1 * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W1, H1); g.lineCap = g.lineJoin = 'round'; return { g, w: W1, h: H1 };
}
export function tv(g, x, y, w, t, mode = 'show') { // 작은 모니터
  const h = w * 0.64; g.save(); g.translate(x, y); rr(g, -w / 2 - 4, -h / 2 - 4, w + 8, h + 8, 8); fs(g, '#3d3f5c', C.line, 2.4); g.save(); rr(g, -w / 2, -h / 2, w, h, 4); g.clip();
  if (mode === 'show') { mosaic(g, -w / 2, -h / 2, w, h, t, 9); badge(g, 0, 0, h * 0.3, t); } else { g.fillStyle = '#fdfdff'; g.fillRect(-w / 2, -h / 2, w, h); [0.35, 0.55, 0.45, 0.85].forEach((v, i) => { g.fillStyle = ['#ffb9c0', '#ffd873', '#9fd9f0', '#a9dfa5'][i]; g.fillRect(-w * 0.36 + i * w * 0.19, h * 0.36 - h * 0.7 * v, w * 0.12, h * 0.7 * v); }); }
  g.restore(); g.restore();
}
// 역할마다: 몰래 보는 쪽은 모니터 앞에서 힐끔, 다가가는 쪽은 까치발
export function portrait(cv, role, kit, t, live) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / 118, man = kit.who === 'man', small = !!cv.closest('.nx'); if (!live) t *= 0.3;
  if (role === 'look') {
    const u = t % 4, a = u < 2 ? 0 : 1; if (!small) tv(g, w / 2 + 38 * s, 34 * s, 58 * s, t); g.translate(w / 2 - (small ? 0 : 16 * s), h - 4 * s); const z = s * (kit.wear === 'bunny' && man ? 0.8 : man && kit.wear ? 0.94 : 1); g.scale(z, z);
    sitter(g, kit.who, small ? 1 : u < 2 ? 0 : u < 2.25 ? out3((u - 2) / 0.25) : u < 3.75 ? 1 : 1 - out3((u - 3.75) / 0.25), { t, wear: kit.wear, props: kit.props, fx: Math.sin(t * 3.4) * 0.7, fy: 0.2, eye: 'normal', mo: a ? 'o' : 'smile', puff: 0.3 }); return;
  }
  const z1 = kit.wear === 'bunny' && man ? s * 0.88 : s; g.translate(w / 2, h - 9 * s); g.scale(z1, z1); shadow(g, 0, 0, 17); const go = t % 2.4 < 1.7, k = t * 7;
  stander(g, kit.who, { t, wear: kit.wear, props: kit.props, walk: go ? k : 1.2, step: live ? 1 : 0, fx: -0.5, la: 2, ra: -2, over: true, eye: go ? 'normal' : 'scared', mo: go ? (man ? 'cat' : 'smile') : 'eek', puff: 0.35, blink: t % 3 < 0.12 });
}
export function resultPic(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, k = h / 146, L = s.look, S = s.sneak; g.translate(w / 2, h - 8 * k); g.scale(k, k);
  if (s.winner === 'sneak') {
    for (let i = 0; i < 6; i++) { const u = (t * 0.6 + i / 6) % 1; g.globalAlpha = Math.sin(u * Math.PI); star(g, -44 + Math.cos(t * 2 + i) * 40, -118 + Math.sin(t * 2 + i) * 9, 5.4, t); fs(g, '#ffe27a', C.line, 1.3); } g.globalAlpha = 1;
    g.save(); g.translate(-44, 0); g.scale(1.1, 1.1); sitter(g, L.who, 1, { t, wear: L.wear, props: L.props, hold: true, eye: 'squeeze', mo: 'eek', fx: 0.2, sweat: true, puff: 0.4 }); g.restore();
    g.save(); g.translate(56, 0); g.scale(1.22, 1.22); shadow(g, 0, 0, 17); stander(g, S.who, { t, wear: S.wear, props: S.props, fx: -0.5, la: 1.9 + Math.sin(t * 12) * 0.25, ra: -0.6, eye: 'happy', mo: 'open', puff: 0.8 }); g.restore(); return;
  }
  tv(g, -2, -92, 78, t, 'work'); g.save(); g.translate(-46, 0); g.scale(1.1, 1.1); sitter(g, L.who, 1, { t, wear: L.wear, props: L.props, eye: 'happy', mo: L.who === 'man' ? 'cat' : 'smile', fx: 0.3, puff: 0.4 }); g.restore();
  g.save(); g.translate(62, 0); g.scale(1.18, 1.18); shadow(g, 0, 0, 17); stander(g, S.who, { t, wear: S.wear, props: S.props, fx: -0.4, la: 0.75, ra: -0.75, eye: 'closed', mo: 'eek', puff: 1, tilt: Math.sin(t * 2) * 0.05 }); g.restore();
}
// 위쪽 막대. 다가가는 쪽은 의자까지 남은 걸음, 몰래 보는 쪽은 영상이 얼마나 남았는지
export function gauge(cv, s, me, d, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, x0 = 22, x1 = w - (me === 'sneak' ? 24 : 6), y = h / 2 + 2, sneak = me === 'sneak', f = clamp(sneak ? d / s.len : 1 - s.time / s.round, 0, 1), px = x0 + (x1 - x0) * f;
  rr(g, x0 - 8, y - 10, x1 - x0 + 16, 20, 10); fs(g, '#fff8ec', C.line, 3); g.save(); rr(g, x0 - 6.5, y - 8.5, x1 - x0 + 13, 17, 8.5); g.clip(); g.fillStyle = sneak ? '#ffb3bd' : '#ee3f4d'; g.fillRect(x0 - 8, y - 10, px - x0 + 8, 20); g.restore();
  if (sneak) { g.save(); g.translate(x1 + 4, y - 1); badge(g, 0, 0, 11, t); g.restore(); g.save(); g.translate(px, y + Math.sin(d * 2.7) * 1.4); (s.sneak.who === 'man' ? manHead : crewHead)(g, 14.5, { wear: s.sneak.wear, props: s.sneak.props, t: 0, eye: s.look.st === 'watch' || s.look.st === 'back' ? 'normal' : 'scared', mo: 'smile', fx: 0.4 }); g.restore(); return; }
  ell(g, px, y, 11, 11); fs(g, '#fff', C.line, 2.8); g.beginPath(); g.moveTo(px - 3, y - 5); g.lineTo(px + 5, y); g.lineTo(px - 3, y + 5); g.closePath(); fs(g, '#ee3f4d', null);
}
