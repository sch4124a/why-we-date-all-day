// '방구 피하기' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 위쪽 무대에서 한 명이 옆으로 움직이며 방구를 뀌고, 아래쪽 마루에서 한 명이 피해요.
// 심판은 언제나 '피하는 쪽' 휴대폰이 맡아요. 그래야 눈앞에서 피한 방구에 맞는 일이 없어요.

import { hasPower } from '../../js/goods.js';

export const W = 400, H = 540;
export const BAND = { x0: 46, x1: 354, y: 142 }; // 뀌는 사람이 다니는 줄
export const YARD = { x0: 28, x1: 372, y0: 238, y1: 520 }; // 피하는 사람이 다니는 마루
export const LIVES = 3;
export const ROUND = 45;
export const RUSH = 12; // 마지막 몇 초는 가스가 빨리 차요
export const EAT_TIME = 3.6, COUNT_TIME = 3, HIT_TIME = 1.9;
export const PICKS = 3; // 시작 전에 고르는 음식 수

export const GAS_TIME = 1.42; // 가스가 가득 차는 시간
export const GAS_MIN = 0.36; // 이만큼은 차야 뀔 수 있어요
export const HOLD = 0.95, HOLD_CD = 5; // 흡!
const CHASE = 0.22; // 방구가 피하는 사람 쪽으로 살짝 쏠려요. 조준이 조금 빗나가도 재미있게 (사용자 의견: 뀌는 쪽이 너무 불리해요)

// 뀌는 쪽 음식: v 속도, r 크기
export const FOODS = {
  potato: { v: 184, r: 60 },
  beans: { v: 210, r: 22 },
  egg: { v: 212, r: 22 },
  soda: { v: 270, r: 18 },
  tteok: { v: 200, r: 26 },
  milk: { v: 236, r: 42 },
  pizza: { v: 212, r: 30 },
  stew: { v: 172, r: 34 },
};
// 피하는 쪽 음식
export const SNACKS = ['coffee', 'mochi', 'mint', 'yogurt', 'salad', 'plum', 'cotton', 'bungeo'];
// 옷 효과는 어느 역할이든 같은 뜻이에요
export const PERKS = ['fast', 'quick', 'long', 'magnet', 'gift'];
// 공통 소품은 옷보다 작게 도와줘요: 운동화(빠르기), 보조배터리(버튼), 클로버(아이템 운), 반창고(맞은 뒤 회복), 시계(시간)
export const PROPS = ['shoes', 'battery', 'clover', 'band', 'watch'];

export const DROPS = { dodge: ['coffee', 'mochi', 'pin', 'fan'], puff: ['gogu', 'chili'] };

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const has = (c, f) => c.foods.includes(f), prop = (c, k) => c.props.includes(k);

const newChar = (o, x, y) => ({
  who: o.who, foods: o.foods, wear: o.wear || '', props: o.props || [], perk: o.perk || null,
  x, y, vx: 0, vy: 0, fx: 0, walk: 0,
  gas: 0.2, shot: 0, jumbo: 0, kick: 0, hold: 0, cd: 0, // 조종하는 쪽이 관리
  boost: 0, shield: 0, inv: 0, pin: 0, chili: 0, // 심판이 관리
});

// cfg: { puff: {who, foods, wear, props, perk}, dodge: {...} }
export function newGame(seed, cfg) {
  const s = {
    phase: 'eat', pt: EAT_TIME, time: ROUND, lives: LIVES, winner: null, seed: seed | 0,
    puff: newChar(cfg.puff, W / 2, BAND.y), dodge: newChar(cfg.dodge, W / 2, 440),
    farts: [], items: [], nextItem: 4, itemId: 1, dodged: 0, got: 0, shots: [],
    ev: [], evn: 0,
  };
  const { puff, dodge } = s;
  if (has(dodge, 'mochi')) dodge.shield++;
  if (hasPower(dodge.perk, 'gift')) dodge.shield++;
  if (hasPower(puff.perk, 'gift')) puff.jumbo = 2;
  if (hasPower(dodge.perk, 'gifts')) dodge.shield += 2;
  if (hasPower(puff.perk, 'gifts')) puff.jumbo = 4;
  s.time = s.round = ROUND + (prop(puff, 'watch') ? 2 : 0) - (prop(dodge, 'watch') ? 2 : 0);
  return s;
}

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) {
  s.ev.push({ n: ++s.evn, k, ...d });
  if (s.ev.length > 14) s.ev.shift();
}

