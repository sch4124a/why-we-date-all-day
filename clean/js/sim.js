// '치웠어? 안치웠어?' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
//   방(room): 뽀글이는 쓰레기를 던지고, 여자친구는 주워서 쓰레기통에 비워요.
//   거실(living): 뽀글이는 세탁기에서 빨래를 꺼내 널고, 여자친구는 마른 빨래를 개서 서랍에 넣어요.
// 시간이 끝났을 때 남은 개수가 목표보다 많으면 뽀글이, 목표 이하이면 여자친구가 이겨요. 딱 목표만큼이면 여자친구 승!
// 심판은 언제나 여자친구 쪽 휴대폰이 맡아요. 뽀글이 쪽은 자기 움직임과 던지기만 바로 보여 주고 나머지는 심판을 따라가요.

import { POWER, hasPower } from '../../js/goods.js';

export const W = 400, H = 560;
export const ROUND = 45, COUNT_TIME = 3.4, RUSH = 10;
export const FLOOR = { x0: 24, x1: 376, y0: 146, y1: 540 };
export const ROLES = ['man', 'girl'];

// solid: 지나갈 수 없는 가구 [x, y, w, h] (발이 닿는 바닥 면적)
export const MAPS = {
  room: { goal: 13, start: 10, solid: [[22, 118, 118, 100], [262, 118, 116, 52], [152, 318, 96, 40]], bin: { x: 344, y: 494 }, from: { man: [92, 420], girl: [300, 420] } },
  living: { goal: 8, start: 6, solid: [[22, 118, 76, 46], [302, 118, 76, 46], [130, 118, 140, 40]], washer: { x: 60, y: 164 }, drawer: { x: 340, y: 164 }, from: { man: [70, 230], girl: [330, 230] } },
};
// 빨래대 네 개, 하나에 다섯 자리
export const RACKS = [[46, 306], [214, 306], [46, 446], [214, 446]].map(([x, y]) => ({ x, y, w: 140 }));
export const PER = 5, PEGS = RACKS.length * PER;
export const pegX = (i) => RACKS[(i / PER) | 0].x + 14 + (i % PER) * 28;
export const pegY = (i) => RACKS[(i / PER) | 0].y;

export const TRASH_KINDS = 8, CLOTH_KINDS = 8;
export const FLY = 0.42; // 던진 쓰레기가 날아가는 시간
export const AMMO = 4, AMMO_T = 0.7; // 간식을 까먹는 속도 (한 개에 몇 초)
export const REST = 0.27; // 던진 뒤 한숨 돌리는 시간. 하나씩 연타하면 손해, 모아서 던지면 이득이에요 (사용자 요청: 연타만으로 유리하지 않게)
export const BAG = { room: 8, living: 6 }; // 여자친구가 한 번에 드는 양
export const LOAD = 5; // 뽀글이가 한 번에 드는 빨래
export const PICK_T = 0.36, HANG_T = 0.32, FOLD_T = 0.63, LOAD_T = 0.13;
export const WET = 3.2; // 막 넌 빨래는 마를 때까지 갤 수 없어요
export const NAG = { r: 98, cd: 6.5, stun: 1.35 }, SHAKE = { r: 74, cd: 6.5, stun: 1.15 };
export const DROPS = { room: { man: ['coffee', 'buds', 'party'], girl: ['coffee', 'mega', 'robot'] }, living: { man: ['coffee', 'buds', 'pile'], girl: ['coffee', 'mega', 'sun'] } };

// 옷의 힘은 js/goods.js의 POWER.clean에 있어요. 샵 설명과 같은 표를 보고, 두 맵에서 모두 뜻이 있어요
const PERKS = POWER.clean;

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);

const newChar = (role, o, [x, y]) => ({
  role, wear: o?.wear || '', props: o?.props || [], perk: PERKS[role][o?.wear] || '',
  x, y, vx: 0, vy: 0, fx: 0, walk: 0,
  cd: 0, ammo: 1, rest: 0, shot: 0, sk: 0, kick: 0, // 조종하는 쪽이 관리
  stun: 0, inv: 0, boost: 0, buds: 0, hot: 0, mega: 0, n: 0, hand: 0, // 심판이 관리. n: 들고 있는 개수, hot: 손이 빨라진 시간
});

