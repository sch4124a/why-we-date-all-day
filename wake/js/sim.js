// '일어나 이 뙈지야!' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 두 가지가 동시에 벌어져요.
//   몸싸움: 여자친구는 이불 밖으로 나온 볼, 배, 발을 간지럽히고, 뽀글이는 짧은 이불을 위아래로 끌어서 막아요.
//   몇 시게?: 뽀글이가 "19분 20초만~"을 고르고, 여자친구가 시간을 말해요(진짜거나 거짓말). 뽀글이가 맞히면 고른 만큼 더 자고, 틀리면 남은 잠이 확 줄어요.
// 남은 잠이 0이 되면 벌떡! 여자친구 승. 해가 중천에 뜰 때까지(70초) 버티면 뽀글이 승.
// 심판은 언제나 여자친구 쪽 휴대폰이 맡아요. 뽀글이 쪽은 자기 이불과 고른 카드만 바로 보여 주고 나머지는 심판을 따라가요.

import { POWER, hasPower } from '../../js/goods.js';

export const W = 400, H = 470;
export const ROUND = 70, COUNT_TIME = 3.4, LAST = 10;
export const ROLES = ['man', 'girl'];

// 침대에 누운 뽀글이. 이불은 짧아서 세 곳을 한 번에 다 못 덮어요
export const BX = 162; // 침대 가운데
export const SPOTS = { face: { x: BX, y: 194, rx: 58, ry: 34 }, belly: { x: BX, y: 268, rx: 62, ry: 34 }, feet: { x: BX, y: 388, rx: 58, ry: 38 } };
export const SPOT_KEYS = Object.keys(SPOTS);
export const QUILT = { len: 124, min: 176, max: 392, from: 282, sp: 132 };
export const REST = { x: 312, y: 300 }; // 여자친구 손이 쉬는 자리. 여기 있으면 안 잡혀요

// 시간은 모두 '게임 속 초'예요. 진짜 1초에 잠이 DRAIN만큼 줄어요
export const START = 1160, CAP = 1800, DRAIN = 12; // 19분 20초로 시작, 최대 30분
export const RUB = 28; // 제대로 간지럽힐 때 1초에 달아나는 잠
export const GRAB = { r: 80, cd: 6.4, pre: 0.3, win: 0.3, stun: 1.5, miss: 0.6, gain: 60 }; // 덥석! 안고 자기. pre: 꿈틀거리는 예고. 이때 손을 떼면 피해요
export const YANK = { cd: 8.5, wind: 0.75, bare: 2, hit: 45 }; // 이불 확!
export const ALARM = { dur: 3.6, drain: 34 }, CAT = { dur: 6, pet: 0.8 };
export const KEEP = [0.78, 0.6, 0.4]; // 틀렸을 때 남는 잠 (고른 시간이 길수록 많이 잃어요)
export const Q_T = { nap: 1.5, bet: 5.5, ask: 6, guess: 7, show: 2.6 };

const PERKS = POWER.wake; // 옷의 힘은 js/goods.js에 있어요. 샵 설명과 같은 표예요
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r5 = (v) => Math.round(v / 5) * 5;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

const newChar = (role, o) => ({
  role, wear: o?.wear || '', props: o?.props || [], perk: PERKS[role][o?.wear] || '',
  cd: 0, sk: 0, kick: 0, // 조종하는 쪽이 관리
  ...(role === 'man'
    ? { y: QUILT.from, vy: 0, bet: [0, -1], ans: [0, -1], off: 0, grab: 0, stuck: 0, giggle: 0 } // y: 이불 가운데. bet, ans: [몇 번째 문제, 고른 카드]. off: 끈 알람 번호
    : { x: REST.x, y: REST.y, vx: 0, vy: 0, on: false, say: [0, -1], stun: 0, wind: 0, heat: 0, spot: '', rub: 0 }),
});

