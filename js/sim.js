// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이라 테스트하기 쉬워요.
import { OUTFITS } from './wardrobe.js';
import { check } from './goods.js';
export { OUTFITS };

export const W = 400, H = 500;
export const FLOOR = { x0: 16, x1: 384, y0: 84, y1: 486 };
export const RADIUS = 11;
export const LIVES = 3;
export const ROUND = 60;
export const BITE_TIME = 1.9;
export const COUNT_TIME = 3;

export const SEAT_W = 42, SEAT_H = 28;

// ── 맵 ──
// 장애물: {x, y, w, h, r} 네모에 둥근 여유 r. w와 h가 0이면 동그라미. k는 그림 종류, n은 좌석/가게 칸 수.
const seats = (x, y, n) => ({ k: 'seats', x, y, w: n * SEAT_W, h: SEAT_H, r: 0, n });
const bench = (x, y) => ({ k: 'bench', x, y, w: 110, h: 24, r: 0 });
const hedge = (x, y) => ({ k: 'hedge', x, y, w: 64, h: 26, r: 0 });
const tree = (x, y) => ({ k: 'tree', x, y, w: 0, h: 0, r: 13 });
const fountain = (x, y) => ({ k: 'fountain', x: x - 36, y: y - 20, w: 72, h: 40, r: 18 });
const stall = (x, y, n) => ({ k: 'stall', x, y, w: n * SEAT_W, h: SEAT_H, r: 0, n });
const steamer = (x, y) => ({ k: 'steamer', x, y, w: 0, h: 0, r: 13 });

// ev: 가끔 일어나는 사건. warn초 동안 알려 주고 on초 동안 이어져요.
export const MAPS = {
  plane: { // 난기류: 둘 다 옆으로 밀려요
    name: '비행기', short: '비행기', ev: { k: 'turb', warn: 1.4, on: 2.6 },
    solids: [seats(64, 132, 2), seats(252, 132, 2), seats(137, 216, 3), seats(64, 300, 2), seats(252, 300, 2), seats(137, 384, 3)],
  },
  campus: { // 첫눈: 바닥이 미끌미끌해져요
    name: '뽀글이네 캠퍼스', short: '캠퍼스', ev: { k: 'snow', warn: 1.4, on: 4 },
    solids: [
      tree(84, 150), bench(145, 138), tree(316, 150), hedge(60, 206), hedge(276, 206), fountain(200, 282),
      hedge(60, 334), hedge(276, 334), tree(84, 420), bench(145, 402), tree(316, 420),
    ],
  },
  market: { // 딩딩 트램: 가운데 찻길을 지나가며 옆으로 밀어내요
    name: '홍콩 야시장', short: '야시장', ev: { k: 'tram', warn: 1.6, on: 3 },
    solids: [
      stall(56, 134, 3), stall(262, 134, 2), stall(126, 204, 2), steamer(290, 216), steamer(62, 218),
      stall(190, 328, 2), steamer(110, 342), steamer(338, 342), stall(54, 398, 2), stall(218, 398, 3),
    ],
  },
};
export const MAP_KEYS = Object.keys(MAPS);
export const safeMap = (k) => (MAP_KEYS.includes(k) ? k : 'plane');

// 장애물 표면까지의 거리 (안쪽이면 0 이하)
export const gapTo = (b, x, y) => Math.hypot(x - Math.max(b.x, Math.min(x, b.x + b.w)), y - Math.max(b.y, Math.min(y, b.y + b.h))) - b.r;

export const TRAM = { y0: 260, y1: 300, len: 132 };
// 지금 트램의 왼쪽 끝 x. 안 지나가면 null
export function tramX(s) {
  if (s.map !== 'market' || s.turb.on <= 0) return null;
  const q = 1 - s.turb.on / MAPS.market.ev.on, a = -TRAM.len, b = W;
  return s.turb.dx > 0 ? a + (b - a) * q : b + (a - b) * q;
}

