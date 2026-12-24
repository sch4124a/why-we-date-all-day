// 혼자 놀 때 상대해 주는 컴퓨터. 여자친구는 확률로 추리하고, 남자친구는 거짓말과 밀당을 섞어요.
import { act, canPass, canUse, canWhim, isYes, match, tally, TASTE, BLOCKS } from './sim.js';

const LV = {
  // mind: 대답을 얼마나 잘 새겨듣나 / thr: 하트 1, 2, 3개일 때 들어갈 확신 / late: 반응 시간 / feel: 밀당 눈치
  crew: {
    easy: { mind: 0.45, thr: [0.6, 0.4, 0.26], late: 1.25, feel: 0, grab: 0.3 },
    normal: { mind: 0.7, thr: [0.55, 0.34, 0.21], late: 0.85, feel: 0.6, grab: 0.5 },
    hard: { mind: 0.95, thr: [0.5, 0.31, 0.19], late: 0.42, feel: 1, grab: 0.75 },
  },
  // lie: 거짓말 버릇 / sl, st: 거짓말, 참말에 식은땀이 날 확률 / stop: 진짜 가게 앞에서 버틸 확률 / fake: 일부러 헷갈리게 할 확률
  man: {
    easy: { lie: 0.36, sl: 0.62, st: 0.06, stop: 0.5, late: 1.1, fake: 0.1, whim: 0.25, grab: 0.3 },
    normal: { lie: 0.5, sl: 0.38, st: 0.12, stop: 0.88, late: 0.6, fake: 0.32, whim: 0.55, grab: 0.5 },
    hard: { lie: 0.56, sl: 0.27, st: 0.16, stop: 0.95, late: 0.4, fake: 0.45, whim: 0.85, grab: 0.75 },
  },
};
const R = Math.random, some = (p) => R() < p;

export class AI {
  constructor(role, level = 'normal') {
    this.role = role; this.p = LV[role][level] || LV[role].normal;
    this.b = Array(8).fill(1 / 8); this.nlog = 0; this.nwhim = 0; this.tried = ''; this.key = ''; this.t = 0; this.wait = 0; this.pull = 0;
  }
  // 매 순간 불려요. 할 일은 직접 하고 끄는 방향(-1, 0, 1)을 돌려줘요
  step(s, dt) {
    const key = s.phase + s.blk;
    if (key !== this.key) { this.key = key; this.t = 0; this.wait = 0.5 + R() * 1.1; this.enter(s); }
    this.t += dt;
    if (s.gift && !s.gift.by) { this.gt = (this.gt ?? (some(this.p.grab) ? this.p.late + 0.3 + R() * 0.9 : 99)) - dt; if (this.gt <= 0) act(s, this.role, 'grab'); } else this.gt = null;
    this.role === 'crew' ? this.girl(s, dt) : this.boy(s, dt);
    act(s, this.role, 'pull', s.phase === 'shop' ? this.pull : 0);
  }
  enter(s) { this.pull = 0; this.plan = null; this.done = false; this.note = 0; }

  // ───── 여자친구 ─────
  norm() { const t = this.b.reduce((a, v) => a + v, 0) || 1; this.b = this.b.map((v) => v / t); }
  learn(s) {
    if (s.whims > this.nwhim) { // 변덕: 취향 하나가 바뀌었으니 이웃 메뉴로 퍼뜨려요
      this.nwhim = s.whims; const o = this.b, f = s.flip >= 0 ? TASTE[s.flip].bit : 0;
      this.b = o.map((_, i) => f ? o[i ^ f] : (o[i ^ 1] + o[i ^ 2] + o[i ^ 4]) / 3 + 0.004);
      this.norm();
    }
    for (; this.nlog < s.log.length; this.nlog++) {
      const l = s.log[this.nlog], lie = 0.44, sl = 0.42, st = 0.1;
      this.b = this.b.map((v, i) => {
        const honest = isYes(i, l.q) === !!l.yes;
        const p = l.proof ? (honest === !l.lie ? 1 : 0.001) : honest ? (1 - lie) * (l.sweat ? st : 1 - st) : lie * (l.sweat ? sl : 1 - sl);
        return v * Math.pow(p, l.proof ? 1 : this.p.mind);
      });
      this.norm();
    }
    const tr = s.tried.join();
    if (tr !== this.tried) {
      this.tried = tr;
      s.tried.forEach((m, c) => { if (m >= 0 && m < 9) this.b = this.b.map((v, i) => v * (match(i, c) === m ? 1 : i === c ? 0 : 0.02 + 0.3 * (1 - this.p.mind))); });
      this.norm();
    }
    if (s.grr && this.gkey !== s.blk) {
      this.gkey = s.blk;
      this.b = this.b.map((v, i) => v * s.pair.reduce((a, c, k) => a * ((match(c, i) >= 2 ? 1 : 0) === s.grr[k] ? 1 : 0.03), 1)); this.norm();
    }
  }
  girl(s) {
    const { p, b } = this;
    this.learn(s);
    if (s.phase === 'ask' && this.t > this.wait + 0.5) {
      if (s.item.crew === 'lens') act(s, 'crew', 'item');
      if (s.item.crew === 'snack' && some(0.7)) act(s, 'crew', 'item');
      // 가장 헷갈리는 취향을 물어봐요
      const un = TASTE.map((_, q) => { const y = b.reduce((a, v, i) => a + (isYes(i, q) ? v : 0), 0); return Math.min(y, 1 - y) + R() * 0.16; });
      act(s, 'crew', 'ask', un.indexOf(Math.max(...un)));
    }
    if (s.phase !== 'shop') return;
    const left = BLOCKS - 1 - s.blk, sure = s.pair.map((c) => b[c]);
    if (!this.plan && this.t > p.late * (0.6 + R() * 0.8)) {
      const i = sure[1] > sure[0] ? 1 : 0;
      let thr = p.thr[Math.min(2, s.hearts - 1 + (s.safe ? 1 : 0))] - s.blk * 0.012;
      if (left === 0) thr = 0.05; else if (left <= 2) thr *= 0.8;
      this.plan = { go: sure[i] > thr ? (i ? 1 : -1) : 0, react: 0 };
      if (this.plan.go && s.item.crew === 'candy') act(s, 'crew', 'item');
    }
    if (!this.plan) return;
    const m = s.pull.man, g = this.plan.go;
    if (g) {
      this.pull = g;
      if (m === g && s.x * g > 0.1) { // 같이 끌어 준다고? 수상한데…
        this.note += 1 / 60;
        if (p.feel && this.note > 0.45 && !this.done) {
          this.done = true;
          if (some(0.5 * p.feel) && sure[g > 0 ? 1 : 0] < 0.75 && left > 0) { b[s.pair[g > 0 ? 1 : 0]] *= 0.65; this.norm(); this.plan.go = 0; }
        }
      }
      return;
    }
    // 지나가기: 끌려가면 반대로 버텨요
    this.plan.react = Math.abs(s.x) > 0.1 && m ? this.plan.react + 1 / 60 : 0;
    this.pull = this.plan.react > p.late * 0.55 || Math.abs(s.x) > 0.3 ? -Math.sign(s.x) : Math.abs(s.x) > 0.05 && this.pull && this.pull === -Math.sign(s.x) ? this.pull : 0;
    if (canPass(s) && Math.abs(s.x) < 0.25 && !m) act(s, 'crew', 'pass');
  }

