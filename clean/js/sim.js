// '치웠어? 안치웠어?' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
//   뽀글이는 휙! 던지고, 여자친구는 지나가기만 하면 치워져요. 방에서는 쓰레기, 거실에서는 빨래예요.
//   여자친구의 "치웠어?"에 가까이서 걸리면 뽀글이가 얼어붙어요. 바닥의 커피는 먼저 줍는 사람 것이에요.
// 시간이 끝났을 때 남은 개수가 목표를 넘으면 뽀글이, 목표까지면 여자친구가 이겨요.
// 심판은 언제나 여자친구 쪽 휴대폰이 맡아요. 뽀글이 쪽은 자기 움직임과 던지기만 바로 보여 주고 나머지는 심판을 따라가요.

import { POWER, hasPower } from '../../js/goods.js';

export const W = 400, H = 560;
export const ROUND = 45, COUNT_TIME = 3.4, RUSH = 10, GOAL = 10;
export const FLOOR = { x0: 24, x1: 376, y0: 146, y1: 540 };
export const ROLES = ['man', 'girl'];

// solid: 지나갈 수 없는 가구 [x, y, w, h] (발이 닿는 바닥 면적). cd: 휙!이 다시 차는 시간, pick: 하나 치우고 다음 것까지
export const MAPS = {
  room: { start: 7, cd: 0.5, pick: 0.3, solid: [[22, 118, 118, 100], [262, 118, 116, 52], [152, 318, 96, 40]], from: { man: [92, 420], girl: [300, 420] } },
  living: { start: 7, cd: 0.5, pick: 0.48, solid: [[22, 118, 76, 46], [302, 118, 76, 46], [130, 118, 140, 40]], from: { man: [70, 230], girl: [330, 230] } },
};
// 빨래대 네 개, 하나에 다섯 자리
export const RACKS = [[46, 306], [214, 306], [46, 446], [214, 446]].map(([x, y]) => ({ x, y, w: 140 }));
export const PER = 5, PEGS = RACKS.length * PER;
export const pegX = (i) => RACKS[(i / PER) | 0].x + 14 + (i % PER) * 28;
export const pegY = (i) => RACKS[(i / PER) | 0].y;

export const KINDS = 8; // 쓰레기도 빨래도 여덟 가지 그림
export const FLY = 0.42; // 휙! 날아가는 시간
export const NAG = { r: 100, cd: 6, stun: 1.4 };
export const COFFEE = 4; // 커피 힘이 가는 시간

// 옷의 힘은 js/goods.js의 POWER.clean에 있어요. 샵 설명과 같은 표를 보고, 두 맵에서 모두 뜻이 있어요
const PERKS = POWER.clean;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);

const newChar = (role, o, [x, y]) => ({
  role, wear: o?.wear || '', props: o?.props || [], perk: PERKS[role][o?.wear] || '',
  x, y, vx: 0, vy: 0, fx: 0, walk: 0,
  cd: 0, shot: 0, sk: 0, kick: 0, // 조종하는 쪽이 관리
  stun: 0, inv: 0, boost: 0, hand: 0, // 심판이 관리
});

