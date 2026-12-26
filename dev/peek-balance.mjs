// '이상한거 봤어 안봤어' 균형 보기: node dev/peek-balance.mjs [판 수] [kit]
// 숫자는 다가가는 쪽 승률이에요. 손이 느린 사람부터 빠른 사람까지, 눈치 보는 버릇도 여러 가지로 흉내 내서 붙여요. '길게 걷는 사람'이 실제로 둘이 한 판(22~26초, 돌아보기 7~8번)과 가장 비슷했어요. kit을 붙이면 옷의 힘과 소품이 하나씩 승률을 얼마나 바꾸는지 봐요
import * as S from '../peek/js/sim.js';
import { AI } from '../peek/js/ai.js';
import { PROPS, POWER } from '../js/goods.js';

const N = +process.argv[2] || 400, DT = 1 / 60;
const HAND = { '손이 느린 사람': { see: 0.43, walk: 0.55, rest: 0.25, dash: 0.3, mul: 1 }, '보통 사람': { see: 0.36, walk: 0.7, rest: 0.25, dash: 0.3, mul: 1 }, '손이 빠른 사람': { see: 0.31, walk: 0.8, rest: 0.2, dash: 0.4, mul: 1 }, '길게 걷는 사람': { see: 0.33, walk: 1.3, rest: 0.2, dash: 0, mul: 1 }, '쭉 누르다 돌아보면 떼는 사람': { see: 0.36, walk: 99, rest: 0.1, dash: 0, mul: 1 }, '손을 아예 안 떼는 사람': { see: 99, walk: 99, rest: 0.1, dash: 0, mul: 1 } };
const EYE = { '아무 때나 휙': { wait: 2.2, ear: 0, trick: 0, stare: 0, mul: 1 }, '발소리 듣고 휙': { wait: 4, ear: 5, trick: 0.1, stare: 0.1, mul: 1 }, '속임수 쓰는 사람': { wait: 3, ear: 3, trick: 0.5, stare: 0.4, mul: 1 } };
function rate(look, sneak, lk = {}, sk = {}) {
  let w = 0, sec = 0, turns = 0;
  for (let i = 0; i < N; i++) {
    const s = S.newGame(1 + i * 7919, { look: { who: 'man', ...lk }, sneak: { who: 'crew', ...sk } }), a = new AI('look', look), b = new AI('sneak', sneak);
    while (s.phase !== 'over') { S.stepChar(s, 'sneak', b.step(s, DT), DT); S.stepChar(s, 'look', a.step(s, DT), DT); S.stepRules(s, DT); }
    w += s.winner === 'sneak'; sec += s.round - s.time; turns += s.look.n;
  }
  return { p: (w / N) * 100, sec: sec / N, turns: turns / N };
}
const say = (name, r) => console.log(`${name.padEnd(26)} ${r.p.toFixed(0).padStart(3)}%  한 판 ${r.sec.toFixed(0)}초, 돌아보기 ${r.turns.toFixed(1)}번`);
if (process.argv.includes('kit')) {
  const mid = HAND['보통 사람'], eye = EYE['발소리 듣고 휙'];
  for (const role of S.ROLES) {
    const one = (o) => { const r = role === 'sneak' ? rate(eye, mid, {}, { who: 'man', ...o }) : rate(eye, mid, { who: 'man', ...o }); return role === 'sneak' ? r.p : 100 - r.p; }, base = one({}), d = (v) => `${v - base >= 0 ? '+' : ''}${(v - base).toFixed(0)}`;
    const perks = ['fast', 'time', 'hold', 'ear', 'head', 'save', POWER.peek.man.duke, POWER.peek.man.sky].map((k) => { POWER.peek.man.test = k; return `${k} ${d(one({ wear: 'test' }))}`; });
    console.log(`${role} 맨몸 ${base.toFixed(0)}% | ${perks.join(', ')} | ${PROPS.map((p) => `${p.name} ${d(one({ props: [p.k] }))}`).join(', ')}`);
  }
} else {
  for (const l of ['easy', 'normal', 'hard']) for (const h in HAND) say(`컴퓨터 ${l} 앞에서 ${h}`, rate(l, HAND[h]));
  for (const e in EYE) for (const l of ['easy', 'normal', 'hard']) say(`${e} : 컴퓨터 ${l}`, rate(EYE[e], l));
  for (const e in EYE) for (const h in HAND) say(`둘이. ${e} : ${h}`, rate(EYE[e], HAND[h]));
  say('안 돌아보는 사람 : 컴퓨터', rate({ wait: 1e9, ear: 0, trick: 0, stare: 0, mul: 1 }, 'normal'));
}
