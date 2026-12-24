// 혼자 놀 때 상대해 주는 컴퓨터
import { W, BAND, YARD, FOODS, bodyY, bodyR, speedOf, canHold, canPuff, nextFood, stepFarts } from './sim.js';

export const LEVELS = {
  // react: 방구를 알아채는 시간, wobble: 헷갈림, hold: 흡!을 제때 쓰는 정도 / aim: 조준, gap: 뜸 들이기
  easy: { mul: 0.82, react: 0.52, think: 0.33, wobble: 2.4, far: 0.6, hold: 0.25, aim: 0.15, off: 74, gap: 0.8, wait: [0.4, 0.75] },
  normal: { mul: 0.9, react: 0.42, think: 0.25, wobble: 1.6, far: 0.75, hold: 0.45, aim: 0.5, off: 42, gap: 0.3, wait: [0.4, 0.9] },
  hard: { mul: 0.97, react: 0.36, think: 0.19, wobble: 1.3, far: 0.8, hold: 0.7, aim: 0.85, off: 26, gap: 0.05, wait: [0.36, 0.95] },
};
const DIRS = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)])];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = LEVELS[level]; this.rand = rand;
    this.out = { x: 0, y: 0, act: false, mul: this.L.mul };
    this.next = 0; this.wait = 0.6; this.rest = 0.5; this.off = 0;
  }
  step(s, dt) {
    if (s.phase !== 'play') { this.out.x = this.out.y = 0; this.rest = 0.5; return this.out; }
    this.role === 'puff' ? this.puff(s, dt) : this.dodge(s, dt);
    return this.out;
  }
  puff(s, dt) {
    const c = s.puff, d = s.dodge, L = this.L, o = this.out, K = FOODS[nextFood(c)];
    const it = s.items.find((i) => i.z === 'puff' && Math.abs(i.x - c.x) < 170);
    const fly = (bodyY(d) - BAND.y) / K.v;
    const goal = clamp(d.x + d.vx * fly * L.aim + this.off, BAND.x0, BAND.x1);
    const to = it && c.gas < 0.8 ? it.x : goal, dx = to - c.x;
    o.x = Math.abs(dx) < 6 ? 0 : clamp(dx / 28, -1, 1);
    this.rest -= dt;
    if (canPuff(c) && c.gas >= this.wait && this.rest <= 0 && (Math.abs(goal - c.x) < 24 || c.gas >= 1)) {
      o.act = true;
      this.off = (this.rand() * 2 - 1) * L.off; this.rest = L.gap * (0.5 + this.rand());
      this.wait = L.wait[0] + this.rand() * (L.wait[1] - L.wait[0]);
    }
  }
  dodge(s, dt) {
    const c = s.dodge, L = this.L, o = this.out;
    if ((this.next -= dt) > 0) return;
    this.next = L.think * (0.7 + this.rand() * 0.6);
    // 지금 방구들이 앞으로 1초 동안 어디로 갈지 떠올려 봐요
    const g = { dodge: c, farts: s.farts.filter((f) => !f.out && f.age > L.react).map((f) => ({ ...f })) };
    const path = [];
    for (let i = 0; i < Math.round(11 * L.far); i++) { stepFarts(g, 0.1); path.push(g.farts.filter((f) => !f.out).map((f) => [f.x, f.y, f.r])); }
    const sp = speedOf(c, 'dodge') * L.mul, R = bodyR(c) + 5, safe = c.inv > 0.3 || c.pin > 0.3;
    const it = s.items.filter((i) => i.z === 'dodge' && i.t > 0).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
    let best = 1e9, stay = 0;
    for (const [dx, dy] of DIRS) {
      let cost = (this.rand() - 0.5) * 30 * L.wobble, x = c.x, y = c.y;
      if (!safe) path.forEach((P, i) => {
        x = clamp(c.x + dx * sp * 0.1 * (i + 1), YARD.x0, YARD.x1); y = clamp(c.y + dy * sp * 0.1 * (i + 1), YARD.y0, YARD.y1);
        for (const [a, b, r] of P) { const gap = Math.hypot(a - x, b - (y - 28)) - r * 0.8 - R; if (gap < 0) cost += 260 / (1 + i * 0.45); else if (gap < 26) cost += (26 - gap) * 0.7; }
      });
      if (!dx && !dy) stay = cost;
      const ex = c.x + dx * 50, ey = c.y + dy * 50;
      cost += Math.abs(ex - W / 2) * 0.07 + Math.abs(ey - 440) * 0.06;
      if (it) cost += Math.min(220, Math.hypot(it.x - ex, it.y - ey)) * 0.32;
      if (cost < best) { best = cost; o.x = dx; o.y = dy; }
    }
    if (!safe && canHold(c)) {
      const soon = path.slice(0, 3).some((P, i) => P.some(([a, b, r]) => Math.hypot(a - c.x - o.x * sp * 0.1 * (i + 1), b - bodyY(c) - o.y * sp * 0.1 * (i + 1)) < r * 0.8 + R - 4));
      if (soon && stay > 150 && this.rand() < L.hold) o.act = true;
    }
  }
}