// cfg: { man: {wear, props}, girl: {wear, props} }
export function newGame(seed, map, cfg = {}) {
  const M = MAPS[map], man = newChar('man', cfg.man, M.from.man), girl = newChar('girl', cfg.girl, M.from.girl);
  const s = {
    map, phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, seed: seed | 0, man, girl,
    goal: GOAL - (prop(man, 'watch') ? 1 : 0) + (prop(girl, 'watch') ? 1 : 0),
    things: [], items: [], nextItem: 5, itemId: 1, made: 0, done: 0, shots: [], sn: 0, seen: 0, ev: [], evn: 0,
  };
  for (let i = 0; i < M.start; i++) {
    let x, y, n = 0;
    if (map === 'living') { let p; do { p = (rnd(s) * PEGS) | 0; } while (!free(s, p) && ++n < 60); [x, y] = [pegX(p), pegY(p)]; }
    else do { [x, y] = place(s, 40 + rnd(s) * 320, 185 + rnd(s) * 340); } while (++n < 20 && s.things.some((q) => Math.hypot(q.x - x, q.y - y) < 46));
    s.things.push({ id: -1 - i, k: (rnd(s) * KINDS) | 0, x, y, x0: x, y0: y, age: FLY + 1 });
  }
  return s;
}
export const count = (s) => s.things.length;
export const leader = (s) => (count(s) > s.goal ? 'man' : 'girl');

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
export const skillCd = (s, role) => (role === 'girl' ? NAG.cd : MAPS[s.map].cd) * (hasPower(s[role].perk, 'quick') ? (role === 'girl' ? 0.65 : 0.96) : 1) * (prop(s[role], 'battery') ? (role === 'girl' ? 0.88 : 0.98) : 1);
export const nagR = (s) => NAG.r * (hasPower(s.girl.perk, 'loud') ? 1.3 : 1) * (hasPower(s.man.perk, 'hide') ? 0.72 : 1);
export const speedOf = (c) => 166 * (c.boost > 0 ? 1.32 : 1) * (hasPower(c.perk, 'fast') ? 1.08 : hasPower(c.perk, 'fly') ? 1.04 : 1) * (prop(c, 'shoes') ? 1.04 : 1);
const reachOf = (c) => (hasPower(c.perk, 'reach') ? 38 : 30);
const sipOf = (c) => COFFEE * (hasPower(c.perk, 'long') ? 2 : 1) * (prop(c, 'clover') ? 1.4 : 1);

// ───────────── 움직이기 ─────────────
export const canSkill = (s, role) => s[role].cd <= 0 && s[role].stun <= 0;

// 가구 밖으로 밀어내기
export function pushOut(s, x, y, r) {
  for (const [a, b, w, h] of MAPS[s.map].solid) {
    if (x <= a - r || x >= a + w + r || y <= b - r || y >= b + h + r) continue;
    const L = x - (a - r), R = a + w + r - x, U = b - r > FLOOR.y0 ? y - (b - r) : 1e9, D = b + h + r - y, m = Math.min(L, R, U, D); // 위쪽 벽에 붙은 가구는 위로 나갈 수 없어요
    if (m === L && a - r > FLOOR.x0) x = a - r; else if (m === R && a + w + r < FLOOR.x1) x = a + w + r; else if (m === U) y = b - r; else y = b + h + r;
  }
  return [x, y];
}
// 쓰레기나 커피가 놓일 자리: 바닥 안, 가구 밖
export function place(s, x, y) {
  [x, y] = pushOut(s, clamp(x, FLOOR.x0 + 12, FLOOR.x1 - 12), clamp(y, FLOOR.y0 + 14, FLOOR.y1 - 6), 16);
  return [Math.round(x), Math.round(y)];
}

// inp: {x, y, act, mul}
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play' && c.stun <= 0;
  let ix = live ? inp.x || 0 : 0, iy = live ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  c.cd = Math.max(0, c.cd - dt * (role === 'man' ? inp.work || 1 : 1)); c.kick = Math.max(0, c.kick - dt * 3);
  if (inp.act && live && canSkill(s, role)) { if (role === 'man') toss(s); else { c.sk++; c.cd = skillCd(s, role); c.kick = 1; } }
  inp.act = false;
  const sp = speedOf(c) * (inp.mul || 1), k = 1 - Math.exp(-dt * 15);
  c.vx += (ix * sp - c.vx) * k; c.vy += (iy * sp - c.vy) * k;
  c.x += c.vx * dt; c.y += c.vy * dt;
  keepIn(s, c); animate(c, dt);
}
function keepIn(s, c) {
  c.x = clamp(c.x, FLOOR.x0, FLOOR.x1); c.y = clamp(c.y, FLOOR.y0, FLOOR.y1);
  if (!hasPower(c.perk, 'fly')) { [c.x, c.y] = pushOut(s, c.x, c.y, 10); c.x = clamp(c.x, FLOOR.x0, FLOOR.x1); }
}
export function animate(c, dt) {
  const v = Math.hypot(c.vx, c.vy);
  c.walk += Math.min(v, 220) * dt * 0.105;
  c.fx += ((v > 14 ? c.vx / Math.max(v, 1) : 0) - c.fx) * (1 - Math.exp(-dt * 12));
}

