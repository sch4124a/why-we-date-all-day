// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이라 테스트하기 쉬워요.

export const W = 400, H = 500;
export const FLOOR = { x0: 16, x1: 384, y0: 84, y1: 486 };
export const RADIUS = 11;
export const LIVES = 3;
export const ROUND = 60;
export const BITE_TIME = 1.9;
export const COUNT_TIME = 3;

export const SEAT_W = 42, SEAT_H = 28;
// 좌석 블록: [왼쪽, 위, 좌석 수]
const BLOCKS = [
  [64, 132, 2], [252, 132, 2],
  [137, 216, 3],
  [64, 300, 2], [252, 300, 2],
  [137, 384, 3],
];
export const SOLIDS = BLOCKS.map(([x, y, n]) => ({ x, y, w: n * SEAT_W, h: SEAT_H }));
export const SEATS = BLOCKS.flatMap(([x, y, n]) => Array.from({ length: n }, (_, i) => ({ x: x + i * SEAT_W, y })));

export const SPOTS = [
  [38, 108], [200, 108], [362, 108], [100, 194], [300, 194], [38, 232], [362, 232],
  [200, 278], [100, 362], [300, 362], [38, 400], [362, 400], [110, 456], [290, 456], [200, 456], [200, 320],
];

export const SKILL = {
  man: { speed: 140, dash: 0.26, dashSpeed: 350, cd: 2.6 },
  crew: { speed: 150, dash: 0.24, dashSpeed: 360, cd: 2.8 },
};

const newChar = (x, y, fx) => ({
  x, y, vx: 0, vy: 0, fx, fy: 0, walk: 0,
  dash: 0, dx: fx, dy: 0, cd: 0, tired: 0, bonk: 0, // 조종하는 쪽이 관리
  stun: 0, boost: 0, inv: 0, shield: 0, // 규칙(방장)이 관리
});

