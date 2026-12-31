// '방구 피하기' 컴퓨터끼리 붙여 균형 보기: node dev/fart-balance.mjs [판 수]
import * as S from '../fart/js/sim.js';
import { AI, LEVELS } from '../fart/js/ai.js';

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

// 사람 흉내: 뀌는 쪽은 찰 때마다 바로 누르는 연타형과 섞어 뀌는 사람, 피하는 쪽은 손이 느린 사람과 보통 사람
Object.assign(LEVELS, {
  spam: { ...LEVELS.normal, mul: 1, off: 40, gap: 0.03, wait: [0.36, 0.38] }, mix: { ...LEVELS.normal, mul: 1, off: 44, gap: 0.1, wait: [0.36, 0.8] },
  slow: { ...LEVELS.normal, mul: 0.95, react: 0.62, think: 0.42, wobble: 2.6, far: 0.55, hold: 0.15 }, mid: { ...LEVELS.normal, mul: 1, react: 0.5, think: 0.32, wobble: 2, far: 0.68, hold: 0.35 },
});
console.log('\n사람 흉내'); for (const [a, x] of [['spam', '연타'], ['mix', '섞어']]) for (const [b, y] of [['slow', '느린 사람'], ['mid', '보통 사람']]) console.log(`${x} / ${y}`.padEnd(12), rate(N * 2, a, b));
