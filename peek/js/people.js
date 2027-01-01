// 몰래 보는 사람(의자에 앉은 뒷모습과 휙 돌아본 앞모습)과 살금살금 다가가는 사람. 얼굴과 옷은 공용 그림을 쓰고 자세만 여기서 정해요.
import { C, ell, fs, rr, line, star, legs, arm, varsity, redJacket, manHead, crewHead } from '../../js/art.js';
import { manSuit, crewSuit, hoodBack, hasHat, crewHat } from '../../js/outfits.js';
import { armyCap } from '../../js/army.js';
import { hairBehind } from '../../js/hair.js';
import { dayHat } from '../../js/closet.js';
import { onBody, onHead, handOf, shod } from '../../js/props.js';
import { hairOf } from '../../js/goods.js';

const TAU = Math.PI * 2, SOLE = { shoes: '#ffd84d', cleats: '#ff6b5e', flats: '#b9784a' }; // 앉아 있을 때 보이는 신발 색
export const suitOf = (who, k) => (who === 'man' ? manSuit : crewSuit)(k || '');
const HOOD = { lion: '#ffca5f', bear: '#a9d8f2', bunny: '#fffaf6', bird: '#4fbcc4', leaf: '#a9d24f' }; // 후드를 쓴 옷

// ───────────── 뒤통수 ─────────────
const BACK = [[-0.78, -0.42, 0.27], [0.78, -0.42, 0.27], [-0.62, -0.78, 0.31], [0.62, -0.78, 0.31], [-0.22, -1.0, 0.33], [0.24, -1.0, 0.33], [-0.72, -0.08, 0.24], [0.72, -0.08, 0.24], [-0.4, -0.5, 0.34], [0.4, -0.52, 0.34], [0, -0.7, 0.36], [-0.42, -0.04, 0.29], [0.42, -0.06, 0.29], [0, -0.22, 0.36], [-0.2, 0.18, 0.24], [0.22, 0.17, 0.24]];
function curl(g, x, y, r, a) {
  g.beginPath();
  for (let i = 0; i <= 11; i++) { const q = i / 11, rad = r * (0.72 - q * 0.55), an = a + q * 4.6; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rad, y + Math.sin(an) * rad); }
  g.strokeStyle = C.hairMLight; g.lineWidth = r * 0.17; g.lineCap = 'round'; g.stroke();
}
function manBack(g, R, { wear = '', t = 0 }) {
  const lw = R * 0.085;
  if (HOOD[wear]) {
    hoodBack(g, R, wear, 0, t);
    if (wear === 'lion') for (const s of [-1, 1]) { ell(g, s * R * 0.78, -R * 1.06, R * 0.27, R * 0.27); fs(g, HOOD.lion, C.line, lw); }
    if (wear === 'bird') for (const a of [-0.4, 0, 0.4]) { g.save(); g.translate(0, -R * 1.3); g.rotate(a); ell(g, 0, -R * 0.16, R * 0.1, R * 0.24); fs(g, HOOD.bird, C.line, lw * 0.8); g.restore(); }
    line(g, [0, -R * 1.2, R * 0.03, -R * 0.2, 0, R * 0.8], lw * 0.7, 'rgba(90,52,54,.28)'); // 후드 가운데 박음질
    return;
  }
  for (const s of [-1, 1]) { ell(g, s * R * 0.95, R * 0.12, R * 0.16, R * 0.2); fs(g, C.skin, C.line, lw); }
  ell(g, 0, R * 0.1, R * 0.93, R * 0.8); fs(g, C.skin, C.line, lw); // 목덜미
  g.beginPath(); g.moveTo(-R * 0.94, 0); g.bezierCurveTo(-R * 1.0, -R * 1.06, R * 1.0, -R * 1.06, R * 0.94, 0); g.quadraticCurveTo(R * 0.84, R * 0.5, R * 0.42, R * 0.6); g.quadraticCurveTo(0, R * 0.72, -R * 0.42, R * 0.6); g.quadraticCurveTo(-R * 0.84, R * 0.5, -R * 0.94, 0); g.closePath(); fs(g, C.hairMSide, C.line, lw * 0.8);
  const bob = (i) => Math.sin(t * 9 + i * 1.7) * R * 0.018;
  for (const pass of [0, 1]) BACK.forEach(([x, y, r], i) => { ell(g, x * R, y * R + bob(i), r * R + (pass ? 0 : lw), r * R + (pass ? 0 : lw)); fs(g, pass ? C.hairM : C.line, null); });
  ell(g, 0, -R * 0.42, R * 0.72, R * 0.6); fs(g, C.hairM, null);
  BACK.forEach(([x, y, r], i) => curl(g, x * R, y * R + bob(i), r * R, i * 1.3));
  if (wear === 'duke') hoodBack(g, R, wear, 0, t);
  if (wear === 'army') armyCap(g, R, 0, true);
}
function crewBack(g, R, { wear = '', props, t = 0 }) {
  const lw = R * 0.085, hair = hairOf(props), perm = hair === 'hair-curl', col = perm ? '#63423d' : C.hairW, hi = perm ? '#a37567' : C.hairWLight;
  if (hair) hairBehind(g, R, hair, 0, t);
  else for (const s of [-1, 1]) { ell(g, s * R * 0.97, R * 0.1, R * 0.14, R * 0.17); fs(g, C.skin, C.line, lw); ell(g, s * R, R * 0.3, R * 0.07, R * 0.07); fs(g, '#fffdf6', C.line, lw * 0.5); }
  if (!hair) { ell(g, 0, R * 0.26, R * 0.84, R * 0.66); fs(g, C.skin, C.line, lw); }
  g.beginPath(); g.moveTo(-R * 1.02, 0); g.bezierCurveTo(-R * 1.1, -R * 1.46, R * 1.1, -R * 1.46, R * 1.02, 0);
  if (hair) { g.bezierCurveTo(R * 1.12, R * 0.5, R * 1.1, R * 0.9, R * 0.96, R * 1.16); g.quadraticCurveTo(0, R * 1.36, -R * 0.96, R * 1.16); g.bezierCurveTo(-R * 1.1, R * 0.9, -R * 1.12, R * 0.5, -R * 1.02, 0); } else { g.quadraticCurveTo(R * 0.96, R * 0.62, 0, R * 0.74); g.quadraticCurveTo(-R * 0.96, R * 0.62, -R * 1.02, 0); }
  g.closePath(); fs(g, col, C.line, lw);
  if (hair) for (const x of [-0.62, -0.24, 0.18, 0.58]) { const p = []; for (let i = 0; i <= 10; i++) p.push((x + (perm ? Math.sin(i * 1.3 + x * 4) * 0.075 : 0)) * R, (-0.34 + i * 0.142) * R); line(g, p, lw * 0.85, hi); }
  else { line(g, [-R * 0.62, R * 0.3, -R * 0.5, -R * 0.1, -R * 0.2, -R * 0.36], lw, hi); line(g, [R * 0.62, R * 0.3, R * 0.5, -R * 0.1, R * 0.2, -R * 0.36], lw, hi); }
  const hat = hasHat(wear);
  if (!hair) { // 똥머리와 빨간 리본
    const y = hat ? -R * 0.18 : -R * 0.62; ell(g, 0, y, R * 0.46, R * 0.42); fs(g, col, C.line, lw); line(g, [-R * 0.22, y - R * 0.06, 0, y - R * 0.24, R * 0.22, y - R * 0.04], lw * 0.8, hi);
    g.save(); g.translate(0, y + R * 0.4); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * R * 0.28, -R * 0.26, s * R * 0.42, -R * 0.04); g.quadraticCurveTo(s * R * 0.42, R * 0.22, 0, 0); fs(g, C.red, C.line, lw * 0.75); } ell(g, 0, 0, R * 0.09, R * 0.09); fs(g, C.redDark, C.line, lw * 0.75); g.restore();
  }
  if (hat) { g.save(); g.scale(-1, 1); crewHat(g, R, wear, 0); g.restore(); } else dayHat(g, R, wear);
}
export function backHead(g, who, R, o) { (who === 'man' ? manBack : crewBack)(g, R, o); if (o.props?.includes('clover')) { g.save(); g.beginPath(); g.rect(-R * 2, -R * 1.4, R * 4, R * 1.1); g.clip(); onHead(g, R, ['clover'], who, 0); g.restore(); } }
const face = (g, who, R, p) => { (who === 'man' ? manHead : crewHead)(g, R, { eye: p.eye || 'normal', mo: p.mo || (who === 'man' ? 'cat' : 'smile'), fx: p.fx || 0, fy: p.fy || 0, blink: p.blink, t: p.t, puff: p.puff || 0, wear: p.wear, props: p.props }); if (p.props?.length) onHead(g, R, p.props, who, p.fx || 0); };

