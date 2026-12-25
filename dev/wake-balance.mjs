// '일어나 이 뙈지야!' 컴퓨터끼리 붙여 균형 보기: node dev/wake-balance.mjs [판 수] [level|man|girl]
import * as S from '../wake/js/sim.js';
import { AI } from '../wake/js/ai.js';
import { OUTFITS } from '../js/wardrobe.js';
import { PROPS } from '../js/goods.js';

const N = +process.argv[2] || 300, DT = 1 / 60, what = process.argv[3] || 'level';
function play(a, b, cfg, i) {
  const s = S.newGame(1 + i * 7919, cfg), M = new AI('man', a), G = new AI('girl', b);
  while (s.phase !== 'over') { S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', G.step(s, DT), DT); S.stepRules(s, DT); }
  return s;
}
function row(name, a, b, cfg = {}) {
  let w = 0, left = 0, secs = 0, all = 0;
  for (let i = 0; i < N; i++) { const s = play(a, b, cfg, i); all += s.round; if (s.winner === 'man') { w++; left += s.wake; } else secs += s.round - s.time; }
  console.log(`${name}: 남자 승률 ${Math.round((w / N) * 100)}%, 버틸 시간 ${(all / N).toFixed(0)}초, 버텼을 때 눈금 ${(left / (w || 1)).toFixed(0)}, 깨운 시간 ${(secs / (N - w || 1)).toFixed(0)}초`);
}
if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`남 ${a} 대 여 ${b}`, a, b);
else {
  for (const o of OUTFITS[what === 'man' ? 'man' : 'crew']) row(`${what} ${o.name}`, 'normal', 'normal', { [what]: { wear: o.k } });
  for (const p of PROPS) row(`${what} ${p.name}`, 'normal', 'normal', { [what]: { props: [p.k] } });
}