// cfg: { man: {wear, props}, girl: {wear, props} }
export function newGame(seed, map, cfg = {}) {
  const M = MAPS[map], man = newChar('man', cfg.man, M.from.man), girl = newChar('girl', cfg.girl, M.from.girl);
  const s = {
    map, phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, seed: seed | 0, man, girl,
    goal: M.goal - (prop(man, 'watch') ? 1 : 0) + (prop(girl, 'watch') ? 1 : 0),
    trash: [], pegs: Array(PEGS).fill(null), items: [], nextItem: 3.5, itemId: 1, tid: 0, turn: 0,
    pet: -1, petN: 0, robot: null, made: 0, done: 0, shots: [], sn: 0, seen: { man: 0, girl: 0 }, ev: [], evn: 0,
  };
  if (map === 'room') for (let i = 0; i < M.start; i++) { let x, y, n = 0; do { [x, y] = place(s, 40 + rnd(s) * 320, 185 + rnd(s) * 340); } while (++n < 20 && s.trash.some((q) => Math.hypot(q.x - x, q.y - y) < 46)); addTrash(s, (rnd(s) * TRASH_KINDS) | 0, x, y, x, y, FLY + 1); }
  else for (let i = 0; i < M.start; i++) { let p, n = 0; do { p = (rnd(s) * PEGS) | 0; } while (s.pegs[p] && ++n < 60); s.pegs[p] = { k: (rnd(s) * CLOTH_KINDS) | 0, wet: 0 }; }
  return s;
}
export const count = (s) => (s.map === 'room' ? s.trash.length : s.pegs.reduce((n, p) => n + !!p, 0));
// 끝까지 아슬아슬하게: 지고 있는 쪽의 손이 빨라지고, 앞선 쪽은 조금 느려져요 (사용자 요청: 공평하게). -1(한참 앞섬) ~ 1(한참 뒤짐)
// 여자친구는 돌아다니며 치우느라 손이 느린 사람일수록 불리해서, 뒤지면 발도 조금 빨라지고 멀리서도 주워요
const EVEN = { room: { mid: 0.6, by: 4.5 }, living: { mid: 0.1, by: 2.7 } };
export const lag = (s, role) => clamp(((count(s) - s.goal + EVEN[s.map].mid) / EVEN[s.map].by) * (role === 'girl' ? 1 : -1), -1, 1);
export const leader = (s) => (count(s) > s.goal ? 'man' : 'girl');

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
const stunK = (c) => (hasPower(c.perk, 'tough') ? 0.55 : hasPower(c.perk, 'calm') ? 0.7 : 1) * (prop(c, 'band') ? 0.8 : 1);
const longK = (c) => (hasPower(c.perk, 'long') ? 1.5 : 1);
const cdK = (c) => (prop(c, 'battery') ? 0.88 : 1);
const handK = (s, c) => (c.hot > 0 ? 0.5 : 1) * (1 - lag(s, c.role) * (c.role === 'man' ? 0.45 : 0.5)) * (hasPower(c.perk, 'quick') ? 0.7 : 1) * (hasPower(c.perk, 'early') && s.time > ROUND - 10 ? 0.66 : 1) * (hasPower(c.perk, 'late') && s.time <= RUSH ? (c.role === 'man' ? 0.78 : 0.66) : 1);
export const skillCd = (s, role) => (role === 'girl' ? NAG.cd : SHAKE.cd) * cdK(s[role]);
export const ammoMax = (c) => AMMO + (hasPower(c.perk, 'more') ? 1 : 0);
export const cap = (s, role) => (role === 'girl' ? BAG[s.map] + (hasPower(s.girl.perk, 'more') ? 1 : 0) : LOAD + (hasPower(s.man.perk, 'more') ? 1 : 0));
export const nagR = (s) => NAG.r * (hasPower(s.girl.perk, 'loud') ? 1.25 : 1) * (hasPower(s.man.perk, 'hide') ? 0.74 : 1);
export const speedOf = (s, c) => 166 * (c.role === 'girl' ? 1 + Math.max(0, lag(s, 'girl')) * 0.25 : 1) * (c.boost > 0 ? 1.32 : 1) * (hasPower(c.perk, 'fast') ? 1.1 : hasPower(c.perk, 'fly') ? 1.03 : 1) * (prop(c, 'shoes') ? 1.05 : 1) * (inRack(s, c) && !hasPower(c.perk, 'fly') ? 0.6 : 1);
const inRack = (s, c) => s.map === 'living' && RACKS.some((r) => c.x > r.x - 4 && c.x < r.x + r.w + 4 && Math.abs(c.y - r.y) < 9); // 빨래 사이를 지날 때는 느릿느릿

