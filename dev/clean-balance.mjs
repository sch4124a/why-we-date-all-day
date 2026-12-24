// '치웠어? 안치웠어?' 컴퓨터끼리 붙여 균형 보기: node dev/clean-balance.mjs [판 수] [room|living] [level|man|girl]
import * as S from '../clean/js/sim.js';
import { AI } from '../clean/js/ai.js';
import { OUTFITS } from '../js/wardrobe.js';
import { PROPS } from '../js/goods.js';

const N = +process.argv[2] || 100, DT = 1 / 60;
function play(map, a, b, cfg, i) {
  const s = S.newGame(1 + i * 7919, map, cfg), M = new AI('man', a), G = new AI('girl', b);
  while (s.phase !== 'over') { S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', G.step(s, DT), DT); S.stepRules(s, DT); }
  return s;
}
function row(name, map, a, b, cfg = {}) {
  let w = 0, c = 0, md = 0, dn = 0, close = 0;
  for (let i = 0; i < N; i++) { const s = play(map, a, b, cfg, i); w += s.winner === 'man'; c += S.count(s); md += s.made; dn += s.done; close += Math.abs(S.count(s) - s.goal) <= 3; }
  console.log(`${map.padEnd(6)} ${name}: 남자 승률 ${Math.round((w / N) * 100)}%, 남은 것 ${(c / N).toFixed(1)}, 만든 것 ${(md / N).toFixed(0)}, 치운 것 ${(dn / N).toFixed(0)}, 아슬아슬 ${Math.round((close / N) * 100)}%`);
}
const maps = process.argv[3] ? [process.argv[3]] : ['room', 'living'], what = process.argv[4] || 'level'; // 나눠서 동시에 돌릴 수 있어요
for (const map of maps) {
  if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`남 ${a} 대 여 ${b}`, map, a, b);
  else {
    for (const o of OUTFITS[what === 'man' ? 'man' : 'crew']) row(`${what} ${o.name}`, map, 'normal', 'normal', { [what]: { wear: o.k } });
    for (const p of PROPS) row(`${what} ${p.name}`, map, 'normal', 'normal', { [what]: { props: [p.k] } });
  }
}
