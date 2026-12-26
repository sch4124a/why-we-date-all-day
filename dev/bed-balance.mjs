// '자는데 찌부해서 백룸에 가뒀어' 균형 보기: node dev/bed-balance.mjs [판 수] [hand|level|item]
// hand는 1초에 몇 번 누르는 사람인지로 흉내 내요. 똑같이 빠르면 벽 쪽과 바닥 쪽이 반반이고, 더 많이 누르는 쪽이 이겨야 해요 (사용자 결정)
import * as S from '../bed/js/sim.js';
import { AI } from '../bed/js/ai.js';
import { PROPS, POWER } from '../js/goods.js';

const N = +process.argv[2] || 600, DT = 1 / 60, what = process.argv[3] || 'hand';
const hand = (rate) => ({ rate, wave: 0.12, tire: 0.1 });
function row(name, a, b, cfg) {
  const n = { squash: 0, fall: 0, wallT: 0, floorT: 0 }; let w = 0, secs = 0, more = 0, taps = 0;
  for (let i = 0; i < N; i++) {
    const s = S.newGame(cfg), A = new AI('wall', a), B = new AI('floor', b);
    while (s.phase !== 'over') { S.stepChar(s, 'wall', A.step(s, DT), DT); S.stepChar(s, 'floor', B.step(s, DT), DT); S.stepRules(s, DT); }
    if (s.winner === 'wall') w++; secs += S.ROUND - s.time; taps += s.wall.n + s.floor.n; if (s[s.winner].n >= s[S.other(s.winner)].n) more++; if (s.how === 'time') n[s.winner + 'T']++; else n[s.how]++;
  }
  const pc = (v) => Math.round((v / N) * 100);
  console.log(`${name}: 벽 쪽 승률 ${pc(w)}% (찌부 ${pc(n.squash)}, 추락 ${pc(n.fall)}, 시간 끝 벽 ${pc(n.wallT)} 바닥 ${pc(n.floorT)}), 평균 ${(secs / N).toFixed(1)}초, 한 사람이 ${(taps / N / 2).toFixed(0)}번, 많이 누른 쪽이 이긴 판 ${pc(more)}%`);
}
if (what === 'hand') {
  for (const v of [3.5, 5.5, 7.5, 10]) row(`1초에 ${v}번끼리`, hand(v), hand(v));
  for (const [a, b] of [[7, 6], [8, 6], [10, 6]]) { row(`벽 ${a}번 대 바닥 ${b}번`, hand(a), hand(b)); row(`벽 ${b}번 대 바닥 ${a}번`, hand(b), hand(a)); }
  for (const lv of ['easy', 'normal', 'hard']) for (const v of [4, 6, 8]) row(`벽 사람 ${v}번 대 컴퓨터 ${lv}`, hand(v), lv);
} else if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`벽 ${a} 대 바닥 ${b}`, a, b);
else { // 물건 하나만 들었을 때
  for (const p of PROPS) { row(`벽 ${p.name}`, 'normal', 'normal', { wall: { props: [p.k] } }); row(`바닥 ${p.name}`, 'normal', 'normal', { floor: { props: [p.k] } }); }
  for (const who of ['man', 'girl']) for (const k in POWER.bed[who]) row(`벽 ${who} ${k}`, 'normal', 'normal', { wall: { who: who === 'man' ? 'man' : 'crew', wear: k } });
}
