// 옷방, 숫자를 말해 주는 여자친구, 판이 끝날 때 한 번 나오는 장면, 첫 화면 그림. 규칙(sim)은 읽기만 해요.
import { C, ell, fs, rr, line, heart, star, legs, arm, varsity, redJacket, manHead, crewHead, shadow, cloud } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { onBody, onHead, handOf, shod } from '../../js/props.js';
import { wears, HAIRS } from '../../js/goods.js';
import { CAST, cast } from '../../js/coats.js';
import { drawWear, drawCoin, FONT, TAU } from './cards.js';

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3), back = (q) => { q = clamp(q, 0, 1) - 1; return 1 + q * q * (2.7 * q + 1.7); };

// 사람 하나. 발밑이 원점. p: { t, wear, props, walk, moving, la, ra, up, eye, mo, fx, fy, blink, puff, mad(화난 정도), lean }
export function person(g, who, p) {
  const man = who === 'man', t = p.t || 0, w = p.walk || 0, suit = (man ? manSuit : crewSuit)(p.wear || ''), has = (k) => !!p.props?.includes(k), hop = p.moving ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 3 + (man ? 0 : 1)) * 0.8;
  const sleeve = suit?.sleeve || (man ? C.cream : C.red), hand = handOf(p.props, suit?.hand || C.skin), x = man ? 13 : 11.5; g.lineCap = g.lineJoin = 'round';
  g.save(); g.rotate(p.lean || 0);
  legs(g, w, p.moving, suit?.shoe || (man ? C.white : C.red), suit?.leg || (man ? '#4b5a7a' : '#f6cdb6'), man ? -14 : -13, man ? 7 : 5.5, shod(p.props), suit?.sock, suit?.strap);
  g.translate(0, -hop);
  const arms = () => { for (const [s, a] of [[-1, p.la ?? 0.35], [1, p.ra ?? -0.35]]) { suit?.wing?.(g, s * x, -30, a, p.up ? 13 : 9); arm(g, s * x, -30, a, p.up ? 13 : 9, sleeve, hand, has('watch') && s > 0, suit?.short); } };
  if (!p.up) arms(); if (suit) suit.body(g, t, p.fx || 0); else (man ? varsity : redJacket)(g); onBody(g, p.props); if (p.up) arms();
  const fx = p.fx || 0; g.translate(fx * 1.5, man ? -56 : -54); g.rotate(-(p.lean || 0) * 0.55);
  if (p.mad) { ell(g, 0, 2, 27, 26); g.fillStyle = `rgba(255,90,90,${0.16 * p.mad})`; g.fill(); }
  (man ? manHead : crewHead)(g, 23, { eye: p.eye || 'normal', mo: p.mo || (man ? 'cat' : 'smile'), fx, fy: p.fy || 0, blink: p.blink, t: t * 0.3, puff: p.puff || 0, chew: p.chew, wear: p.wear, props: p.props });
  if (p.props?.length) onHead(g, 23, p.props, who, fx);
  if (p.mad) { // 화난 눈썹, 이마의 표시, 콧김
    const X = fx * 4.6; for (const s of [-1, 1]) line(g, [X + s * 14, -7.4, X + s * 5, -1.6], 2.6, C.hairW);
    g.save(); g.translate(17, -21); g.scale(0.9 + Math.sin(t * 14) * 0.12, 0.9 + Math.sin(t * 14) * 0.12); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); line(g, [2, 6.4, 2.6, 2.6, 6.4, 2], 2.5, '#ff4a5c'); } g.restore();
    for (const s of [-1, 1]) for (const o of [0, 0.5]) { const q = (t * 1.6 + o) % 1; g.globalAlpha = (1 - q) * 0.95; cloud(g, s * (27 + q * 16), 9 - q * 7, 0.13 + q * 0.17, '#fff'); g.globalAlpha = 1; }
  }
  g.restore();
}
export const poof = (g, x, y, r, q) => { // 옷을 갈아입을 때 뿅
  if (q >= 1) return; g.save(); g.globalAlpha = 1 - q; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.3, d = r * (0.35 + ease(q) * 0.85); ell(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 1.1, r * 0.34 * (1 - q * 0.5), r * 0.34 * (1 - q * 0.5)); g.fillStyle = i % 3 ? '#fff' : '#ffe0e6'; g.fill(); } g.restore();
};
export function outlined(g, txt, x, y, size, fill = '#ff5f74', out = '#fff') {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = out; g.lineWidth = size * 0.34; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * 0.17; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
}
export function die(g, x, y, r, n, a = 0, col = '#ff8fa3') { // 8면 주사위
  g.save(); g.translate(x, y); g.rotate(a); g.lineJoin = 'round'; const P = Array.from({ length: 6 }, (_, i) => [Math.sin((i / 6) * TAU) * r * (i % 3 ? 0.94 : 1.06), -Math.cos((i / 6) * TAU) * r * (i % 3 ? 1 : 1.1)]), path = (l) => { g.beginPath(); l.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); };
  path(P); fs(g, col, C.line, r * 0.12); path([P[0], P[2], P[4]]); fs(g, '#fff6f0', C.line, r * 0.08); g.rotate(-a * 0.4);
  g.fillStyle = C.line; g.font = `${r * (n > 9 ? 0.92 : 1.08)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, r * 0.1); g.restore();
}

export class View {
  constructor(canvas, fx) { this.cv = canvas; this.g = canvas.getContext('2d'); this.fcv = fx; this.f = fx.getContext('2d'); this.t = 0; this.fly = []; this.resize(); }
  resize() {
    const d = (this.dpr = Math.min(devicePixelRatio || 1, 2.5)); this.vw = innerWidth; this.vh = innerHeight; const w = Math.round(this.vw * d), h = Math.round(this.vh * d);
    for (const c of [this.cv, this.fcv]) if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    this.wide = this.vh < 480 && this.vw > this.vh;
  }
  step(dt) { this.t += dt; for (const p of this.fly) p.t += dt; this.fly = this.fly.filter((p) => p.t < p.d); }

  // 코인이 a에서 b로 날아가요 (화면 좌표)
  coins(a, b, n, wait = 0) { if (!a || !b || calm) return; for (let i = 0; i < Math.min(7, n); i++) this.fly.push({ a, b, t: -wait - i * 0.055, d: 0.5 + Math.random() * 0.1, h: 26 + Math.random() * 30, r: 8 }); }
  drawFx() {
    const { f, dpr } = this; if (!this.fly.length && !this.dirty) return; f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, this.vw, this.vh); this.dirty = this.fly.length > 0;
    for (const p of this.fly) { if (p.t < 0) continue; const q = p.t / p.d, e = q * q * (3 - 2 * q); drawCoin(f, p.a.x + (p.b.x - p.a.x) * e, p.a.y + (p.b.y - p.a.y) * e - Math.sin(q * Math.PI) * p.h, p.r); }
  }

  // 옷방 배경: 줄무늬 벽, 위쪽 봉에 걸린 옷들. rail이 없으면 봉은 빼요
  room(rail) {
    const { g, dpr, vw, vh, t } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round'; g.fillStyle = '#ffe9e2'; g.fillRect(0, 0, vw, vh); g.fillStyle = '#ffdfd8'; for (let x = 0; x < vw; x += 52) g.fillRect(x, 0, 26, vh);
    if (rail == null) return; line(g, [-10, rail, vw + 10, rail], 9); line(g, [-10, rail - 0.6, vw + 10, rail - 0.6], 4.6, '#e9b27c');
    const list = [3, 5, 1, 7, 4, 2, 6]; for (let i = 0, x = 26; x < vw; x += 54, i++) { g.save(); g.translate(x, rail); if (!calm) g.rotate(Math.sin(t * 1.4 + i * 1.7) * 0.05); line(g, [0, -2, 0, 7], 2.4); g.translate(0, 27); g.scale(0.92, 0.92); drawWear(g, list[i % 7], t); g.restore(); }
  }
  floor(y) { const { g, vw, vh } = this; g.fillStyle = '#e9bf92'; g.fillRect(0, y, vw, vh - y); line(g, [0, y, vw, y], 3); for (let i = 1; i < 7; i++) line(g, [0, y + i * i * 9, vw, y + i * i * 9], 1.6, '#d6a675'); }

  // ───────── 게임 중: 여자친구가 숫자를 말해 줘요. box는 그릴 자리 ─────────
  table(s, box, word) {
    const { g, t } = this, { x, y, w, h } = box; const cx = x + w / 2, roll = s.phase === 'deal' && s.el < 1.3, big = h >= 84, rail = h >= 176, off = rail ? 50 : 3, full = h - off - 46 > 107 * 1.5, z = full ? Math.min((h - off - 46) / 107, w * 0.0054, 2.6) : clamp((h - off - 34) / 64, 0.6, 1.5), foot = y + off + 107 * z + (full ? (h - off - 46 - 107 * z) * 0.6 : 0), gx = x + w * 0.2; this.room(rail ? y + 8 : null);
    if (big) {
      const talk = (s.phase === 'deal' && !roll) || s.phase === 'hit', bored = s.phase === 'open' || s.phase === 'bet';
      g.save(); g.beginPath(); g.rect(x - 60, y - 30, w + 120, h + 30); g.clip(); g.translate(gx, foot - (roll && !calm ? Math.abs(Math.sin(t * 11)) * 4 : 0)); g.scale(z * 1.18, z * 1.18);
      person(g, 'crew', { t, fx: 0.55, fy: bored ? 0.5 : 0, eye: s.phase === 'show' ? 'happy' : 'normal', mo: roll ? 'o' : talk && Math.sin(t * 13) > 0 && s.el < 2.4 ? 'open' : 'smile', blink: (t * 0.8) % 3 < 0.12, puff: 0.3, ra: roll ? -2.2 : -0.35, up: roll }); g.restore();
    }
    const bw = big ? Math.min(w * 0.56, 290) : Math.min(w * 0.6, 250), bh = big ? Math.min(h - off - 12, full ? 150 : 128) : h - 6, bx = big ? gx + Math.max(38 * z, w * 0.165) : x + w - bw - 10, top = full ? foot - 107 * z * 0.62 - bh / 2 : big ? y + off + (h - off - bh) * 0.4 : y + 3, my = top + bh / 2;
    if (big) { g.beginPath(); g.moveTo(bx + 5, my - 8); g.lineTo(bx - 14 * z, my + 4); g.lineTo(bx + 5, my + 8); g.closePath(); fs(g, '#fff', C.line, 3); } rr(g, bx, top, bw, bh, Math.min(24, bh / 2)); fs(g, '#fff', C.line, 3); if (big) { g.beginPath(); g.moveTo(bx + 8, my - 9); g.lineTo(bx - 9 * z, my + 4); g.lineTo(bx + 8, my + 7); g.closePath(); fs(g, '#fff', null); }
    const n = roll ? 5 + ((t * 17) | 0) % 8 : s.limit, pop = roll ? 1 : 1 + Math.max(0, 1 - (s.phase === 'deal' ? s.el - 1.3 : 1) * 3) * 0.35, small = bh < 58, r = Math.min(bh * (small ? 0.36 : bh < 110 ? 0.275 : 0.31), bw * 0.155);
    const f = Math.min(r * 0.98, bw * 0.128), dy = small ? my : top + bh * (bh < 110 ? 0.63 : 0.62); g.font = `${f}px ${FONT}`; const tw = g.measureText('번까지만!').width, dx = bx + (bw - tw - r * 2.05) / 2 + r * 0.87;
    die(g, dx, dy, r * pop, n, roll && !calm ? Math.sin(t * 19) * 0.5 : 0); g.fillStyle = C.line; g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = `${f}px ${FONT}`; g.fillText('번까지만!', dx + r * 1.18, dy + r * 0.08);
    if (!small) { g.textAlign = 'center'; g.font = `${Math.min(17, bh * 0.2)}px ${FONT}`; g.fillStyle = '#b0565f'; g.fillText(word, bx + bw / 2, top + bh * (bh < 110 ? 0.18 : 0.2)); }
  }

  // ───────── 판이 끝날 때 한 번만: 여자친구 폭발 (라운드마다 나오지 않아요, 사용자 결정) ─────────
  angry(q, losers, text) {
    const { g, t, vw, vh, wide } = this, k = Math.min(vw / 390, vh / 700, 1.5) * (wide ? 1.5 : 1), y = wide ? vh * 0.92 : vh * 0.68, cx = vw / 2, boom = clamp((q - 0.18) / 0.12, 0, 1); this.room(null); this.floor(y - 26 * k);
    if (!calm && boom) g.translate(Math.sin(t * 63) * 5 * (1 - q), Math.cos(t * 51) * 3 * (1 - q));
    g.save(); g.globalAlpha = boom * 0.9; g.translate(cx, y - 100 * k); for (let i = 0; i < 18; i++) { g.rotate(TAU / 18); g.beginPath(); g.moveTo(0, 0); g.lineTo(-40 * k, -900); g.lineTo(40 * k, -900); g.closePath(); g.fillStyle = i % 2 ? '#ff9aa4' : '#ffc3a8'; g.fill(); } g.restore();
    const list = losers.slice(0, 4), side = Math.min(124 * k, vw * 0.33);
    g.save(); g.translate(cx, y); const z = k * (1.75 + 0.42 * back(boom)); g.scale(z, z); shadow(g, 0, 0, 17); person(g, 'crew', { t, eye: boom ? 'squeeze' : 'closed', mo: boom ? 'open' : 'sad', mad: 0.4 + boom * 0.6, puff: 1, la: boom ? 2.2 + Math.sin(t * 30) * 0.12 : 0.5, ra: boom ? -2.2 - Math.sin(t * 30 + 1) * 0.12 : -0.5, up: !!boom }); g.restore();
    list.forEach((x, i) => { const s = i % 2 ? 1 : -1, px = cx + s * (side + (i > 1 ? 34 * k : 0)), py = y + (18 + (i > 1 ? 40 : 0)) * k; g.save(); g.translate(px, py); g.scale(1.25 * k, 1.25 * k); shadow(g, 0, 0, 16); person(g, x.who, { t, wear: x.wear, props: x.props, fx: -s * 0.6, eye: boom ? 'cry' : 'normal', mo: boom ? 'eek' : 'o', lean: s * boom * 0.1, la: boom ? 1.9 : 0.35, ra: boom ? -1.9 : -0.35, up: !!boom }); g.restore(); });
    for (let i = 0; i < 6; i++) { const a = -2.6 + i * 0.42, d = (90 + 160 * ease(q)) * k; g.save(); g.globalAlpha = boom * clamp((1 - q) * 4, 0, 1); g.translate(cx + Math.cos(a) * d, y - 120 * k + Math.sin(a) * d * 0.9); g.rotate(t * 3 + i); g.scale(k, k); drawWear(g, i + 1, t); g.restore(); } // 옷들이 휙
    if (boom) { const b = back(boom), size = Math.min(50 * k, vw * 0.125); g.save(); g.translate(cx, wide ? 40 : y - 312 * k); g.scale(b, b); g.rotate(-0.04); outlined(g, '또 갈아입어?!', 0, 0, size, '#ff4a5c'); g.restore(); outlined(g, text, cx, wide ? vh - 24 : y + 104 * k, Math.min(23 * k, vw * 0.058), '#fff', C.line); }
  }
  // ───────── 이긴 사람이 마음대로 갈아입기 ─────────
  dress(win, t0, name) {
    const { g, vw, vh, wide } = this, k = Math.min(vw / 390, vh / 700, 1.5) * (wide ? 1.35 : 1), y = wide ? vh * 0.88 : vh * 0.66; this.room(wide ? null : Math.max(30, y - 390 * k)); this.floor(y - 34 * k); booth(g, vw / 2, y, 1.9 * k, win, t0);
    const n = Math.floor(t0 / BEAT) + 1; outlined(g, `${name} 마음대로!`, vw / 2, wide ? 34 : y - 268 * k, Math.min(38 * k, vw * 0.1), '#ff7d8c'); outlined(g, `${n}번째 갈아입는 중~`, vw / 2, wide ? vh - 22 : y + 74 * k, Math.min(25 * k, vw * 0.064), '#fff', C.line);
    if (!calm) for (let i = 0; i < 22; i++) { const q = (t0 * 0.32 + i * 0.137) % 1, x = ((i * 0.381) % 1) * vw + Math.sin(t0 * 2 + i) * 14; g.save(); g.translate(x, q * vh * 1.05 - 20); g.rotate(t0 * 2 + i); g.fillStyle = ['#ff8fa3', '#ffd84d', '#8fdcca', '#8fcaf3', '#c3a9ef'][i % 5]; g.fillRect(-4, -6, 8, 12); g.restore(); }
  }

  // ───────── 게임 첫 화면 ─────────
  title(logo, hair, floor) { // 두 사람은 늘 양복에 롱코트와 승무원 복장, 색만 게임마다 달라요 (사용자 요청). 이 게임의 뽀글이는 코트 색을 자꾸 바꿔 입어요
    const { g, vh, t, wide } = this, vw = wide ? this.vw * 0.55 : this.vw, k = Math.min(vw / 390, vh / (wide ? 400 : 720), 1.5), u = wide ? Math.min(vw / 420, vh / 420, 1.5) : Math.min(vw / 390, vh / 720, 1.5), top = wide ? 34 * u : Math.max(48 * u, vh * 0.08), tight = !wide && floor < top + 270 * u, y = wide ? vh - 26 : tight ? floor + 10 : Math.min(vh * 0.62, Math.max((floor || vh) - 20 * k, top + 270 * u));
    this.room(wide ? null : top + 142 * u); this.floor(y - 30 * k);
    const z = Math.min(1.6 * k, (y - top - (wide ? 134 : 196) * u) / 82), n = Math.floor(t / 1.25), q = (t % 1.25) / 1.25, list = Object.keys(CAST), wear = cast(list[(n * 5 + 6) % list.length]).man.wear, tap = Math.max(0, Math.sin(t * 9));
    if (!tight) { // 낮은 화면에서는 둘이 버튼에 가려져서 옷걸이만 보여요
      g.save(); g.translate(vw / 2 - 48 * z, y); g.scale(z, z); shadow(g, 0, 0, 17); person(g, 'man', { t, wear, la: 2 + Math.sin(t * 6) * 0.15, ra: -0.7, up: true, fx: 0.3, eye: 'sparkle', mo: 'open' }); poof(g, 0, -34, 34, q * 2.4); g.restore();
      g.save(); g.translate(vw / 2 + 48 * z, y); g.scale(z, z); shadow(g, 0, 0, 16); person(g, 'crew', { t, ...cast('hit', hair).crew, fx: -0.7, fy: 0.2, eye: q < 0.4 ? 'normal' : 'closed', mo: 'sad', puff: 0.9, la: 0.9, ra: -0.9, lean: tap * 0.015 }); g.restore();
      const say = ['또?', '아직이야?', '몇 번째야?', '그게 그거…'][n % 4], bx = vw / 2 + 62 * z, by = y - 98 * z, pop = back(q * 5); g.save(); g.translate(bx, by); g.scale(pop, pop); g.font = `17px ${FONT}`; const w = g.measureText(say).width + 24; for (const o of [0, 1]) { g.beginPath(); g.moveTo(-8, 10); g.lineTo(-10, 25 - o * 4); g.lineTo(4, 12); g.closePath(); fs(g, '#fff', o ? null : C.line, 2.6); if (!o) { rr(g, -w / 2, -16, w, 32, 16); fs(g, '#fff', C.line, 2.6); } } g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(say, 0, 1); g.restore();
    }
    if (!logo) return; outlined(g, '변덕쟁이 남자친구는', vw / 2, top, 29 * u, '#ffe27a');
    const rows = [['몇 번 옷을', 45, 47], ['갈아입을까?', 49, 102]], col = ['#ff7d8c', '#ffb347', '#59c3b5']; g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const all = rows.flatMap(([txt, sz, dy]) => { g.font = `${sz * u}px ${FONT}`; const ws = [...txt].map((ch) => g.measureText(ch).width + 2.5 * u), sum = ws.reduce((a, b) => a + b, 0); let x = vw / 2 - sum / 2; return [...txt].map((ch, i) => { const o = { ch, sz: sz * u, x: x + ws[i] / 2, y: top + dy * u + Math.sin(t * 2.4 + i * 0.7) * 3 * u, r: [-0.05, 0.04, -0.03, 0.05][i % 4] }; x += ws[i]; return o; }); }).filter((o) => o.ch !== ' ');
    const each = (fn) => all.forEach((o, i) => { g.save(); g.translate(o.x, o.y); g.rotate(o.r); g.font = `${o.sz}px ${FONT}`; fn(o, i); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((o) => { g.strokeStyle = st; g.lineWidth = o.sz * lw; g.strokeText(o.ch, 0, 0); }); each((o, i) => { g.fillStyle = col[i % 3]; g.fillText(o.ch, 0, 0); });
  }
}

const BEAT = 0.95; // 이긴 사람이 옷을 바꾸는 빠르기
// 거울 앞 동그란 단 위에서 옷을 계속 갈아입어요. (x, y)는 발밑
function booth(g, x, y, z, win, t) {
  const n = Math.floor(t / BEAT), q = (t % BEAT) / BEAT, list = wears(win.who), at = (i) => list[(i * 5 + 3 + win.big) % list.length].k, man = win.who === 'man', pose = [[2, -0.6], [0.6, -2], [2.1, -2.1], [1.2, -1.2]][n % 4];
  g.save(); g.translate(x, y); g.scale(z, z); g.lineJoin = 'round';
  rr(g, -46, -104, 92, 108, 34); fs(g, '#fff', C.line, 2.6); rr(g, -40, -98, 80, 102, 29); fs(g, '#dff3fb', C.line, 1.8); line(g, [-28, -60, -12, -84], 3, '#fff'); line(g, [-26, -44, -2, -80], 2, '#fff'); // 거울
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 66, -112); g.lineTo(s * 40, -112); g.quadraticCurveTo(s * 50, -64, s * 45, 6); g.lineTo(s * 72, 6); g.quadraticCurveTo(s * 64, -56, s * 66, -112); g.closePath(); fs(g, '#ff9fb0', C.line, 2.4); line(g, [s * 55, -108, s * 58, -50, s * 58, 2], 1.6, '#e8798c'); } // 커튼
  rr(g, -72, -120, 144, 13, 6); fs(g, '#ffd84d', C.line, 2.4); ell(g, 0, 5, 40, 10); fs(g, '#d98ba0', C.line, 2.4); ell(g, 0, 1, 40, 10); fs(g, '#ffd8df', C.line, 2.4);
  g.save(); if (!calm) { const h = Math.sin(clamp(q * 2, 0, 1) * Math.PI) * 7; g.translate(0, -h); g.scale(1 + (q < 0.15 ? 0.1 : 0), 1 - (q < 0.15 ? 0.08 : 0)); }
  const hair = HAIRS[n % HAIRS.length].k; person(g, win.who, { t, wear: at(n), props: man || !hair ? [] : [hair], la: pose[0], ra: pose[1], up: true, fx: Math.sin(t * 2) * 0.4, eye: n % 3 === 1 ? 'sparkle' : 'happy', mo: n % 3 === 2 ? 'tongue' : 'open', puff: 0.4 }); g.restore();
  poof(g, 0, -36, 38, q * 2.6);
  for (let i = 0; i < 5; i++) { const o = (t * 0.6 + i / 5) % 1, a = i * 1.9; g.globalAlpha = Math.sin(o * Math.PI); star(g, Math.cos(a) * 56, -58 + Math.sin(a * 1.3) * 42 - o * 10, 5.5, t * 2 + i); fs(g, '#ffd84d', C.line, 1.4); } g.globalAlpha = 1; g.restore();
}

// ───────── 창 속 작은 그림 ─────────
export function fit(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null; const w = Math.round(r.width * d), h = Math.round(r.height * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(d, d); return { g, w: r.width, h: r.height };
}
export function portrait(cv, who, t, o = {}) {
  const f = fit(cv); if (!f) return; const { g } = f, s = f.h / 124, on = o.on; g.translate(f.w / 2, f.h - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  person(g, who, { t, ...o.fit, la: on ? 2 + Math.sin(t * 7) * 0.15 : 0.35, ra: on ? -0.7 : -0.35, up: on, fx: Math.sin(t * 1.2) * 0.35, eye: on ? 'happy' : 'normal', mo: on ? 'open' : who === 'man' ? 'cat' : 'smile', blink: t % 3 < 0.12, puff: 0.3 });
}
// 얼굴만. mood: '' | happy | sad | think | out
export function headshot(cv, who, kit, t, mood = '') {
  const f = fit(cv); if (!f) return; const { g, w, h } = f, bunny = kit?.wear === 'bunny', R = h * (bunny ? 0.25 : 0.29); g.lineCap = g.lineJoin = 'round'; g.translate(w / 2, h * (bunny ? 0.68 : 0.62)); if (mood === 'out') g.globalAlpha = 0.45;
  const o = { happy: { eye: 'happy', mo: 'open' }, sad: { eye: 'cry', mo: 'sad' }, out: { eye: 'closed', mo: 'sad' }, think: { eye: 'normal', mo: 'o', fy: -0.8, fx: Math.sin(t * 2.4) * 0.8 } }[mood] || {};
  (who === 'man' ? manHead : crewHead)(g, R, { ...o, wear: kit?.wear, props: kit?.props, t: 0, blink: (t + w) % 3.4 < 0.12 }); if (kit?.props?.length) { g.save(); g.scale(R / 23, R / 23); onHead(g, 23, kit.props, who, 0); g.restore(); }
}
export function ending(cv, win, t) {
  const f = fit(cv); if (!f) return; const { g, w, h } = f; g.lineCap = g.lineJoin = 'round'; rr(g, 2, 2, w - 4, h - 4, 20); g.save(); g.clip(); g.fillStyle = '#ffe9e2'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffdfd8'; for (let x = 0; x < w; x += 44) g.fillRect(x, 0, 22, h); g.fillStyle = '#e9bf92'; g.fillRect(0, h * 0.84, w, h); line(g, [0, h * 0.84, w, h * 0.84], 2.4);
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { g.save(); g.translate(w / 2 + s * (h * 0.72 + i * 46), h * 0.42 + i * 22 + Math.sin(t * 3 + i + s) * 4); g.rotate(Math.sin(t * 2 + i * 2 + s) * 0.2); drawWear(g, [1, 5, 3, 6][(s > 0 ? 2 : 0) + i], t); g.restore(); }
  booth(g, w / 2, h * 0.9, h / 134, win, t); g.restore(); rr(g, 2, 2, w - 4, h - 4, 20); fs(g, null, C.line, 3);
}
export { C, heart, star, line, fs, drawCoin };
