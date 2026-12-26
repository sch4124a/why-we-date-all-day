// '자는데 찌부해서 백룸에 가뒀어' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 좁은 침대에 둘이 누워서 서로 밀어내요. 왼쪽은 벽, 오른쪽은 바닥이에요 (사용자 결정).
//   할 일은 연타 하나예요. 한 번 누를 때마다 한 번 밀고, 많이 누른 쪽이 이겨요 (사용자 결정).
//   벽 쪽: 벽에 꼭 붙어 있으면 찌부 눈금이 차고, 다 차면 져요.  바닥 쪽: 굴러떨어지면 바로 져요. 대신 침대 끝에서는 잘 안 밀려요.
// 시간이 끝나면 더 넓게 누운 쪽이 이겨요. 심판은 언제나 바닥 쪽 휴대폰이 맡아요.

import { POWER, hasPower } from '../../js/goods.js';

export const ROUND = 20, COUNT_TIME = 3, LAST = 7; // LAST: 막판. 옷과 소품의 막판 힘이 나는 때예요
export const ROLES = ['wall', 'floor'];
export const other = (r) => (r === 'wall' ? 'floor' : 'wall');

// 자리 s.x: 두 사람이 맞닿은 곳. 0이 한가운데, -100은 벽 쪽이 벽에 꼭 붙은 곳, 100은 바닥 쪽이 떨어지는 곳
export const END = 100, EDGE = 55; // EDGE: 여기를 넘으면 벽 쪽은 찌부가 되고, 바닥 쪽은 대롱대롱 매달려요
export const FULL = 100; // 찌부 눈금
const PUSH = 5.4; // 한 번 누르면 미는 거리
const GRIP = 0.74; // 바닥 쪽이 침대 끝에서 밀리는 정도
const SQUASH = [13, 24]; // 1초에 차는 찌부 눈금 (살짝 붙었을 때, 꼭 붙었을 때)
const FAST = 16, SPARE = 3; // 1초에 세 주는 횟수. 두 손으로 해도 넉넉하고, 손가락 여러 개로 두드리는 것만 막아요
const FIRST = 5, LUCK = 4; // 커플 시계의 힘이 나는 처음 시간(초), 네잎클로버가 막아 주는 횟수
const TIE = 3; // 딱 비겼을 때 더 기다려 주는 시간

const PERKS = POWER.bed; // 옷의 힘은 js/goods.js에 있어요. 샵 설명과 같은 표예요
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

const newChar = (role, o) => {
  const who = o?.who === 'crew' ? 'crew' : o?.who === 'man' ? 'man' : role === 'wall' ? 'man' : 'crew';
  return { role, who, wear: o?.wear || '', props: o?.props || [], perk: PERKS[who === 'man' ? 'man' : 'girl'][o?.wear] || '', n: 0, seen: 0, rate: 0, in: 0, room: SPARE, took: 0 }; // n: 누른 횟수, seen: 심판이 센 횟수, rate: 요즘 1초에 누르는 횟수, took: 밀린 횟수
};

// cfg: { wall: {who, wear, props}, floor: {who, wear, props} }
export function newGame(cfg = {}) {
  const wall = newChar('wall', cfg.wall), floor = newChar('floor', cfg.floor), wide = (c) => (pw(c, 'start') ? 10 : 0);
  return { phase: 'count', pt: COUNT_TIME, time: ROUND, winner: null, how: '', x: wide(wall) - wide(floor), v: 0, squash: 0, tie: 0, wall, floor, ev: [], evn: 0 };
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 18) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
const pushK = (s, c) => (pw(c, 'push') ? 1.02 : 1) * (pw(c, 'hold') && (c.role === 'wall' ? s.x < 0 : s.x > 0) ? 1.04 : 1) * (prop(c, 'shoes') ? 1.02 : 1) * (prop(c, 'flats') ? 1.01 : 1) * (prop(c, 'pad') ? 1.015 : 1) * (s.time > ROUND - FIRST ? (prop(c, 'watch') ? 1.06 : 1) * (prop(c, 'cleats') ? 1.06 : 1) : 1) * (s.time <= LAST ? (pw(c, 'late') ? 1.05 : 1) * (prop(c, 'hotpack') ? 1.04 : 1) * (prop(c, 'tag') ? 1.03 : 1) : 1);
const takeK = (c) => (pw(c, 'firm') ? 0.98 : 1) * (prop(c, 'sun') ? 0.99 : 1) * (prop(c, 'gloves') ? 0.985 : 1) * (prop(c, 'bag') ? 0.98 : 1) * (prop(c, 'pill') ? 1.01 : 1) * (prop(c, 'clover') && c.took < LUCK ? 0.5 : 1);
const holdK = (c) => (prop(c, 'band') ? 0.8 : 1) * (prop(c, 'pad') ? 0.8 : 1); // 벽과 침대 끝에서 버티기
const extra = (c, n) => (pw(c, 'quick') && n % 40 === 0 ? 1 : 0) + (prop(c, 'battery') && n % 60 === 0 ? 1 : 0); // 가끔 한 번 더 밀기
const step = (s, r) => PUSH * pushK(s, s[r]) * takeK(s[other(r)]) * (r === 'wall' ? 1 : -1); // 한 번 누르면 움직이는 거리

