// 혼자 놀 때 상대해 주는 컴퓨터
import { W, H, FLOOR, MAPS, FLY, nagR, canSkill } from './sim.js';
import { hasPower } from '../../js/goods.js';

// mul: 걸음, work: 휙!이 다시 차는 속도, think: 생각하는 간격, skill: 버튼을 제때 쓰는 정도, look: 좋은 자리를 고르는 정도
export const LEVELS = {
  easy: { mul: 0.78, work: 0.78, think: 0.46, skill: 0.25, look: 0.45, lazy: 0.18 },
  normal: { mul: 0.88, work: 0.9, think: 0.32, skill: 0.55, look: 0.7, lazy: 0.09 },
  hard: { mul: 0.96, work: 1, think: 0.24, skill: 0.85, look: 0.9, lazy: 0.05 },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const CELL = 20, GW = Math.ceil(W / CELL), GH = Math.ceil(H / CELL);
const walls = {};
function grid(map) { // 가구를 피해 가는 길 찾기용 칸
  if (walls[map]) return walls[map];
  const g = new Uint8Array(GW * GH);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const cx = x * CELL + 10, cy = y * CELL + 10;
    if (cx < FLOOR.x0 - 8 || cx > FLOOR.x1 + 8 || cy < FLOOR.y0 - 8 || cy > FLOOR.y1 + 8 || MAPS[map].solid.some(([a, b, w, h]) => cx > a - 9 && cx < a + w + 9 && cy > b - 9 && cy < b + h + 9)) g[y * GW + x] = 1;
  }
  return (walls[map] = g);
}
function route(map, from, to) { // to에서 거꾸로 퍼져 나가 from의 다음 칸을 찾아요
  const g = grid(map), at = (p) => clamp((p.y / CELL) | 0, 0, GH - 1) * GW + clamp((p.x / CELL) | 0, 0, GW - 1), a = at(from), b = at(to);
  if (a === b) return to;
  const near = Math.hypot(from.x - to.x, from.y - to.y), n = Math.ceil(near / 10); let clear = true;
  for (let i = 1; i < n && clear; i++) clear = !g[at({ x: from.x + ((to.x - from.x) * i) / n, y: from.y + ((to.y - from.y) * i) / n })];
  if (clear) return to;
  const d = new Int16Array(GW * GH).fill(-1), Q = [b]; d[b] = 0;
  for (let i = 0; i < Q.length && d[a] < 0; i++) { const c = Q[i]; for (const o of [1, -1, GW, -GW]) { const m = c + o; if (m < 0 || m >= d.length || d[m] >= 0 || (Math.abs(o) === 1 && ((m / GW) | 0) !== ((c / GW) | 0)) || (g[m] && m !== a)) continue; d[m] = d[c] + 1; Q.push(m); } }
  if (d[a] < 0) return to;
  let c = a; for (let k = 0; k < 3; k++) { let nx = c; for (const o of [1, -1, GW, -GW]) if (d[c + o] >= 0 && d[c + o] < d[nx]) nx = c + o; c = nx; }
  return { x: (c % GW) * CELL + 10, y: ((c / GW) | 0) * CELL + 10 };
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = LEVELS[level]; this.rand = rand;
    this.out = { x: 0, y: 0, act: false, mul: this.L.mul, work: this.L.work };
    this.next = 0; this.goal = null; this.nap = 0;
  }
  step(s, dt) {
    const o = this.out, c = s[this.role];
    if (s.phase !== 'play' || c.stun > 0) { o.x = o.y = 0; this.next = 0.15; return o; }
    if (this.role === 'man' && canSkill(s, 'man')) o.act = true; // 찰 때마다 휙!
    if ((this.nap -= dt) > 0) { o.x = o.y = 0; return o; }
    if ((this.next -= dt) <= 0) {
      this.next = this.L.think * (0.7 + this.rand() * 0.6);
      if (this.rand() < this.L.lazy) { this.nap = 0.3 + this.rand() * 0.5; return o; }
      this[this.role](s, c, this.role === 'man' ? s.girl : s.man);
    }
    if (this.goal) {
      const p = hasPower(c.perk, 'fly') ? this.goal : route(s.map, c, this.goal), dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), m = d < 5 ? 0 : Math.min(1, d / 16);
      o.x = m ? (dx / d) * m : 0; o.y = m ? (dy / d) * m : 0;
    }
    return o;
  }
  coffee(s, c, far) { const it = s.items.find((i) => i.t > 0.4); return it && dist(it, c) < far ? it : null; }

  girl(s, c, M) {
    const L = this.L;
    if (dist(c, M) < nagR(s) * 0.92 && M.inv <= 0 && canSkill(s, 'girl') && this.rand() < L.skill) this.out.act = true;
    const it = this.coffee(s, c, 130); if (it) { this.goal = it; return; }
    let best = null, bv = 1e9; // 가깝고 옹기종기 모여 있는 것부터
    for (const q of s.things) {
      if (q.age < FLY) continue;
      const v = dist(q, c) - s.things.reduce((n, p) => n + (p !== q && dist(p, q) < 70), 0) * 16 * L.look + this.rand() * 60 * (1 - L.look);
      if (v < bv) { bv = v; best = q; }
    }
    this.goal = best || { x: M.x, y: M.y };
  }
  man(s, c, G) {
    const L = this.L, risk = dist(c, G) < nagR(s) + 34 && G.cd < 0.5;
    const it = this.coffee(s, c, 150);
    if (it && !(risk && dist(it, G) < 60)) { this.goal = it; return; }
    if (this.goal && dist(this.goal, c) > 24 && !risk && this.rand() > 0.25) return;
    let best = null, bv = -1e9; // 여자친구에게서 멀리
    for (let i = 0; i < 9; i++) {
      const p = { x: 40 + this.rand() * 320, y: 190 + this.rand() * 330 };
      const v = Math.min(260, dist(p, G)) * (0.5 + L.look * 0.8) - dist(p, c) * 0.35 + this.rand() * 90 * (1 - L.look);
      if (v > bv) { bv = v; best = p; }
    }
    this.goal = best;
  }
}
