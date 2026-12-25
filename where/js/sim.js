// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 길 위의 사람과 물건은 모두 '달린 거리'로만 정해져서, 두 휴대폰이 씨앗(seed)만 같으면 같은 길을 봐요.
import { check, hasPower, POWER } from '../../js/goods.js';

export const LIMIT = 46; // 약속 시간까지 (초)
export const COUNT_TIME = 3;
export const SPEED = 205;
export const HIDE_TIME = 4, REVEAL_TIME = 2.1, BOARD_TIME = 0.75;
export const PROPS = ['shoes', 'battery', 'clover', 'band', 'watch']; // 공통 소품. 옷 효과보다 작게
export const CAUGHT = 3; // 숨바꼭질에서 들키면 줄어드는 시간
export const MAX_CHARGE = 3;
export const NAG_FROM = 430;

// 옷마다 나는 힘. 어느 옷에 어떤 힘이 있는지는 js/goods.js의 POWER.where에 있어요
//   뽀글이: fast 빠르기, step 줄 바꾸기, tough 부딪힘 회복, coffee 커피 오래, shrug 잔소리 회복, magnet 커피 끌기
//   여자친구: charge 잔소리 충전, zip 잔소리 빠르기, long 잔소리 여운, wave 큰소리, hint 숨바꼭질 힌트
const can = (m, k) => hasPower(POWER.where.man[m.wear], k), gcan = (g, k) => hasPower(POWER.where.girl[g.wear], k);

export const SEGS = [
  { k: 'run', place: 'town', len: 2500, end: 'train' },
  { k: 'hide', veh: 'train' },
  { k: 'run', place: 'city', len: 2400, end: 'bus' },
  { k: 'hide', veh: 'bus' },
  { k: 'run', place: 'cafe', len: 2700, end: 'goal' },
];
const MAP = [[0, 0.27], [0.27, 0.38], [0.38, 0.64], [0.64, 0.75], [0.75, 1]];
export function progress(s) {
  const [a, b] = MAP[s.seg], g = SEGS[s.seg];
  const q = g.k === 'run' ? s.d / (g.len + (g.end === 'goal' ? 0 : STOP)) : 1 - s.pt / (s.phase === 'hide' ? HIDE_TIME + REVEAL_TIME : REVEAL_TIME * 3);
  return a + (b - a) * Math.max(0, Math.min(1, q));
}

export const DOORS = [240, 500, 760, 1020]; // 승강장이 시작된 뒤 지하철 문까지의 거리
const STOP = DOORS[0]; // 버스 문도 같은 거리에 있어요. 문 앞에 닿으면 저절로 타요
// 탈 문이 얼마나 앞에 있는지 (없으면 null)
export function doorOff(s) {
  const g = SEGS[s.seg], o = g.len + STOP - s.d;
  return g.k !== 'run' || g.end === 'goal' || o > 800 ? null : o;
}

// ───────────── 난수와 길 만들기 ─────────────
export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hw: 앞뒤 반폭, f: 마주 오는 빠르기, stun: 부딪히면 멈추는 시간. 모두 줄을 바꿔서 피해요
export const KINDS = {
  walk: { hw: 11, f: 0.28, stun: 0.75 },
  phone: { hw: 11, f: 0.12, stun: 0.75 },
  couple: { hw: 12, f: 0.16, stun: 0.8 },
  dog: { hw: 22, f: 0.2, stun: 0.75 },
  stall: { hw: 28, f: 0, stun: 0.8 },
  sign: { hw: 10, f: 0, stun: 0.7 },
  cone: { hw: 9, f: 0, stun: 0.55 },
  puddle: { hw: 18, f: 0, stun: 0.5 },
  doves: { hw: 16, f: 0, stun: 0.4 },
};

const cache = new Map();
export function track(seed, seg) {
  const key = seed + ':' + seg;
  if (cache.has(key)) return cache.get(key);
  const g = SEGS[seg], out = [];
  if (g.k !== 'run') return out;
  const r = rng(seed * 7 + seg * 1009), pick = (a) => a[(r() * a.length) | 0];
  let id = 1;
  const put = (k, x, lane, o = {}) => out.push({ id: id++, k, x, lane, span: 1, v: (r() * 1000) | 0, ...o });
  const BIG = ['walk', 'walk', 'phone', 'dog'], SMALL = ['cone', 'puddle', 'doves', 'sign'], some = () => pick(r() < 0.55 ? BIG : SMALL);
  let x = 420, n = 0;
  while (x < g.len - 90) { // 세 줄 가운데 한 줄은 늘 비어 있어요
    const a = (r() * 3) | 0, b = (a + 1 + ((r() * 2) | 0)) % 3, t = n < 2 ? 'one' : pick(['one', 'two', 'two', 'two', 'couple', 'stall']);
    if (t === 'couple') put('couple', x, a > 1 ? 1 : a, { span: 2 });
    else if (t === 'stall') { const l = r() < 0.5 ? 0 : 2; put('stall', x, l); if (r() < 0.6) put(pick(SMALL), x + 6, 1); }
    else { put(some(), x, a); if (t === 'two') put(some(), x + (r() - 0.5) * 30, b); }
    const gap = 285 - seg * 12 + r() * 60;
    if (n % 3 === 1) put('coffee', x + gap * 0.5, (r() * 3) | 0, { item: 1 });
    x += gap; n++;
  }
  out.sort((p, q) => p.x - q.x);
  if (cache.size > 24) cache.clear();
  cache.set(key, out);
  return out;
}
export const offOf = (e, d) => (e.x - d) * (1 + (KINDS[e.k]?.f || 0));

