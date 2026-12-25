// '방구 피하기' 컴퓨터끼리 붙여 균형 보기: node dev/fart-balance.mjs [판 수]
import * as S from '../fart/js/sim.js';
import { AI } from '../fart/js/ai.js';

const N = +process.argv[2] || 60, FK = Object.keys(S.FOODS);
function play(i, a, b, foods, snacks) {
  const pick = (L, n) => [...L].sort(() => Math.random() - 0.5).slice(0, n);
  const s = S.newGame(1 + i * 7919, { puff: { who: 'man', foods: foods || pick(FK, S.PICKS.puff) }, dodge: { who: 'crew', foods: snacks || pick(S.SNACKS, S.PICKS.dodge) } });
  const P = new AI('puff', a), D = new AI('dodge', b), dt = 1 / 60;
  while (s.phase !== 'over') { S.stepChar(s, 'puff', P.step(s, dt), dt); S.stepChar(s, 'dodge', D.step(s, dt), dt); S.stepRules(s, dt); }
  return s;
}
const rate = (n, ...a) => { let w = 0, l = 0, shots = 0; for (let i = 0; i < n; i++) { const s = play(i, ...a); w += s.winner === 'dodge'; l += s.lives; shots += s.puff.shot; } return `피하기 승률 ${Math.round((w / n) * 100)}%  남은 코 ${(l / n).toFixed(1)}  방구 ${Math.round(shots / n)}번`; };
for (const L of ['easy', 'normal', 'hard']) console.log(L.padEnd(7), rate(N, L, L));
console.log('\n뀌는 쪽 음식 하나만 세 번'); for (const f of FK) console.log(f.padEnd(7), rate(N, 'normal', 'normal', [f, f, f]));
console.log('\n피하는 쪽 음식 하나만'); for (const f of ['-', ...S.SNACKS]) console.log(f.padEnd(7), rate(N, 'normal', 'normal', null, [f]));