// cfg: { man: {wear, props}, girl: {wear, props} }
export function newGame(seed, cfg = {}) {
  const man = newChar('man', cfg.man), girl = newChar('girl', cfg.girl);
  const s = {
    phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, seed: seed | 0, man, girl,
    sleep: START + (pw(man, 'deep') ? 100 : 0) - (pw(girl, 'early') ? 100 : 0) + (prop(man, 'watch') ? 60 : 0) - (prop(girl, 'watch') ? 60 : 0),
    clock: 0, q: null, qn: 0, bare: 0,
    alarm: 0, alarmN: 0, alarms: [], cat: null, catAt: 0,
    hits: 0, tries: 0, extra: 0, tick: 0, seen: { man: 0, girl: 0 }, ev: [], evn: 0,
  };
  s.clock = 7 * 60 + 2 + ((rnd(s) * 16) | 0);
  s.alarms = [54 + rnd(s) * 5, 21 + rnd(s) * 6]; s.catAt = 38 + rnd(s) * 6;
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
export const quiltLen = (s) => QUILT.len * (pw(s.man, 'long') ? 1.1 : 1);
export const grabR = (s) => GRAB.r * (pw(s.man, 'hug') ? 1.12 : 1) * (pw(s.girl, 'slip') ? 0.9 : 1);
export const skillCd = (s, role) => (role === 'man' ? GRAB.cd * (pw(s.man, 'quick') ? 0.8 : 1) : YANK.cd * (pw(s.girl, 'yank') ? 0.8 : 1)) * (prop(s[role], 'battery') ? 0.88 : 1);
export const guessT = (s) => Q_T.guess - (pw(s.girl, 'rush') ? 1.4 : 0) + (pw(s.man, 'calm') ? 1.4 : 0);
export const keepK = (s, i) => { let k = KEEP[i]; if (pw(s.girl, 'stern')) k *= 0.93; if (prop(s.girl, 'clover')) k *= 0.965; if (pw(s.man, 'soft')) k += (1 - k) * 0.14; return k; };
export const addOf = (s, i) => s.q.bets[i] * (pw(s.girl, 'stingy') ? 0.88 : 1) + (pw(s.man, 'luck') ? 80 : 0) + (prop(s.man, 'clover') ? 30 : 0);
const quiltSp = (c) => QUILT.sp * (pw(c, 'fast') ? 1.2 : 1) * (prop(c, 'shoes') ? 1.08 : 1);
const rubK = (s) => RUB * (pw(s.girl, 'tickle') ? 1.12 : 1) * (pw(s.man, 'thick') ? 0.88 : 1) * (prop(s.man, 'band') ? 0.95 : 1);

// 이불이 덮은 곳인지
export const covered = (s, k) => s.bare <= 0 && Math.abs(SPOTS[k].y - s.man.y) < quiltLen(s) / 2 - 4;
export const spotAt = (x, y) => SPOT_KEYS.find((k) => { const p = SPOTS[k]; return ((x - p.x) / p.rx) ** 2 + ((y - p.y) / p.ry) ** 2 < 1; }) || '';
export const canSkill = (s, role) => s.phase === 'play' && s[role].cd <= 0 && s.bare <= 0 && (role === 'man' ? s.man.stuck <= 0 : s.girl.stun <= 0 && s.girl.wind <= 0);
// 지금 카드를 고를 차례인지
export const canPick = (s, role, i) => { const q = s.q; if (s.phase !== 'play' || !q) return false; if (role === 'girl') return q.st === 'ask' && q.say < 0; return q.st === 'bet' ? s.man.bet[0] !== q.id : q.st === 'guess' && s.man.ans[0] !== q.id && !q.gone.includes(i); };

// ───────────── 움직이기 ─────────────
// 뽀글이 inp: { y: 이불을 끌고 갈 높이(없으면 null), act, pick, off }  여자친구 inp: { x, y, on, act, pick }
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play';
  c.cd = Math.max(0, c.cd - dt); c.kick = Math.max(0, c.kick - dt * 2.6);
  if (inp.pick != null) { if (canPick(s, role, inp.pick)) { const v = [s.q.id, inp.pick]; if (role === 'girl') c.say = v; else if (s.q.st === 'bet') c.bet = v; else c.ans = v; emit(s, 'tap', { r: role }); } inp.pick = null; }
  if (inp.act && canSkill(s, role)) { c.sk++; c.cd = skillCd(s, role); c.kick = 1; if (role === 'man') emit(s, 'reach'); }
  inp.act = false;
  if (role === 'man') {
    if (inp.off && s.alarm > 0) c.off = s.alarmN;
    inp.off = false;
    const sp = quiltSp(c) * (inp.mul || 1) * (c.stuck > 0 ? 0.25 : 1), d = live && s.bare <= 0 && inp.y != null ? clamp(clamp(inp.y, QUILT.min, QUILT.max) - c.y, -sp * dt, sp * dt) : 0;
    c.y += d; c.vy = d / dt;
    return;
  }
  // 손: 안겼을 때와 이불을 잡을 때는 저절로 움직여요
  let tx = REST.x, ty = REST.y + clamp(c.y - REST.y, -60, 90), v = 620;
  if (c.stun > 0) { tx = BX + 8; ty = s.man.y - 34; } else if (c.wind > 0) { tx = BX + 40; ty = s.man.y - quiltLen(s) / 2 + 4; v = 900; } else if (live && inp.on) { tx = clamp(inp.x, 24, W - 24); ty = clamp(inp.y, 118, H - 16); v = 1000 * (inp.mul || 1); }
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
  const grabbing = M.grab;
  dec(M, 'grab', dt); dec(M, 'stuck', dt); dec(M, 'giggle', dt); dec(G, 'stun', dt); dec(s, 'bare', dt);
  lose(s, DRAIN * dt);
  stepBody(s, dt, grabbing); stepRoom(s, dt); stepQuiz(s, dt);
  if (s.sleep <= 0) return finish(s, 'girl');
  if (s.time <= 0) finish(s, 'man');
}

