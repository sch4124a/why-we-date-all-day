// '일어나 이 뙈지야!' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 뽀글이가 "7분 14초만~" 하고 이상한 시간을 말해요. 7분 14초는 434초, 그래서 진짜로는 43초 동안 간지럼을 막아야 해요 (사용자 결정).
//   여자친구: 이불 밖으로 나온 머리카락, 볼, 배, 옆구리, 허벅지, 발을 문질러서 간지럽혀요.  뽀글이: 짧은 이불을 위아래로 끌어서 막아요.
// 간지럼을 타면 점점 깨고, 막으면 다시 스르르 잠들어요. 다 깨면 벌떡! 여자친구 승. 시간이 끝날 때까지 막으면 뽀글이 승.
// 심판은 언제나 여자친구 쪽 휴대폰이 맡아요. 뽀글이 쪽은 자기 이불만 바로 보여 주고 나머지는 심판을 따라가요.
// 할 일은 끌기 하나예요. 카드, 버튼, 아이템을 더하지 않아요 (사용자 요청: 쉽고 간단하게).

import { POWER, hasPower } from '../../js/goods.js';

export const W = 400, H = 470;
export const COUNT_TIME = 4, LAST = 10, FAST = 10; // FAST: 뽀글이가 말한 시간은 진짜보다 열 배 빨리 흘러요
export const ROLES = ['man', 'girl'];

// 침대에 누운 뽀글이. 이불은 짧아서 위아래로 나란한 두 줄까지만 덮여요 (머리와 볼, 볼과 배, 배와 허벅지, 허벅지와 발)
// k: 간지러운 정도. 몸통 가운데는 막기 쉬운 만큼 눈금이 잘 차고, 위아래 끝으로 갈수록 덜 차요 (사용자 결정)
// d: 왼쪽과 오른쪽에 하나씩 있는 자리가 가운데에서 떨어진 거리. 배와 허벅지 사이는 일부러 비워 뒀어요
export const BX = 162; // 침대 가운데
export const SPOTS = {
  hair: { x: BX, y: 126, rx: 56, ry: 32, k: 0.7 },
  face: { x: BX, y: 194, rx: 58, ry: 36, k: 0.9 },
  belly: { x: BX, y: 250, rx: 40, ry: 24, k: 1.3 },
  side: { x: BX + 54, y: 250, rx: 28, ry: 26, k: 1.3, d: 54 },
  thigh: { x: BX + 30, y: 328, rx: 30, ry: 22, k: 1.1, d: 30 },
  feet: { x: BX, y: 392, rx: 58, ry: 36, k: 0.7 },
};
export const SPOT_KEYS = Object.keys(SPOTS);
const ZONE = { hair: 1, face: 1, belly: 2, side: 2, thigh: 3, feet: 3 }; // 붙어 있는 자리끼리는 오가며 문질러도 간지럼이 이어져요
export const QUILT = { len: 132, min: 176, max: 390, from: 282, sp: 150 };
export const REST = { x: 312, y: 300 }; // 여자친구 손이 쉬는 자리

export const FULL = 100, RUB = 8.55, CALM = 1.4; // 다 깨는 눈금, 제대로 간지럽힐 때 1초에 깨는 정도, 막고 있을 때 1초에 다시 잠드는 정도
const HEAT = 0.5; // 간지럼이 다 세지는 데 걸리는 시간

const PERKS = POWER.wake; // 옷의 힘은 js/goods.js에 있어요. 샵 설명과 같은 표예요
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

const newChar = (role, o) => ({
  role, wear: o?.wear || '', props: o?.props || [], perk: PERKS[role][o?.wear] || '',
  ...(role === 'man' ? { y: QUILT.from, vy: 0, giggle: 0 } : { x: REST.x, y: REST.y, vx: 0, vy: 0, on: false, heat: 0, spot: '', rub: 0 }), // y: 이불 가운데
});