// ───────────── 움직이기 ─────────────
export const canThrow = (s) => s.map === 'room' && s.man.ammo >= 1 && s.man.stun <= 0;
export const canSkill = (s, role) => (role === 'man' && s.map === 'room' ? canThrow(s) : s[role].cd <= 0 && s[role].stun <= 0);

// 가구 밖으로 밀어내기
export function pushOut(s, x, y, r) {
  for (const [a, b, w, h] of MAPS[s.map].solid) {
    if (x <= a - r || x >= a + w + r || y <= b - r || y >= b + h + r) continue;
    const L = x - (a - r), R = a + w + r - x, U = b - r > FLOOR.y0 ? y - (b - r) : 1e9, D = b + h + r - y, m = Math.min(L, R, U, D); // 위쪽 벽에 붙은 가구는 위로 나갈 수 없어요
    if (m === L && a - r > FLOOR.x0) x = a - r; else if (m === R && a + w + r < FLOOR.x1) x = a + w + r; else if (m === U) y = b - r; else y = b + h + r;
  }
  return [x, y];
}
// 쓰레기나 아이템이 놓일 자리: 바닥 안, 가구와 쓰레기통 밖
export function place(s, x, y) {
  x = clamp(x, FLOOR.x0 + 12, FLOOR.x1 - 12); y = clamp(y, FLOOR.y0 + 14, FLOOR.y1 - 6);
  [x, y] = pushOut(s, x, y, 16);
  const b = MAPS[s.map].bin;
  if (b) { const d = Math.hypot(x - b.x, y - b.y); if (d < 34) { const a = d < 1 ? Math.PI : Math.atan2(y - b.y, x - b.x); x = b.x + Math.cos(a) * 36; y = b.y + Math.sin(a) * 36; if (x > FLOOR.x1 - 12 || y > FLOOR.y1 - 6) { x = b.x - 36; y = Math.min(y, FLOOR.y1 - 6); } } }
  return [Math.round(x), Math.round(y)];
}

// inp: {x, y, act, mul}
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play' && c.stun <= 0;
  let ix = live ? inp.x || 0 : 0, iy = live ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  c.cd = Math.max(0, c.cd - dt); c.kick = Math.max(0, c.kick - dt * 3);
  c.rest = Math.max(0, c.rest - dt);
  if (role === 'man' && s.map === 'room' && live && c.rest <= 0) c.ammo = Math.min(ammoMax(c), c.ammo + (dt / AMMO_T) * (inp.work || 1) * (prop(c, 'battery') ? 1.07 : 1) / handK(s, c));
  if (inp.act && live && canSkill(s, role)) {
    if (role === 'man' && s.map === 'room') toss(s);
    else { c.sk++; c.cd = skillCd(s, role); c.kick = 1; if (role === 'man') emit(s, 'shake', { x: r1(c.x), y: r1(c.y) }); }
  }
  inp.act = false;
  const sp = speedOf(s, c) * (inp.mul || 1), k = 1 - Math.exp(-dt * 15);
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

// ───────────── 휙! 쓰레기 던지기 ─────────────
function toss(s) {
  const c = s.man, n = Math.floor(c.ammo), v = Math.hypot(c.vx, c.vy), a0 = v > 20 ? Math.atan2(c.vy, c.vx) : rnd(s) * 6.283, p = [];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i - (n - 1) / 2) * 0.62 + (rnd(s) - 0.5) * 0.3, d = 62 + rnd(s) * 58;
    p.push([(rnd(s) * TRASH_KINDS) | 0, ...place(s, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d)]);
  }
  c.ammo -= n; c.rest = REST; c.shot++;
  addShot(s, { n: c.shot, x: Math.round(c.x), y: Math.round(c.y), p });
}
// 두 휴대폰이 똑같은 쓰레기를 만들어요
export function addShot(s, m) {
  if (s.shots.some((q) => q.n === m.n) || m.n <= s.sn) return false;
  s.shots.push(m); if (s.shots.length > 6) s.shots.shift();
  s.sn = m.n; s.man.kick = 1; s.made += m.p.length;
  m.p.forEach(([k, x, y], i) => addTrash(s, k, x, y, m.x, m.y, 0, m.n * 10 + i));
  emit(s, 'toss', { c: m.p.length, x: m.x, y: m.y });
  return true;
}
function addTrash(s, k, x, y, x0, y0, age = 0, id = 100000 + s.tid++) { if (s.trash.length < 60) s.trash.push({ id, k, x, y, x0, y0, age }); }

