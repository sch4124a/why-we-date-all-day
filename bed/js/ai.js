// 혼자 놀 때 상대해 주는 컴퓨터. 조금 쉬었다가 힘을 모으고, 꽉 찰 즈음 떼요
import { chargeT, keepT, force, other } from './sim.js';

// rest: 밀고 나서 쉬는 시간, miss: 떼는 때를 놓치는 정도(초), jab: 덜 모으고 미는 때, see: 상대를 보는 빠르기, wit: 상대가 밀기 직전에 먼저 떼는 정도
export const LEVELS = {
  easy: { rest: [0.6, 1.5], miss: 0.36, jab: 0.35, see: 0.5, wit: 0.1 },
  normal: { rest: [0.3, 0.95], miss: 0.24, jab: 0.25, see: 0.35, wit: 0.3 },
  hard: { rest: [0.1, 0.5], miss: 0.13, jab: 0.15, see: 0.22, wit: 0.6 },
};
export class AI {
  constructor(role, level = 'normal', rand = Math.random) { this.role = role; this.L = typeof level === 'string' ? LEVELS[level] || LEVELS.normal : level; this.rand = rand; this.wait = 0.2 + rand() * 0.6; this.goal = 0; this.look = 0; this.out = { on: false }; }
  step(s, dt) {
    const c = s[this.role], foe = s[other(this.role)], L = this.L, o = this.out, R = this.rand;
    if (s.phase !== 'play') { o.on = false; return o; }
    if (!o.on) {
      if ((this.wait -= dt) > 0) return o;
      o.on = true; const T = chargeT(c), slip = (R() + R() + R() - 1.5) * 1.1 * L.miss; // 사람처럼 가운데로 몰리는 실수
      this.goal = R() < L.jab ? T * (0.6 + R() * 0.3) : Math.max(0.3, T + keepT(c) * 0.45 + slip * 2); return o;
    }
    let off = c.q >= this.goal;
    if ((this.look -= dt) <= 0) { this.look = L.see * (0.7 + R() * 0.6); if (foe.on && force(foe) > 0.72 && force(c) > 0.6 && R() < L.wit) off = true; }
    if (off) { o.on = false; this.wait = 0.4 + L.rest[0] + R() * (L.rest[1] - L.rest[0]); }
    return o;
  }
}