// ───────────── 움직이기 ─────────────
export const speedOf = (c, role) => (role === 'puff' ? 185 : 158) * (c.boost > 0 ? 1.3 : 1) * (hasPower(c.perk, 'fast') ? 1.09 : 1) * (prop(c, 'shoes') ? 1.05 : 1)
  * (role === 'dodge' && has(c, 'coffee') ? 1.12 : 1) * (c.hold > 0 ? 0.6 : 1);
export const bodyR = (c) => (has(c, 'salad') ? 10 : 14); // 맞는 크기
export const bodyY = (c) => c.y - 28; // 맞는 자리는 발이 아니라 몸 가운데
export const nextFood = (c) => c.foods[c.shot % c.foods.length];
export const canPuff = (c) => c.gas >= GAS_MIN;
export const canHold = (c) => c.cd <= 0 && c.hold <= 0;
export const holdCd = (c) => HOLD_CD * (has(c, 'mint') ? 0.55 : 1) * (hasPower(c.perk, 'quick') ? 0.85 : 1) * (prop(c, 'battery') ? 0.92 : 1);

// inp: {x, y, act, mul}
export function stepChar(s, role, inp, dt) {
  const c = s[role], live = s.phase === 'play';
  let ix = live ? inp.x || 0 : 0, iy = live && role === 'dodge' ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  c.cd = Math.max(0, c.cd - dt); c.hold = Math.max(0, c.hold - dt); c.kick = Math.max(0, c.kick - dt * 3);
  if (role === 'puff') {
    if (live) c.gas = Math.min(1, c.gas + (dt / GAS_TIME) * (c.chili > 0 ? 2.1 : 1) * (s.time <= RUSH ? 1.3 : 1) * (hasPower(c.perk, 'quick') ? 1.14 : 1) * (prop(c, 'battery') ? 1.07 : 1));
    if (inp.act && live && canPuff(c)) puff(s);
  } else if (inp.act && live && canHold(c)) {
    c.hold = HOLD * (has(c, 'yogurt') ? 1.7 : 1); c.cd = holdCd(c) + c.hold;
    emit(s, 'hold');
  }
  inp.act = false;
  const sp = speedOf(c, role) * (inp.mul || 1), k = 1 - Math.exp(-dt * 15);
  c.vx += (ix * sp - c.vx) * k; c.vy += (iy * sp - c.vy) * k;
  c.x += c.vx * dt; c.y += c.vy * dt;
  keepIn(c, role); animate(c, dt);
}
function keepIn(c, role) {
  if (role === 'puff') { c.x = clamp(c.x, BAND.x0, BAND.x1); c.y = BAND.y; } else { c.x = clamp(c.x, YARD.x0, YARD.x1); c.y = clamp(c.y, YARD.y0, YARD.y1); }
}
export function animate(c, dt) {
  const v = Math.hypot(c.vx, c.vy);
  c.walk += Math.min(v, 220) * dt * 0.105;
  c.fx += ((v > 14 ? c.vx / Math.max(v, 1) : 0) - c.fx) * (1 - Math.exp(-dt * 12));
}