// ───────────── 심판 ─────────────
function dec(o, k, dt) { o[k] = Math.max(0, o[k] - dt); }
const TIMERS = ['stun', 'inv', 'boost', 'buds', 'hot', 'hand'];
export const PET = { at: 26, dur: 3 };
// 고양이나 강아지가 지나가는 길. q: 0~1
export function petAt(map, q) {
  if (map === 'room') return { x: 96 + Math.sin(q * 3.1) * 250 - q * 60, y: 236 + q * 290 };
  return { x: -30 + q * 460, y: 372 + Math.sin(q * 9) * 16 };
}
export function stun(s, c, t) {
  if (c.inv > 0) return false;
  const k = t * stunK(c); c.stun = k; c.inv = k + 1.6; c.vx = c.vy = 0;
  if (c.role === 'man') c.ammo = 0;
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

  // 치웠어? / 탈탈!
  if (G.sk > s.seen.girl) {
    s.seen.girl = G.sk;
    const mega = G.mega > 0, near = Math.hypot(M.x - G.x, M.y - G.y) < nagR(s); G.mega = 0;
    let h = 0;
    if (mega || near) h = M.buds > 0 ? 2 : stun(s, M, NAG.stun) ? 1 : 0;
    emit(s, 'nag', { h, m: mega ? 1 : 0, x: r1(G.x), y: r1(G.y), r: Math.round(nagR(s)) });
    if (h === 1 && hasPower(M.perk, 'roar') && stun(s, G, 0.8)) emit(s, 'roar', { x: r1(M.x), y: r1(M.y) });
  }
  if (M.sk > s.seen.man) {
    s.seen.man = M.sk;
    if (Math.hypot(M.x - G.x, M.y - G.y) < SHAKE.r) splash(s, SHAKE.stun);
  }
  s.map === 'room' ? stepRoom(s, dt) : stepLiving(s, dt);
  stepPet(s, dt); stepItems(s, dt);
}
// 여자친구가 물벼락이나 날아온 쓰레기를 맞았을 때
function splash(s, t) {
  const { man: M, girl: G } = s;
  if (G.inv > 0) return;
  if (hasPower(G.perk, 'belly')) { G.inv = 2; const h = stun(s, M, 0.45); emit(s, 'belly', { h: h ? 1 : 0, x: r1(G.x), y: r1(G.y) }); return; }
  if (stun(s, G, t)) emit(s, 'wet', { x: r1(G.x), y: r1(G.y) });
}

function stepRoom(s, dt) {
  const { girl: G } = s, C = cap(s, 'girl');
  for (const q of s.trash) { const was = q.age; q.age += dt; if (was < FLY && q.age >= FLY && was >= 0 && q.id < 100000 && Math.hypot(q.x - G.x, q.y - G.y) < 21) splash(s, 0.75); }
  if (G.stun <= 0 && G.hand <= 0 && G.n < C) {
    let best = null, bd = 27 + Math.max(0, lag(s, 'girl')) * 22;
    for (const q of s.trash) { const d = Math.hypot(q.x - G.x, q.y - G.y); if (q.age >= FLY && d < bd) { bd = d; best = q; } }
    if (best) { s.trash.splice(s.trash.indexOf(best), 1); G.n++; G.hand = PICK_T * handK(s, G); s.done++; emit(s, 'pick', { x: best.x, y: best.y, i: best.k, f: G.n >= C ? 1 : 0 }); }
  }
  const B = MAPS.room.bin;
  if (G.n > 0 && Math.hypot(B.x - G.x, B.y - G.y) < (hasPower(G.perk, 'reach') ? 70 : 40)) { emit(s, 'dump', { c: G.n }); G.n = 0; }
  if (s.robot) { // 로봇청소기가 가까운 쓰레기로 슝
    const R = s.robot; R.t -= dt;
    let best = null, bd = 1e9; for (const q of s.trash) { const d = Math.hypot(q.x - R.x, q.y - R.y); if (q.age >= FLY && d < bd) { bd = d; best = q; } }
    if (best) { const v = Math.min(bd, 118 * dt); if (bd > 0.1) { R.a = Math.atan2(best.y - R.y, best.x - R.x); R.x += Math.cos(R.a) * v; R.y += Math.sin(R.a) * v; [R.x, R.y] = pushOut(s, R.x, R.y, 6); } if (bd < 14) { s.trash.splice(s.trash.indexOf(best), 1); s.done++; emit(s, 'suck', { x: best.x, y: best.y }); } }
    if (R.t <= 0) s.robot = null;
  }
}

