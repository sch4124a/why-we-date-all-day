// '자는데 찌부해서 백룸에 가뒀어' 균형 보기: node dev/bed-balance.mjs [판 수] [level|hand|item]
// hand는 손이 느린 사람부터 빠른 사람까지 흉내 내요. 같은 솜씨끼리 벽 쪽과 바닥 쪽이 반반이어야 해요 (사용자 요청: 좌우 균형). tap은 빨리 두드리기만 하는 사람이에요
import * as S from '../bed/js/sim.js';
import { AI } from '../bed/js/ai.js';
import { PROPS, POWER } from '../js/goods.js';

const N = +process.argv[2] || 600, DT = 1 / 60, what = process.argv[3] || 'level';
class Tap { constructor(hold = 0.1) { this.hold = hold; this.t = 0; } step() { this.t = (this.t + DT) % (this.hold + 0.42); return { on: this.t < this.hold }; } }
const HANDS = { // rest: 떼고 나서 다시 누를 때까지, miss: 떼는 때를 놓치는 정도
  느린: { rest: [0.5, 1.6], miss: 0.42, jab: 0.3, see: 0.6, wit: 0.05 },
  보통: { rest: [0.25, 0.9], miss: 0.24, jab: 0.2, see: 0.4, wit: 0.25 },
  빠른: { rest: [0.08, 0.4], miss: 0.12, jab: 0.15, see: 0.25, wit: 0.55 },
};
const make = (role, p) => (p instanceof Function ? p() : new AI(role, HANDS[p] || p));
function row(name, a, b, cfg) {
  const n = { squash: 0, fall: 0, wallT: 0, floorT: 0 }; let w = 0, secs = 0, pushes = 0;
  for (let i = 0; i < N; i++) {
    const s = S.newGame(cfg), A = make('wall', a), B = make('floor', b);
    while (s.phase !== 'over') { S.stepChar(s, 'wall', A.step(s, DT), DT); S.stepChar(s, 'floor', B.step(s, DT), DT); S.stepRules(s, DT); }
    if (s.winner === 'wall') w++; secs += S.ROUND - s.time; pushes += s.wall.n + s.floor.n; if (s.how === 'time') n[s.winner + 'T']++; else n[s.how]++;
  }
  const pc = (v) => Math.round((v / N) * 100);
  console.log(`${name}: 벽 쪽 승률 ${pc(w)}% (찌부 ${pc(n.squash)}, 추락 ${pc(n.fall)}, 시간 끝 벽 ${pc(n.wallT)} 바닥 ${pc(n.floorT)}), 평균 ${(secs / N).toFixed(1)}초, 밀기 ${(pushes / N).toFixed(0)}번`);
}
if (what === 'hand') {
  for (const h in HANDS) row(`${h} 대 ${h}`, h, h);
  for (const [h, lv] of [['느린', 'easy'], ['보통', 'normal'], ['빠른', 'hard']]) { row(`벽 ${h} 대 컴퓨터 ${lv}`, h, lv); row(`컴퓨터 ${lv} 대 바닥 ${h}`, lv, h); }
  for (const t of [0.06, 0.15, 0.3, 0.45]) row(`벽 두드리기 ${t}초 대 바닥 느린`, () => new Tap(t), '느린');
  row('벽 계속 누르고만 있기 대 바닥 느린', () => ({ step: () => ({ on: true }) }), '느린');
} else if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`벽 ${a} 대 바닥 ${b}`, a, b);
else { // 물건 하나만 들었을 때
  for (const p of PROPS) { row(`벽 ${p.name}`, 'normal', 'normal', { wall: { props: [p.k] } }); row(`바닥 ${p.name}`, 'normal', 'normal', { floor: { props: [p.k] } }); }
  for (const who of ['man', 'girl']) for (const k in POWER.bed[who]) row(`벽 ${who} ${k}`, 'normal', 'normal', { wall: { who: who === 'man' ? 'man' : 'crew', wear: k } });
}
