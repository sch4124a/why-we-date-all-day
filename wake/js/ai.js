// 혼자 놀 때 상대해 주는 컴퓨터. 몸싸움과 카드 고르기를 같이 해요
import { BX, SPOTS, SPOT_KEYS, QUILT, REST, CAP, covered, grabR, quiltLen, canSkill, canPick } from './sim.js';

// see: 상대를 살피는 간격, mul: 손과 이불 속도, rub: 문지르는 힘, skill: 버튼을 제때 쓰는 정도, dodge: 덥석!을 눈치채고 피하는 정도, wit: 심리전 실력
export const LEVELS = {
  easy: { see: 0.62, mul: 0.72, rub: 0.45, skill: 0.25, dodge: 0.15, wit: 0.2 },
  normal: { see: 0.36, mul: 0.9, rub: 0.75, skill: 0.55, dodge: 0.45, wit: 0.6 },
  hard: { see: 0.22, mul: 1, rub: 1, skill: 0.85, dodge: 0.75, wit: 0.95 },
};

export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = LEVELS[level]; this.rand = rand; this.next = 0; this.t = rand() * 9;
    this.out = role === 'man' ? { y: null, act: false, pick: null, off: false, mul: this.L.mul } : { x: REST.x, y: REST.y, on: false, act: false, pick: null, mul: this.L.mul };
    this.qid = ''; this.wait = 0; this.honest = 0.5; this.trust = 0.5; this.seen = 0; this.alarmT = 0; this.spot = ''; this.stir = false; this.duck = 9;
  }
  step(s, dt) {
    const o = this.out; this.t += dt; o.act = false; o.pick = null;
    if (s.phase !== 'play') { this.next = 0.3; return o; }
    this.learn(s); this.cards(s, dt);
    this[this.role](s, dt, (this.next -= dt) <= 0);
    if (this.next <= 0) this.next = this.L.see * (0.7 + this.rand() * 0.6);
    return o;
  }
  // 정답이 나올 때마다: 여자친구가 얼마나 솔직했는지, 뽀글이가 얼마나 믿었는지
  learn(s) {
    const q = s.q; if (q.st !== 'show' || this.seen === q.id) return; this.seen = q.id;
    this.honest += ((q.say === q.truth ? 1 : 0) - this.honest) * 0.4; this.trust += ((q.ans === q.say ? 1 : 0) - this.trust) * 0.4;
  }
  cards(s, dt) {
    const q = s.q, key = q.id + q.st; if (this.qid !== key) { this.qid = key; this.wait = 0.9 + this.rand() * 1.7; }
    if ((this.wait -= dt) > 0) return;
    const { rand, L } = this;
    if (this.role === 'girl') { if (canPick(s, 'girl', 0)) this.out.pick = this.lie(q); return; }
    if (q.st === 'bet' && canPick(s, 'man', 0)) {
      const z = rand(); this.out.pick = rand() > L.wit ? (z * 3) | 0 : s.sleep > CAP * 0.66 ? (z < 0.7 ? 0 : 1) : s.sleep < 420 ? (z < 0.65 ? 2 : 1) : z < 0.25 ? 0 : z < 0.7 ? 1 : 2;
    } else if (q.st === 'guess') {
      const left = [0, 1, 2].filter((i) => canPick(s, 'man', i)); if (!left.length) return;
      let i = left[(rand() * left.length) | 0];
      if (left.length > 1 && left.includes(q.say)) { const p = 0.5 + (this.honest - 0.5) * L.wit; i = rand() < p ? q.say : left.find((j) => j !== q.say); }
      this.out.pick = i;
    }
  }
  lie(q) { // 상대가 잘 믿으면 거짓말, 의심하면 진짜
    const p = 0.5 - (this.trust - 0.5) * this.L.wit; if (this.rand() < p) return q.truth;
    const w = [0, 1, 2].filter((i) => i !== q.truth); return w[(this.rand() * 2) | 0];
  }

  man(s, dt, look) {
    const o = this.out, G = s.girl, L = this.L, M = s.man;
    if (s.alarm > 0) { if ((this.alarmT += dt) > 0.7 + (1 - L.skill) * 2.4) o.off = true; } else this.alarmT = 0;
    if (!look) return;
    const reach = Math.hypot((G.x - BX) * 0.7, G.y - M.y) < grabR(s) * 0.95;
    if (canSkill(s, 'man') && ((G.on && reach) || G.wind > 0) && this.rand() < L.skill * (G.wind > 0 ? 0.85 : 0.6)) o.act = true;
    if (!G.on) { if (this.rand() < 0.3) o.y = QUILT.from + (this.rand() - 0.5) * 60; return; }
    // 손이 가는 곳을 덮어요. 손이 이미 덮인 곳에 있으면 그대로
    let k = SPOT_KEYS.reduce((a, b) => (Math.abs(SPOTS[b].y - G.y) < Math.abs(SPOTS[a].y - G.y) ? b : a));
    if (this.rand() > 0.55 + L.skill * 0.45) k = SPOT_KEYS[(this.rand() * 3) | 0];
    const half = quiltLen(s) / 2 - 12, y = SPOTS[k].y; o.y = Math.abs(y - M.y) < half ? M.y : y + (M.y > y ? half : -half);
  }
  girl(s, dt, look) {
    const o = this.out, M = s.man, L = this.L;
    if (M.grab > 0 !== this.stir) { this.stir = M.grab > 0; this.duck = this.stir && this.rand() < L.dodge ? 0.12 + this.rand() * 0.1 : 9; } // 꿈틀! 손을 피할까
    if (this.stir && (this.duck -= dt) <= 0) { o.on = false; this.spot = ''; this.next = Math.max(this.next, 0.1); return; }
    if (look) {
      const risk = canSkill(s, 'man'), quiz = s.q.st === 'guess' && !canPick(s, 'girl', 0);
      if (canSkill(s, 'girl') && this.rand() < L.skill * (risk ? 0.12 : 0.6)) o.act = true;
      const near = (k) => Math.abs(SPOTS[k].y - M.y) < grabR(s);
      let best = '', bv = 0.2;
      for (const k of SPOT_KEYS) {
        let v = covered(s, k) ? 0 : 1; if (s.cat?.k === k) v = v ? 0.45 : 0;
        if (risk && near(k)) v -= L.wit * (quiz ? 0.75 : 0.35) * this.rand() * 1.4;
        if (k === this.spot) v += 0.15; v += (this.rand() - 0.5) * (1.3 - L.wit);
        if (v > bv) { bv = v; best = k; }
      }
      this.spot = best;
    }
    const p = SPOTS[this.spot]; o.on = !!p; if (!p) return;
    const a = this.t * (9 + 8 * L.rub), r = 8 + 22 * L.rub; o.x = p.x + 8 + Math.cos(a) * r; o.y = p.y + Math.sin(a * 0.7) * r * 0.4;
  }
}