// ───────────── 뿡! ─────────────
function puff(s) {
  const c = s.puff, big = c.jumbo > 0 ? 1 : 0;
  const m = { n: c.shot + 1, k: nextFood(c), x: r1(c.x), p: r2(c.gas), dx: r1(c.vx * 0.3 + clamp((s.dodge.x - c.x) * CHASE, -42, 42)), ty: r1(clamp(bodyY(s.dodge) + (rnd(s) - 0.5) * 50, 250, 500)), b: big };
  c.jumbo = Math.max(0, c.jumbo - 1); c.shot++;
  addShot(s, m);
}
// 두 휴대폰이 똑같은 방구를 만들어요
export function addShot(s, m) {
  const K = FOODS[m.k];
  if (!K || s.shots.some((q) => q.n === m.n)) return false;
  s.shots.push(m);
  if (s.shots.length > 5) s.shots.shift();
  s.puff.kick = 1; s.puff.gas = 0;
  const r = K.r * (0.82 + 0.42 * m.p) * (m.b ? 1.3 : 1), y = BAND.y + 14;
  const mk = (i, o = {}) => s.farts.push({ id: m.n * 10 + i, k: m.k, x: m.x, y, x0: m.x, vx: m.dx, vy: K.v, r, age: 0, on: 0, out: 0, ty: m.ty, ...o });
  if (m.k === 'beans') [-1, 0, 1].forEach((d, i) => mk(i, { vx: m.dx * 0.5 + d * 72, y: y - Math.abs(d) * 8 }));
  else if (m.k === 'milk') mk(0, { vx: (m.dx < 0 ? -1 : 1) * 270 });
  else mk(0);
  emit(s, 'puff', { f: m.k, p: m.p, b: m.b, x: m.x });
  return true;
}
export const FLOOR_END = 512;
export function stepFarts(s, dt, onGone) {
  const d = s.dodge, slow = has(d, 'plum');
  const born = [];
  for (const f of s.farts) {
    f.age += dt;
    if (f.out > 0) { f.out += dt; continue; }
    const q = slow && Math.hypot(f.x - d.x, f.y - bodyY(d)) < 88 ? 0.84 : 1, h = dt * q;
    if (f.on > 0) { f.on += dt; if (f.on > 3.2) f.out = 0.01; continue; } // 바닥에 남은 달걀 방구
    f.y += f.vy * h;
    if (f.k === 'tteok') { f.wig = (f.wig || 0) + h; f.x0 += f.vx * h; f.x = f.x0 + Math.sin(f.wig * 5) * 74; }
    else f.x += f.vx * h;
    if (f.k === 'stew') { const t = clamp((d.x - f.x) * 2.4, -112, 112); f.vx += (t - f.vx) * Math.min(1, h * 5); }
    const lo = 16, hi = W - 16;
    if (f.x < lo || f.x > hi) { f.x = clamp(f.x, lo, hi); if (f.k === 'milk') { f.vx *= -1; f.boing = f.age; } }
    if (f.k === 'egg' && f.y >= f.ty) { f.y = f.ty; f.on = 0.01; f.r *= 1.32; }
    if (f.k === 'pizza' && !f.cut && f.y > 262) {
      f.cut = 1; f.r *= 0.7;
      for (const [i, d] of [[1, -105], [2, 105]]) born.push({ ...f, id: f.id + i, vx: f.vx + d });
    }
    if (f.y > FLOOR_END) f.out = 0.01;
  }
  s.farts.push(...born);
  if (s.farts.some((f) => f.out > 0.32)) s.farts = s.farts.filter((f) => { if (f.out <= 0.32) return true; onGone?.(f); return false; });
}

// ───────────── 심판 ─────────────
const rest = (c) => (prop(c, 'band') ? 0.4 : 0); // 쉬고 나서 남아 있는 가스
function dec(o, k, dt) { o[k] = Math.max(0, o[k] - dt); }
const stretch = (c) => (hasPower(c.perk, 'long') ? 1.4 : 1) * (has(c, 'bungeo') ? 1.6 : 1);