// ───────────── 휙! ─────────────
const free = (s, p) => !s.things.some((q) => q.x === pegX(p) && q.y === pegY(p));
export function nearPeg(s, c) { // 가장 가까운 빈 빨래 자리
  let best = -1, bd = 1e9;
  for (let i = 0; i < PEGS; i++) { const d = Math.hypot(pegX(i) - c.x, pegY(i) - c.y); if (d < bd && free(s, i)) { bd = d; best = i; } }
  return best;
}
function toss(s) {
  const c = s.man; let x, y;
  if (s.map === 'living') { const p = nearPeg(s, c); if (p < 0) return; [x, y] = [pegX(p), pegY(p)]; } // 빨래는 알아서 가까운 빨래대로
  else { const a = (Math.hypot(c.vx, c.vy) > 20 ? Math.atan2(c.vy, c.vx) : rnd(s) * 6.283) + (rnd(s) - 0.5) * 1.6, d = 62 + rnd(s) * 58; [x, y] = place(s, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); }
  c.cd = skillCd(s, 'man'); c.shot++;
  addShot(s, { n: c.shot, x: Math.round(c.x), y: Math.round(c.y), p: [(rnd(s) * KINDS) | 0, x, y] });
}
// 두 휴대폰이 똑같은 것을 만들어요
export function addShot(s, m) {
  if (m.n <= s.sn) return false;
  s.shots.push(m); if (s.shots.length > 6) s.shots.shift();
  s.sn = m.n; s.man.kick = 1; s.made++;
  const [k, x, y] = m.p; s.things.push({ id: m.n, k, x, y, x0: m.x, y0: m.y, age: 0 });
  emit(s, 'toss', { x: m.x, y: m.y });
  return true;
}

// ───────────── 심판 ─────────────
function dec(o, k, dt) { o[k] = Math.max(0, o[k] - dt); }
const TIMERS = ['stun', 'inv', 'boost', 'hand'];
export function stun(s, c, t) {
  if (c.inv > 0) return false;
  const k = t * (hasPower(c.perk, 'tough') ? 0.55 : 1) * (prop(c, 'band') ? 0.8 : 1);
  c.stun = k; c.inv = k + 1.6; c.vx = c.vy = 0;
  return true;
}

export function stepRules(s, dt) {
  const { man: M, girl: G } = s;
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  for (const c of [M, G]) for (const k of TIMERS) dec(c, k, dt);
  const was = s.time;
  s.time = Math.max(0, s.time - dt);
  if (was > RUSH && s.time <= RUSH) emit(s, 'rush');
  if (s.time <= 0) return finish(s);

  if (G.sk > s.seen) { // 치웠어?
    s.seen = G.sk;
    const h = Math.hypot(M.x - G.x, M.y - G.y) < nagR(s) && stun(s, M, NAG.stun * (prop(G, 'band') ? 1.15 : 1));
    emit(s, 'nag', { h: h ? 1 : 0, x: r1(G.x), y: r1(G.y), r: Math.round(nagR(s)) });
    if (h && hasPower(M.perk, 'roar') && stun(s, G, 1.1)) emit(s, 'roar', { x: r1(M.x), y: r1(M.y) });
  }
  for (const q of s.things) q.age += dt;
  if (G.stun <= 0 && G.hand <= 0) { // 지나가면 쏙!
    let best = null, bd = reachOf(G);
    for (const q of s.things) { const d = Math.hypot(q.x - G.x, q.y - G.y); if (q.age >= FLY && d < bd) { bd = d; best = q; } }
    if (best) { s.things.splice(s.things.indexOf(best), 1); G.hand = MAPS[s.map].pick; s.done++; emit(s, 'pick', { x: best.x, y: best.y, i: best.k }); }
  }
  stepItems(s, dt);
}

