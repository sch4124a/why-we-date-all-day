// 혼자 놀 때 상대해 주는 컴퓨터. 문지르기(이불 끌기)와 카드 고르기를 같이 해요
import { SPOTS, SPOT_KEYS, QUILT, REST, covered, quiltLen, canPick } from './sim.js';

// see: 상대를 살피는 간격, mul: 손과 이불 속도, rub: 문지르는 힘, rest: 손이 쉬는 정도, wit: 심리전 실력
export const LEVELS = {
  easy: { see: 0.75, mul: 0.66, rub: 0.3, rest: 0.4, wit: 0.1 },
  normal: { see: 0.36, mul: 0.9, rub: 0.75, rest: 0.15, wit: 0.6 },
  hard: { see: 0.2, mul: 1, rub: 1, rest: 0, wit: 0.95 },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = LEVELS[level]; this.rand = rand; this.next = 0; this.t = rand() * 9;
    this.out = role === 'man' ? { y: null, pick: null, mul: this.L.mul } : { x: REST.x, y: REST.y, on: false, pick: null, mul: this.L.mul };
    this.qid = ''; this.wait = 0; this.honest = 0.5; this.trust = 0.5; this.seen = 0; this.spot = '';
  }
  step(s, dt) {
    const o = this.out; this.t += dt; o.pick = null;
    if (s.phase !== 'play') { this.next = 0.3; return o; }
    this.learn(s); this.cards(s, dt);
    this[this.role](s, (this.next -= dt) <= 0);
    if (this.next <= 0) this.next = this.L.see * (0.7 + this.rand() * 0.6);
    return o;
  }
  // 정답이 나올 때마다: 여자친구가 얼마나 솔직했는지, 뽀글이가 얼마나 믿었는지
  learn(s) {
    const q = s.q; if (q.st !== 'show' || this.seen === q.id) return; this.seen = q.id;
    this.honest += ((q.say === q.truth ? 1 : 0) - this.honest) * 0.4; this.trust += ((q.ans === q.say ? 1 : 0) - this.trust) * 0.4;
  }
  cards(s, dt) {
    const q = s.q, key = q.id + q.st; if (this.qid !== key) { this.qid = key; this.wait = 1.1 + this.rand() * 1.8; }
    if ((this.wait -= dt) > 0 || !canPick(s, this.role)) return;
    // 여자친구: 상대가 잘 믿으면 거짓말, 의심하면 진짜. 뽀글이: 솔직했으면 믿고, 자주 속였으면 반대로
    const yes = this.rand() < 0.5 + (this.role === 'girl' ? 0.5 - this.trust : this.honest - 0.5) * this.L.wit, i = this.role === 'girl' ? q.truth : q.say;
    this.out.pick = yes ? i : 1 - i;
  }
  man(s, look) {
    if (!look) return;
    const o = this.out, G = s.girl, M = s.man;
    if (!G.on) { if (this.rand() < 0.3) o.y = QUILT.from + (this.rand() - 0.5) * 60; return; }
    // 손이 가는 곳을 덮어요. 손이 이미 덮인 곳에 있으면 그대로
    let k = SPOT_KEYS.reduce((a, b) => (Math.abs(SPOTS[b].y - G.y) < Math.abs(SPOTS[a].y - G.y) ? b : a));
    if (this.rand() > 0.6 + this.L.wit * 0.4) k = SPOT_KEYS[(this.rand() * 3) | 0];
    const half = quiltLen(s) / 2 - 12, y = SPOTS[k].y; o.y = Math.abs(y - M.y) < half ? M.y : y + (M.y > y ? half : -half);
  }
  girl(s, look) {
    const o = this.out, L = this.L;
    if (look) {
      let best = '', bv = 0.2;
      for (const k of SPOT_KEYS) { const v = (covered(s, k) ? 0 : 1) + (k === this.spot ? 0.15 : 0) + (this.rand() - 0.5) * (1.3 - L.wit); if (v > bv) { bv = v; best = k; } }
      this.spot = this.rand() < L.rest ? '' : best;
    }
    const p = SPOTS[this.spot]; o.on = !!p; if (!p) return;
    const a = this.t * (5 + 12 * L.rub), r = 6 + 24 * L.rub; o.x = p.x + 8 + Math.cos(a) * r; o.y = p.y + Math.sin(a * 0.7) * r * 0.4;
  }
}
