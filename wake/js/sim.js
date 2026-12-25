// '일어나 이 뙈지야!' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 두 가지가 동시에 벌어져요 (사용자 요청).
//   문질문질: 여자친구는 이불 밖으로 나온 볼, 배, 발을 문지르고, 뽀글이는 짧은 이불을 끌어서 막아요.
//   몇 시게?: 여자친구가 시간을 말해요(진짜거나 거짓말). 뽀글이가 두 시간 중 하나를 골라요.
//     맞히면 "6분 15초만~" 더 자면서 여자친구를 덥석 안아요. 틀리면 잠이 확 달아나고 이불이 휙 날아가요.
// 남은 잠이 0이 되면 벌떡! 여자친구 승. 60초를 버티면 뽀글이 승.
// 심판은 언제나 여자친구 쪽 휴대폰이 맡아요. 뽀글이 쪽은 자기 이불과 고른 카드만 바로 보여 주고 나머지는 심판을 따라가요.
// 할 일은 끌기와 카드 두 장뿐이에요. 버튼이나 아이템을 더하지 않아요 (사용자 요청: 쉽고 귀엽게).

import { POWER, hasPower } from '../../js/goods.js';

export const W = 400, H = 470;
export const ROUND = 60, COUNT_TIME = 3.4, LAST = 10;
export const ROLES = ['man', 'girl'];

// 침대에 누운 뽀글이. 이불은 짧아서 세 곳을 한 번에 다 못 덮어요
export const BX = 162; // 침대 가운데
export const SPOTS = { face: { x: BX, y: 194, rx: 58, ry: 34 }, belly: { x: BX, y: 268, rx: 62, ry: 34 }, feet: { x: BX, y: 388, rx: 58, ry: 38 } };
export const SPOT_KEYS = Object.keys(SPOTS);
export const QUILT = { len: 124, min: 176, max: 392, from: 282, sp: 132 };
export const REST = { x: 312, y: 300 }; // 여자친구 손이 쉬는 자리

// 시간은 모두 '게임 속 초'예요. 진짜 1초에 잠이 DRAIN만큼 줄어요
export const START = 1160, CAP = 1800, DRAIN = 9; // 19분 20초로 시작, 최대 30분
export const RUB = 38; // 제대로 문지를 때 1초에 달아나는 잠
export const KEEP = 0.7; // 틀렸을 때 남는 잠
export const HUG = 1.7, BARE = 2.6; // 맞히면 안겨 있는 시간, 틀리면 이불이 날아가 있는 시간
export const Q_T = { nap: 1.6, ask: 5, guess: 6, show: 2.6 };

const PERKS = POWER.wake; // 옷의 힘은 js/goods.js에 있어요. 샵 설명과 같은 표예요
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r5 = (v) => Math.round(v / 5) * 5;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

const newChar = (role, o) => ({
  role, wear: o?.wear || '', props: o?.props || [], perk: PERKS[role][o?.wear] || '',
  ...(role === 'man'
    ? { y: QUILT.from, vy: 0, ans: [0, -1], giggle: 0 } // y: 이불 가운데. ans: [몇 번째 문제, 고른 카드]
    : { x: REST.x, y: REST.y, vx: 0, vy: 0, on: false, say: [0, -1], stun: 0, heat: 0, spot: '', rub: 0 }),
});