function stepItems(s, dt) { // 커피. 먼저 줍는 사람 것
  s.nextItem -= dt;
  for (const it of s.items) it.t -= dt;
  if (s.items.some((i) => i.t <= 0)) s.items = s.items.filter((i) => i.t > 0);
  if (s.nextItem <= 0) {
    s.nextItem = 7 + rnd(s) * 3; let x, y, n = 0;
    do { [x, y] = place(s, 40 + rnd(s) * 320, 190 + rnd(s) * 330); } while (++n < 12 && ([s.man, s.girl].some((c) => Math.hypot(x - c.x, y - c.y) < 90) || (s.map === 'living' && RACKS.some((r) => Math.abs(r.y - y) < 26 && x > r.x - 10 && x < r.x + r.w + 10))));
    s.items.push({ id: s.itemId++, x, y, t: 9 }); emit(s, 'spawn', { x, y });
  }
  for (const it of s.items) for (const c of [s.man, s.girl]) {
    const dx = c.x - it.x, dy = c.y - 6 - it.y, d = Math.hypot(dx, dy);
    if (it.t > 0 && d > 28 && d < 150 && hasPower(c.perk, 'magnet')) { const v = Math.min(d, 220 * dt); it.x += (dx / d) * v; it.y += (dy / d) * v; }
    if (it.t <= 0 || d > 28) continue;
    it.t = -1; c.boost = sipOf(c); emit(s, 'item', { r: c.role, x: r1(it.x), y: r1(it.y) });
  }
}
function finish(s) { s.phase = 'over'; s.pt = 0; s.winner = leader(s); emit(s, 'over', { w: s.winner }); }

// 뽀글이 쪽 휴대폰용: 판정 없이 시계와 날아가는 것만 흐르게
export function stepTimers(s, dt) {
  if (s.phase === 'count') { dec(s, 'pt', dt); return; }
  if (s.phase !== 'play') return;
  for (const c of [s.man, s.girl]) for (const k of TIMERS) dec(c, k, dt);
  dec(s, 'time', dt);
  for (const q of s.things) q.age += dt;
  for (const it of s.items) it.t -= dt;
}

// ───────────── 통신용 압축 ─────────────
export const packChar = (c) => [r1(c.x), r1(c.y), r1(c.vx), r1(c.vy), c.shot, c.sk, r2(c.cd)];
export const unpackChar = (a) => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], shot: a[4], sk: a[5], cd: a[6], age: 0 });
export function packRules(s) {
  const f = (c) => [r2(c.stun), r2(c.inv), r2(c.boost)];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, m: f(s.man), g: f(s.girl), md: s.made, dn: s.done, sn: s.sn,
    q: s.things.flatMap((q) => [q.id, q.k, q.x, q.y, q.age < FLY ? Math.round(q.age * 100) : -1, Math.round(q.x0), Math.round(q.y0)]),
    i: s.items.filter((i) => i.t > 0).map((i) => [i.id, Math.round(i.x), Math.round(i.y), r1(i.t)]),
    e: s.ev.filter((e) => e.k !== 'toss').slice(-7), sd: s.seed, ni: r1(s.nextItem), ii: s.itemId, // toss는 뽀글이 쪽이 스스로 보여 줘요
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.done = r.dn;
  for (const [c, v] of [[s.man, r.m], [s.girl, r.g]]) [c.stun, c.inv, c.boost] = v;
  const old = new Map(s.things.map((q) => [q.id, q])), L = [];
  for (let i = 0; i + 6 < r.q.length; i += 7) { const [id, k, x, y, a, x0, y0] = r.q.slice(i, i + 7); L.push(old.get(id) || { id, k, x, y, x0, y0, age: a < 0 ? FLY + 1 : a / 100 }); }
  for (const q of s.things) if (q.id > r.sn) L.push(q); // 방금 던져서 심판이 아직 모르는 것
  s.things = L; if (r.sn >= s.sn) s.made = r.md;
  s.items = r.i.map(([id, x, y, t]) => ({ id, x, y, t }));
  s.seed = r.sd; s.nextItem = r.ni; s.itemId = r.ii;
}
// 심판에게서 온 사건 가운데 내 몸(뽀글이)에 바로 닿는 것
export function applyEvent(s, e) { if (e.k === 'nag' && e.h) s.man.vx = s.man.vy = 0; }

// 상대 캐릭터를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role];
  net.age += dt;
  const a = Math.min(net.age, 0.25), tx = net.x + net.vx * a, ty = net.y + net.vy * a;
  const k = Math.hypot(tx - c.x, ty - c.y) > 90 ? 1 : 1 - Math.exp(-dt * 16);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.vx = net.vx; c.vy = net.vy;
  c.kick = net.sk > c.sk ? 1 : Math.max(0, c.kick - dt * 3);
  c.sk = Math.max(c.sk, net.sk); c.shot = net.shot; c.cd = Math.max(0, net.cd - net.age);
  keepIn(s, c); animate(c, dt);
}