// 흐르는 식은땀
export function sweat(g, t, n = 4) {
  for (let i = 0; i < n; i++) {
    const q = (t * 1.1 + i * 0.27) % 1, s = i % 2 ? 1 : -1, x = s * (20 + (i > 1 ? 7 : 0) + q * 5), y = -14 + (i > 1 ? 9 : 0) + q * 17;
    g.globalAlpha = Math.min(1, (1 - q) * 2.4); g.beginPath(); g.moveTo(x, y - 5); g.quadraticCurveTo(x + 4.4, y + 1.4, x, y + 3.4); g.quadraticCurveTo(x - 4.4, y + 1.4, x, y - 5); fs(g, '#8fd3f5', '#3f86b0', 1.2);
  }
  g.globalAlpha = 1;
}

// ───────────── 서 있는 사람 (다가가는 쪽). 발밑이 원점 ─────────────
// p: { t, wear, props, walk(걸음 위상), step(발을 드는 정도 0~1), lean, la, ra, over(팔을 얼굴 앞에), eye, mo, fx, fy, blink, puff, sweat }
export function stander(g, who, p) {
  const man = who === 'man', suit = suitOf(who, p.wear), w = p.walk || 0, step = p.step ?? 0, x = man ? 13 : 11.5, sleeve = suit?.sleeve || (man ? C.cream : C.red), hand = handOf(p.props, suit?.hand || C.skin), has = (k) => !!p.props?.includes(k);
  g.save(); g.rotate((p.lean || 0) + Math.sin(w) * 0.05 * step);
  legs(g, w, step > 0.05, suit?.shoe || (man ? C.white : C.red), suit?.leg || (man ? '#4b5a7a' : '#f6cdb6'), man ? -14 : -13, man ? 7 : 5.5, shod(p.props), suit?.sock, suit?.strap);
  g.translate(0, -Math.abs(Math.sin(w)) * 3 * step - (step ? 0 : (Math.sin(p.t * 3) + 1) * 0.4));
  const arms = () => { for (const [s, a] of [[-1, p.la], [1, p.ra]]) if (a != null) { suit?.wing?.(g, s * x, -30, a, 12); arm(g, s * x, -30, a, 12, sleeve, hand, has('watch') && s < 0, suit?.short); } };
  if (!p.over) arms();
  if (suit) suit.body(g, p.t, step ? Math.sin(w * 2) : 0); else (man ? varsity : redJacket)(g);
  onBody(g, p.props);
  g.save(); g.translate((p.fx || 0) * 1.5, man ? -56 : -54); g.rotate(-(p.lean || 0) * 0.55 + (p.tilt || 0)); face(g, who, 23, p); if (p.sweat) sweat(g, p.t); g.restore();
  if (p.over) arms();
  g.restore();
}