  // ───── 남자친구 ─────
  boy(s, dt) {
    const { p } = this;
    const right = (q) => { const [n, y] = tally(s)[q]; return isYes(s.truth, q) ? y - n : n - y; }; // 여친이 맞게 알고 있는 정도
    if (s.phase === 'ask') {
      if (!this.done && this.t > 0.7) {
        this.done = true;
        const know = [0, 1, 2].map(right), good = know.filter((v) => v >= 1).length + (s.tried.some((m) => m === 2 || m === 0) ? 1 : 0);
        if (canWhim(s) && (good >= 2 || s.blk >= 5) && some(p.whim)) act(s, 'man', 'whim', s.truth ^ TASTE[know.indexOf(Math.max(...know))].bit);
      }
      return;
    }
    if (s.phase === 'ans') {
      if (this.t < this.wait + 0.7) return;
      const k = Math.max(0.12, Math.min(0.85, p.lie + right(s.q) * 0.1 - s.streak * 0.13)), lie = some(k);
      if (lie && s.item.man === 'shade') act(s, 'man', 'item');
      const hard = (s.wear.crew === 'bowler' ? 1.3 : 1) * (s.wear.man === 'bunny' ? 0.6 : 1);
      act(s, 'man', 'ans', { yes: isYes(s.truth, s.q) !== lie, cool: !some((lie ? p.sl + s.streak * 0.1 : p.st) * hard) });
      return;
    }
    if (s.phase !== 'shop') return;
    const ti = s.pair.indexOf(s.truth), td = ti < 0 ? 0 : ti ? 1 : -1; // 진짜 가게가 있는 쪽
    if (!this.plan) {
      let d = td ? -td : some(0.5) ? 1 : -1;
      if (!td) { // 여친이 솔깃할 만한 쪽으로
        const like = s.pair.map((c) => tally(s).reduce((a, [n, y], q) => a + (isYes(c, q) ? y - n : n - y), 0));
        if (like[0] !== like[1] && some(0.7)) d = like[1] > like[0] ? 1 : -1;
      }
      this.plan = {
        d, at: 0.3 + R() * 1.5, drag: some(td ? 0.6 : 0.82), len: 0.8 + R() * 2.2,
        tease: td && some(p.fake * 0.5) ? 0.35 + R() * 0.35 : 0, // 진짜 가게를 일부러 끄는 척
        stop: some(p.stop), fake: some(p.fake), help: some(p.fake), hold: 0,
      };
    }
    const P = this.plan, g = s.pull.crew;
    this.pull = 0;
    if (P.tease && this.t > 0.4 && this.t < 0.4 + P.tease) { this.pull = td; return; }
    if (g && s.x * g > 0.02) P.hold += dt; else P.hold = Math.max(0, P.hold - dt * 0.5);
    if (P.hold > p.late * 0.7) {
      if (g === td) { // 진짜로 간다! 말려야 해
        if (P.stop || s.x * g > 0.75) { this.pull = -g; if (s.item.man === 'shut' && s.x * g > 0.45) act(s, 'man', 'item'); if (s.item.man === 'candy') act(s, 'man', 'item'); }
      } else if (g) this.pull = P.fake && P.hold < p.late * 0.7 + 1 ? -g : P.help ? g : 0; // 꽝으로 가면 말리는 척하거나 거들어요
      return;
    }
    if (P.drag && this.t > P.at && this.t < P.at + P.len && g !== P.d) { this.pull = P.d; if (s.item.man === 'candy' && canUse(s, 'man') && some(0.02)) act(s, 'man', 'item'); }
  }
}
