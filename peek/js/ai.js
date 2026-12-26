// 혼자 놀 때 상대해 주는 컴퓨터. 사람처럼 조금 늦게 알아채고, 가끔은 욕심을 부려요
import { canTurn, away, loud, heard, chill, NECK } from './sim.js';

export const LEVELS = {
  // wait: 조용할 때 평균 몇 초마다 돌아보는지, ear: 발소리를 듣고 돌아보는 정도, trick: 돌아오자마자 또 휙! 속이는 정도, stare: 오래 노려볼 때가 많은 정도, mul: 도는 시간(1이면 사람과 같아요)
  look: { easy: { wait: 3.8, ear: 0.5, trick: 0.05, stare: 0.1, mul: 1.3 }, normal: { wait: 2.9, ear: 2, trick: 0.2, stare: 0.25, mul: 1.11 }, hard: { wait: 2.6, ear: 5, trick: 0.35, stare: 0.25, mul: 1.03 } },
  // see: 돌아보는 것을 알아채는 데 걸리는 시간, walk: 한 번에 걷는 시간, rest: 쉬는 시간, dash: 돌아보고 난 뒤 오래 달리는 정도, mul: 걸음
  sneak: { easy: { see: 0.41, walk: 0.75, rest: 0.4, dash: 0.3, mul: 0.95 }, normal: { see: 0.35, walk: 0.7, rest: 0.27, dash: 0.3, mul: 1 }, hard: { see: 0.32, walk: 0.75, rest: 0.24, dash: 0.35, mul: 1 } },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = typeof level === 'string' ? LEVELS[role][level] || LEVELS[role].normal : level; this.rand = rand;
    this.out = { act: false, hold: false, go: false, mul: this.L.mul }; this.ev = 0; this.shy = 0; this.past = []; this.stare = 0; this.trick = -1; this.lag = -1; this.wait = 0.3 + rand() * 0.3; this.t = 0; this.fresh = true;
  }
  near(v, k = 0.3) { return v * (1 - k + this.rand() * k * 2); }
  step(s, dt) { this.out.act = false; if (s.phase !== 'play') { this.out.go = this.out.hold = false; return this.out; } this[this.role](s, dt); return this.out; }

  look(s, dt) {
    const L = this.L, o = this.out, st = s.look.st;
    this.past.push(heard(s) ? loud(s) : 0); const v = this.past.length > 20 ? this.past.shift() : 0; // 발소리는 0.3초쯤 늦게 알아들어요
    if (st === 'look') { if ((this.stare -= dt) <= 0) o.hold = false; this.back = true; return; }
    if (st !== 'watch') return;
    if (this.back) { this.back = false; this.trick = this.rand() < L.trick ? 0.1 + this.rand() * 0.35 : -1; }
    if (!canTurn(s)) return;
    if (this.trick > 0) { if ((this.trick -= dt) > 0) return; } else if (this.rand() > (1 / L.wait + L.ear * v) * dt * (s.look.e > NECK - 0.5 ? 1.5 : 1) * (chill(s) > 0 ? 1.4 : 1)) return; // 목이 다 풀렸거나 등골이 오싹하면 더 자주
    o.act = o.hold = true; this.trick = -1; this.stare = this.rand() < L.stare ? 0.5 + this.rand() * 1.2 : 0;
  }

  sneak(s, dt) {
    const L = this.L, o = this.out;
    for (const e of s.ev) if (e.n > this.ev) { this.ev = e.n; if (e.k === 'itch' && this.rand() < 0.5) this.shy = L.see + 0.35; } // 움찔에 속기도 해요
    this.shy = Math.max(0, this.shy - dt);
    if (!away(s)) { if (this.lag < 0) this.lag = this.near(L.see, 0.2); if ((this.lag -= dt) <= 0) { this.lag = 0; o.go = false; this.fresh = true; this.wait = this.near(L.see) + (this.rand() < 0.4 ? this.rand() * 0.5 : 0); } return; }
    this.lag = -1; if (this.shy > 0 && this.shy < 0.35) { o.go = false; return; }
    if ((this.wait -= dt) > 0) return;
    if (this.fresh) { this.fresh = false; o.go = true; this.t = this.rand() < L.dash ? this.near(1.3) : this.near(L.walk); return; }
    if ((this.t -= dt) > 0) return;
    o.go = !o.go; const hurry = clamp((s.len - s.sneak.d) / Math.max(1, s.time) / 1.05, 0.8, 1.7); // 시간이 모자랄수록 욕심을 부려요
    this.t = o.go ? this.near(L.walk) * hurry : this.near(L.rest) / hurry;
  }
}
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
