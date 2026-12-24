// 혼자 놀 때 상대해 주는 컴퓨터. 격자 위에서 길을 찾아요.
import { MAPS, FLOOR, RADIUS, canDash, gapTo, power } from './sim.js';

const G = 14;
const NX = Math.floor((FLOOR.x1 - FLOOR.x0) / G), NY = Math.floor((FLOOR.y1 - FLOOR.y0) / G);
const cx = (i) => FLOOR.x0 + (i + 0.5) * G, cy = (j) => FLOOR.y0 + (j + 0.5) * G;
const blockedAt = (solids, x, y, r = RADIUS + 1) => x < FLOOR.x0 + r - 1 || x > FLOOR.x1 - r + 1 || y < FLOOR.y0 + r - 1 || y > FLOOR.y1 - r + 1
  || solids.some((b) => gapTo(b, x, y) < r);

// 맵마다 한 번만 만드는 격자. 'air'는 날아다닐 때 쓰는 장애물 없는 맵.
const GRIDS = {};
let WALL, OPEN, SOLIDS;
function useMap(map) {
  const g = (GRIDS[map] ||= makeGrid(map === 'air' ? [] : MAPS[map].solids));
  ({ WALL, OPEN, SOLIDS } = g);
}
function makeGrid(solids) {
  const wall = new Uint8Array(NX * NY), open = new Float32Array(NX * NY); // open: 주변이 얼마나 트였는지 (구석 피하기용)
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) wall[j * NX + i] = blockedAt(solids, cx(i), cy(j)) ? 1 : 0;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    let n = 0;
    for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
      const x = i + a, y = j + b;
      if (x >= 0 && y >= 0 && x < NX && y < NY && !wall[y * NX + x]) n++;
    }
    open[j * NX + i] = n / 49;
  }
  return { WALL: wall, OPEN: open, SOLIDS: solids };
}

function cellOf(p) {
  let i = Math.max(0, Math.min(NX - 1, Math.floor((p.x - FLOOR.x0) / G))), j = Math.max(0, Math.min(NY - 1, Math.floor((p.y - FLOOR.y0) / G)));
  if (!WALL[j * NX + i]) return j * NX + i;
  let best = 0, bd = 1e9;
  for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) {
    const x = i + a, y = j + b;
    if (x < 0 || y < 0 || x >= NX || y >= NY || WALL[y * NX + x]) continue;
    const d = Math.hypot(cx(x) - p.x, cy(y) - p.y);
    if (d < bd) { bd = d; best = y * NX + x; }
  }
  return best;
}
const NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

// 거리 지도 (단위: px). danger가 있으면 그 근처는 비싸게, traps(바나나 껍질) 위도 피해 가요
function field(from, danger, dr = 0, traps = []) {
  const D = new Float32Array(NX * NY).fill(Infinity);
  const q = [from];
  D[from] = 0;
  for (let h = 0; h < q.length; h++) {
    const c = q[h], i = c % NX, j = (c / NX) | 0;
    for (const [a, b, w] of NB) {
      const x = i + a, y = j + b;
      if (x < 0 || y < 0 || x >= NX || y >= NY) continue;
      const n = y * NX + x;
      if (WALL[n]) continue;
      if (a && b && (WALL[j * NX + x] || WALL[y * NX + i])) continue;
      let cost = w * G;
      if (danger) { const d = Math.hypot(cx(x) - danger.x, cy(y) - danger.y); if (d < dr) cost += (dr - d) * 4; }
      for (const p of traps) if (Math.hypot(cx(x) - p.x, cy(y) - p.y) < 24) cost += 70;
      const nd = D[c] + cost;
      if (nd < D[n] - 0.01) { D[n] = nd; q.push(n); }
    }
  }
  return D;
}
function clear(ax, ay, bx, by) {
  const d = Math.hypot(bx - ax, by - ay), n = Math.ceil(d / 7);
  for (let k = 1; k <= n; k++) if (blockedAt(SOLIDS, ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, RADIUS - 0.5)) return false;
  return true;
}
// D(목표까지 거리 지도)를 따라 내려가며, 똑바로 보이는 가장 먼 지점을 향해 걷기
function steer(me, D) {
  let c = cellOf(me), tx = cx(c % NX), ty = cy((c / NX) | 0);
  for (let k = 0; k < 9; k++) {
    const i = c % NX, j = (c / NX) | 0;
    let best = c, bd = D[c];
    for (const [a, b] of NB) {
      const x = i + a, y = j + b;
      if (x < 0 || y < 0 || x >= NX || y >= NY) continue;
      const n = y * NX + x;
      if (WALL[n] || (a && b && (WALL[j * NX + x] || WALL[y * NX + i]))) continue;
      if (D[n] < bd) { bd = D[n]; best = n; }
    }
    if (best === c) break;
    c = best;
    const x = cx(c % NX), y = cy((c / NX) | 0);
    if (k > 0 && !clear(me.x, me.y, x, y)) break;
    tx = x; ty = y;
  }
  const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy) || 1;
  return { x: dx / d, y: dy / d, d };
}

export const LEVELS = {
  easy: { man: 0.8, crew: 0.8, react: 0.42, dash: 0.8, aim: 0.3, think: 0.34, wary: 0 },
  normal: { man: 0.9, crew: 0.92, react: 0.24, dash: 1.8, aim: 0.55, think: 0.22, wary: 0.5 },
  hard: { man: 1.0, crew: 1.0, react: 0.12, dash: 4, aim: 0.8, think: 0.14, wary: 1 },
};