export function newGame(seed = (Math.random() * 1e9) | 0) {
  return {
    phase: 'count', pt: COUNT_TIME, time: ROUND, lives: LIVES, winner: null, seed,
    man: newChar(200, 462, 0), crew: newChar(200, 112, 0),
    items: [], nextItem: 4, itemId: 1,
    turb: { warn: 0, on: 0, dx: 0 }, nextTurb: 17,
    ev: [], evn: 0,
  };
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
export function resolve(c, r = RADIUS) {
  let hit = false;
  for (const b of SOLIDS) {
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
  const x = Math.max(FLOOR.x0 + r, Math.min(FLOOR.x1 - r, c.x)), y = Math.max(FLOOR.y0 + r, Math.min(FLOOR.y1 - r, c.y));
  if (x !== c.x || y !== c.y) hit = true;
  c.x = x; c.y = y;
  return hit;
}

export const canDash = (c) => c.cd <= 0 && c.dash <= 0 && c.stun <= 0 && c.bonk <= 0;

// 한 캐릭터를 입력대로 움직이기. inp: {x, y, act, mul}
export function stepChar(s, who, inp, dt) {
  const c = s[who], K = SKILL[who];
  c.cd = Math.max(0, c.cd - dt);
  c.tired = Math.max(0, c.tired - dt);
  c.bonk = Math.max(0, c.bonk - dt);
  const live = s.phase === 'play';
  let ix = live ? inp.x || 0 : 0, iy = live ? inp.y || 0 : 0;
  const mag = Math.hypot(ix, iy);
  if (mag > 1) { ix /= mag; iy /= mag; }
  if (c.stun > 0 || c.bonk > 0) { ix = 0; iy = 0; }

  if (inp.act && live && canDash(c)) {
    let dx = ix, dy = iy;
    if (Math.hypot(dx, dy) < 0.2) { dx = c.dx; dy = c.dy; }
    const d = Math.hypot(dx, dy) || 1;
    c.dx = dx / d; c.dy = dy / d;
    if (!c.dx && !c.dy) c.dx = 1;
    c.dash = K.dash; c.cd = K.cd;
    emit(s, 'dash', { who });
  }
  inp.act = false;

  if (c.dash > 0) {
    c.dash = Math.max(0, c.dash - dt);
    c.vx = c.dx * K.dashSpeed; c.vy = c.dy * K.dashSpeed;
    if (c.dash === 0) { c.vx *= 0.3; c.vy *= 0.3; if (who === 'man') c.tired = 0.3; }
  } else {
    const sp = K.speed * (inp.mul || 1) * (c.boost > 0 ? 1.35 : 1) * (c.tired > 0 ? 0.55 : 1);
    const k = 1 - Math.exp(-dt * 14);
    c.vx += (ix * sp - c.vx) * k;
    c.vy += (iy * sp - c.vy) * k;
    if (Math.hypot(ix, iy) > 0.2) { c.dx = ix; c.dy = iy; }
  }
  const drift = live && s.turb.on > 0 ? s.turb.dx * 58 : 0;
  c.x += (c.vx + drift) * dt;
  c.y += c.vy * dt;
  const px = c.x, py = c.y;
  if (resolve(c) && c.dash > 0) {
    // 정면으로 쾅! 스치듯 부딪힌 건 봐줘요
    const push = Math.hypot(c.x - px, c.y - py);
    if (push > K.dashSpeed * dt * 0.75) {
      c.dash = 0;
      if (who === 'man') { c.bonk = 0.65; emit(s, 'bonk'); }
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

// 시간, 아이템, 난기류, 깨물기 판정 (방장만 실행)
export function stepRules(s, dt) {
  const { man, crew } = s;
  for (const c of [man, crew]) {
    c.stun = Math.max(0, c.stun - dt); c.boost = Math.max(0, c.boost - dt); c.inv = Math.max(0, c.inv - dt);
  }
  if (s.phase === 'count') {
    s.pt -= dt;
    if (s.pt <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); }
    return;
  }
  if (s.phase === 'bite') {
    s.pt -= dt;
    if (s.pt <= 0) {
      if (s.lives <= 0) return finish(s, 'man');
      s.phase = 'play'; s.pt = 0;
      man.stun = 1.3; crew.inv = 2.6; crew.boost = 1.4;
    }
    return;
  }
  if (s.phase !== 'play') return;

  s.time = Math.max(0, s.time - dt);
  if (s.time <= 0) return finish(s, 'crew');

  // 아이템
  s.nextItem -= dt;
  for (const it of s.items) it.t -= dt;
  s.items = s.items.filter((it) => it.t > 0);
  if (s.nextItem <= 0) {
    s.nextItem = 5 + rnd(s) * 3;
    if (s.items.length < 2) {
      const free = SPOTS.filter(([x, y]) => dist({ x, y }, man) > 60 && dist({ x, y }, crew) > 60 && !s.items.some((i) => dist({ x, y }, i) < 40));
      if (free.length) {
        const [x, y] = free[Math.floor(rnd(s) * free.length)];
        s.items.push({ id: s.itemId++, k: rnd(s) < 0.45 ? 'mochi' : 'coffee', x, y, t: 11 });
        emit(s, 'spawn', { x, y });
      }
    }
  }
  for (const who of ['man', 'crew']) {
    const c = s[who];
    const got = s.items.find((i) => dist(i, c) < 22);
    if (!got) continue;
    s.items = s.items.filter((i) => i !== got);
    if (got.k === 'coffee') c.boost = 3;
    else if (who === 'crew') c.shield = 1;
    else c.boost = Math.max(c.boost, 1.6);
    emit(s, 'item', { who, i: got.k, x: got.x, y: got.y });
  }

  // 난기류
  const tb = s.turb;
  if (tb.warn > 0) { tb.warn -= dt; if (tb.warn <= 0) { tb.warn = 0; tb.on = 2.6; } }
  else if (tb.on > 0) tb.on = Math.max(0, tb.on - dt);
  else if ((s.nextTurb -= dt) <= 0) {
    s.nextTurb = 16 + rnd(s) * 5;
    tb.warn = 1.4; tb.dx = rnd(s) < 0.5 ? -1 : 1;
    emit(s, 'turb', { dx: tb.dx });
  }

  // 앙!
  const reach = man.dash > 0 ? 30 : 23;
  if (man.stun <= 0 && man.bonk <= 0 && crew.inv <= 0 && crew.dash <= 0 && dist(man, crew) < reach) {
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
  for (const c of [s.man, s.crew]) { dec(c, 'stun'); dec(c, 'boost'); dec(c, 'inv'); }
  if (s.phase === 'play') { dec(s, 'time'); dec(s.turb, 'warn'); dec(s.turb, 'on'); } else dec(s, 'pt');
  for (const it of s.items) it.t -= dt;
}

function finish(s, winner) {
  s.phase = 'over'; s.winner = winner; s.pt = 0;
  emit(s, 'over', { winner });
}

// ── 통신용 압축 ──
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export const packChar = (c) => [r1(c.x), r1(c.y), r1(c.vx), r1(c.vy), r2(c.dash), r2(c.bonk), r2(c.dx), r2(c.dy)];
export function packRules(s) {
  const f = (c) => [r2(c.stun), r2(c.boost), r2(c.inv), c.shield];
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), l: s.lives, w: s.winner, m: f(s.man), c: f(s.crew),
    i: s.items.map((i) => [i.id, i.k === 'mochi' ? 1 : 0, i.x, i.y, r1(i.t)]),
    b: [r2(s.turb.warn), r2(s.turb.on), s.turb.dx], e: s.ev.filter((e) => e.k !== 'dash' && e.k !== 'bonk').slice(-5),
    sd: s.seed, ni: r1(s.nextItem), nt: r1(s.nextTurb), ii: s.itemId,
  };
}
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.lives = r.l; s.winner = r.w;
  for (const [c, v] of [[s.man, r.m], [s.crew, r.c]]) [c.stun, c.boost, c.inv, c.shield] = v;
  s.items = r.i.map(([id, k, x, y, t]) => ({ id, k: k ? 'mochi' : 'coffee', x, y, t }));
  [s.turb.warn, s.turb.on, s.turb.dx] = r.b;
  s.seed = r.sd; s.nextItem = r.ni; s.nextTurb = r.nt; s.itemId = r.ii;
}
// 상대 캐릭터를 부드럽게 따라가기
export function followNet(c, net, dt) {
  net.age += dt;
  const a = Math.min(net.age, 0.25);
  const tx = net.x + net.vx * a, ty = net.y + net.vy * a;
  const far = Math.hypot(tx - c.x, ty - c.y);
  const k = far > 90 ? 1 : 1 - Math.exp(-dt * 16);
  c.x += (tx - c.x) * k; c.y += (ty - c.y) * k;
  c.vx = net.vx; c.vy = net.vy;
  c.dash = Math.max(0, net.dash - net.age); c.bonk = Math.max(0, net.bonk - net.age);
  c.dx = net.dx; c.dy = net.dy;
  resolve(c);
  animate(c, dt);
}
export const unpackChar = (a) => ({ x: a[0], y: a[1], vx: a[2], vy: a[3], dash: a[4], bonk: a[5], dx: a[6], dy: a[7], age: 0 });