// ── 옷과 소품 ──
// 판 중에 떨어지는 아이템은 없어요 (사용자 결정). 도움은 모두 시작 전에 샵에서 고른 옷과 소품에서만 나요.
// 힘(fx)이 있는 옷은 시계가 WAKE초를 지날 때마다 잠깐 힘이 나고, 나머지 시간에는 모습만 그대로예요.
// 이어지는 시간은 역할과 힘마다 달라요 (컴퓨터끼리 붙여 맞춘 값). 바꾸면 goods.js의 BITE도 같이 바꿔요
export const WAKE = [45, 15];
export const HOLD = {
  man: { dash: 5, fast: 4, tough: 6, fly: 2, hide: 2, ace: 7, duke: 7, comfy: 4, belly: 9, lady: 4, coat: 5, camo: 2 },
  crew: { dash: 9, fast: 9, tough: 9, fly: 5, hide: 5, ace: 14, duke: 11, comfy: 7, belly: 8, lady: 6, coat: 9, camo: 6 },
};
// 샵에서 가져온 소품의 힘 (goods.js의 PROPS). 옷보다 작게, 처음부터 끝까지
export const PERK = { shoes: 1.04, battery: 1.15, band: 1.6, watch: 3, pill: 0.99, hotpack: 1.08, bag: 1.15, cleats: 1.08, gloves: 1.06, flats: 1.02, pad: 1.08, padTime: 2, tag: 1.06 }; // 핫팩은 막판 15초, 가방은 돌진과 쏙!의 길이, 축구화는 처음 15초, 장갑은 깨무는 거리, 아이패드는 버튼과 시간
export const perk = (c, k) => (c.props.includes(k) ? PERK[k] : 1);
const DAZE = ['stun', 'slip']; // 반창고를 붙이면 빨리 지나가는 것
const fade = (c, k, dt) => { c[k] = Math.max(0, c[k] - dt * (DAZE.includes(k) ? perk(c, 'band') : 1)); };
// 지금 나는 옷의 힘. 힘이 나는 시간이 아니면 ''
export const power = (c) => (c.wt > 0 ? OUTFITS[c.who][c.base]?.fx || '' : '');
// 비싼 옷은 여러 힘이 한꺼번에 나요. ace는 하늘 유니폼과 남색 제복, duke는 북부대공 롱코트, belly는 뱃살 크롭티(피할 때는 배로 튕기고, 깨물 때는 배로 밀고 나가서 돌진이 길어요), lady는 미시룩 원피스, comfy는 쫄쫄이 내복, coat는 갈색 롱코트와 블랙 롱코트
const MIX = { ace: ['fast', 'dash', 'tough'], duke: ['fast', 'dash'], belly: ['fast'], lady: ['fast', 'dash'], comfy: ['fast'], coat: ['fast', 'tough'], camo: ['hide', 'tough'] };
export const can = (c, k) => { const p = power(c); return p === k || !!MIX[p]?.includes(k) || (k === 'dash' && p === 'belly' && c.role === 'man'); };

// ── 역할과 캐릭터 ──
// s.man은 늘 깨무는 쪽, s.crew는 늘 피하는 쪽이에요 (기록에도 이 이름으로 남아서 바꾸지 않아요).
// 어느 쪽이든 뽀글이와 승무원 누구나 맡을 수 있어요 (사용자 요청). 캐릭터는 c.who('man'이 뽀글이, 'crew'가 승무원)에 있고, 옷과 그림만 바뀌어요
export const SKILL = {
  man: { speed: 140, dash: 0.26, dashSpeed: 350, cd: 2.6 },
  crew: { speed: 154, dash: 0.24, dashSpeed: 360, cd: 2.8 },
};