// ───────────── 누르기: 내가 누른 횟수는 내 휴대폰에서 세요 ─────────────
// inp: { n: 지금까지 누른 횟수 }
export function stepChar(s, role, inp, dt) {
  const c = s[role], more = inp.n - c.in; c.in = inp.n; c.room = Math.min(SPARE, c.room + FAST * dt);
  let k = 0; if (s.phase === 'play' && more > 0) { k = Math.min(more, Math.floor(c.room)); c.room -= k; c.n += k; }
  beat(c, k, dt);
}
function beat(c, k, dt) { c.rate = c.rate * Math.exp(-dt / 0.45) + k / 0.45; }

// ───────────── 심판 ─────────────
export function stepRules(s, dt) {
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time; s.time = Math.max(0, s.time - dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  for (const r of ROLES) { const c = s[r], o = s[other(r)]; while (c.seen < c.n) { c.seen++; const k = 1 + extra(c, c.seen); s.v += step(s, r) * k; o.took++; if (k > 1) emit(s, 'extra', { r }); } }
  const dx = s.v * (1 - Math.exp(-dt * 14)), on = s.x; s.v -= dx; // 밀린 거리를 스르륵 나눠서 움직여요
  s.x += dx * (dx > 0 && s.x > EDGE ? GRIP * holdK(s.floor) : 1);
  if (s.x < -EDGE) { const deep = clamp((-s.x - EDGE) / (END - EDGE), 0, 1); s.squash = Math.min(FULL, s.squash + (SQUASH[0] + (SQUASH[1] - SQUASH[0]) * deep) * holdK(s.wall) * dt); }
  if (s.x < -END) { s.x = -END; s.v = Math.max(0, s.v); }
  if (on >= -EDGE && s.x < -EDGE) emit(s, 'press'); if (on <= EDGE && s.x > EDGE) emit(s, 'hang');
  if (s.x >= END) return finish(s, 'wall', 'fall');
  if (s.squash >= FULL) return finish(s, 'floor', 'squash');
  const lead = s.x + s.v; // 아직 스르륵 움직이는 중인 거리까지 쳐요
  if (s.time <= 0 && (Math.abs(lead) > 0.5 || (s.tie += dt) > TIE)) finish(s, lead > 0 || (lead === 0 && s.evn % 2) ? 'wall' : 'floor', 'time'); // 딱 비기면 누가 한 번 더 누를 때까지 잠깐 기다려요
}
function finish(s, w, how) { s.phase = 'over'; s.pt = 0; s.winner = w; s.how = how; emit(s, 'over', { w, h: how }); }

// 심판이 아닌 휴대폰용: 판정 없이 시계만 흐르고, 자리는 심판을 부드럽게 따라가요. 내가 방금 누른 것은 심판이 세기 전에도 미리 보여 줘요
export function stepTimers(s, dt, me) {
  if (s.phase === 'count') { s.pt = Math.max(0, s.pt - dt); return; }
  if (s.phase !== 'play') return;
  s.time = Math.max(0, s.time - dt);
  if (s.nx !== undefined) { const c = s[me], ahead = c ? clamp(c.n - c.seen, 0, 4) * step(s, me) : 0; s.x += (clamp(s.nx + ahead, -END, END - 1) - s.x) * (1 - Math.exp(-dt * 14)); }
}

// ───────────── 통신용 압축 ─────────────
export const packChar = (c) => [c.n];
export const packRules = (s) => ({ p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, h: s.how, x: r1(s.x + s.v), k: r1(s.squash), n: s.wall.seen, e: s.ev.slice(-7) });
export function applyRules(s, r) { s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.how = r.h; s.squash = r.k; s.nx = r.x; s.wall.seen = r.n; if (r.p === 'over') s.x = r.x; }
// 상대가 누른 횟수는 뭉쳐서 오니 조금씩 나눠서 보여 줘요. 심판은 받은 만큼 바로 세요
export function followNet(s, role, net, dt) { const c = s[role], k = Math.max(0, net.n - c.n); c.n += k; beat(c, k, dt); }
export const unpackChar = (a) => ({ n: a[0] });