// cfg: { man: {wear, props}, girl: {wear, props} }
export function newGame(seed, cfg = {}) {
  const man = newChar('man', cfg.man), girl = newChar('girl', cfg.girl);
  const s = {
    phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, seed: seed | 0, man, girl,
    sleep: START + (pw(man, 'deep') ? 100 : 0) - (pw(girl, 'early') ? 100 : 0) + (prop(man, 'watch') ? 60 : 0) - (prop(girl, 'watch') ? 60 : 0),
    clock: 0, q: null, qn: 0, bare: 0, hits: 0, tries: 0, extra: 0, tick: 0, ev: [], evn: 0,
  };
  s.clock = 7 * 60 + 2 + ((rnd(s) * 16) | 0);
  nap(s, Q_T.nap);
  return s;
}

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 글자로 바꾸기 ─────────────
export const span = (v) => { v = Math.max(0, Math.round(v)); const m = Math.floor(v / 60), c = v % 60; return m ? (c ? `${m}분 ${c}초` : `${m}분`) : `${c}초`; }; // 19분 20초
export const mmss = (v) => { v = Math.max(0, Math.ceil(v)); return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`; };
export const hour = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}시 ${m % 60}분`; // 9시 42분
export const hhmm = (m) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`;

// ───────────── 차림이 바꾸는 숫자 ─────────────
export const quiltLen = (s) => QUILT.len * (pw(s.man, 'long') ? 1.12 : 1);
export const guessT = (s) => Q_T.guess + (prop(s.man, 'battery') ? 1.2 : 0) - (prop(s.girl, 'battery') ? 1.2 : 0);
const keepK = (s) => { let k = KEEP; if (pw(s.girl, 'stern')) k *= 0.89; if (prop(s.girl, 'clover')) k *= 0.95; if (pw(s.man, 'soft')) k += (1 - k) * 0.22; return k; };
const quiltSp = (c) => QUILT.sp * (pw(c, 'fast') ? 1.25 : 1) * (prop(c, 'shoes') ? 1.08 : 1);
const rubK = (s) => RUB * (pw(s.girl, 'tickle') ? 1.14 : 1) * (pw(s.man, 'thick') ? 0.86 : 1) * (prop(s.man, 'band') ? 0.95 : 1);

// 이불이 덮은 곳인지
export const covered = (s, k) => s.bare <= 0 && Math.abs(SPOTS[k].y - s.man.y) < quiltLen(s) / 2 - 4;
export const spotAt = (x, y) => SPOT_KEYS.find((k) => { const p = SPOTS[k]; return ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1; }) || '';
// 지금 카드를 고를 차례인지
export const canPick = (s, role) => { const q = s.q; if (s.phase !== 'play' || !q) return false; return role === 'girl' ? q.st === 'ask' && s.girl.say[0] !== q.id : q.st === 'guess' && s.man.ans[0] !== q.id; };

// ───────────── 움직이기 ─────────────
// 뽀글이 inp: { y: 이불을 끌고 갈 높이(없으면 null), pick }  여자친구 inp: { x, y, on, pick }
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play';
  if (inp.pick != null) { if (canPick(s, role)) { const v = [s.q.id, inp.pick]; if (role === 'girl') c.say = v; else c.ans = v; emit(s, 'tap', { r: role }); } inp.pick = null; }
  if (role === 'man') {
    const sp = quiltSp(c) * (inp.mul || 1), d = live && s.bare <= 0 && inp.y != null ? clamp(clamp(inp.y, QUILT.min, QUILT.max) - c.y, -sp * dt, sp * dt) : 0;
    c.y += d; c.vy = d / dt;
    return;
  }
  // 손: 안겼을 때는 저절로 끌려가요
  let tx = REST.x, ty = REST.y + clamp(c.y - REST.y, -60, 90), v = 620;
  if (c.stun > 0) { tx = BX + 8; ty = s.man.y - 34; } else if (live && inp.on) { tx = clamp(inp.x, 24, W - 24); ty = clamp(inp.y, 118, H - 16); v = 1000 * (inp.mul || 1); }
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), m = Math.min(d, v * dt), k = d > 0.01 ? m / d : 0;
  c.vx = (dx * k) / dt; c.vy = (dy * k) / dt; c.x += dx * k; c.y += dy * k; c.on = !!inp.on;
  c.rub += (Math.min(1, Math.hypot(c.vx, c.vy) / 150) - c.rub) * (1 - Math.exp(-dt * 7)); // 문지르는 정도
}

// ───────────── 심판 ─────────────
const dec = (o, k, dt) => { o[k] = Math.max(0, o[k] - dt); };
function lose(s, v) { s.sleep = Math.max(0, s.sleep - v); }

export function stepRules(s, dt) {
  const { man: M, girl: G } = s;
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time;
  s.time = Math.max(0, s.time - dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  dec(M, 'giggle', dt); dec(G, 'stun', dt); dec(s, 'bare', dt);
  lose(s, DRAIN * dt);
  rubbing(s, dt); quiz(s, dt);
  if (s.sleep <= 0) return finish(s, 'girl');
  if (s.time <= 0) finish(s, 'man');
}

function rubbing(s, dt) {
  const { man: M, girl: G } = s, k = G.on && G.stun <= 0 ? spotAt(G.x, G.y) : '';
  if (k !== G.spot) { G.spot = k; G.heat = 0; }
  if (!k || covered(s, k)) { G.heat = 0; return; }
  G.heat = Math.min(1, G.heat + dt / 0.9);
  const v = rubK(s) * (0.5 + 0.7 * G.heat) * (0.4 + 0.6 * G.rub);
  lose(s, v * dt); M.giggle = 0.25; s.tick += v * dt;
}

// ───────────── 몇 시게? ─────────────
// st: nap(쿨쿨) → ask(여자친구가 시간을 말해요) → guess(뽀글이가 맞혀요) → show(정답)
// times: 카드 두 장의 시간. truth: 진짜 시간의 자리. bet: 맞히면 더 자는 시간
function nap(s, t) { s.q = { id: ++s.qn, st: 'nap', t, bet: 0, times: [0, 0], truth: 0, say: -1, ans: -1, ok: 0, won: 0 }; }
const SEC = [5, 10, 15, 20, 25, 35, 40, 45, 50, 55]; // 딱 떨어지면 재미없으니 늘 어중간하게
function deal(s) {
  const q = s.q;
  q.bet = q.id === 1 ? 6 * 60 + 15 : (4 + ((rnd(s) * 3) | 0)) * 60 + SEC[(rnd(s) * SEC.length) | 0];
  s.clock += 36 + ((rnd(s) * 26) | 0); q.truth = rnd(s) < 0.5 ? 0 : 1;
  const gap = 12 + ((rnd(s) * 18) | 0); q.times = q.truth ? [s.clock - gap, s.clock] : [s.clock, s.clock + gap];
}
function go(s, st) { s.q.st = st; s.q.t = st === 'guess' ? guessT(s) : Q_T[st]; emit(s, st); }
function quiz(s, dt) {
  const q = s.q, { man: M, girl: G } = s;
  q.t = Math.max(0, q.t - dt * (q.st === 'guess' && M.giggle > 0 ? 1.5 : 1)); // 간지러우면 마음이 급해져요
  if (q.st === 'nap') { if (q.t <= 0 && s.time > 8) { deal(s); go(s, 'ask'); } }
  else if (q.st === 'ask') { // 안 고르면 아무 말이나 튀어나와요
    if (G.say[0] === q.id || q.t <= 0) { q.say = G.say[0] === q.id ? G.say[1] : (rnd(s) * 2) | 0; go(s, 'guess'); }
  } else if (q.st === 'guess') {
    if (M.ans[0] !== q.id && q.t > 0) return;
    q.ans = M.ans[0] === q.id ? M.ans[1] : -1; q.ok = q.ans === q.truth ? 1 : 0; s.tries++;
    if (q.ok) { // 덥석! 더 자기
      const v = r5(q.bet * (pw(M, 'luck') ? 1.3 : 1) * (prop(M, 'clover') ? 1.1 : 1) * (prop(G, 'band') ? 0.9 : 1));
      s.sleep = Math.min(CAP, s.sleep + v); s.hits++; s.extra += v; q.won = v; G.stun = HUG * (pw(G, 'slip') ? 0.4 : 1) * (prop(G, 'shoes') ? 0.7 : 1); G.heat = 0;
    } else { // 이불 휙!
      const v = r5(s.sleep * keepK(s)); s.sleep = Math.min(s.sleep, v); q.won = v; s.bare = BARE * (pw(G, 'hold') ? 1.4 : 1);
    }
    go(s, 'show'); emit(s, q.ok ? 'right' : 'wrong', { v: q.won, t: s.clock, y: r1(M.y) });
  } else if (q.t <= 0) nap(s, 1.2 + rnd(s) * 1.2);
}
function finish(s, w) { s.phase = 'over'; s.pt = 0; s.winner = w; s.bare = 0; emit(s, 'over', { w }); }

// 뽀글이 쪽 휴대폰용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) {
  if (s.phase === 'count') { dec(s, 'pt', dt); return; }
  if (s.phase !== 'play') return;
  dec(s, 'time', dt); dec(s, 'bare', dt); dec(s.man, 'giggle', dt); dec(s.girl, 'stun', dt); dec(s.q, 't', dt);
  s.sleep = Math.max(1, s.sleep - DRAIN * dt);
}

// ───────────── 통신용 압축 ─────────────
export const packMan = (c) => [r1(c.y), r1(c.vy), ...c.ans];
export const packGirl = (c) => [r1(c.x), r1(c.y), c.on ? 1 : 0, r2(c.rub), ...c.say];
export const unpackMan = (a) => ({ y: a[0], vy: a[1], ans: [a[2], a[3]], age: 0 });
export const unpackGirl = (a) => ({ x: a[0], y: a[1], on: !!a[2], rub: a[3], say: [a[4], a[5]], age: 0 });
export function packRules(s) {
  const { man: M, girl: G, q } = s;
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, s: r1(s.sleep), c: s.clock, b: r2(s.bare), m: r2(M.giggle), g: [r2(G.stun), r2(G.heat), G.spot],
    h: [s.hits, s.tries, s.extra], q: { ...q, t: r2(q.t) }, e: s.ev.filter((e) => e.k !== 'tap').slice(-7), // 카드를 누르는 소리는 저마다 내요
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.sleep = r.s; s.clock = r.c; s.bare = r.b; s.man.giggle = r.m;
  [s.girl.stun, s.girl.heat, s.girl.spot] = r.g; [s.hits, s.tries, s.extra] = r.h; s.q = r.q; s.qn = r.q.id;
}

// 상대를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role], k = 1 - Math.exp(-dt * 18); net.age += dt;
  if (role === 'man') { c.y += (clamp(net.y + net.vy * Math.min(net.age, 0.2), QUILT.min, QUILT.max) - c.y) * k; c.vy = net.vy; c.ans = net.ans; return; }
  c.vx = ((net.x - c.x) * k) / dt; c.vy = ((net.y - c.y) * k) / dt; c.x += (net.x - c.x) * k; c.y += (net.y - c.y) * k; c.on = net.on; c.rub = net.rub; c.say = net.say;
}