export function stepRules(s, dt) {
  const { puff: P, dodge: D } = s;
  for (const c of [P, D]) for (const k of ['boost', 'inv', 'pin', 'chili']) dec(c, k, dt);
  if (s.phase === 'eat') { if ((s.pt -= dt) <= 0) { s.phase = 'count'; s.pt = COUNT_TIME; } return; }
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase === 'hit') {
    if ((s.pt -= dt) <= 0) {
      if (s.lives <= 0) return finish(s, 'puff');
      s.phase = 'play'; s.pt = 0; D.inv = prop(D, 'band') ? 2.8 : 2;
    }
    return;
  }
  if (s.phase !== 'play') return;
  const was = s.time;
  s.time = Math.max(0, s.time - dt);
  if (was > RUSH && s.time <= RUSH) emit(s, 'rush');
  if (s.time <= 0) return finish(s, 'dodge');
  stepFarts(s, dt, () => { s.dodged++; });

  // 아이템
  s.nextItem -= dt;
  for (const it of s.items) it.t -= dt;
  if (s.items.some((i) => i.t <= 0)) s.items = s.items.filter((i) => i.t > 0);
  if (s.nextItem <= 0) {
    s.nextItem = 7 + rnd(s) * 3; // 바닥에는 어쩌다 하나씩만 (사용자 요청)
    const z = rnd(s) < 0.6 + (prop(D, 'clover') ? 0.12 : 0) - (prop(P, 'clover') ? 0.12 : 0) ? 'dodge' : 'puff';
    if (!s.items.some((i) => i.z === z)) {
      const L = DROPS[z], c = s[z];
      let x, y, n = 0;
      do { x = z === 'puff' ? 60 + rnd(s) * 280 : 46 + rnd(s) * 308; y = z === 'puff' ? BAND.y : 280 + rnd(s) * 225; } while (++n < 8 && Math.hypot(x - c.x, y - c.y) < 90);
      s.items.push({ id: s.itemId++, k: L[Math.floor(rnd(s) * L.length)], z, x: r1(x), y: r1(y), t: 9 });
      emit(s, 'spawn', { x: r1(x), y: r1(y) });
    }
  }
  for (const it of s.items) {
    const c = s[it.z], dx = c.x - it.x, dy = c.y - 8 - it.y, d = Math.hypot(dx, dy);
    if ((hasPower(c.perk, 'magnet') || (it.z === 'dodge' && has(c, 'cotton'))) && d < 130 && d > 1) { const v = Math.min(d, 210 * dt); it.x += (dx / d) * v; it.y += (dy / d) * v; }
    if (d > 27) continue;
    it.t = -1; s.got += it.z === 'dodge';
    use(s, it.z, it.k);
    emit(s, 'item', { r: it.z, i: it.k, x: r1(it.x), y: r1(it.y) });
  }

  // 킁킁… 맞았다!
  if (D.inv > 0 || D.pin > 0 || D.hold > 0) return;
  const R = bodyR(D), by = bodyY(D);
  const f = s.farts.find((q) => !q.out && Math.hypot(q.x - D.x, q.y - by) < q.r * 0.8 + R);
  if (!f) return;
  if (D.shield > 0) {
    D.shield--; D.inv = 1.3; f.out = 0.01;
    emit(s, 'block', { id: f.id, x: r1(f.x), y: r1(f.y) });
  } else {
    s.lives--; s.phase = 'hit'; s.pt = HIT_TIME; s.farts = []; D.vx = D.vy = P.vx = 0; P.gas = rest(P);
    emit(s, 'hit', { f: f.k, l: s.lives });
  }
}
// 아이템 효과. 뀌는 쪽이 멀리 있는 휴대폰이면 그쪽도 이벤트를 받아 똑같이 불러요
export function use(s, role, k) {
  const c = s[role], m = stretch(c);
  if (k === 'coffee') c.boost = 3.6 * m;
  if (k === 'mochi') c.shield = Math.min(2, c.shield + 1);
  if (k === 'pin') c.pin = 3.2 * m;
  if (k === 'fan') sweep(s);
  if (k === 'gogu') { c.gas = 1; c.jumbo = hasPower(c.perk, 'long') ? 3 : 2; }
  if (k === 'chili') c.chili = 4 * m;
}
export function sweep(s) { for (const f of s.farts) if (!f.out) f.out = 0.01; }