// 늘 반반에 가깝게 (사용자 결정: 모든 게임은 두 역할의 승률이 50:50). 깨무는 쪽이 시간에 비해 덜 깨물었으면 발이 빨라지고, 앞서면 느려져요
// 한 판을 셋으로 나눠 볼 하나씩이 딱 맞는 빠르기예요. 숫자를 바꾸면 node dev/fair.mjs bite로 봐요
const EVEN = { plane: 1.01, campus: 0.975, market: 1.01 }, PULL = 0.13; // EVEN: 의자를 끼고 도는 비행기에서 가장 못 잡아서 맵마다 조금 달라요
export const behind = (s) => Math.max(-0.8, Math.min(1.5, (1 - s.time / s.round) * LIVES - (LIVES - s.lives)));
export const paceOf = (s, who) => SKILL[who].speed * (who === 'man' ? EVEN[s.map] * (1 + PULL * behind(s)) : 1);

const EARLY = ['ace', 'duke', 'comfy']; // 시작할 때도 힘이 나는 옷
const newChar = (role, x, y, fx) => ({
  role, who: role, x, y, vx: 0, vy: 0, fx, fy: 0, walk: 0,
  dash: 0, dx: fx, dy: 0, cd: 0, tired: 0, bonk: 0, // 조종하는 쪽이 관리
  stun: 0, boost: 0, inv: 0, slip: 0, wt: 0, // 규칙(방장)이 관리. wt: 옷의 힘이 남은 시간
  base: 0, props: [], // 샵에서 고른 차림: 옷 번호와 소품 이름. 한 판 동안 그대로
});
const TIMERS = ['stun', 'boost', 'inv', 'slip', 'wt'];

// kits: { man, crew } 역할마다 맡은 캐릭터와 고른 차림 { who, wear, props }. 예산을 넘은 것은 여기서 빠져요
export function newGame(seed = (Math.random() * 1e9) | 0, map = 'plane', kits = {}) {
  const s = {
    map: safeMap(map),
    phase: 'count', pt: COUNT_TIME, time: ROUND, lives: LIVES, winner: null, seed,
    man: newChar('man', 200, 462, 0), crew: newChar('crew', 200, 112, 0),
    turb: { warn: 0, on: 0, dx: 0 }, nextTurb: 17,
    ev: [], evn: 0,
  };
  for (const role of ['man', 'crew']) {
    const c = s[role], kit = check((c.who = kits[role]?.who || role), kits[role]);
    c.base = OUTFITS[c.who].findIndex((o) => o.k === kit.wear); c.props = kit.props;
    if (kit.props.includes('watch')) s.time += role === 'man' ? PERK.watch : -PERK.watch; // 커플 시계: 둘 다 차면 그대로
    if (kit.props.includes('pad')) s.time += role === 'man' ? PERK.padTime : -PERK.padTime;
  }
  s.round = s.time;
  return s;
}
// 축구 유니폼과 외출복은 힘 대신 작은 도움: 깨무는 쪽은 출발할 때 쌩, 피하는 쪽은 물린 뒤에 더 오래 안전해요
const plain = (c) => c.base > 0 && ['', 'ace'].includes(OUTFITS[c.who][c.base].fx);
// 입고 온 옷의 힘 켜기
function wake(s, start = false) {
  for (const who of ['man', 'crew']) {
    const c = s[who], fx = OUTFITS[c.who][c.base].fx;
    if (!fx || c.wt > 0 || (start && !EARLY.includes(fx))) continue;
    c.wt = HOLD[who][fx];
    emit(s, 'kit', { who, o: c.base });
  }
}

function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function emit(s, k, d = {}) {
  s.ev.push({ n: ++s.evn, k, ...d });
  if (s.ev.length > 12) s.ev.shift();
}

