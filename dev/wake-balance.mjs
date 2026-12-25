// '일어나 이 뙈지야!' 컴퓨터끼리 붙여 균형 보기: node dev/wake-balance.mjs [판 수] [level|man|girl]
import * as S from '../wake/js/sim.js';
import { AI } from '../wake/js/ai.js';
import { OUTFITS } from '../js/wardrobe.js';
import { PROPS } from '../js/goods.js';

const N = +process.argv[2] || 300, DT = 1 / 60, what = process.argv[3] || 'level';
function play(a, b, cfg, i) {
  const s = S.newGame(1 + i * 7919, cfg), M = new AI('man', a), G = new AI('girl', b), n = { hug: 0, miss: 0, yank: 0, off: 0 };
  while (s.phase !== 'over') { const from = s.evn; S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', G.step(s, DT), DT); S.stepRules(s, DT); for (const e of s.ev) if (e.n > from && e.k in n) n[e.k]++; }
  return { s, n };
}
function row(name, a, b, cfg = {}) {
  let w = 0, left = 0, secs = 0, hit = 0, tries = 0, tick = 0; const n = {};
  for (let i = 0; i < N; i++) { const r = play(a, b, cfg, i), { s } = r; if (s.winner === 'man') { w++; left += s.sleep; } else secs += S.ROUND - s.time; hit += s.hits; tries += s.tries; tick += s.tick; for (const k in r.n) n[k] = (n[k] || 0) + r.n[k] / N; }
  console.log(`${name}: 남자 승률 ${Math.round((w / N) * 100)}%, 이길 때 남은 잠 ${S.mmss(left / (w || 1))}, 깨운 시간 ${(secs / (N - w || 1)).toFixed(0)}초, 문제 ${(tries / N).toFixed(1)}개 정답 ${Math.round((hit / tries) * 100)}%, 간지럼 ${S.mmss(tick / N)}, ${Object.entries(n).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' ')}`);
}
if (what === 'level') for (const a of ['easy', 'normal', 'hard']) for (const b of ['easy', 'normal', 'hard']) row(`남 ${a} 대 여 ${b}`, a, b);
else {
  for (const o of OUTFITS[what === 'man' ? 'man' : 'crew']) row(`${what} ${o.name}`, 'normal', 'normal', { [what]: { wear: o.k } });
  for (const p of PROPS) row(`${what} ${p.name}`, 'normal', 'normal', { [what]: { props: [p.k] } });
}