// 뀌는 쪽 휴대폰용: 판정 없이 시계와 방구만 흐르게
export function stepTimers(s, dt) {
  for (const c of [s.puff, s.dodge]) for (const k of ['boost', 'inv', 'pin', 'chili']) dec(c, k, dt);
  if (s.phase === 'play') { dec(s, 'time', dt); stepFarts(s, dt); } else dec(s, 'pt', dt);
  for (const it of s.items) it.t -= dt;
}
function finish(s, winner) { s.phase = 'over'; s.winner = winner; s.pt = 0; emit(s, 'over', { w: winner }); }

// ───────────── 통신용 압축 ─────────────
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const packChar = (c) => [r1(c.x), r1(c.y), r1(c.vx), r1(c.vy), r2(c.gas), c.shot, c.jumbo, r2(c.hold), r2(c.cd)];
export const unpackChar = (a) => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], gas: a[4], shot: a[5], jumbo: a[6], hold: a[7], cd: a[8], age: 0 });
export function packRules(s) {
  const f = (c) => [r2(c.boost), c.shield, r2(c.inv), r2(c.pin), r2(c.chili)];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), l: s.lives, w: s.winner, u: f(s.puff), d: f(s.dodge), n: s.dodged, g: s.got,
    i: s.items.filter((i) => i.t > 0).map((i) => [i.id, i.k, i.z === 'puff' ? 1 : 0, r1(i.x), r1(i.y), r1(i.t)]),
    e: s.ev.filter((e) => e.k !== 'puff' && e.k !== 'hold').slice(-6), sd: s.seed, ni: r1(s.nextItem), ii: s.itemId,
  };
}
export function applyRules(s, r) {
  if (r.p !== 'play') s.farts = [];
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.lives = r.l; s.winner = r.w; s.dodged = r.n; s.got = r.g;
  for (const [c, v] of [[s.puff, r.u], [s.dodge, r.d]]) [c.boost, c.shield, c.inv, c.pin, c.chili] = v;
  s.items = r.i.map(([id, k, z, x, y, t]) => ({ id, k, z: z ? 'puff' : 'dodge', x, y, t }));
  s.seed = r.sd; s.nextItem = r.ni; s.itemId = r.ii;
}
// 심판에게서 온 사건을 뀌는 쪽 화면의 방구에도 반영
export function applyEvent(s, e) {
  if (e.k === 'hit') { s.farts = []; s.puff.gas = rest(s.puff); s.puff.vx = 0; }
  if (e.k === 'block') { const f = s.farts.find((q) => q.id === e.id); if (f && !f.out) f.out = 0.01; }
  if (e.k === 'item' && e.r === 'dodge' && e.i === 'fan') sweep(s);
  if (e.k === 'item' && e.r === 'puff' && e.i === 'gogu') use(s, 'puff', 'gogu');
}
// 상대 캐릭터를 부드럽게 따라가기
export function followNet(s, role, net, dt) {
  const c = s[role];
  net.age += dt;
  const a = Math.min(net.age, 0.25), tx = net.x + net.vx * a, ty = net.y + net.vy * a;
  const k = Math.hypot(tx - c.x, ty - c.y) > 90 ? 1 : 1 - Math.exp(-dt * 16);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k; c.vx = net.vx; c.vy = net.vy;
  c.kick = Math.max(0, c.kick - dt * 3);
  c.shot = net.shot; c.jumbo = net.jumbo;
  c.hold = Math.max(0, net.hold - net.age); c.cd = Math.max(0, net.cd - net.age);
  c.gas = s.phase === 'play' ? Math.min(1, net.gas + (net.age / GAS_TIME) * (c.chili > 0 ? 2.1 : 1)) : net.gas;
  keepIn(c, role); animate(c, dt);
}
