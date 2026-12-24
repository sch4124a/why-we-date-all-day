// '어디야? 대체 언제와?' 컴퓨터끼리 여러 판: node dev/where-balance.mjs [판 수]
import * as S from '../where/js/sim.js';
import { AI } from '../where/js/ai.js';

const N = +process.argv[2] || 60;
const play = (a, b, i, jersey = 'red', dress = 'dress', pm = [], pg = []) => {
  const s = S.newGame(1 + i * 7919, { wear: jersey, props: pm }, { wear: dress, props: pg }), man = new AI('man', a), girl = new AI('girl', b);
  let t = 0;
  while (s.phase !== 'over' && t < 200) { girl.step(s, 1 / 60); S.step(s, man.step(s, 1 / 60), 1 / 60); t += 1 / 60; }
  return { s, t };
};
const row = (name, runs) => {
  const w = runs.filter((r) => r.s.winner === 'man'), av = (f) => (runs.reduce((q, r) => q + f(r), 0) / runs.length).toFixed(1);
  console.log(`${name}: 남자 승률 ${Math.round((w.length / runs.length) * 100)}%, 남은 시간 ${av((r) => r.s.time)}초, 부딪힘 ${av((r) => r.s.stat.bump)}, 잔소리 ${av((r) => r.s.stat.nag)}, 피함 ${av((r) => r.s.stat.dodge)}, 놓친 차 ${av((r) => r.s.stat.miss)}, 들킴 ${av((r) => r.s.stat.caught)}, 한 판 ${av((r) => r.t)}초`);
};
for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`남 ${a} 대 여 ${b}`, Array.from({ length: N }, (_, i) => play(a, b, i)));
if (process.argv[3]) {
  for (const j of S.JERSEYS) row(`유니폼 ${j}`, Array.from({ length: N }, (_, i) => play('normal', 'normal', i, j)));
  for (const d of S.DRESSES) row(`옷 ${d}`, Array.from({ length: N }, (_, i) => play('normal', 'normal', i, 'red', d)));
  for (const p of S.PROPS) { row(`남 소품 ${p}`, Array.from({ length: N }, (_, i) => play('normal', 'normal', i, 'red', 'dress', [p]))); row(`여 소품 ${p}`, Array.from({ length: N }, (_, i) => play('normal', 'normal', i, 'red', 'dress', [], [p]))); }
}
