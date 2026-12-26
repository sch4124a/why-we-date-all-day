// '일어나 이 뙈지야!' 컴퓨터끼리 붙여 균형 보기: node dev/wake-balance.mjs [판 수] [level|hand|man|girl]
// hand는 손이 느린 사람부터 빠른 사람까지 흉내 내서 봐요. 비슷한 손끼리, 그리고 같은 줄의 컴퓨터와 40~60%쯤이면 좋아요
import * as S from '../wake/js/sim.js';
import { AI } from '../wake/js/ai.js';
import { OUTFITS } from '../js/wardrobe.js';
import { PROPS } from '../js/goods.js';

const N = +process.argv[2] || 300, DT = 1 / 60, what = process.argv[3] || 'level';
function play(a, b, cfg, i) {
  const s = S.newGame(1 + i * 7919, cfg), M = typeof a === 'string' ? new AI('man', a) : a(), G = typeof b === 'string' ? new AI('girl', b) : b(); // 이름이면 컴퓨터, 함수면 사람 흉내
  while (s.phase !== 'over') { S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', G.step(s, DT), DT); S.stepRules(s, DT); }
  return s;
}
function row(name, a, b, cfg = {}) {
  let w = 0, left = 0, secs = 0, all = 0;
  for (let i = 0; i < N; i++) { const s = play(a, b, cfg, i); all += s.round; if (s.winner === 'man') { w++; left += s.wake; } else secs += s.round - s.time; }
  console.log(`${name}: 남자 승률 ${Math.round((w / N) * 100)}%, 버틸 시간 ${(all / N).toFixed(0)}초, 버텼을 때 눈금 ${(left / (w || 1)).toFixed(0)}, 깨운 시간 ${(secs / (N - w || 1)).toFixed(0)}초`);
}
// 사람 흉내. 뽀글이는 slow초 늦게 손을 보고 이불을 끌고, 여자친구는 막힌 지 slow초쯤 지나야 빈 곳으로 옮겨요. wit: 빈 곳 중에 가장 잘 차는 곳을 고를 때가 많은 정도
class HandMan {
  constructor(slow) { this.slow = slow; this.past = []; this.o = { y: null }; }
  step(s) {
    this.past.push([s.girl.x, s.girl.y, s.girl.on]); const [x, y, on] = this.past[Math.max(0, this.past.length - 1 - Math.round(this.slow / DT))], k = s.phase === 'play' && on && S.spotAt(x, y);
    if (k) { const half = S.QUILT.len / 2 - 14, to = S.SPOTS[k].y; this.o.y = Math.abs(to - s.man.y) < half ? s.man.y : to + (s.man.y > to ? half : -half); }
    return this.o;
  }
}
class HandGirl {
  constructor(slow, speed, mul, wit) { Object.assign(this, { slow, speed, mul, wit, t: 0, shut: 0, wait: slow, k: 'feet' }); }
  step(s) {
    this.t += DT; if (s.phase !== 'play') return { on: false, x: 0, y: 0 };
    this.shut = S.covered(s, this.k) ? this.shut + DT : 0;
    if (this.shut > this.wait) {
      const open = S.SPOT_KEYS.filter((k) => !S.covered(s, k)); this.shut = 0; this.wait = this.slow * (0.7 + Math.random() * 0.8);
      if (open.length) this.k = Math.random() < this.wit ? open.reduce((a, b) => (S.SPOTS[b].k > S.SPOTS[a].k ? b : a)) : open[(Math.random() * open.length) | 0];
    }
    const p = S.SPOTS[this.k], a = this.t * this.speed; return { on: true, x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a * 0.7) * 7, mul: this.mul };
  }
}
const HANDS = [['느린', 'easy', () => new HandMan(0.8), () => new HandGirl(0.9, 4, 0.45, 0.3)], ['보통', 'normal', () => new HandMan(0.5), () => new HandGirl(0.6, 6, 0.65, 0.5)], ['빠른', 'hard', () => new HandMan(0.3), () => new HandGirl(0.35, 9, 0.85, 0.8)]];
if (what === 'hand') for (const [n, lv, man, girl] of HANDS) { row(`${n} 남 대 ${n} 여`, man, girl); row(`${n} 남 대 컴퓨터 여 ${lv}`, man, lv); row(`컴퓨터 남 ${lv} 대 ${n} 여`, lv, girl); }
else if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`남 ${a} 대 여 ${b}`, a, b);
else {
  for (const o of OUTFITS[what === 'man' ? 'man' : 'crew']) row(`${what} ${o.name}`, 'normal', 'normal', { [what]: { wear: o.k } });
  for (const p of PROPS) row(`${what} ${p.name}`, 'normal', 'normal', { [what]: { props: [p.k] } });
}