// cfg: { man: {wear, props}, girl: {wear, props} }
export function newGame(seed, cfg = {}) {
  const man = newChar('man', cfg.man), girl = newChar('girl', cfg.girl);
  const s = { phase: 'count', pt: COUNT_TIME, say: 0, base: 0, round: 0, time: 0, winner: null, seed: seed | 0, man, girl, wake: (pw(girl, 'early') ? 10 : 0) + (prop(girl, 'band') ? 6 : 0) + (prop(girl, 'pad') ? 3 : 0), ev: [], evn: 0 };
  // 5분 1초부터 8분 59초까지. 딱 떨어지면 재미없으니 늘 어중간하게
  s.say = (5 + ((rnd(s) * 4) | 0)) * 60 + pickSec(s); s.base = s.say / FAST;
  s.say += (prop(girl, 'watch') ? 15 : 0) - (prop(man, 'watch') ? 15 : 0) + (prop(girl, 'pad') ? 15 : 0) - (prop(man, 'pad') ? 15 : 0) + (prop(girl, 'bag') ? 20 : 0) - (prop(man, 'bag') ? 20 : 0) + (pw(girl, 'more') ? 40 : 0) - (pw(man, 'short') ? 45 : 0);
  s.round = s.time = Math.floor(s.say / FAST);
  return s;
}
const SEC = [4, 7, 8, 14, 15, 17, 23, 25, 26, 33, 35, 38, 41, 44, 47, 52, 55, 59];
const pickSec = (s) => SEC[(rnd(s) * SEC.length) | 0];

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 글자로 바꾸기 ─────────────
export const span = (v) => { v = Math.max(0, Math.round(v)); const m = Math.floor(v / 60), c = v % 60; return m ? (c ? `${m}분 ${c}초` : `${m}분`) : `${c}초`; }; // 7분 14초
export const hhmm = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;

// ───────────── 차림이 바꾸는 숫자 ─────────────
const early = (s) => s.round - s.time < 10; // 축구화는 처음 10초에 힘이 나요
const quiltSp = (s) => QUILT.sp * (pw(s.man, 'fast') ? 1.2 : 1) * (prop(s.man, 'shoes') ? 1.07 : 1) * (prop(s.man, 'flats') ? 1.04 : 1) * (prop(s.man, 'cleats') && early(s) ? 1.15 : 1) * (prop(s.man, 'pill') ? 0.97 : 1) * (pw(s.girl, 'heavy') ? 0.88 : 1) * (prop(s.girl, 'sun') ? 0.96 : 1);
// 늘 아슬아슬하게: 남은 시간에 비해 눈금이 덜 찼으면 간지럼이 2.4배까지 잘 통하고, 너무 빨리 차면 덜 통해요. 그래서 손이 느려도, 판이 길거나 짧아도 끝까지 해볼 만해요
const chase = (s) => clamp(1 + ((1 - s.time / s.round) * FULL - s.wake) / 40, 0.4, 2.4);
const rubK = (s) => RUB * (45 / s.base) * chase(s) * (pw(s.girl, 'tickle') ? 1.08 : 1) * (prop(s.girl, 'clover') ? 1.05 : 1) * (pw(s.man, 'thick') ? 0.93 : 1) * (prop(s.man, 'band') ? 0.95 : 1) * (prop(s.man, 'gloves') ? 0.95 : 1) * (prop(s.girl, 'gloves') ? 1.03 : 1) * (prop(s.girl, 'cleats') && early(s) ? 1.07 : 1) * (prop(s.girl, 'pill') ? 0.98 : 1) * (s.time <= LAST ? (prop(s.girl, 'hotpack') ? 1.07 : 1) * (prop(s.man, 'hotpack') ? 0.93 : 1) : 1); // 45 / s.base: 오래 막아야 하는 판은 모든 것이 조금 천천히
const calmK = (s) => CALM * (45 / s.base) * (pw(s.man, 'deep') ? 1.3 : 1) * (prop(s.man, 'battery') ? 1.15 : 1) * (prop(s.man, 'tag') ? 1.08 : 1) * (prop(s.man, 'pad') ? 1.08 : 1) * (pw(s.girl, 'hold') ? 0.75 : 1) * (prop(s.girl, 'battery') ? 0.85 : 1) * (prop(s.girl, 'tag') ? 0.92 : 1);
const heatT = (s) => HEAT * (pw(s.girl, 'quick') ? 0.75 : 1) * (prop(s.girl, 'shoes') ? 0.9 : 1) * (prop(s.girl, 'flats') ? 0.94 : 1) * (prop(s.girl, 'gloves') ? 0.95 : 1) * (prop(s.man, 'clover') ? 1.1 : 1) * (prop(s.man, 'sun') ? 1.08 : 1);

