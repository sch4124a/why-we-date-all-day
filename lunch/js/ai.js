// 혼자 놀 때 상대해 주는 컴퓨터. 사람처럼 몇 장만 외우고, 가끔 잊어버리고, 옆 카드와 헷갈려요.
import { act, can, faceUp, mine, ownerOf, pickTime, COLS, SIZE, T } from './sim.js';

// know: 카드 한 장을 외울 확률 / boom: 꽝 자리를 외울 확률 / slip: 옆 카드와 헷갈릴 확률 / late: 고르는 데 걸리는 시간
const LV = {
  easy: { know: 0.14, boom: 0.55, slip: 0.12, late: 2.1 },
  normal: { know: 0.3, boom: 0.75, slip: 0.07, late: 1.6 },
  hard: { know: 0.52, boom: 0.95, slip: 0.03, late: 1.2 },
};
const EDGE = 0.09; // 동점이면 여자친구가 이겨서, 컴퓨터 남자친구는 조금 더 잘 외워요
const R = Math.random, some = (p) => R() < p, one = (a) => a[Math.floor(R() * a.length)];

export class AI {
  constructor(role, level = 'normal') { this.role = role; this.p = LV[level] || LV.normal; this.mem = null; this.k = -1; this.t = 0; this.wait = 0; }
  learn(s) { // 외우는 시간이 길수록 많이 외워요
    const w = this.role, know = Math.min(0.92, (this.p.know + (w === 'man' ? EDGE : 0)) * Math.pow(s.look[w] / T.look, 1.6));
    this.mem = s.deck.map((id) => (id === 'boom' ? can(s, w, 'smell') || some(this.p.boom) : some(ownerOf(id) === w ? know : know * 0.6)));
  }
  step(s, dt) {
    if (!this.mem && s.phase !== 'intro' && !faceUp(s, this.role)) this.learn(s);
    if (s.phase !== 'pick' || s.turn !== this.role) return;
    if (s.k !== this.k) { // 내 차례가 됐어요: 그 사이 조금 잊어버려요 (생각할 시간이 길면 덜 잊어요)
      this.k = s.k; this.t = 0; this.wait = Math.min(this.p.late * (0.6 + R() * 0.9), pickTime(s, this.role) - 0.6);
      const fade = 0.05 * (T.pick / pickTime(s, this.role)) ** 2; this.mem = this.mem.map((v, i) => v && (s.deck[i] === 'boom' || !some(fade)));
    }
    this.t += dt; if (this.t >= this.wait) act(s, this.role, 'pick', [this.choose(s), s.k]);
  }
  choose(s) {
    if (s.hint >= 0) return s.hint;
    const shut = [...Array(SIZE).keys()].filter((i) => !s.open[i]), sure = mine(s, this.role).filter((i) => this.mem[i]), dim = shut.filter((i) => !this.mem[i]);
    if (!sure.length) return one(dim.length ? dim : shut);
    const i = one(sure); if (!some(this.p.slip * (T.pick / pickTime(s, this.role)))) return i;
    const near = dim.filter((j) => Math.abs((j % COLS) - (i % COLS)) + Math.abs(((j / COLS) | 0) - ((i / COLS) | 0)) === 1); return near.length ? one(near) : i;
  }
}
