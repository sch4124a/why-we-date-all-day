// 혼자 놀 때 상대해 주는 컴퓨터. 뽀글이는 손을 따라 이불을 끌고, 여자친구는 비어 있는 곳을 찾아 간지럽혀요
import { SPOTS, SPOT_KEYS, QUILT, REST, covered } from './sim.js';

// see: 상대를 살피는 간격, mul: 손과 이불 속도, rub: 문지르는 힘, rest: 손이 쉬는 정도, slip: 엉뚱한 곳을 막거나 문지르는 정도
export const LEVELS = {
  man: {
    easy: { see: 0.68, mul: 0.7, slip: 0.42 },
    normal: { see: 0.55, mul: 0.8, slip: 0.29 },
    hard: { see: 0.42, mul: 0.9, slip: 0.17 },
  },
  girl: {
    easy: { see: 0.78, mul: 0.65, rub: 0.46, rest: 0.29, slip: 0.34 },
    normal: { see: 0.68, mul: 0.7, rub: 0.52, rest: 0.24, slip: 0.28 },
    hard: { see: 0.6, mul: 0.76, rub: 0.58, rest: 0.19, slip: 0.23 },
  },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = LEVELS[role][level] || LEVELS[role].normal; this.rand = rand; this.next = 0; this.t = rand() * 9; this.spot = ''; this.mood = 0.7 + rand() * 0.6; // mood: 판마다 조금 굼뜨거나 재빨라요
    this.out = role === 'man' ? { y: null, mul: this.L.mul } : { x: REST.x, y: REST.y, on: false, mul: this.L.mul };
  }
  step(s, dt) {
    this.t += dt; if (s.phase !== 'play') { this.next = 0.3; return this.out; }
    this[this.role](s, (this.next -= dt) <= 0);
    if (this.next <= 0) this.next = this.L.see * this.mood * (0.7 + this.rand() * 0.6);
    return this.out;
  }
  man(s, look) {
    if (!look) return;
    const o = this.out, G = s.girl, M = s.man;
    if (!G.on) { if (this.rand() < 0.3) o.y = QUILT.from + (this.rand() - 0.5) * 60; return; }
    // 손이 가는 곳을 덮어요. 손이 이미 덮인 곳에 있으면 그대로
    let k = SPOT_KEYS.reduce((a, b) => (Math.abs(SPOTS[b].y - G.y) < Math.abs(SPOTS[a].y - G.y) ? b : a));
    if (this.rand() < this.L.slip) k = SPOT_KEYS[(this.rand() * SPOT_KEYS.length) | 0];
    const half = QUILT.len / 2 - 12, y = SPOTS[k].y; o.y = Math.abs(y - M.y) < half ? M.y : y + (M.y > y ? half : -half);
  }
  girl(s, look) {
    const o = this.out, L = this.L;
    if (look) {
      let best = '', bv = 0.2;
      for (const k of SPOT_KEYS) { const v = (covered(s, k) ? 0 : 0.6 + 0.4 * SPOTS[k].k) + (k === this.spot ? 0.15 : 0) + (this.rand() - 0.5) * (0.3 + L.slip * 3); if (v > bv) { bv = v; best = k; } }
      this.spot = this.rand() < L.rest ? '' : best;
    }
    const p = SPOTS[this.spot]; o.on = !!p; if (!p) return;
    const a = this.t * (5 + 12 * L.rub), r = 6 + 24 * L.rub; o.x = p.x + (p.d ? 0 : 8) + Math.cos(a) * r; o.y = p.y + Math.sin(a * 0.7) * r * 0.4;
  }
}