// 원과 벽/좌석 충돌. 부딪혔으면 true
export function resolve(c, map, pad = RADIUS) {
  let hit = false;
  if (power(c) !== 'fly') for (const b of MAPS[map].solids) {
    const r = pad + b.r;
    const nx = Math.max(b.x, Math.min(c.x, b.x + b.w)), ny = Math.max(b.y, Math.min(c.y, b.y + b.h));
    let dx = c.x - nx, dy = c.y - ny;
    const d2 = dx * dx + dy * dy;
    if (d2 >= r * r) continue;
    hit = true;
    if (d2 > 1e-6) {
      const d = Math.sqrt(d2);
      c.x = nx + (dx / d) * r; c.y = ny + (dy / d) * r;
    } else { // 중심이 안에 들어간 경우 가장 가까운 면으로
      const l = c.x - b.x, rr = b.x + b.w - c.x, t = c.y - b.y, bt = b.y + b.h - c.y, m = Math.min(l, rr, t, bt);
      if (m === l) c.x = b.x - r; else if (m === rr) c.x = b.x + b.w + r; else if (m === t) c.y = b.y - r; else c.y = b.y + b.h + r;
    }
  }
  const x = Math.max(FLOOR.x0 + pad, Math.min(FLOOR.x1 - pad, c.x)), y = Math.max(FLOOR.y0 + pad, Math.min(FLOOR.y1 - pad, c.y));
  if (x !== c.x || y !== c.y) hit = true;
  c.x = x; c.y = y;
  return hit;
}

export const canDash = (c) => c.cd <= 0 && c.dash <= 0 && c.stun <= 0 && c.bonk <= 0 && c.slip <= 0;

// 한 캐릭터를 입력대로 움직이기. inp: {x, y, act, mul}
export function stepChar(s, who, inp, dt) {
  const c = s[who], K = SKILL[who], pw = power(c);
  c.cd = Math.max(0, c.cd - dt * perk(c, 'battery') * perk(c, 'pad'));
  c.tired = Math.max(0, c.tired - dt);
  c.bonk = Math.max(0, c.bonk - dt * perk(c, 'band'));
  const live = s.phase === 'play';
  let ix = live ? inp.x || 0 : 0, iy = live ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  if (c.stun > 0 || c.bonk > 0 || c.slip > 0) { ix = 0; iy = 0; }
  if (c.slip > 0) c.dash = 0;
  const on = live && s.turb.on > 0 && !can(c, 'tough') && pw !== 'fly' && !c.props.includes('sun') ? MAPS[s.map].ev.k : '';

  if (inp.act && live && canDash(c)) {
    let dx = ix, dy = iy;
    if (Math.hypot(dx, dy) < 0.2) { dx = c.dx; dy = c.dy; }
    const d = Math.hypot(dx, dy) || 1;
    c.dx = dx / d; c.dy = dy / d;
    if (!c.dx && !c.dy) c.dx = 1;
    c.dash = K.dash * (can(c, 'dash') ? 1.5 : 1) * perk(c, 'bag') * perk(c, 'tag'); c.cd = K.cd;
    emit(s, 'dash', { who });
  }
  inp.act = false;

  if (c.dash > 0) {
    c.dash = Math.max(0, c.dash - dt);
    c.vx = c.dx * K.dashSpeed; c.vy = c.dy * K.dashSpeed;
    if (c.dash === 0) { c.vx *= 0.3; c.vy *= 0.3; if (who === 'man' && !c.props.includes('clover')) c.tired = 0.3; } // 네잎클로버: 돌진해도 안 지쳐요
  } else {
    const sp = paceOf(s, who) * (inp.mul || 1) * perk(c, 'shoes') * perk(c, 'flats') * perk(c, 'pill') * (s.time <= WAKE[1] ? perk(c, 'hotpack') : 1) * (s.round - s.time < 15 ? perk(c, 'cleats') : 1) * (c.boost > 0 ? 1.35 : can(c, 'fast') ? (who === 'man' ? 1.2 : 1.25) : 1) * (c.tired > 0 ? 0.55 : 1);
    // 눈길에서는 천천히 방향이 바뀌고, 볼록 배에 튕기면 뒤로 주르륵
    const k = 1 - Math.exp(-dt * (c.slip > 0 ? 0.8 : on === 'snow' ? 4 : 14));
    c.vx += (ix * sp - c.vx) * k;
    c.vy += (iy * sp - c.vy) * k;
    if (Math.hypot(ix, iy) > 0.2) { c.dx = ix; c.dy = iy; }
  }
  const drift = on === 'turb' ? s.turb.dx * 58 : 0;
  c.x += (c.vx + drift) * dt;
  c.y += c.vy * dt;
  if (on === 'tram') { // 딩딩! 트램이 가까운 쪽 인도로 밀어내요
    const tx = tramX(s), mid = (TRAM.y0 + TRAM.y1) / 2;
    if (c.x > tx - RADIUS && c.x < tx + TRAM.len + RADIUS && c.y > TRAM.y0 - RADIUS && c.y < TRAM.y1 + RADIUS) {
      c.y += (c.y < mid ? -1 : 1) * 320 * dt;
      if (!(c.bump > 0)) emit(s, 'bump', { who });
      c.bump = 0.6;
    }
  }
  c.bump = Math.max(0, (c.bump || 0) - dt);
  const px = c.x, py = c.y;
  if (resolve(c, s.map) && c.dash > 0) {
    // 정면으로 쾅! 스치듯 부딪힌 건 봐줘요
    const push = Math.hypot(c.x - px, c.y - py);
    if (push > K.dashSpeed * dt * 0.75) {
      c.dash = 0;
      if (who === 'man' && !can(c, 'tough')) { c.bonk = 0.65; emit(s, 'bonk'); }
      c.vx = -c.dx * 60; c.vy = -c.dy * 60;
    }
  }
  animate(c, dt);
}