function stepBody(s, dt, grabbing) {
  const { man: M, girl: G } = s;
  // 덥석!
  if (M.sk > s.seen.man) { s.seen.man = M.sk; if (s.bare <= 0) { M.grab = GRAB.pre + GRAB.win; emit(s, 'stir'); } }
  if (M.grab > 0 && M.grab <= GRAB.win && G.stun <= 0 && (G.on || G.wind > 0) && Math.hypot((G.x - BX) * 0.7, G.y - M.y) < grabR(s)) {
    const t = GRAB.stun * (pw(G, 'slip') ? 0.72 : 1) * (prop(G, 'shoes') ? 0.86 : 1);
    M.grab = 0; G.stun = t; G.wind = 0; G.heat = 0;
    s.sleep = Math.min(CAP, s.sleep + GRAB.gain * (pw(M, 'hug') ? 1.5 : 1) * (prop(G, 'band') ? 0.6 : 1));
    const q = s.q; let told = 0; // 문제를 푸는 동안 안아 주면 술술 불어요
    if (q?.st === 'guess' && M.ans[0] !== q.id) { const w = [0, 1, 2].find((i) => i !== q.truth && !q.gone.includes(i)); if (w !== undefined) { q.gone.push(w); told = 1; } }
    emit(s, 'hug', { told });
  } else if (grabbing > 0 && M.grab <= 0) { M.stuck = GRAB.miss; emit(s, 'miss'); }
  // 이불 확!
  if (G.sk > s.seen.girl) { s.seen.girl = G.sk; if (G.stun <= 0 && s.bare <= 0) { G.wind = YANK.wind; emit(s, 'wind'); } }
  if (G.wind > 0) { dec(G, 'wind', dt); if (G.wind <= 0) { s.bare = YANK.bare + (pw(G, 'hold') ? 0.6 : 0); lose(s, YANK.hit); emit(s, 'yank', { y: r1(M.y) }); } G.heat = 0; G.spot = ''; return; }
  // 간질간질
  const k = G.on && G.stun <= 0 ? spotAt(G.x, G.y) : '';
  if (k !== G.spot) { G.spot = k; G.heat = 0; }
  if (!k) return;
  if (s.cat?.k === k && s.cat.t > 0) { s.cat.p += dt * (0.4 + 0.6 * G.rub); if (s.cat.p >= CAT.pet) { s.cat = null; emit(s, 'bye', { i: k }); } return; }
  if (covered(s, k)) { G.heat = 0; return; }
  G.heat = Math.min(1, G.heat + dt / 0.9);
  const v = rubK(s) * (0.5 + 0.7 * G.heat) * (0.4 + 0.6 * G.rub);
  lose(s, v * dt); M.giggle = 0.25; s.tick += v * dt;
}

// 알람 시계와 고양이
function stepRoom(s, dt) {
  if (s.alarm > 0) {
    dec(s, 'alarm', dt); lose(s, ALARM.drain * dt);
    if (s.man.off === s.alarmN) { s.alarm = 0; emit(s, 'off'); }
  } else if (s.alarms.length && s.time <= s.alarms[0]) { s.alarms.shift(); s.alarmN++; s.alarm = ALARM.dur; emit(s, 'alarm'); }
  if (s.cat) { if ((s.cat.t -= dt) <= 0) { const { k } = s.cat; s.cat = null; emit(s, 'bye', { i: k }); } } else if (s.catAt && s.time <= s.catAt) { s.catAt = 0; const k = SPOT_KEYS[(rnd(s) * 3) | 0]; s.cat = { k, t: CAT.dur, p: 0 }; emit(s, 'cat', { i: k }); }
}