// ───────────── 상태 ─────────────
// 차림: { wear: 옷 id, props: [소품 id] }
const has = (c, p) => c.props.includes(p);
export function newGame(seed = 1 + ((Math.random() * 1e9) | 0), gearM = null, gearG = null) {
  const M = check('man', gearM), G = check('girl', gearG), limit = LIMIT + (has(M, 'watch') ? 1 : 0) - (has(G, 'watch') ? 1 : 0);
  return {
    seed, phase: 'count', pt: COUNT_TIME, time: limit, limit, winner: null, seg: 0, d: 0, got: [],
    man: { lane: 1, y: 1, z: 0, vz: 0, spd: 0, stun: 0, reply: 0, boost: 0, inv: 0, wear: M.wear, props: M.props },
    girl: { charge: has(G, 'clover') ? 2 : 1, wave: 5, wear: G.wear, props: G.props },
    nags: [], nid: 1, hide: null, rs: (seed ^ 0x5bd1e995) | 0,
    stat: { bump: 0, nag: 0, dodge: 0, caught: 0, item: 0 },
    ev: [], evn: 0,
  };
}
function rnd(s) { const f = rng(s.rs); const v = f(); s.rs = (s.rs + 0x6d2b79f5) | 0; return v; }
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 14) s.ev.shift(); }

export const waveCd = (g) => (gcan(g, 'wave') ? 6.5 : 10);
const chargeRate = (g) => (gcan(g, 'charge') ? 1.28 : 1) * (has(g, 'battery') ? 1.12 : 1) / 2.3;
const nagSpeed = (g) => 350 * (gcan(g, 'zip') ? 1.24 : 1) * (has(g, 'shoes') ? 1.07 : 1);
const sip = (m) => 2.4 + (can(m, 'coffee') ? 1.8 : 0) + (has(m, 'battery') ? 0.6 : 0); // 커피 힘이 가는 시간
export const speedNow = (m) => SPEED * (can(m, 'fast') ? 1.05 : 1) * (has(m, 'shoes') ? 1.02 : 1) * (m.boost > 0 ? 1.4 : 1) * (m.reply > 0 ? 0.3 : 1);

function nextSeg(s) {
  s.seg++; s.d = 0; s.got = []; s.nags = [];
  const m = s.man; m.lane = 1; m.y = 1; m.z = m.vz = 0; m.stun = m.reply = 0;
  if (SEGS[s.seg].k === 'hide') { s.phase = 'hide'; s.pt = HIDE_TIME; s.hide = { m: null, g: null, hit: null, x: null }; emit(s, 'hide', { v: SEGS[s.seg].veh }); }
  else { s.phase = 'run'; s.pt = 0; s.hide = null; emit(s, 'seg', { i: s.seg }); }
}
function finish(s, winner) { s.phase = 'over'; s.winner = winner; s.pt = 0; s.nags = []; emit(s, 'over', { winner }); }

// 여자친구가 하는 일. a: 'msg'(줄 l로 "어디야?"), 'wave'(뽀글이가 있는 두 줄로 "대체 언제와?!"), 'spot'(숨은 곳 l 찍기)
export function girlAct(s, a, l) {
  const g = s.girl;
  if (a === 'spot') { if (s.phase === 'hide' && l >= 0 && l < 3) { s.hide.g = l; return true; } return false; }
  if (s.phase !== 'run' || riding(s)) return false;
  if (a === 'msg') {
    if (g.charge < 1 || !(l >= 0 && l < 3)) return false;
    g.charge -= 1; s.nags.push({ id: s.nid++, k: 'msg', lane: l, span: 1, off: NAG_FROM });
    emit(s, 'send', { l }); return true;
  }
  if (a === 'wave') {
    if (g.wave > 0) return false;
    const at = s.man.lane === 1 ? (rnd(s) < 0.5 ? 0 : 1) : s.man.lane >> 1; // 한 줄은 늘 비워 둬요
    g.wave = waveCd(g); s.nags.push({ id: s.nid++, k: 'wave', lane: at, span: 2, off: NAG_FROM });
    emit(s, 'wave', { l: at }); return true;
  }
  return false;
}
const riding = (s) => { const o = doorOff(s); return o !== null && o < STOP; }; // 문이 보이면 알아서 타러 가요
export const manSpot = (s, l) => { if (s.phase === 'hide' && l >= 0 && l < 3) s.hide.m = l; };