export function animate(c, dt) {
  const v = Math.hypot(c.vx, c.vy);
  c.walk += Math.min(v, 220) * dt * 0.105;
  const k = 1 - Math.exp(-dt * 12);
  const tx = v > 14 ? c.vx / Math.max(v, 1) : c.fx * 0.98, ty = v > 14 ? c.vy / Math.max(v, 1) : 0;
  c.fx += (tx - c.fx) * k;
  c.fy += (ty - c.fy) * k;
}

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// 시간, 맵 사건, 깨물기 판정 (방장만 실행)
export function stepRules(s, dt) {
  const { man, crew } = s;
  for (const c of [man, crew]) {
    for (const k of TIMERS) fade(c, k, dt);
  }
  if (s.phase === 'count') {
    s.pt -= dt;
    if (s.pt <= 0) { s.phase = 'play'; s.pt = 0; if (plain(man)) man.boost = 2; emit(s, 'go'); wake(s, true); }
    return;
  }
  if (s.phase === 'bite') {
    s.pt -= dt;
    if (s.pt <= 0) {
      if (s.lives <= 0) return finish(s, 'man');
      s.phase = 'play'; s.pt = 0;
      man.stun = 1.3; crew.inv = (plain(crew) ? 3.2 : 2.6) + (crew.props.includes('clover') ? 0.5 : 0); crew.boost = crew.props.includes('band') ? 2.2 : 1.4;
    }
    return;
  }
  if (s.phase !== 'play') return;

  if (WAKE.some((w) => s.time > w && s.time - dt <= w)) wake(s);
  s.time = Math.max(0, s.time - dt);
  if (s.time <= 0) return finish(s, 'crew');

  // 맵마다 다른 사건 (난기류, 첫눈, 트램)
  const tb = s.turb, ev = MAPS[s.map].ev;
  if (tb.warn > 0) { tb.warn -= dt; if (tb.warn <= 0) { tb.warn = 0; tb.on = ev.on; } }
  else if (tb.on > 0) tb.on = Math.max(0, tb.on - dt);
  else if ((s.nextTurb -= dt) <= 0) {
    s.nextTurb = 16 + rnd(s) * 5;
    tb.warn = ev.warn; tb.dx = rnd(s) < 0.5 ? -1 : 1;
    emit(s, 'turb', { m: ev.k });
  }

  // 앙!
  const free = man.stun <= 0 && man.bonk <= 0 && man.slip <= 0;
  if (free && crew.inv <= 0 && crew.dash <= 0 && dist(man, crew) < ((man.dash > 0 ? 30 : 23) * perk(man, 'gloves')) / perk(crew, 'gloves')) {
    if (power(crew) === 'belly') { // 볼록 배가 통!
      const d = dist(man, crew) || 1;
      man.vx = ((man.x - crew.x) / d) * 330; man.vy = ((man.y - crew.y) / d || (d === 1 ? 1 : 0)) * 330;
      man.dash = 0; man.slip = 0.4; man.stun = 1.2;
      crew.inv = 0.6; crew.wt = Math.max(0.3, crew.wt - 2.5);
      emit(s, 'boing', { x: crew.x, y: crew.y, vx: r1(man.vx), vy: r1(man.vy) });
      return;
    }
    s.lives--;
    s.phase = 'bite'; s.pt = BITE_TIME;
    man.dash = 0; man.vx = man.vy = crew.vx = crew.vy = 0;
    emit(s, 'bite', { lives: s.lives });
  }
}

