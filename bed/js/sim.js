// '자는데 찌부해서 백룸에 가뒀어' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 좁은 침대에 둘이 누워서 서로 밀어내요. 왼쪽은 벽, 오른쪽은 바닥이에요 (사용자 결정).
//   꾹 누르면 힘이 차고, 떼면 상대를 밀어요. 꽉 찼을 때 떼면 제일 세고, 너무 오래 누르면 힘이 빠져요.
//   벽 쪽: 벽에 꼭 붙어 있으면 찌부 눈금이 차고, 다 차면 져요.  바닥 쪽: 굴러떨어지면 바로 져요. 대신 침대 끝에서는 잘 안 밀려요.
// 시간이 끝나면 더 넓게 누운 쪽이 이겨요. 심판은 언제나 바닥 쪽 휴대폰이 맡아요.
// 할 일은 꾹 누르기 하나예요. 살짝 누른 힘은 거의 안 통해서, 빨리 두드리기만 해서는 못 이겨요.

import { POWER, hasPower } from '../../js/goods.js';

export const ROUND = 30, COUNT_TIME = 3, LAST = 10; // LAST: 막판 10초에는 모두 더 세게 밀려요
export const ROLES = ['wall', 'floor'];
export const other = (r) => (r === 'wall' ? 'floor' : 'wall');

// 자리 s.x: 두 사람이 맞닿은 곳. 0이 한가운데, -100은 벽 쪽이 벽에 꼭 붙은 곳, 100은 바닥 쪽이 떨어지는 곳
export const END = 100, EDGE = 55; // EDGE: 여기를 넘으면 벽 쪽은 찌부가 되고, 바닥 쪽은 대롱대롱 매달려요
export const FULL = 100; // 찌부 눈금
const CHARGE = 0.95, KEEP = 0.3, FADE = 0.9, LOW = 0.3, COOL = 0.4; // 힘이 다 차는 시간, 꽉 찬 채로 있는 시간, 힘이 빠지는 시간, 다 빠졌을 때 남는 힘, 밀고 나서 쉬는 시간
const PUSH = 60, CURVE = 2.2; // 꽉 찬 힘으로 미는 거리. CURVE: 덜 모은 힘은 훨씬 덜 밀려요
const LOOSE = 0.25, SPILL = 0.6; // 힘을 모으는 중에 밀리면 더 밀리고, 모으던 힘을 흘려요
const GRIP = 0.85, CRAWL = 2, SPRING = 4; // 침대 끝에서 밀리는 정도, 끝에서 저절로 올라오는 빠르기, 벽에서 저절로 튕겨 나오는 빠르기
const SQUASH = [14, 27]; // 1초에 차는 찌부 눈금 (살짝 붙었을 때, 꼭 붙었을 때)
const RUSH = 1.6, COMEBACK = 0.22; // 막판에 세지는 정도, 밀린 쪽이 더 세지는 정도

const PERKS = POWER.bed; // 옷의 힘은 js/goods.js에 있어요. 샵 설명과 같은 표예요
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

const newChar = (role, o) => {
  const who = o?.who === 'crew' ? 'crew' : o?.who === 'man' ? 'man' : role === 'wall' ? 'man' : 'crew';
  return { role, who, wear: o?.wear || '', props: o?.props || [], perk: PERKS[who === 'man' ? 'man' : 'girl'][o?.wear] || '', on: false, q: 0, cool: 0, n: 0, lp: 0, seen: 0, best: 0, luck: false }; // q: 누르고 있은 시간, n: 민 횟수, lp: 마지막에 민 힘
};