// c에게 가장 가까운 자리. ok(칸)인 것만
export function nearPeg(s, c, reach, ok) {
  let best = -1, bd = reach;
  for (let i = 0; i < PEGS; i++) if (ok(s.pegs[i])) { const dx = Math.abs(pegX(i) - c.x), dy = Math.abs(pegY(i) - c.y), d = Math.hypot(Math.max(0, dx - 6), dy); if (d < bd) { bd = d; best = i; } }
  return best;
}
const REACH = 38;
function stepLiving(s, dt) {
  const { man: M, girl: G } = s, L = MAPS.living, sun = G.hot > 0;
  for (const p of s.pegs) if (p) p.wet = Math.max(0, p.wet - dt * (sun ? 6 : 1));
  if (M.stun <= 0 && M.hand <= 0) {
    if (Math.hypot(M.x - L.washer.x, (M.y - L.washer.y) * 1.1) < 48 && M.n < cap(s, 'man')) { M.n++; M.hand = LOAD_T; if (M.n === cap(s, 'man')) emit(s, 'load'); }
    else if (M.n > 0) {
      const i = nearPeg(s, M, REACH, (p) => !p);
      if (i >= 0) { const k = (rnd(s) * CLOTH_KINDS) | 0; s.pegs[i] = { k, wet: WET }; M.n--; M.hand = HANG_T * handK(s, M); s.made++; emit(s, 'hang', { x: pegX(i), y: pegY(i) }); }
    }
  }
  if (G.stun <= 0 && G.hand <= 0 && G.n < cap(s, 'girl')) {
    const i = nearPeg(s, G, REACH, (p) => p && p.wet <= 0);
    if (i >= 0) { const k = s.pegs[i].k; s.pegs[i] = null; G.n++; G.hand = FOLD_T * handK(s, G); s.done++; emit(s, 'fold', { x: pegX(i), y: pegY(i), i: k, f: G.n >= cap(s, 'girl') ? 1 : 0 }); }
  }
  if (G.n > 0 && Math.hypot(G.x - L.drawer.x, (G.y - L.drawer.y) * 1.1) < (hasPower(G.perk, 'reach') ? 82 : 48)) { emit(s, 'store', { c: G.n }); G.n = 0; }
}

// 가운데쯤 고양이가 휴지를 풀고, 강아지가 빨래를 물고 가요
function stepPet(s, dt) {
  if (s.pet < 0) { if (s.time <= PET.at && s.petN === 0) { s.pet = 0; emit(s, 'pet'); } return; }
  s.pet += dt / PET.dur;
  const p = petAt(s.map, s.pet);
  if (s.map === 'room') { if (s.petN < 4 && s.pet > 0.14 + s.petN * 0.2) { s.petN++; s.made++; const [x, y] = place(s, p.x, p.y); addTrash(s, 5, x, y, p.x, p.y, 0.1); emit(s, 'tissue', { x, y }); } }
  else if (s.petN < 3 && s.pet > 0.24 + s.petN * 0.24) { s.petN++; const i = nearPeg(s, p, 130, (q) => !!q); if (i >= 0) { const k = s.pegs[i].k; s.pegs[i] = null; emit(s, 'steal', { x: pegX(i), y: pegY(i), i: k }); } }
  if (s.pet >= 1) { s.pet = -1; s.petN = 9; }
}

