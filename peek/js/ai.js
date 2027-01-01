// 혼자 놀 때 상대해 주는 컴퓨터. 사람처럼 조금 늦게 알아채고, 게이지도 가끔 빗나가요
import { canPick, away, needle, green, AIM, READY } from './sim.js';

export const LEVELS = {
  // see: 점을 보고 콕 누르기까지 걸리는 시간, slip: 점을 못 맞히고 다시 누를 때가 많은 정도, err: 게이지를 멈출 때 어긋나는 시간, calm: 바늘이 움직이기 시작하고 나서 멈추려고 마음먹기까지
  look: { easy: { see: 1.5, slip: 0.3, err: 0.14, calm: 0.6 }, normal: { see: 1, slip: 0.2, err: 0.06, calm: 0.45 }, hard: { see: 0.75, slip: 0.1, err: 0.036, calm: 0.35 } },
  // see: 상대가 돌아본 것을 알아채는 데 걸리는 시간, walk: 한 번에 걷는 시간, rest: 쉬는 시간, dash: 의자가 가까우면 돌아봐도 그냥 달리는 정도, mul: 걸음
  sneak: { easy: { see: 0.65, walk: 1, rest: 0.5, dash: 0.2, mul: 0.94 }, normal: { see: 0.34, walk: 2, rest: 0.25, dash: 0.4, mul: 1.05 }, hard: { see: 0.24, walk: 3, rest: 0.15, dash: 0.5, mul: 1.5 } },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = typeof level === 'string' ? LEVELS[role][level] || LEVELS[role].normal : level; this.rand = rand;
    this.out = { pick: false, act: false, go: false, mul: this.L.mul }; this.ev = 0; this.shy = 0; this.look0 = -1; this.stop = 0; this.n = 0; this.lag = -1; this.run = false; this.wait = 0.3 + rand() * 0.3; this.t = 0; this.fresh = true;
  }
  near(v, k = 0.3) { return v * (1 - k + this.rand() * k * 2); }
  off(v) { return Math.sqrt(-2 * Math.log(1 - this.rand())) * Math.cos(6.2832 * this.rand()) * v; } // 사람 손처럼 가끔은 크게 어긋나요
  step(s, dt) { this.out.pick = this.out.act = false; if (s.phase !== 'play') { this.out.go = false; return this.out; } this[this.role](s, dt); return this.out; }

  look(s, dt) {
    const L = this.L, o = this.out, c = s.look;
    if (c.st === 'aim') {
      if (this.n !== c.n) { this.n = c.n; const from = READY + this.near(L.calm), mid = green(s)[0]; let t = from, was = needle(s, t) - mid; while (t < AIM) { t += 0.005; const now = needle(s, t) - mid; if (was * now <= 0) break; was = now; } this.stop = L.rash ? 0 : t + this.off(L.err); } // 바늘이 초록 칸에 오는 때를 노려요. rash(마구 누르기)는 균형을 볼 때만 써요
      if (c.t >= this.stop) o.act = true; return;
    }
    if (!canPick(s)) { this.look0 = -1; return; }
    if (this.look0 < 0) this.look0 = this.near(L.see);
    if ((this.look0 -= dt) > 0) return;
    if (this.rand() < L.slip) { this.look0 = 0.35; return; } o.pick = true;
  }

  sneak(s, dt) {
    const L = this.L, o = this.out;
    for (const e of s.ev) if (e.n > this.ev) { this.ev = e.n; if (e.k === 'itch' && this.rand() < 0.3) this.shy = L.see + 0.35; } // 움찔에 속기도 해요
    this.shy = Math.max(0, this.shy - dt);
    if (!away(s)) {
      if (this.lag < 0) { this.lag = this.near(L.see, 0.2); this.run = (s.len - s.sneak.d) / 3 < 1.6 && this.rand() < L.dash; }
      if (this.run) { o.go = true; return; }
      if ((this.lag -= dt) <= 0) { this.lag = 0; o.go = false; this.fresh = true; this.wait = this.near(L.see); } return;
    }
    this.lag = -1; if (this.shy > 0 && this.shy < 0.35) { o.go = false; this.fresh = true; return; }
    if ((this.wait -= dt) > 0) return;
    if (this.fresh) { this.fresh = false; o.go = true; this.t = this.near(L.walk); return; }
    if ((this.t -= dt) > 0) return;
    o.go = !o.go; this.t = o.go ? this.near(L.walk) : this.near(L.rest);
  }
}