function moveMan(s, dt) {
  const m = s.man;
  for (const k of ['stun', 'reply', 'boost', 'inv']) m[k] = Math.max(0, m[k] - dt);
  const q = dt * (can(m, 'step') ? 12 : 7.2);
  m.y += Math.max(-q, Math.min(q, m.lane - m.y));
  if (m.z > 0 || m.vz > 0) { m.z += m.vz * dt; m.vz -= 960 * dt; if (m.z <= 0) { m.z = 0; m.vz = 0; } }
  const go = s.phase === 'run' && m.stun <= 0 ? speedNow(m) : 0;
  m.spd += (go - m.spd) * (1 - Math.exp(-dt * (go > m.spd ? 5.5 : 22)));
}
const overlap = (y, lane, span) => y > lane - 0.6 && y < lane + span - 1 + 0.6;

// 한 걸음. inp: {up, down} (누른 순간만 true). 판정은 남자친구 쪽 휴대폰이 맡아요
// 조작은 위와 아래 둘뿐이에요 (사용자 요청). 한 번에 한 줄씩 폴짝 옮겨서 사람도 잔소리도 피하고, 지하철과 버스는 문 앞에서 저절로 타요
export function step(s, inp, dt) {
  const m = s.man, g = s.girl, seg = SEGS[s.seg], go = (inp.down ? 1 : 0) - (inp.up ? 1 : 0);
  inp.up = inp.down = false;
  if (s.phase === 'over') { moveMan(s, dt); return; }
  if (s.phase === 'count') { s.pt -= dt; if (s.pt <= 0) { s.phase = 'run'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase === 'board') { s.pt -= dt; moveMan(s, dt); if (s.pt <= 0) nextSeg(s); return; }
  if (s.phase === 'hide') {
    const was = s.pt; s.pt -= dt;
    const h = s.hide;
    if (gcan(g, 'hint') && was > 1.7 && s.pt <= 1.7) { const o = [0, 1, 2].filter((i) => i !== h.m); h.x = o[(rnd(s) * o.length) | 0]; emit(s, 'hint', { l: h.x }); }
    if (s.pt <= 0) {
      if (h.m === null) h.m = (rnd(s) * 3) | 0;
      if (h.g === null) h.g = (rnd(s) * 3) | 0;
      h.hit = h.m === h.g; s.phase = 'reveal'; s.pt = REVEAL_TIME;
      if (h.hit) { s.stat.caught++; s.time = Math.max(0.5, s.time - CAUGHT); }
      emit(s, 'reveal', { hit: h.hit });
    }
    return;
  }
  if (s.phase === 'reveal') {
    s.pt -= dt;
    if (s.pt <= 0) { const hit = s.hide.hit; nextSeg(s); if (!hit) m.boost = 2; }
    return;
  }

  s.time = Math.max(0, s.time - dt);
  if (s.time <= 0) return finish(s, 'girl');
  g.charge = Math.min(MAX_CHARGE, g.charge + dt * chargeRate(g)); g.wave = Math.max(0, g.wave - dt);

  // 달리기
  s.swift = Math.max(0, (s.swift || 0) - dt);
  const ride = riding(s), to = ride ? 0 : Math.max(0, Math.min(2, m.lane + go));
  if (to !== m.lane) { m.lane = to; m.vz = 190; m.z = 0.01; s.swift = 0.55; emit(s, 'jump'); } // swift: 방금 줄을 바꿨으면 아슬아슬하게 피한 것
  moveMan(s, dt);
  s.d += m.spd * dt;
  if (seg.end === 'goal' && s.d >= seg.len) return finish(s, 'man');
  if (ride && doorOff(s) <= 0) {
    s.phase = 'board'; s.pt = BOARD_TIME; s.nags = []; emit(s, 'board', { v: seg.end }); return;
  }
  if (ride) { s.nags = []; return; }

  // 부딪히기와 줍기
  for (const e of track(s.seed, s.seg)) {
    const off = offOf(e, s.d);
    if (off > 60) { if (e.x - s.d > 160) break; continue; }
    if (off < -60 || s.got.includes(e.id)) continue;
    if (e.item) {
      const pull = can(m, 'magnet'), clover = has(m, 'clover');
      if (Math.abs(off) < (pull ? 34 : clover ? 29 : 24) && Math.abs(m.y - e.lane) < (pull ? 1.7 : clover ? 0.95 : 0.62)) { s.got.push(e.id); s.stat.item++; m.boost = Math.max(m.boost, sip(m)); emit(s, 'item', { l: e.lane }); }
      continue;
    }
    const K = KINDS[e.k];
    if (m.inv > 0 || Math.abs(off) > K.hw + 7 || !overlap(m.y, e.lane, e.span)) continue;
    s.got.push(e.id); s.stat.bump++;
    m.stun = K.stun * (can(m, 'tough') ? 0.45 : 1) * (has(m, 'band') ? 0.88 : 1); m.inv = m.stun + 0.9; m.spd *= 0.2; m.reply = 0; m.boost = 0;
    emit(s, 'bump', { i: e.k, id: e.id });
  }

  // 잔소리
  const v = nagSpeed(g);
  for (const q of s.nags) {
    const was = q.off; q.off -= v * dt;
    if (q.done || was < -20 || q.off > 14) continue;
    if (!overlap(m.y, q.lane, q.span)) { if (q.off < -12) { q.done = 1; s.stat.dodge++; if (s.swift > 0) emit(s, 'dodge'); } continue; }
    if (q.off < -14 || m.inv > 0) continue;
    q.done = 1;
    const long = (gcan(g, 'long') ? 1.45 : 1) * (can(m, 'shrug') ? 0.5 : 1) * (has(m, 'band') ? 0.88 : 1) * (has(g, 'band') ? 1.12 : 1);
    s.stat.nag++; m.boost = 0;
    if (q.k === 'msg') { m.reply = 1.5 * long; m.inv = m.reply * 0.5; emit(s, 'nag'); }
    else { m.stun = 1.1 * long; m.inv = m.stun + 0.6; m.spd *= 0.2; emit(s, 'boom'); }
  }
  s.nags = s.nags.filter((q) => q.off > -160 && !(q.done && q.k === 'msg' && q.off > -14));
}
// 여자친구 쪽 화면용: 판정 없이 다음 소식이 올 때까지 부드럽게 흘려보내기
export function coast(s, dt) {
  const m = s.man, g = s.girl;
  if (['count', 'board', 'hide', 'reveal'].includes(s.phase)) s.pt = Math.max(0, s.pt - dt);
  if (s.phase === 'run') s.time = Math.max(0, s.time - dt);
  if (s.phase !== 'count') moveMan(s, dt);
  if (s.phase !== 'run') return;
  const lead = s.lead || 0, fix = lead * (1 - Math.exp(-dt * 10));
  s.lead = lead - fix; s.d += m.spd * dt + fix;
  for (const q of s.nags) q.off -= nagSpeed(g) * dt;
  g.charge = Math.min(MAX_CHARGE, g.charge + dt * chargeRate(g)); g.wave = Math.max(0, g.wave - dt);
}

// ───────────── 통신용 압축 ─────────────
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export function pack(s) {
  const m = s.man, g = s.girl, h = s.hide;
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, sg: s.seg, d: r1(s.d), o: s.got.slice(-14),
    m: [m.lane, r2(m.y), r1(m.z), r1(m.vz), r1(m.spd), r2(m.stun), r2(m.reply), r2(m.boost), r2(m.inv)], g: [r2(g.charge), r2(g.wave)],
    n: s.nags.map((q) => [q.id, q.k, q.lane, q.span, r1(q.off), q.done || 0]), ni: s.nid, rs: s.rs,
    // 숨은 곳은 결과가 나온 뒤에만 알려 줘요
    h: h ? [h.hit === null ? null : h.m, h.g, h.hit, h.x] : 0,
    s: Object.values(s.stat), e: s.ev.slice(-6),
  };
}
export function apply(s, r) {
  const jump = s.seg !== r.sg || s.phase !== r.p;
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.seg = r.sg; s.got = r.o; s.rs = r.rs; s.nid = r.ni;
  if (jump || Math.abs(r.d - s.d) > 160) { s.d = r.d; s.lead = 0; } else s.lead = r.d - s.d;
  const m = s.man, y = m.y;
  [m.lane, m.y, m.z, m.vz, m.spd, m.stun, m.reply, m.boost, m.inv] = r.m;
  if (!jump && Math.abs(y - m.y) < 1.2) m.y = y + (m.y - y) * 0.5;
  [s.girl.charge, s.girl.wave] = r.g;
  s.nags = r.n.map(([id, k, lane, span, off, done]) => ({ id, k, lane, span, off, done }));
  s.hide = r.h ? { m: r.h[0], g: r.h[1], hit: r.h[2], x: r.h[3] } : null;
  Object.keys(s.stat).forEach((k, i) => { s.stat[k] = r.s[i]; });
}