// cfg: { wall: {who, wear, props}, floor: {who, wear, props} }
export function newGame(cfg = {}) {
  const wall = newChar('wall', cfg.wall), floor = newChar('floor', cfg.floor), wide = (c) => (pw(c, 'start') ? 14 : 0);
  return { phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, how: '', x: wide(wall) - wide(floor), v: 0, squash: 0, wall, floor, ev: [], evn: 0 };
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
export const chargeT = (c) => CHARGE * (pw(c, 'quick') ? 0.85 : 1) * (prop(c, 'battery') ? 0.9 : 1);
export const keepT = (c) => KEEP + (prop(c, 'watch') ? 0.1 : 0);
const pushK = (s, c) => (pw(c, 'push') ? 1.04 : 1) * (prop(c, 'shoes') ? 1.03 : 1) * (s.time <= LAST ? RUSH * (pw(c, 'late') ? 1.1 : 1) * (prop(c, 'hotpack') ? 1.07 : 1) : 1);
const takeK = (c) => (pw(c, 'firm') ? 0.96 : 1) * (prop(c, 'sun') ? 0.98 : 1) * (prop(c, 'bag') ? 0.97 : 1) * (prop(c, 'pill') ? 1.01 : 1);
const holdK = (c) => (pw(c, 'hold') ? 0.72 : 1) * (prop(c, 'band') ? 0.8 : 1); // 벽과 침대 끝에서 버티기

// 지금 모인 힘 0~1
export function force(c, q = c.q) {
  const a = chargeT(c), b = a + keepT(c);
  return q <= 0 ? 0 : q < a ? q / a : q < b ? 1 : Math.max(LOW, 1 - ((q - b) / FADE) * (1 - LOW));
}
export const full = (c) => c.on && c.q >= chargeT(c) && c.q < chargeT(c) + keepT(c);
export const tired = (c) => c.on && c.q >= chargeT(c) + keepT(c);

// ───────────── 움직이기: 내 힘은 내 휴대폰에서 모아요 ─────────────
// inp: { on: 누르고 있는지 }
export function stepChar(s, role, inp, dt) {
  const c = s[role]; c.cool = Math.max(0, c.cool - dt);
  if (s.phase !== 'play') { c.on = false; c.q = 0; return; }
  if (inp.on && c.cool <= 0) { c.on = true; c.q += dt; return; }
  if (!c.on) return;
  c.lp = r2(force(c)); if (c.lp >= 1) c.best++;
  c.on = false; c.q = 0; c.cool = COOL; c.n++;
}
export function spill(c, p) { if (c.on) c.q = Math.max(0.01, Math.min(c.q, chargeT(c)) - p * p * SPILL * chargeT(c)); } // 밀려서 힘을 흘려요

// ───────────── 심판 ─────────────
export function stepRules(s, dt) {
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time; s.time = Math.max(0, s.time - dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  for (const r of ROLES) if (s[r].n !== s[r].seen) { s[r].seen = s[r].n; shove(s, r); }
  const dx = s.v * (1 - Math.exp(-dt * 9)); s.v -= dx; // 밀린 거리를 스르륵 나눠서 움직여요
  const on = s.x; s.x += dx * (dx > 0 && s.x > EDGE ? GRIP * holdK(s.floor) : 1);
  if (s.x > EDGE && s.v < 3) s.x = Math.max(EDGE, s.x - CRAWL * dt);
  if (s.x < -EDGE) {
    if (s.v > -3) s.x = Math.min(-EDGE, s.x + SPRING * dt);
    const deep = clamp((-s.x - EDGE) / (END - EDGE), 0, 1);
    s.squash = Math.min(FULL, s.squash + (SQUASH[0] + (SQUASH[1] - SQUASH[0]) * deep) * holdK(s.wall) * dt);
  }
  if (s.x < -END) { s.x = -END; s.v = Math.max(0, s.v); }
  if (on >= -EDGE && s.x < -EDGE) emit(s, 'press'); if (on <= EDGE && s.x > EDGE) emit(s, 'hang');
  if (s.x >= END) return finish(s, 'wall', 'fall');
  if (s.squash >= FULL) return finish(s, 'floor', 'squash');
  if (s.time <= 0) finish(s, s.x > 0 ? 'wall' : 'floor', 'time');
}
function shove(s, r) {
  const c = s[r], o = s[other(r)], p = c.lp, d = r === 'wall' ? 1 : -1, behind = clamp((-s.x * d) / END, 0, 1);
  let k = pushK(s, c) * takeK(o) * (1 + COMEBACK * behind) * (o.on ? 1 + LOOSE * p : 1);
  if (prop(o, 'clover') && !o.luck && p > 0.5) { o.luck = true; k *= 0.5; } // 네잎클로버: 처음 한 번은 절반만 밀려요
  s.v += d * PUSH * Math.pow(p, CURVE) * k;
  emit(s, 'push', { r, p, l: o.on ? 1 : 0 }); if (o.on) spill(o, p);
}
function finish(s, w, how) { s.phase = 'over'; s.pt = 0; s.winner = w; s.how = how; for (const r of ROLES) s[r].on = false; emit(s, 'over', { w, h: how }); }

// 심판이 아닌 휴대폰용: 판정 없이 시계만 흐르고, 자리는 심판을 부드럽게 따라가요
export function stepTimers(s, dt) {
  if (s.phase === 'count') { s.pt = Math.max(0, s.pt - dt); return; }
  if (s.phase !== 'play') return;
  s.time = Math.max(0, s.time - dt);
  if (s.nx !== undefined) { const m = s.nv * (1 - Math.exp(-dt * 9)); s.nv -= m; s.nx += m; s.x += (s.nx - s.x) * (1 - Math.exp(-dt * 16)); }
}

// ───────────── 통신용 압축 ─────────────
export const packChar = (c) => [c.on ? 1 : 0, r2(c.q), c.n, c.lp];
export const packRules = (s) => ({ p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, h: s.how, x: r1(s.x), v: r1(s.v), k: r1(s.squash), e: s.ev.slice(-7) });
export function applyRules(s, r) { s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.how = r.h; s.squash = r.k; s.nx = r.x; s.nv = r.v; if (r.p === 'over') s.x = r.x; }
export function followNet(s, role, net, dt) { // 상대의 힘은 받은 값에서 이어서 흘러요
  const c = s[role]; net.age += dt; c.on = net.on && s.phase === 'play'; c.q = c.on ? net.q + net.age : 0;
  if (net.n > c.n) { c.n = net.n; c.lp = net.lp; }
}
export const unpackChar = (a) => ({ on: !!a[0], q: a[1], n: a[2], lp: clamp(a[3], 0, 1), age: 0 });