function stepItems(s, dt) {
  s.nextItem -= dt;
  for (const it of s.items) it.t -= dt;
  if (s.items.some((i) => i.t <= 0)) s.items = s.items.filter((i) => i.t > 0);
  if (s.nextItem <= 0) {
    s.nextItem = 7 + rnd(s) * 3; // 바닥에는 어쩌다 하나씩만 (사용자 요청)
    const lean = (prop(s.girl, 'clover') ? 0.2 : 0) - (prop(s.man, 'clover') ? 0.2 : 0);
    let z = s.turn ? 'girl' : 'man'; s.turn ^= 1; // 번갈아 나오고, 네잎클로버가 있으면 가끔 내 쪽으로
    if (lean > 0 && z === 'man' && rnd(s) < lean) z = 'girl'; else if (lean < 0 && z === 'girl' && rnd(s) < -lean) z = 'man';
    if (!s.items.some((i) => i.z === z)) {
      const L = DROPS[s.map][z], c = s[z]; let x, y, n = 0;
      do { [x, y] = place(s, 40 + rnd(s) * 320, 190 + rnd(s) * 330); } while (++n < 12 && (Math.hypot(x - c.x, y - c.y) < 100 || (s.map === 'living' && RACKS.some((r) => Math.abs(r.y - y) < 26 && x > r.x - 10 && x < r.x + r.w + 10))));
      s.items.push({ id: s.itemId++, k: L[Math.floor(rnd(s) * L.length)], z, x, y, t: 9 }); emit(s, 'spawn', { x, y });
    }
  }
  for (const it of s.items) {
    const c = s[it.z], dx = c.x - it.x, dy = c.y - 6 - it.y, d = Math.hypot(dx, dy);
    if (hasPower(c.perk, 'magnet') && d < 150 && d > 1) { const v = Math.min(d, 220 * dt); it.x += (dx / d) * v; it.y += (dy / d) * v; }
    if (d > 28) continue;
    it.t = -1; use(s, it.z, it.k); emit(s, 'item', { r: it.z, i: it.k, x: r1(it.x), y: r1(it.y) });
  }
}
function use(s, role, k) {
  const c = s[role], m = longK(c);
  if (k === 'coffee') c.boost = 4 * m;
  if (k === 'buds') c.buds = 7 * m;
  if (k === 'mega') c.mega = 1;
  if (k === 'pile') { c.n = cap(s, 'man') + 1; c.hot = 4 * m; }
  if (k === 'sun') c.hot = 4 * m;
  if (k === 'robot') s.robot = { x: c.x, y: c.y, t: 5.5 * m, a: 0 };
  if (k === 'party') { const n = hasPower(c.perk, 'long') ? 6 : 4; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + rnd(s), d = 45 + rnd(s) * 65; addTrash(s, (rnd(s) * TRASH_KINDS) | 0, ...place(s, c.x + Math.cos(a) * d, c.y + Math.sin(a) * d), Math.round(c.x), Math.round(c.y)); } s.made += n; }
}
function finish(s) { s.phase = 'over'; s.pt = 0; s.winner = leader(s); emit(s, 'over', { w: s.winner }); }

// 뽀글이 쪽 휴대폰용: 판정 없이 시계와 날아가는 것만 흐르게
export function stepTimers(s, dt) {
  if (s.phase === 'count') { dec(s, 'pt', dt); return; }
  if (s.phase !== 'play') return;
  for (const c of [s.man, s.girl]) for (const k of TIMERS) dec(c, k, dt);
  dec(s, 'time', dt);
  for (const q of s.trash) q.age += dt;
  for (const p of s.pegs) if (p) p.wet = Math.max(0, p.wet - dt);
  for (const it of s.items) it.t -= dt;
  if (s.pet >= 0) s.pet = Math.min(1, s.pet + dt / PET.dur);
  if (s.robot) { const R = s.robot, k = 1 - Math.exp(-dt * 12); R.t -= dt; R.x += (R.tx - R.x) * k; R.y += (R.ty - R.y) * k; }
}

