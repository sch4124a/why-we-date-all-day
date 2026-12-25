// '변덕쟁이 남자친구' 게임의 균형 보기: node dev/balance-lunch.mjs [level|man|crew|kit] [판 수]
import * as S from '../lunch/js/sim.js';
import { AI } from '../lunch/js/ai.js';
import { PROPS, wears, randomKit } from '../js/goods.js';

const what = process.argv[2] || 'level', N = +process.argv[3] || 600, DT = 1 / 60;
function play(lm, lc, gear = {}, i = 0) {
  const s = S.newGame(1 + i * 7919, typeof gear === 'function' ? gear() : gear), a = new AI('man', lm), b = new AI('crew', lc);
  while (s.phase !== 'over') { a.step(s, DT); b.step(s, DT); S.step(s, DT); }
  return s;
}
function row(name, lm, lc, gear, n = N) {
  let w = 0, tie = 0, boom = 0, a = 0, b = 0, sec = 0;
  for (let i = 0; i < n; i++) { const s = play(lm, lc, gear, i); w += s.winner === 'crew'; boom += s.how === 'boom'; tie += s.how === 'count' && s.score.man === s.score.crew; a += s.score.man; b += s.score.crew; sec += s.time; }
  const pc = (v) => `${Math.round((v / n) * 100)}%`;
  console.log(`${name}: 여친 승률 ${pc(w)} (동점 ${pc(tie)}, 꽝 ${pc(boom)}), 찾은 카드 남친 ${(a / n).toFixed(1)} 여친 ${(b / n).toFixed(1)}, 평균 ${Math.round(sec / n)}초`);
}
if (what === 'level') for (const lm of ['easy', 'normal', 'hard']) for (const lc of ['easy', 'normal', 'hard']) row(`남친 ${lm} 대 여친 ${lc}`, lm, lc);
else if (what === 'kit') {
  row('둘 다 예산을 채운 아무 차림', 'normal', 'normal', () => ({ man: randomKit('man'), crew: randomKit('crew') }));
  row('둘 다 로그인 없이 입는 차림', 'normal', 'normal', { man: { wear: 'bunny', props: ['clover', 'band'] }, crew: { wear: 'bowler', props: ['clover', 'band'] } });
} else {
  for (const o of wears(what)) row(`${what} ${o.name}`, 'normal', 'normal', { [what]: { wear: o.k } });
  for (const p of PROPS) row(`${what} 소품 ${p.name}`, 'normal', 'normal', { [what]: { props: [p.k] } });
}