// 돌아보면 시치미 떼는 자세. 돌아볼 때마다 하나씩, 두 휴대폰에서 같은 것이 나와요. p는 stander에 그대로 넣어요
export const ACTS = [
  { say: '얼음!', p: { la: 2.3, ra: -1.1, step: 0.6, walk: 1.3 } },
  { say: '저는 화분이에요', prop: 'plant', p: { la: 2.2, ra: -2.2, eye: 'closed', mo: 'smile' } },
  { say: '휘이~♪', prop: 'note', p: { la: 0.35, ra: -0.35, over: false, eye: 'normal', mo: 'o', fx: 0.95, fy: -0.8 } },
  { say: '하아암~', p: { la: 2.75, ra: -2.75, eye: 'closed', mo: 'open' } },
  { say: '옷걸이예요', prop: 'hook', p: { la: 1.57, ra: -1.57, over: false, eye: 'closed', mo: 'smile' } },
  { say: '저는 동상이에요', prop: 'torch', p: { la: 0.5, ra: -2.9, eye: 'normal', mo: 'smile' } },
];
export const actOf = (s) => ACTS[Math.abs(s.id + s.look.n) % ACTS.length];
const hand = (s, a, r = 17) => [s * 13 - Math.sin(a) * r, -30 + Math.cos(a) * r];
export function actProp(g, act, t) {
  const { prop, p } = act;
  if (prop === 'plant') { for (const [s, a] of [[-1, p.la], [1, p.ra]]) { const [x, y] = hand(s, a); g.save(); g.translate(x, y); for (const r of [-0.6, 0, 0.6]) { g.save(); g.rotate(r + s * 0.25); ell(g, 0, -11 - (r ? 0 : 3), 4.4, 9.5); fs(g, '#6cbf73', C.line, 1.9); g.restore(); } g.restore(); } for (const s of [-1, 1]) { ell(g, s * 6, -86, 7, 4.2, s * -0.5); fs(g, '#8ed48f', C.line, 1.9); } }
  if (prop === 'note') { g.fillStyle = C.line; g.textAlign = 'center'; for (const k of [0, 1]) { const u = (t * 0.7 + k * 0.5) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = '15px Jua, sans-serif'; g.fillText('♪', 30 + u * 12 + k * 4, -58 - u * 22); } g.globalAlpha = 1; }
  if (prop === 'hook') { line(g, [0, -80, 0, -90, 5, -95, 1, -101, -5, -97], 5.4); line(g, [0, -80, 0, -90, 5, -95, 1, -101, -5, -97], 2.4, '#c9c3e0'); }
  if (prop === 'torch') { const [x, y] = hand(1, p.ra); g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-5, -4); g.lineTo(5, -4); g.lineTo(2.4, 9); g.lineTo(-2.4, 9); g.closePath(); fs(g, '#c98f77', C.line, 1.9); const k = 1 + Math.sin(t * 14) * 0.08; g.scale(k, k); ell(g, 0, -11, 5, 7.6); fs(g, '#ffb347', C.line, 1.9); ell(g, 0, -9, 2.3, 3.8); fs(g, '#fff2b0', null); g.restore(); }
}