// ───────────── 통신용 압축 ─────────────
export const packChar = (c) => [r1(c.x), r1(c.y), r1(c.vx), r1(c.vy), r2(c.ammo), c.shot, c.sk, r2(c.cd)];
export const unpackChar = (a) => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], ammo: a[4], shot: a[5], sk: a[6], cd: a[7], age: 0 });
const LOCAL = ['toss', 'shake']; // 뽀글이 쪽이 스스로 보여 주는 사건
export function packRules(s) {
  const f = (c) => [r2(c.stun), r2(c.inv), r2(c.boost), r2(c.buds), r2(c.hot), c.mega, c.n];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, m: f(s.man), g: f(s.girl), md: s.made, dn: s.done, sn: s.sn,
    q: s.map === 'room' ? s.trash.flatMap((q) => [q.id, q.k, q.x, q.y, q.age < FLY ? Math.round(q.age * 100) : -1, Math.round(q.x0), Math.round(q.y0)]) : s.pegs.map((p) => (p ? p.k + 10 * Math.round(p.wet * 10) : -1)),
    i: s.items.filter((i) => i.t > 0).map((i) => [i.id, i.k, i.z === 'man' ? 0 : 1, Math.round(i.x), Math.round(i.y), r1(i.t)]),
    r: s.robot ? [Math.round(s.robot.x), Math.round(s.robot.y), r2(s.robot.t), r2(s.robot.a)] : 0, pe: r2(s.pet), pn: s.petN,
    e: s.ev.filter((e) => !LOCAL.includes(e.k)).slice(-7), sd: s.seed, ni: r1(s.nextItem), ii: s.itemId, ti: s.tid, tu: s.turn,
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.done = r.dn; s.pet = r.pe; s.petN = r.pn;
  for (const [c, v] of [[s.man, r.m], [s.girl, r.g]]) [c.stun, c.inv, c.boost, c.buds, c.hot, c.mega, c.n] = v;
  if (s.map === 'room') {
    const old = new Map(s.trash.map((q) => [q.id, q])), L = [];
    for (let i = 0; i + 6 < r.q.length; i += 7) { const [id, k, x, y, a, x0, y0] = r.q.slice(i, i + 7); L.push(old.get(id) || { id, k, x, y, x0, y0, age: a < 0 ? FLY + 1 : a / 100 }); }
    for (const q of s.trash) if (q.id < 100000 && Math.floor(q.id / 10) > r.sn) L.push(q); // 방금 던져서 심판이 아직 모르는 것
    s.trash = L; if (r.sn >= s.sn) s.made = r.md;
  } else { r.q.forEach((v, i) => { s.pegs[i] = v < 0 ? null : { k: v % 10, wet: Math.floor(v / 10) / 10 }; }); s.made = r.md; }
  s.items = r.i.map(([id, k, z, x, y, t]) => ({ id, k, z: z ? 'girl' : 'man', x, y, t }));
  if (r.r) { const [x, y, t, a] = r.r; s.robot = Object.assign(s.robot || { x, y }, { tx: x, ty: y, t, a }); } else s.robot = null;
  s.seed = r.sd; s.nextItem = r.ni; s.itemId = r.ii; s.tid = r.ti; s.turn = r.tu;
}
// 심판에게서 온 사건 가운데 내 몸(뽀글이)에 바로 닿는 것
export function applyEvent(s, e) { if ((e.k === 'nag' && e.h === 1) || (e.k === 'belly' && e.h)) { s.man.ammo = 0; s.man.vx = s.man.vy = 0; } }

// 상대 캐릭터를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role];
  net.age += dt;
  const a = Math.min(net.age, 0.25), tx = net.x + net.vx * a, ty = net.y + net.vy * a;
  const k = Math.hypot(tx - c.x, ty - c.y) > 90 ? 1 : 1 - Math.exp(-dt * 16);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.vx = net.vx; c.vy = net.vy;
  c.kick = net.sk > c.sk ? 1 : Math.max(0, c.kick - dt * 3);
  if (net.sk > c.sk && role === 'man') emit(s, 'shake', { x: r1(c.x), y: r1(c.y) });
  c.sk = Math.max(c.sk, net.sk); c.shot = net.shot; c.ammo = net.ammo; c.cd = Math.max(0, net.cd - net.age);
  keepIn(s, c); animate(c, dt);
}
