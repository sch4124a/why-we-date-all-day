// 혼자 놀 때 상대해 주는 컴퓨터
import { W, H, FLOOR, MAPS, RACKS, PER, PEGS, FLY, SHAKE, RUSH, pegX, pegY, cap, nagR, canSkill, ammoMax } from './sim.js';

// mul: 걸음, work: 간식 속도, think: 생각하는 간격, skill: 버튼을 제때 쓰는 정도, look: 좋은 자리를 고르는 정도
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
    this.next = 0; this.goal = null; this.want = 2; this.nap = 0; this.stay = 0;
  }
  step(s, dt) {
    const o = this.out, c = s[this.role];
    if (s.phase !== 'play' || c.stun > 0) { o.x = o.y = 0; this.next = 0.15; return o; }
    if ((this.nap -= dt) > 0) { o.x = o.y = 0; return o; }
    if ((this.next -= dt) <= 0) {
      this.next = this.L.think * (0.7 + this.rand() * 0.6);
      if (this.rand() < this.L.lazy) { this.nap = 0.3 + this.rand() * 0.5; return o; }
      this[this.role + (s.map === 'room' ? 'Room' : 'Living')](s, c, this.role === 'man' ? s.girl : s.man);
    }
    if (this.goal) {
      const p = c.perk === 'fly' ? this.goal : route(s.map, c, this.goal), dx = p.x - c.x, dy = p.y - c.y, d = Math.hypot(dx, dy), m = d < 5 ? 0 : Math.min(1, d / 16);
      o.x = m ? (dx / d) * m : 0; o.y = m ? (dy / d) * m : 0;
    }
    return o;
  }
  item(s, c, far) { const it = s.items.filter((i) => i.z === this.role && i.t > 0.4).sort((a, b) => dist(a, c) - dist(b, c))[0]; return it && dist(it, c) < far ? it : null; }

  girlRoom(s, c, M) {
    const L = this.L, near = dist(c, M) < nagR(s) * 0.92 || c.mega > 0;
    if (near && M.buds <= 0 && M.inv <= 0 && canSkill(s, 'girl') && (M.ammo >= 1.6 || s.time < RUSH) && this.rand() < L.skill) this.out.act = true;
    const B = MAPS.room.bin, C = cap(s, 'girl'), db = dist(c, B), it = this.item(s, c, 130);
    if (c.n >= C || (c.n >= C * 0.6 && db < 90)) { this.goal = B; return; }
    if (it) { this.goal = it; return; }
    let best = null, bv = 1e9;
    for (const q of s.trash) {
      if (q.age < FLY) continue;
      const pals = s.trash.reduce((n, p) => n + (p !== q && dist(p, q) < 70), 0);
      const v = dist(q, c) - pals * 16 * L.look + this.rand() * 60 * (1 - L.look) + (c.n >= C - 1 ? dist(q, B) * 0.5 : 0);
      if (v < bv) { bv = v; best = q; }
    }
    this.goal = best || (c.n ? B : { x: M.x, y: M.y });
  }
  manRoom(s, c, G) {
    const L = this.L, d = dist(c, G), R = nagR(s), n = Math.floor(c.ammo);
    const risk = d < R + 34 && G.cd < 0.5 && c.buds <= 0;
    if (n >= 1 && (n >= this.want || (risk && this.rand() < L.skill) || s.time < 1.2)) { this.out.act = true; this.want = this.rand() < 0.5 ? Math.min(3, ammoMax(c)) : 2 + ((this.rand() * 2) | 0); }
    const it = this.item(s, c, 150);
    if (it && !(risk && dist(it, G) < 60)) { this.goal = it; return; }
    if (this.goal && dist(this.goal, c) > 24 && !risk && this.rand() > 0.25) return;
    let best = null, bv = -1e9; // 여자친구와 쓰레기통에서 멀고 빈 자리로
    for (let i = 0; i < 9; i++) {
      const p = { x: 40 + this.rand() * 320, y: 190 + this.rand() * 330 };
      const v = Math.min(260, dist(p, G)) * (0.5 + L.look * 0.8) + dist(p, MAPS.room.bin) * 0.25 * L.look - dist(p, c) * 0.35 + this.rand() * 90 * (1 - L.look);
      if (v > bv) { bv = v; best = p; }
    }
    this.goal = best;
  }
  rack(s, c, foe, ok) { // 일할 자리가 많고 가까운 빨래대
    let best = null, bv = -1e9;
    RACKS.forEach((r, i) => {
      const L = []; for (let j = i * PER; j < i * PER + PER; j++) if (ok(s.pegs[j])) L.push(j);
      if (!L.length) return;
      const j = L.sort((a, b) => Math.abs(pegX(a) - c.x) - Math.abs(pegX(b) - c.x))[0], up = c.y < r.y, p = { x: pegX(j), y: r.y + (up ? -16 : 16) };
      const v = L.length * 26 * this.L.look - dist(p, c) + (this.role === 'man' ? Math.min(150, dist(p, foe)) * 0.5 * this.L.look : 0) + this.rand() * 80 * (1 - this.L.look);
      if (v > bv) { bv = v; best = p; }
    });
    return best;
  }
  manLiving(s, c, G) {
    const L = this.L, W_ = MAPS.living.washer;
    if (dist(c, G) < SHAKE.r * 0.9 && G.inv <= 0 && canSkill(s, 'man') && this.rand() < L.skill) this.out.act = true;
    const it = this.item(s, c, 130), C = cap(s, 'man');
    if (it) { this.goal = it; return; }
    this.fill = c.n === 0 || (this.fill && c.n < C);
    if (this.fill) { this.goal = { x: W_.x + 8, y: W_.y + 22 }; return; }
    this.goal = this.rack(s, c, G, (p) => !p) || { x: 200, y: 376 };
  }
  girlLiving(s, c, M) {
    const L = this.L, D = MAPS.living.drawer, C = cap(s, 'girl');
    if ((dist(c, M) < nagR(s) * 0.92 || c.mega > 0) && M.buds <= 0 && M.inv <= 0 && canSkill(s, 'girl') && this.rand() < L.skill * (M.n > 0 ? 1 : 0.2)) this.out.act = true;
    const it = this.item(s, c, 130);
    if (c.n >= C) { this.goal = { x: D.x - 8, y: D.y + 22 }; return; }
    if (it) { this.goal = it; return; }
    const r = this.rack(s, c, M, (p) => p && p.wet < 0.6);
    this.goal = r || (c.n ? { x: D.x - 8, y: D.y + 22 } : { x: 200, y: 376 });
  }
}