// ───────────── 몇 시게? ─────────────
// st: nap(쿨쿨) → bet(뽀글이가 몇 분만 더 잘지) → ask(여자친구가 시간을 말해요) → guess(뽀글이가 맞혀요) → show(정답)
function nap(s, t) { s.q = { id: ++s.qn, st: 'nap', t, bets: [], times: [], truth: 0, gone: [], cut: -1, bet: -1, say: -1, ans: -1, ok: 0, v: 0 }; }
const SEC = [5, 10, 15, 20, 25, 35, 40, 45, 50, 55]; // 딱 떨어지면 재미없으니 늘 어중간하게
function deal(s) {
  const q = s.q, odd = (a, b) => (a + ((rnd(s) * (b - a + 1)) | 0)) * 60 + SEC[(rnd(s) * SEC.length) | 0];
  q.bets = q.id === 1 ? [6 * 60 + 15, 11 * 60 + 40, 19 * 60 + 20] : [odd(4, 7), odd(10, 13), odd(17, 21)];
  // 가운데가 진짜일 확률을 절반으로 둬야, 한쪽 끝을 지우는 소리 힌트가 반반 문제로 남아요
  const last = s.clock; s.clock += 34 + ((rnd(s) * 30) | 0);
  const z = rnd(s), gap = () => 9 + ((rnd(s) * 15) | 0); q.truth = z < 0.25 ? 0 : z < 0.75 ? 1 : 2;
  const T = [0, 0, 0]; T[q.truth] = s.clock;
  for (let i = q.truth - 1; i >= 0; i--) T[i] = T[i + 1] - gap();
  for (let i = q.truth + 1; i < 3; i++) T[i] = T[i - 1] + gap();
  if (T[0] <= last) { const d = last + 3 - T[0]; for (let i = 0; i < 3; i++) T[i] += d; s.clock += d; } // 아까보다 이른 시간은 나올 수 없으니
  q.times = T;
  if (!(pw(s.girl, 'poker') && rnd(s) < 0.4)) { q.cut = q.truth === 0 ? 2 : q.truth === 2 ? 0 : rnd(s) < 0.5 ? 0 : 2; q.gone = [q.cut]; }
  q.v = (rnd(s) * 3) | 0; // 어떤 소리를 들었는지
  if (pw(s.man, 'ear') && rnd(s) < 0.07) q.gone = [0, 1, 2].filter((i) => i !== q.truth);
}
function go(s, st) { s.q.st = st; s.q.t = st === 'guess' ? guessT(s) : Q_T[st]; emit(s, st); }
function stepQuiz(s, dt) {
  const q = s.q, { man: M, girl: G } = s;
  q.t = Math.max(0, q.t - dt * (q.st === 'guess' && M.giggle > 0 && !pw(M, 'calm') ? 1.7 : 1)); // 간지러우면 생각할 시간이 줄어요
  if (q.st === 'nap') { if (q.t <= 0 && s.time > 8.5) { deal(s); go(s, 'bet'); } }
  else if (q.st === 'bet') { // 안 고르면 가장 짧은 것으로 중얼중얼
    if (M.bet[0] === q.id || q.t <= 0) { q.bet = M.bet[0] === q.id ? M.bet[1] : 0; go(s, 'ask'); }
  } else if (q.st === 'ask') { // 안 고르면 아무 말이나 튀어나와요
    if (G.say[0] === q.id || q.t <= 0) { q.say = G.say[0] === q.id ? G.say[1] : (rnd(s) * 3) | 0; go(s, 'guess'); }
  } else if (q.st === 'guess') {
    if (M.ans[0] !== q.id && q.t > 0) return;
    q.ans = M.ans[0] === q.id ? M.ans[1] : -1; q.ok = q.ans === q.truth ? 1 : 0; s.tries++;
    let v;
    if (q.ok) { v = r5(addOf(s, q.bet)); s.sleep = Math.min(CAP, s.sleep + v); s.hits++; s.extra += v; } else { v = r5(s.sleep * keepK(s, q.bet)); s.sleep = Math.min(s.sleep, v); }
    q.won = v; go(s, 'show'); emit(s, q.ok ? 'right' : 'wrong', { v, t: s.clock, a: q.ans });
  } else if (q.t <= 0) nap(s, 0.7 + rnd(s) * 0.8);
}
function finish(s, w) { s.phase = 'over'; s.pt = 0; s.winner = w; s.girl.wind = 0; s.bare = 0; s.alarm = 0; emit(s, 'over', { w }); }

