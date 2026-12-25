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
    spots: [
      [38, 108], [200, 108], [362, 108], [100, 194], [300, 194], [38, 232], [362, 232],
      [200, 278], [100, 362], [300, 362], [38, 400], [362, 400], [110, 456], [290, 456], [200, 456], [200, 320],
    ],
  },
  campus: { // 첫눈: 바닥이 미끌미끌해져요
    name: '뽀글이네 캠퍼스', short: '캠퍼스', ev: { k: 'snow', warn: 1.4, on: 4 },
    solids: [
      tree(84, 150), bench(145, 138), tree(316, 150), hedge(60, 206), hedge(276, 206), fountain(200, 282),
      hedge(60, 334), hedge(276, 334), tree(84, 420), bench(145, 402), tree(316, 420),
    ],
    spots: [
      [38, 108], [200, 108], [362, 108], [140, 190], [260, 190], [36, 184], [364, 184], [90, 284], [310, 284],
      [140, 376], [260, 376], [36, 376], [364, 376], [200, 210], [200, 354], [130, 460], [270, 460],
    ],
  },
  market: { // 딩딩 트램: 가운데 찻길을 지나가며 옆으로 밀어내요
    name: '홍콩 야시장', short: '야시장', ev: { k: 'tram', warn: 1.6, on: 3 },
    solids: [
      stall(56, 134, 3), stall(262, 134, 2), stall(126, 204, 2), steamer(290, 216), steamer(62, 218),
      stall(190, 328, 2), steamer(110, 342), steamer(338, 342), stall(54, 398, 2), stall(218, 398, 3),
    ],
    spots: [
      [38, 108], [218, 108], [362, 108], [218, 183], [340, 184], [250, 212], [346, 222], [60, 280], [130, 280],
      [200, 280], [270, 280], [340, 280], [150, 346], [56, 342], [38, 456], [182, 456], [362, 456], [60, 376],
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

// ── 아이템 ──
// 통신할 때 번호로 보내니 순서를 바꾸지 말고 뒤에만 더해요. peel은 바나나를 먹고 남은 껍질.
export const KINDS = ['coffee', 'mochi', 'tart', 'candy', 'bubble', 'banana', 'peel', 'box'];
const CHANCE = [['box', 0.2], ['mochi', 0.3], ['coffee', 0.1], ['tart', 0.1], ['candy', 0.1], ['bubble', 0.1], ['banana', 0.1]];

// 옷 상자(box)를 주우면 무작위로 한 벌 입고, 입는 동안만 힘(fx)이 나요.
// 샵에서 골라 입고 온 옷(base)은 한 판에 두 번 잠깐 힘이 나고, 나머지 시간에는 모습만 그대로예요.
// 효과가 이어지는 시간(초). 쫓는 쪽이 유리해지지 않게 뽀글이는 조금 짧아요
// 샵 옷은 시계가 WAKE초를 지날 때마다 힘이 나요. 이어지는 시간은 옷마다 달라요 (컴퓨터끼리 붙여 맞춘 값)
export const WAKE = [45, 15];
export const HOLD = { man: { dash: 5, fast: 4, tough: 6, fly: 2, hide: 2, ace: 7, duke: 7 }, crew: { dash: 9, fast: 9, tough: 9, fly: 5, belly: 6, ace: 14 } };
export const LAST = { man: { coffee: 2.2, tart: 4, candy: 5, wear: 6 }, crew: { coffee: 3.4, tart: 6, candy: 7, wear: 8 } };
// 샵에서 가져온 소품의 힘 (goods.js의 PROPS). 옷보다 작게, 처음부터 끝까지
export const PERK = { shoes: 1.04, battery: 1.15, clover: 1.4, band: 1.6, watch: 3 };
export const perk = (c, k) => (c.props.includes(k) ? PERK[k] : 1);
const DAZE = ['stun', 'bub', 'slip']; // 반창고를 붙이면 빨리 지나가는 것
const fade = (c, k, dt) => { c[k] = Math.max(0, c[k] - dt * (DAZE.includes(k) ? perk(c, 'band') : 1)); };
// 지금 입은 옷의 힘. 힘이 나는 시간이 아니면 ''
export const power = (c) => (c.wt > 0 ? OUTFITS[c.who][c.wear]?.fx || '' : '');
// 비싼 옷은 여러 힘이 한꺼번에 나요. ace는 하늘 유니폼과 남색 제복, duke는 북부대공 롱코트, belly는 뱃살 크롭티(배로 튕기기는 따로)
const MIX = { ace: ['fast', 'dash', 'tough'], duke: ['fast', 'dash'], belly: ['fast'] };
export const can = (c, k) => { const p = power(c); return p === k || !!MIX[p]?.includes(k); };

export const SKILL = {
  man: { speed: 140, dash: 0.26, dashSpeed: 350, cd: 2.6 },
  crew: { speed: 150, dash: 0.24, dashSpeed: 360, cd: 2.8 },
};

const SHOP = ['ace', 'duke']; // 옷 상자에서 안 나오고 샵에서만 얻는 옷
const newChar = (who, x, y, fx) => ({
  who, x, y, vx: 0, vy: 0, fx, fy: 0, walk: 0,
  dash: 0, dx: fx, dy: 0, cd: 0, tired: 0, bonk: 0, // 조종하는 쪽이 관리
  stun: 0, boost: 0, inv: 0, shield: 0, zip: 0, mag: 0, bub: 0, slip: 0, wt: 0, wear: 0, // 규칙(방장)이 관리
  base: 0, props: [], // 샵에서 고른 차림: 옷 번호와 소품 이름. 한 판 동안 그대로
});
const TIMERS = ['stun', 'boost', 'inv', 'zip', 'mag', 'bub', 'slip', 'wt'];

// kits: { man, crew } 역할마다 고른 차림 { wear, props }. 예산을 넘은 것은 여기서 빠져요
export function newGame(seed = (Math.random() * 1e9) | 0, map = 'plane', kits = {}) {
  const s = {
    map: safeMap(map),
    phase: 'count', pt: COUNT_TIME, time: ROUND, lives: LIVES, winner: null, seed,
    man: newChar('man', 200, 462, 0), crew: newChar('crew', 200, 112, 0),
    items: [], nextItem: 4, itemId: 1,
    turb: { warn: 0, on: 0, dx: 0 }, nextTurb: 17,
    ev: [], evn: 0,
  };
  for (const who of ['man', 'crew']) {
    const kit = check(who, kits[who]);
    s[who].base = OUTFITS[who].findIndex((o) => o.k === kit.wear); s[who].props = kit.props;
    if (kit.props.includes('watch')) s.time += who === 'man' ? PERK.watch : -PERK.watch; // 커플 시계: 둘 다 차면 그대로
  }
  s.round = s.time;
  return s;
}
// 축구 유니폼과 외출복은 힘 대신 작은 도움: 뽀글이는 출발할 때 쌩, 승무원은 물린 뒤에 더 오래 숨기
const plain = (c) => c.base > 0 && ['', 'ace'].includes(OUTFITS[c.who][c.base].fx);
// 입고 온 옷의 힘 켜기
function wake(s, start = false) { // start: 시작할 때. 샵에서만 얻는 옷만
  for (const who of ['man', 'crew']) {
    const c = s[who];
    const fx = OUTFITS[who][c.base].fx;
    if (!fx || c.wt > 0 || (start && !SHOP.includes(fx))) continue;
    c.wear = c.base; c.wt = HOLD[who][fx];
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

export const canDash = (c) => c.cd <= 0 && c.dash <= 0 && c.stun <= 0 && c.bonk <= 0 && c.bub <= 0 && c.slip <= 0;

// 한 캐릭터를 입력대로 움직이기. inp: {x, y, act, mul}
export function stepChar(s, who, inp, dt) {
  const c = s[who], K = SKILL[who], pw = power(c);
  c.cd = Math.max(0, c.cd - dt * (c.zip > 0 ? 4 : perk(c, 'battery'))); // 에그타르트를 먹으면 기술이 금방 차요
  c.tired = Math.max(0, c.tired - dt);
  c.bonk = Math.max(0, c.bonk - dt * perk(c, 'band'));
  const live = s.phase === 'play';
  let ix = live ? inp.x || 0 : 0, iy = live ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  if (c.stun > 0 || c.bonk > 0 || c.bub > 0 || c.slip > 0) { ix = 0; iy = 0; }
  if (c.bub > 0 || c.slip > 0) c.dash = 0;
  const on = live && s.turb.on > 0 && !can(c, 'tough') && pw !== 'fly' ? MAPS[s.map].ev.k : '';

  if (inp.act && live && canDash(c)) {
    let dx = ix, dy = iy;
    if (Math.hypot(dx, dy) < 0.2) { dx = c.dx; dy = c.dy; }
    const d = Math.hypot(dx, dy) || 1;
    c.dx = dx / d; c.dy = dy / d;
    if (!c.dx && !c.dy) c.dx = 1;
    c.dash = K.dash * (can(c, 'dash') ? 1.5 : 1); c.cd = K.cd;
    emit(s, 'dash', { who });
  }
  inp.act = false;

  if (c.dash > 0) {
    c.dash = Math.max(0, c.dash - dt);
    c.vx = c.dx * K.dashSpeed; c.vy = c.dy * K.dashSpeed;
    if (c.dash === 0) { c.vx *= 0.3; c.vy *= 0.3; if (who === 'man') c.tired = 0.3; }
  } else {
    const sp = K.speed * (inp.mul || 1) * perk(c, 'shoes') * (c.boost > 0 ? 1.35 : can(c, 'fast') ? (who === 'man' ? 1.2 : 1.25) : 1) * (c.tired > 0 ? 0.55 : 1);
    // 눈길에서는 천천히 방향이 바뀌고, 껍질을 밟으면 가던 쪽으로 주르륵
    const k = 1 - Math.exp(-dt * (c.slip > 0 ? 0.8 : on === 'snow' && c.bub <= 0 ? 4 : 14));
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

// 시간, 아이템, 맵 사건, 깨물기 판정 (방장만 실행)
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
      man.stun = 1.3; crew.inv = plain(crew) ? 3.2 : 2.6; crew.boost = 1.4;
    }
    return;
  }
  if (s.phase !== 'play') return;

  if (WAKE.some((w) => s.time > w && s.time - dt <= w)) wake(s);
  s.time = Math.max(0, s.time - dt);
  if (s.time <= 0) return finish(s, 'crew');

  // 아이템
  s.nextItem -= dt;
  for (const it of s.items) it.t -= dt;
  s.items = s.items.filter((it) => it.t > 0);
  if (s.nextItem <= 0) {
    s.nextItem = 8 + rnd(s) * 3; // 바닥에는 어쩌다 하나씩만 (사용자 요청)
    if (!s.items.some((i) => i.k !== 'peel')) {
      const free = MAPS[s.map].spots.filter(([x, y]) => dist({ x, y }, man) > 60 && dist({ x, y }, crew) > 60 && !s.items.some((i) => dist({ x, y }, i) < 40));
      if (free.length) {
        const [x, y] = free[Math.floor(rnd(s) * free.length)];
        let q = rnd(s);
        const k = s.itemId === 1 ? 'box' : (CHANCE.find(([, p]) => (q -= p) < 0) || CHANCE[0])[0]; // 첫 아이템은 늘 옷 상자
        s.items.push({ id: s.itemId++, k, x, y, t: 11, o: 0 });
        emit(s, 'spawn', { x, y });
      }
    }
  }
  for (const who of ['man', 'crew']) {
    const c = s[who], me = who === 'man' ? 1 : 2, foe = who === 'man' ? crew : man;
    // 상대가 남긴 껍질 밟기 (돌진 중이거나 방금 물렸으면 괜찮아요)
    const peel = c.dash <= 0 && c.inv <= 0 && c.bub <= 0 && !can(c, 'tough') && power(c) !== 'fly' && s.items.find((i) => i.k === 'peel' && i.o !== me && dist(i, c) < 17);
    if (peel) {
      s.items = s.items.filter((i) => i !== peel);
      c.slip = who === 'man' ? 1.1 : 0.7;
      emit(s, 'slip', { who, x: peel.x, y: peel.y });
    }
    const got = s.items.find((i) => i.k !== 'peel' && dist(i, c) < 22);
    if (!got) continue;
    s.items = s.items.filter((i) => i !== got);
    const long = perk(c, 'clover');
    if (got.k === 'coffee') c.boost = LAST[who].coffee * long;
    else if (got.k === 'tart') c.zip = LAST[who].tart * long;
    else if (got.k === 'candy') c.mag = LAST[who].candy * long;
    else if (got.k === 'bubble') { if (!can(foe, 'tough')) foe.bub = who === 'man' ? 1.1 : 1.8; }
    else if (got.k === 'banana') s.items.push({ id: s.itemId++, k: 'peel', x: got.x, y: got.y, t: 14, o: me });
    else if (got.k === 'box') {
      const list = OUTFITS[who].map((o, i) => i).filter((i) => OUTFITS[who][i].fx && !SHOP.includes(OUTFITS[who][i].fx) && i !== c.wear); // 방금 입은 옷은 빼고. 가장 센 옷은 샵에서 산 사람만 입어요
      c.wear = list[Math.floor(rnd(s) * list.length)];
      c.wt = LAST[who].wear * long;
    } else if (who === 'crew') c.shield = 1;
    else c.boost = Math.max(c.boost, 1.6);
    emit(s, 'item', { who, i: got.k, o: got.k === 'box' ? c.wear : 0, x: got.x, y: got.y });
  }

  // 맵마다 다른 사건 (난기류, 첫눈, 트램)
  const tb = s.turb, ev = MAPS[s.map].ev;
  if (tb.warn > 0) { tb.warn -= dt; if (tb.warn <= 0) { tb.warn = 0; tb.on = ev.on; } }
  else if (tb.on > 0) tb.on = Math.max(0, tb.on - dt);
  else if ((s.nextTurb -= dt) <= 0) {
    s.nextTurb = 16 + rnd(s) * 5;
    tb.warn = ev.warn; tb.dx = rnd(s) < 0.5 ? -1 : 1;
    emit(s, 'turb', { m: ev.k });
  }

  // 앙! 요술 사탕을 먹으면 뽀글이는 입이 멀리 닿고, 승무원은 쪼꼬매져서 덜 닿아요
  const reach = (man.dash > 0 ? 30 : 23) * (man.mag > 0 ? 1.25 : 1) * (crew.mag > 0 ? 0.72 : 1);
  const free = man.stun <= 0 && man.bonk <= 0 && man.bub <= 0 && man.slip <= 0;
  if (free && crew.inv <= 0 && crew.dash <= 0 && dist(man, crew) < reach + (crew.bub > 0 ? 8 : 0)) {
    if (crew.bub > 0) { // 방울이 대신 뽁!
      crew.bub = 0; crew.inv = 0.7;
      emit(s, 'pop', { x: crew.x, y: crew.y });
      return;
    }
    if (power(crew) === 'belly') { // 볼록 배가 통!
      const d = dist(man, crew) || 1;
      man.vx = ((man.x - crew.x) / d) * 330; man.vy = ((man.y - crew.y) / d || (d === 1 ? 1 : 0)) * 330;
      man.dash = 0; man.slip = 0.4; man.stun = 1.2;
      crew.inv = 0.6; crew.wt = Math.max(0.3, crew.wt - 2.5);
      emit(s, 'boing', { x: crew.x, y: crew.y, vx: r1(man.vx), vy: r1(man.vy) });
      return;
    }
    if (crew.shield) {
      crew.shield = 0; crew.inv = 1.6; crew.boost = 1; man.stun = 1.5;
      emit(s, 'mochi', { x: man.x, y: man.y });
    } else {
      s.lives--;
      s.phase = 'bite'; s.pt = BITE_TIME;
      man.dash = 0; man.vx = man.vy = crew.vx = crew.vy = 0;
      emit(s, 'bite', { lives: s.lives });
    }
  }
}

// 손님 쪽 화면용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) {
  const dec = (o, k) => { o[k] = Math.max(0, o[k] - dt); };
  for (const c of [s.man, s.crew]) for (const k of TIMERS) fade(c, k, dt);
  if (s.phase === 'play') { dec(s, 'time'); dec(s.turb, 'warn'); dec(s.turb, 'on'); } else dec(s, 'pt');
  for (const it of s.items) it.t -= dt;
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
  const f = (c) => [r2(c.stun), r2(c.boost), r2(c.inv), c.shield, r2(c.zip), r2(c.mag), r2(c.bub), r2(c.slip), r2(c.wt), c.wear];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), l: s.lives, w: s.winner, m: f(s.man), c: f(s.crew),
    i: s.items.map((i) => [i.id, KINDS.indexOf(i.k), i.x, i.y, r1(i.t), i.o]),
    b: [r2(s.turb.warn), r2(s.turb.on), s.turb.dx], e: s.ev.filter((e) => !LOCAL.includes(e.k)).slice(-5),
    sd: s.seed, ni: r1(s.nextItem), nt: r1(s.nextTurb), ii: s.itemId,
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.lives = r.l; s.winner = r.w;
  for (const [c, v] of [[s.man, r.m], [s.crew, r.c]]) [c.stun, c.boost, c.inv, c.shield, c.zip = 0, c.mag = 0, c.bub = 0, c.slip = 0, c.wt = 0, c.wear = 0] = v;
  s.items = r.i.map(([id, k, x, y, t, o = 0]) => ({ id, k: KINDS[k], x, y, t, o })).filter((i) => i.k);
  [s.turb.warn, s.turb.on, s.turb.dx] = r.b;
  s.seed = r.sd; s.nextItem = r.ni; s.nextTurb = r.nt; s.itemId = r.ii;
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
