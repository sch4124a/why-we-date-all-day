// 혼자 놀 때 상대해 주는 컴퓨터. 사람처럼 조금 늦게 알아채고, 가끔은 욕심을 부려요
import { canTurn, loud, restOf, QUIET, BACK } from './sim.js';

export const LEVELS = {
  // wait: 버튼이 차고 나서 평균 몇 초를 더 기다리는지, rush: 차자마자 돌아볼 때가 많은 정도, ear: 발소리를 듣고 돌아보는 정도, mul: 도는 시간(1이면 사람과 같아요)
  look: { easy: { wait: 1.3, rush: 0.06, ear: 0.3, mul: 1.35 }, normal: { wait: 1.7, rush: 0.2, ear: 1.1, mul: 1.1 }, hard: { wait: 1.4, rush: 0.26, ear: 1.9, mul: 1 } },
  // see: 돌아보는 것을 알아채는 데 걸리는 시간, care: 돌아올 때가 되면 미리 멈추는 정도, greed: 위험할 때도 걷는 정도, mul: 걸음
  sneak: { easy: { see: 0.52, care: 0.05, greed: 1.1, mul: 0.94 }, normal: { see: 0.45, care: 0.2, greed: 1, mul: 0.98 }, hard: { see: 0.38, care: 0.3, greed: 1, mul: 1 } },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = typeof level === 'string' ? LEVELS[role][level] || LEVELS[role].normal : level; this.rand = rand;
    this.out = { act: false, go: false, mul: this.L.mul }; this.plan = -1; this.seen = 0; this.hold = 0; this.rest = 0.4; this.free = 0; this.shy = 0; this.ev = 0; this.need = 1; this.past = [];
  }
  step(s, dt) { this.out.act = false; if (s.phase !== 'play') { this.out.go = false; return this.out; } this[this.role](s, dt); return this.out; }

  look(s, dt) {
    this.past.push(loud(s)); const v = this.past.length > 18 ? this.past.shift() : 0; // 발소리는 0.3초쯤 늦게 알아들어요
    if (!canTurn(s)) { this.plan = -1; return; }
    if (this.plan < 0) this.plan = this.rand() < this.L.rush ? this.rand() * 0.25 : 0.2 + -Math.log(1 - this.rand() * 0.95) * this.L.wait;
    this.plan -= dt * (1 + (v > QUIET ? this.L.ear * v * 1.6 : 0)); // 발소리가 들리면 빨리 돌아봐요
    if (this.plan <= 0) { this.out.act = true; this.plan = -1; }
  }

  sneak(s, dt) {
    const L = this.L, o = this.out, away = s.look.st === 'watch' || s.look.st === 'back';
    for (const e of s.ev) if (e.n > this.ev) { this.ev = e.n; if (e.k === 'itch' && this.rand() < 0.5) this.shy = L.see + 0.35; } // 움찔에 속기도 해요
    this.shy = Math.max(0, this.shy - dt); this.seen = away ? 0 : this.seen + dt; this.free = away ? this.free + dt : 0;
    if (!away) { if (this.lag == null) this.lag = L.see * (0.8 + this.rand() * 0.45); if (this.seen > this.lag) { o.go = false; this.hold = 0; this.rest = 0.12 + this.rand() * 0.3; } return; }
    this.lag = null;
    if (this.shy > 0 && this.shy < 0.35) { o.go = false; return; }
    if (o.go) { if ((this.hold -= dt) <= 0) { o.go = false; this.rest = (0.18 + this.rand() * 0.42) / this.need; } return; }
    if ((this.rest -= dt) > 0) return;
    // 돌아보고 난 직후는 안전하니 길게 걷고, 그 뒤로는 살금살금 짧게 끊어서. 시간이 모자랄수록 욕심을 부려요
    this.need = clamp(((s.len - s.sneak.d) / Math.max(1, s.time - 4)) / 0.85, 0.7, 2.3);
    const safe = restOf(s) + BACK - this.free - L.care * (0.5 + this.rand()); this.hold = safe > 0.35 ? safe : (0.42 + this.rand() * 0.5) * this.need * L.greed * (this.free > 4 ? 1.5 : 1); o.go = true;
  }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