// 구긴 종이 쓰레기
export function trash(g, x, y, r, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); for (let i = 0; i < 9; i++) { const q = (i / 9) * TAU, d = r * [1, 0.84, 1.02, 0.88, 1.04, 0.86, 1, 0.9, 1.03][i]; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * d, Math.sin(q) * d); } g.closePath(); g.lineJoin = 'round'; fs(g, '#fffdf4', C.line, Math.max(1.6, r * 0.2));
  line(g, [-r * 0.6, -r * 0.2, -r * 0.1, r * 0.1, r * 0.1, -r * 0.5], r * 0.13, '#b9ab9c'); line(g, [r * 0.55, r * 0.05, r * 0.1, r * 0.3, -r * 0.2, r * 0.65], r * 0.13, '#b9ab9c'); g.restore();
}
export const GRIP = [31, -79]; // 쓰레기를 든 손의 자리 (의자가 원점)

// ───────────── 의자에 앉은 사람 (몰래 보는 쪽). 의자 바퀴 밑이 원점 ─────────────
// a: 얼마나 돌았는지 0(화면을 봐요) ~ 1(완전히 뒤를 봐요)
// p: { t, wear, props, nod(고개 숙임), type(타자), hold(머리 감싸기), up(쓰레기를 든 팔을 얼마나 들었는지 0~1), ball(손에 쓰레기가 있는지), jolt(움찔), eye, mo, fx, fy, blink, puff, sweat }
export function sitter(g, who, a, p) {
  const man = who === 'man', suit = suitOf(who, p.wear), sleeve = suit?.sleeve || (man ? C.cream : C.red), hand = handOf(p.props, suit?.hand || C.skin), t = p.t, turn = Math.cos(a * Math.PI), front = turn < 0, sq = 0.66 + 0.34 * Math.abs(turn), side = 1 - Math.abs(turn);
  // 의자 다리와 바퀴
  g.save(); line(g, [0, -30, 0, -9], 8); line(g, [0, -30, 0, -9], 4, '#8b93b8');
  for (const x of [-21, -9, 9, 21]) { line(g, [0, -10, x, -4], 6.4); line(g, [0, -10, x, -4], 3, '#8b93b8'); ell(g, x, -2, 3.6, 3.6); fs(g, '#6a6f92', C.line, 1.8); } g.restore();
  g.save(); g.translate(p.jolt ? Math.sin(t * 60) * 1.2 : 0, 0);
  const seat = () => { rr(g, -25 * sq, -40, 50 * sq, 13, 6.5); fs(g, '#59b5a8', C.line, 2.4); };
  const rest = (y0) => { rr(g, -22 * sq, y0, 44 * sq, -34 - y0, 13); fs(g, '#6fcabc', C.line, 2.6); rr(g, -15 * sq, y0 + 7, 30 * sq, -48 - y0, 8); fs(g, 'rgba(255,255,255,.28)', null); };
  const H = man ? -92 : -90, bob = Math.sin(t * 2.2) * 0.8;
  if (front) { // 앞모습: 의자 등받이, 몸, 다리, 얼굴 순서
    rest(-78); seat();
    g.save(); g.scale(sq, 1);
    for (const s of [-1, 1]) { const col = suit?.leg || (man ? '#4b5a7a' : '#f6cdb6'), k = Math.sin(t * 2 + s) * 0.6; line(g, [s * 7, -40, s * 9, -30, s * 9 + k, -20], 11); line(g, [s * 7, -40, s * 9, -30, s * 9 + k, -20], 7, col); ell(g, s * 10 + k, -17, 6.6, 4.8); fs(g, SOLE[shod(p.props)] || suit?.shoe || (man ? C.white : C.red), C.line, 2); }
    g.save(); g.translate(0, -30); if (suit) suit.body(g, t, 0); else (man ? varsity : redJacket)(g); onBody(g, p.props); g.restore();
    if (!p.hold) for (const s of p.up == null ? [-1, 1] : [-1]) arm(g, s * (man ? 13 : 11.5), -60, s * -0.16, 12, sleeve, hand, p.props?.includes('watch') && s < 0, suit?.short);
    g.restore();
    if (p.hold) elbows(g, H + 5 + bob, sleeve, suit?.short, t);
    g.save(); g.translate(side * 6, H + 5 + bob + (p.nod || 0) * 5); g.scale(0.8 + 0.2 * sq, 1); g.rotate((p.tilt || 0)); face(g, who, 24, { ...p, fx: (p.fx || 0) * (1 - side) + side }); if (p.sweat) sweat(g, t); g.restore();
    if (p.hold) hands(g, H + 5 + bob, hand, t);
    if (p.up != null) { arm(g, (man ? 13 : 11.5) * sq, -60, -0.5 - p.up * 1.75, 19, sleeve, hand, false, suit?.short); if (p.ball) trash(g, GRIP[0] * (0.5 + 0.5 * sq), GRIP[1] + Math.sin(t * 9) * 0.8, 9, t * 0.6); } // 던질 준비
  } else { // 뒷모습: 몸, 등받이, 뒤통수 순서
    for (const s of [-1, 1]) { const q = p.type ? Math.sin(t * 26 + s * 1.6) * 1.8 : 0; if (!p.hold) { line(g, [s * 13 * sq, -58, s * 21 * sq, -52 + q, s * 16 * sq, -66 + q], 11); line(g, [s * 13 * sq, -58, s * 21 * sq, -52 + q, s * 16 * sq, -66 + q], 7.4, suit?.short ? C.skin : sleeve); if (suit?.short) line(g, [s * 13 * sq, -58, s * 19 * sq, -53.5 + q], 7.4, sleeve); } }
    g.beginPath(); g.moveTo(-12 * sq, -67); g.quadraticCurveTo(-18 * sq, -52, -15 * sq, -40); g.lineTo(15 * sq, -40); g.quadraticCurveTo(18 * sq, -52, 12 * sq, -67); g.closePath(); fs(g, suit?.back || sleeve, C.line, 2.4);
    if (p.props?.includes('bag')) { line(g, [-11 * sq, -65, 12 * sq, -46], 4.8); line(g, [-11 * sq, -65, 12 * sq, -46], 2.6, '#8f5a3a'); }
    seat(); rest(-59);
    if (p.hold) elbows(g, H + 5 + bob, sleeve, suit?.short, t);
    g.save(); g.translate(side * 6, H + 5 + bob + (p.nod || 0) * 7); g.scale(0.8 + 0.2 * sq, 1); g.rotate((p.tilt || 0) + (p.nod || 0) * 0.1); backHead(g, who, 24, p); if (p.sweat) sweat(g, t); g.restore();
    if (p.hold) hands(g, H + 5 + bob, hand, t);
  }
  g.restore();
}
// 머리를 감싸는 두 손. 팔은 얼굴 뒤로, 손은 머리 위로 그려서 얼굴이 가려지지 않아요
function elbows(g, y, sleeve, short, t) { g.lineJoin = g.lineCap = 'round'; for (const s of [-1, 1]) { const P = [s * 13, -58, s * 40, -74, s * (22 + Math.sin(t * 16) * 0.8), y - 14]; line(g, P, 11); line(g, P, 7.2, short ? C.skin : sleeve); } }
function hands(g, y, hand, t) { for (const s of [-1, 1]) { ell(g, s * (19 + Math.sin(t * 16) * 0.8), y - 16, 5.8, 5.8); fs(g, hand, C.line, 2); } }
export { C, ell, fs, rr, line, star, TAU };