// 손님 쪽 화면용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) {
  const dec = (o, k) => { o[k] = Math.max(0, o[k] - dt); };
  for (const c of [s.man, s.crew]) for (const k of TIMERS) fade(c, k, dt);
  if (s.phase === 'play') { dec(s, 'time'); dec(s.turb, 'warn'); dec(s.turb, 'on'); } else dec(s, 'pt');
}

function finish(s, winner) {
  s.phase = 'over'; s.winner = winner; s.pt = 0;
  emit(s, 'over', { winner });
}

// ── 통신용 압축 ──
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const LOCAL = ['dash', 'bonk', 'bump']; // 각자 자기 화면에서 만드는 사건
export const packChar = (c) => [r1(c.x), r1(c.y), r1(c.vx), r1(c.vy), r2(c.dash), r2(c.bonk), r2(c.dx), r2(c.dy)];
export function packRules(s) {
  const f = (c) => [r2(c.stun), r2(c.boost), r2(c.inv), r2(c.slip), r2(c.wt)];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), l: s.lives, w: s.winner, m: f(s.man), c: f(s.crew),
    b: [r2(s.turb.warn), r2(s.turb.on), s.turb.dx], e: s.ev.filter((e) => !LOCAL.includes(e.k)).slice(-5),
    sd: s.seed, nt: r1(s.nextTurb),
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.lives = r.l; s.winner = r.w;
  for (const [c, v] of [[s.man, r.m], [s.crew, r.c]]) [c.stun, c.boost, c.inv, c.slip, c.wt] = v;
  [s.turb.warn, s.turb.on, s.turb.dx] = r.b;
  s.seed = r.sd; s.nextTurb = r.nt;
}
// 상대 캐릭터를 부드럽게 따라가기
export function followNet(c, net, dt, map) {
  net.age += dt;
  const a = Math.min(net.age, 0.25);
  const tx = net.x + net.vx * a, ty = net.y + net.vy * a;
  const far = Math.hypot(tx - c.x, ty - c.y);
  const k = far > 90 ? 1 : 1 - Math.exp(-dt * 16);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
  c.vx = net.vx; c.vy = net.vy;
  c.dash = Math.max(0, net.dash - net.age); c.bonk = Math.max(0, net.bonk - net.age);
  c.dx = net.dx; c.dy = net.dy;
  resolve(c, map);
  animate(c, dt);
}
export const unpackChar = (a) => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], dash: a[4], bonk: a[5], dx: a[6], dy: a[7], age: 0 });