export class AI {
  constructor(who, level = 'normal', rand = Math.random) {
    this.who = who; this.L = LEVELS[level]; this.rand = rand;
    this.out = { x: 0, y: 0, act: false, mul: this.L[who] };
    this.hist = []; this.t = 0; this.next = 0; this.emote = null; this.lazy = 0;
  }
  // 눈치챈 상대 껍질만 피해요 (순한맛은 하나도 못 봐요)
  traps(s) { const me = this.who === 'man' ? 1 : 2; return s.items.filter((i) => i.k === 'peel' && i.o !== me && (i.id * 0.618) % 1 < this.L.wary); }
  step(s, dt) {
    useMap(power(s[this.who]) === 'fly' ? 'air' : s.map);
    this.t += dt;
    this.emote = null;
    const foe = this.who === 'man' ? s.crew : s.man;
    this.hist.push({ t: this.t, x: foe.x, y: foe.y, vx: foe.vx, vy: foe.vy, dash: foe.dash });
    while (this.hist.length > 1 && this.hist[1].t <= this.t - this.L.react) this.hist.shift();
    if (s.phase !== 'play') { this.out.x = this.out.y = 0; return this.out; }
    let seen = this.hist[0];
    if (power(foe) === 'hide' && this.lost) { // 풀숲인 척하면 가까이 와야 알아봐요
      if (Math.hypot(foe.x - s[this.who].x, foe.y - s[this.who].y) > 95) seen = { ...this.lost, vx: 0, vy: 0, dash: 0 };
    } else this.lost = seen;
    this.who === 'man' ? this.chase(s, seen, dt) : this.flee(s, seen, dt);
    return this.out;
  }
  chase(s, foe, dt) {
    const me = s.man, L = this.L, o = this.out;
    const d = Math.hypot(foe.x - me.x, foe.y - me.y);
    const lead = Math.min(0.5, d / 260) * L.aim;
    const aim = { x: foe.x + foe.vx * lead, y: foe.y + foe.vy * lead };
    if (d < 150 && clear(me.x, me.y, foe.x, foe.y)) {
      const a = clear(me.x, me.y, aim.x, aim.y) ? aim : foe, m = Math.hypot(a.x - me.x, a.y - me.y) || 1;
      o.x = (a.x - me.x) / m; o.y = (a.y - me.y) / m;
      if (canDash(me) && s.crew.inv <= 0 && d > 26 && d < 96 && this.rand() < L.dash * dt * (d < 70 ? 1.6 : 0.8)) o.act = true;
      this.next = 0;
      return;
    }
    if ((this.next -= dt) <= 0) {
      this.next = L.think;
      let goal = aim;
      const D = field(cellOf(me));
      const dg = D[cellOf(foe)];
      const it = s.items.find((i) => i.k !== 'peel' && D[cellOf(i)] < Math.min(95, dg * 0.7));
      if (it) goal = it;
      this.D = field(cellOf(goal), null, 0, this.traps(s));
    }
    const v = steer(me, this.D);
    o.x = v.x; o.y = v.y;
  }
  flee(s, foe, dt) {
    const me = s.crew, L = this.L, o = this.out;
    if (power(me) === 'belly' && me.wt > 1) { o.x = o.y = 0; this.next = 0; this.emote = 'taunt'; return; } // 배를 믿고 메롱
    const d = Math.hypot(foe.x - me.x, foe.y - me.y);
    if ((this.next -= dt) <= 0) {
      this.next = L.think * (0.8 + this.rand() * 0.5);
      const M = field(cellOf(foe)), S = field(cellOf(me), foe, 62, this.traps(s));
      const dm = M[cellOf(me)];
      let best = -1e9, goal = cellOf(me);
      this.fetch = -1; // 지금 주우러 가는 아이템 칸
      for (let n = 0; n < S.length; n++) {
        if (WALL[n] || S[n] === Infinity) continue;
        let sc = Math.min(M[n], 330) - S[n] * 0.42 + OPEN[n] * 46;
        if (S[n] > M[n] * 0.95) sc -= 260;
        if (n === this.goal) sc += 26;
        if (sc > best) { best = sc; goal = n; }
      }
      for (const it of s.items) {
        if (it.k === 'peel') continue;
        const c = cellOf(it);
        if (S[c] < M[c] * 0.58 && S[c] < 170 && !(it.k === 'mochi' && me.shield)) { goal = this.fetch = c; break; }
      }
      this.goal = goal;
      this.D = field(goal, foe, 62, this.traps(s));
      this.rest = dm > 230 && this.goal !== this.fetch;
    }
    const v = steer(me, this.D);
    // 멀찍이 떨어지면 잠깐 메롱
    if (this.rest && d > 190) { o.x = o.y = 0; this.emote = 'taunt'; }
    else if (v.d < 8) { o.x = o.y = 0; } else { o.x = v.x; o.y = v.y; }
    if (canDash(me) && me.inv <= 0) {
      const coming = (foe.vx * (me.x - foe.x) + foe.vy * (me.y - foe.y)) / (d || 1);
      if ((foe.dash > 0 && d < 95 && coming > 200) || (d < 44 && coming > 40)) {
        if (this.rand() < L.dash * dt * 3.2) {
          if (foe.dash > 0) { // 돌진은 옆으로 쏙
            const nx = -foe.vy / 360, ny = foe.vx / 360, k = clear(me.x, me.y, me.x + nx * 55, me.y + ny * 55) ? 1 : -1;
            o.x = nx * k; o.y = ny * k;
          }
          o.act = true;
        }
      }
    }
  }
}