// 뽀글이 쪽 휴대폰용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) {
  if (s.phase === 'count') { dec(s, 'pt', dt); return; }
  if (s.phase !== 'play') return;
  for (const k of ['time', 'bare', 'alarm']) dec(s, k, dt);
  s.sleep = Math.max(1, s.sleep - DRAIN * dt);
  for (const k of ['stuck', 'giggle', 'grab']) dec(s.man, k, dt);
  dec(s.girl, 'stun', dt); dec(s.girl, 'wind', dt);
  if (s.q) dec(s.q, 't', dt);
}

// ───────────── 통신용 압축 ─────────────
export const packMan = (c) => [r1(c.y), r1(c.vy), c.sk, r2(c.cd), ...c.bet, ...c.ans, c.off];
export const packGirl = (c) => [r1(c.x), r1(c.y), c.on ? 1 : 0, c.sk, r2(c.cd), r2(c.rub)];
export const unpackMan = (a) => ({ y: a[0], vy: a[1], sk: a[2], cd: a[3], bet: [a[4], a[5]], ans: [a[6], a[7]], off: a[8], age: 0 });
export const unpackGirl = (a) => ({ x: a[0], y: a[1], on: !!a[2], sk: a[3], cd: a[4], rub: a[5], age: 0 });
const LOCAL = ['reach', 'tap']; // 저마다 스스로 보여 주는 사건
export function packRules(s) {
  const { man: M, girl: G, q } = s;
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, s: r1(s.sleep), c: s.clock, b: r2(s.bare), a: [r2(s.alarm), s.alarmN], k: s.cat ? [s.cat.k, r1(s.cat.t), r2(s.cat.p)] : 0,
    m: [r2(M.stuck), r2(M.giggle), r2(M.grab)], g: [r2(G.stun), r2(G.wind), r2(G.heat), G.spot], h: [s.hits, s.tries, s.extra],
    q: { ...q, t: r2(q.t) }, e: s.ev.filter((e) => !LOCAL.includes(e.k)).slice(-7),
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.sleep = r.s; s.clock = r.c; s.bare = r.b; [s.alarm, s.alarmN] = r.a; s.cat = r.k ? { k: r.k[0], t: r.k[1], p: r.k[2] } : null;
  [s.man.stuck, s.man.giggle, s.man.grab] = r.m; [s.girl.stun, s.girl.wind, s.girl.heat, s.girl.spot] = r.g; [s.hits, s.tries, s.extra] = r.h; s.q = r.q; s.qn = r.q.id;
  if (s.man.off === s.alarmN) s.alarm = 0;
}

// 상대를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role]; net.age += dt;
  c.cd = Math.max(0, net.cd - net.age); c.kick = net.sk > c.sk ? 1 : Math.max(0, c.kick - dt * 2.6);
  if (net.sk > c.sk && role === 'man') emit(s, 'reach');
  c.sk = Math.max(c.sk, net.sk);
  const k = 1 - Math.exp(-dt * 18);
  if (role === 'man') { c.y += (clamp(net.y + net.vy * Math.min(net.age, 0.2), QUILT.min, QUILT.max) - c.y) * k; c.vy = net.vy; c.bet = net.bet; c.ans = net.ans; c.off = net.off; return; }
  c.vx = ((net.x - c.x) * k) / dt; c.vy = ((net.y - c.y) * k) / dt; c.x += (net.x - c.x) * k; c.y += (net.y - c.y) * k; c.on = net.on; c.rub = net.rub;
}
// 친구가 나가서 이 휴대폰이 심판을 이어받을 때: 이미 지나간 일이 다시 일어나지 않게
export function takeOver(s) { s.seen.man = s.man.sk; s.seen.girl = s.girl.sk; s.alarms = s.alarms.filter((a) => a < s.time); if (s.catAt >= s.time) s.catAt = 0; }
