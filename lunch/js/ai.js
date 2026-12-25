// 혼자 놀 때 상대해 주는 컴퓨터. 여자친구는 확률로 추리하고, 남자친구는 거짓말과 밀당을 섞어요.
import { act, canWhim, BLOCKS, SIZE, SWEAT } from './sim.js';

const LV = {
  // mind: 대답을 얼마나 잘 새겨듣나 / thr: 하트 1, 2, 3개일 때 들어갈 확신 / late: 반응 시간
  crew: {
    easy: { mind: 0.3, thr: [0.6, 0.42, 0.3], late: 1.4 },
    normal: { mind: 0.8, thr: [0.45, 0.32, 0.24], late: 0.8 },
    hard: { mind: 1, thr: [0.42, 0.28, 0.2], late: 0.4 },
  },
  // lie: 거짓말 버릇 / stop: 진짜 가게 앞에서 버틸 확률 / fake: 일부러 헷갈리게 할 확률 / whim: 변덕을 제때 부릴 확률
  man: {
    easy: { lie: 0.25, stop: 0.45, late: 1.1, fake: 0.1, whim: 0.2 },
    normal: { lie: 0.45, stop: 0.85, late: 0.6, fake: 0.3, whim: 0.6 },
    hard: { lie: 0.55, stop: 0.97, late: 0.35, fake: 0.45, whim: 0.95 },
  },
};
const R = Math.random, some = (p) => R() < p;

export class AI {
  constructor(role, level = 'normal') {
    this.role = role; this.p = LV[role][level] || LV[role].normal;
    this.b = Array(SIZE).fill(1 / SIZE); this.nlog = 0; this.nwhim = 0; this.key = ''; this.t = 0; this.wait = 0; this.pull = 0;
  }
  // 매 순간 불려요. 할 일은 직접 하고 끄는 방향(-1, 0, 1)을 정해요
  step(s, dt) {
    const key = s.phase + s.blk;
    if (key !== this.key) { this.key = key; this.t = 0; this.wait = 1 + R() * 1.1; this.pull = 0; this.plan = null; }
    this.t += dt;
    this.role === 'crew' ? this.girl(s, dt) : this.boy(s, dt);
    act(s, this.role, 'pull', s.phase === 'shop' ? this.pull : 0);
  }

  // ───── 여자친구 ─────
  learn(s) {
    if (s.whims > this.nwhim) { this.nwhim = s.whims; this.b = Array(SIZE).fill(1); this.nlog = s.log.length; } // 변덕: 처음부터 다시
    for (; this.nlog < s.log.length; this.nlog++) {
      const l = s.log[this.nlog], lie = 0.45, like = (c) => { const honest = (c === l.c) === !!l.yes; return l.sweat ? (honest ? 0.001 : 1) : honest ? 1 - lie : lie * (1 - SWEAT); };
      this.b = this.b.map((v, c) => v * Math.pow(like(c), l.sweat ? Math.min(1, this.p.mind + 0.3) : this.p.mind));
    }
    this.b = this.b.map((v, c) => (s.tried[c] ? 0 : v)); const t = this.b.reduce((a, v) => a + v, 0) || 1; this.b = this.b.map((v) => v / t);
  }
  girl(s, dt) {
    const { p } = this; this.learn(s);
    const sure = s.pair.map((c) => this.b[c]), top = sure[1] > sure[0] ? 1 : 0;
    if (s.phase === 'ask' && this.t > this.wait) act(s, 'crew', 'ask', some(0.75) ? top : 1 - top); // 더 궁금한 쪽을 물어봐요
    if (s.phase !== 'shop') return;
    if (!this.plan) this.plan = { at: p.late * (0.6 + R() * 0.8), go: null, react: 0, whims: s.whims };
    const P = this.plan, left = BLOCKS - 1 - s.blk;
    if (P.whims !== s.whims) Object.assign(P, { whims: s.whims, go: null, at: this.t + p.late });
    if (P.go === null && this.t > P.at) P.go = sure[top] > (left ? p.thr[Math.min(2, s.hearts - 1 + (s.safe ? 1 : 0))] * (left === 1 ? 0.85 : 1) : 0) ? (top ? 1 : -1) : 0;
    if (P.go) { this.pull = P.go; return; }
    // 지나가기: 끌려가면 반대로 버텨요
    P.react = Math.abs(s.x) > 0.1 && s.pull.man ? P.react + dt : 0;
    this.pull = P.react > p.late * 0.55 || Math.abs(s.x) > 0.35 ? -Math.sign(s.x) : 0;
  }

  // ───── 남자친구 ─────
  boy(s, dt) {
    const { p } = this, said = s.log.some((l) => !l.old && ((l.lie && l.sweat) || !l.lie) && l.c === s.truth); // 진짜 메뉴를 들킨 것 같아요
    if (s.phase === 'ans' && this.t > this.wait + 0.4) return act(s, 'man', 'ans', (s.q === s.truth) !== some(p.lie + (s.q === s.truth ? 0.15 : -0.05)));
    if (s.phase === 'ask' && !this.plan && this.t > 0.7) { this.plan = 1; if (canWhim(s) && (said || s.blk === BLOCKS - 1) && some(p.whim * 0.6)) act(s, 'man', 'whim'); return; }
    if (s.phase !== 'shop') return;
    const ti = s.pair.indexOf(s.truth), td = ti < 0 ? 0 : ti ? 1 : -1, g = s.pull.crew; // td: 진짜 가게가 있는 쪽
    if (!this.plan || this.plan === 1) {
      const a = this.plan === 1, wrong = td ? -td : some(0.5) ? 1 : -1;
      this.plan = { d: wrong, at: (a ? 0 : 0.3) + R() * 1.4, len: 0.8 + R() * 2.2, drag: some(td ? 0.6 : 0.8), stop: some(p.stop), help: some(p.fake), fake: some(p.fake), whim: some(p.whim), hold: 0 };
    }
    const P = this.plan; this.pull = 0;
    P.hold = g && s.x * g > 0.02 ? P.hold + dt : Math.max(0, P.hold - dt * 0.5);
    if (P.hold > p.late * 0.7) {
      if (g === td) { if (P.stop || s.x * g > 0.75) this.pull = -g; if (P.whim && s.x * g > 0.7 && canWhim(s)) act(s, 'man', 'whim'); } // 진짜로 간다! 말리고, 안 되면 변덕
      else this.pull = P.fake && P.hold < p.late * 0.7 + 1 ? -g : P.help ? g : 0; // 꽝으로 가면 말리는 척하거나 거들어요
      return;
    }
    if (P.drag && this.t > P.at && this.t < P.at + P.len && g !== P.d) this.pull = P.d;
  }
}