// 이불이 덮은 곳인지
export const covered = (s, k) => Math.abs(SPOTS[k].y - s.man.y) < QUILT.len / 2 - 4;
export const spotAt = (x, y) => SPOT_KEYS.find((k) => { const p = SPOTS[k], dx = p.d ? Math.abs(x - BX) - p.d : x - p.x; return (dx / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1; }) || '';

// ───────────── 움직이기 ─────────────
// 뽀글이 inp: { y: 이불을 끌고 갈 높이(없으면 null) }  여자친구 inp: { x, y, on }
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play';
  if (role === 'man') {
    const sp = quiltSp(s) * (inp.mul || 1), d = live && inp.y != null ? clamp(clamp(inp.y, QUILT.min, QUILT.max) - c.y, -sp * dt, sp * dt) : 0;
    c.y += d; c.vy = d / dt;
    return;
  }
  let tx = REST.x, ty = REST.y + clamp(c.y - REST.y, -60, 90), v = 620;
  if (live && inp.on) { tx = clamp(inp.x, 24, W - 24); ty = clamp(inp.y, 114, H - 16); v = 1000 * (inp.mul || 1); }
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), m = Math.min(d, v * dt), k = d > 0.01 ? m / d : 0;
  c.vx = (dx * k) / dt; c.vy = (dy * k) / dt; c.x += dx * k; c.y += dy * k; c.on = !!inp.on;
  c.rub += (Math.min(1, Math.hypot(c.vx, c.vy) / 80) - c.rub) * (1 - Math.exp(-dt * 7)); // 문지르는 정도. 천천히 문질러도 다 통해요 (손 빠르기보다 빈 곳 찾기가 중요하게)
}

// ───────────── 심판 ─────────────
const dec = (o, k, dt) => { o[k] = Math.max(0, o[k] - dt); };

export function stepRules(s, dt) {
  const { man: M, girl: G } = s;
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time;
  s.time = Math.max(0, s.time - dt); dec(M, 'giggle', dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  const k = G.on ? spotAt(G.x, G.y) : '';
  if (k !== G.spot) { if (!k || ZONE[k] !== ZONE[G.spot]) G.heat = 0; G.spot = k; }
  if (k && !covered(s, k)) {
    G.heat = Math.min(1, G.heat + dt / heatT(s));
    s.wake = Math.min(FULL, s.wake + rubK(s) * SPOTS[k].k * (0.35 + 0.65 * G.heat) * (0.5 + 0.5 * G.rub) * dt); M.giggle = 0.25;
  } else {
    if (k && G.heat > 0.25) emit(s, 'block', { i: k });
    G.heat = 0; s.wake = Math.max(0, s.wake - calmK(s) * dt);
  }
  if (s.wake >= FULL) return finish(s, 'girl');
  if (s.time <= 0) finish(s, 'man');
}
function finish(s, w) { s.phase = 'over'; s.pt = 0; s.winner = w; emit(s, 'over', { w }); }

// 뽀글이 쪽 휴대폰용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) {
  if (s.phase === 'count') { dec(s, 'pt', dt); return; }
  if (s.phase === 'play') { dec(s, 'time', dt); dec(s.man, 'giggle', dt); }
}

// ───────────── 통신용 압축 ─────────────
export const packMan = (c) => [r1(c.y), r1(c.vy)];
export const packGirl = (c) => [r1(c.x), r1(c.y), c.on ? 1 : 0, r2(c.rub)];
export const unpackMan = (a) => ({ y: a[0], vy: a[1], age: 0 });
export const unpackGirl = (a) => ({ x: a[0], y: a[1], on: !!a[2], rub: a[3], age: 0 });
export const packRules = (s) => ({ p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, k: r2(s.wake), m: r2(s.man.giggle), g: [r2(s.girl.heat), s.girl.spot], e: s.ev.slice(-7) });
export function applyRules(s, r) { s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.wake = r.k; s.man.giggle = r.m; [s.girl.heat, s.girl.spot] = r.g; }

// 상대를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role], k = 1 - Math.exp(-dt * 18); net.age += dt;
  if (role === 'man') { c.y += (clamp(net.y + net.vy * Math.min(net.age, 0.2), QUILT.min, QUILT.max) - c.y) * k; c.vy = net.vy; return; }
  c.vx = ((net.x - c.x) * k) / dt; c.vy = ((net.y - c.y) * k) / dt; c.x += (net.x - c.x) * k; c.y += (net.y - c.y) * k; c.on = net.on; c.rub = net.rub;
}
