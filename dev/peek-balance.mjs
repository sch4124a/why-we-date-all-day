// '이상한거 봤어 안봤어' 균형 보기: node dev/peek-balance.mjs [판 수] [kit]
// 숫자는 몰래 보는 쪽 승률이에요. 게이지가 서툰 사람부터 잘하는 사람까지, 걷는 버릇도 여러 가지로 흉내 내서 붙여요. kit을 붙이면 옷의 힘과 소품이 하나씩 승률을 얼마나 바꾸는지 봐요
import * as S from '../peek/js/sim.js';
import { AI } from '../peek/js/ai.js';
import { PROPS, POWER } from '../js/goods.js';
import { mul } from './people.mjs';

const N = +process.argv[2] || 400, DT = 1 / 60;
// see: 점을 찾아 누르기까지, err: 게이지를 멈출 때 어긋나는 시간(초). 마구 누르는 사람은 게이지가 뜨자마자 눌러요
const EYE = { '서툰 사람': { see: 1.2, slip: 0.2, err: 0.08, calm: 0.6 }, '보통 사람': { see: 0.95, slip: 0.15, err: 0.058, calm: 0.45 }, '잘하는 사람': { see: 0.75, slip: 0.08, err: 0.042, calm: 0.35 }, '아무 때나 멈춤': { see: 0.8, slip: 0.1, err: 0.4, calm: 0.7 }, '마구 누름': { see: 0.6, slip: 0.1, err: 0, calm: 0, rash: true } };
const LEG = { '손이 느린 사람': { see: 0.42, walk: 1, rest: 0.3, dash: 0.4, mul: 1 }, '보통 사람': { see: 0.35, walk: 1.2, rest: 0.25, dash: 0.5, mul: 1 }, '손이 빠른 사람': { see: 0.3, walk: 1.5, rest: 0.2, dash: 0.6, mul: 1 }, '쭉 누르다 돌아보면 떼는 사람': { see: 0.35, walk: 99, rest: 0.1, dash: 0, mul: 1 }, '조금씩 끊어 걷는 사람': { see: 0.35, walk: 0.6, rest: 0.35, dash: 0, mul: 1 }, '손을 아예 안 떼는 사람': { see: 99, walk: 99, rest: 0.1, dash: 1, mul: 1 } };
function rate(look, sneak, lk = {}, sk = {}) {
  let w = 0, sec = 0, n = 0, hit = 0;
  for (let i = 0; i < N; i++) {
    const r = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, { look: { who: 'man', ...lk }, sneak: { who: 'crew', ...sk } }), a = new AI('look', look, r), b = new AI('sneak', sneak, r);
    for (; s.phase !== 'over'; sec += DT) { S.stepChar(s, 'sneak', b.step(s, DT), DT); S.stepChar(s, 'look', a.step(s, DT), DT); S.stepRules(s, DT); }
    w += s.winner === 'look'; n += s.look.n; hit += s.why === 'hit';
  }
  return { p: (w / N) * 100, sec: sec / N - S.COUNT_TIME, n: n / N, hit: hit / Math.max(1, n) };
}
if (process.argv.includes('kit')) {
  const eye = EYE['보통 사람'], leg = LEG['보통 사람'], base = rate(eye, leg).p, d = (p) => `${p >= base ? '+' : ''}${(p - base).toFixed(0)}`;
  console.log(`맨몸 ${base.toFixed(0)}%. 아래는 몰래 보는 쪽 승률이 얼마나 바뀌는지 (다가가는 쪽이 들면 줄어야 해요)`);
  for (const [role, one] of [['몰래 보는 쪽', (k) => rate(eye, leg, k).p], ['다가가는 쪽', (k) => rate(eye, leg, {}, { who: 'man', ...k }).p]]) {
    const perks = ['fast', 'time', 'hold', 'ear', 'head', 'save', POWER.peek.man.duke, POWER.peek.man.sky].map((k) => { POWER.peek.man.test = k; return `${k} ${d(one({ wear: 'test' }))}`; });
    console.log(`\n${role} 옷의 힘: ${perks.join(', ')}\n${role} 소품: ${PROPS.map((p) => `${p.name} ${d(one({ props: [p.k] }))}`).join(', ')}`);
  }
} else for (const [b, leg] of Object.entries(LEG)) { console.log(`\n${b}을 상대로`); for (const [a, eye] of Object.entries(EYE)) { const r = rate(eye, leg); console.log(`  ${a.padEnd(9)} ${r.p.toFixed(0).padStart(3)}%  한 판 ${r.sec.toFixed(0)}초, 쓰레기 ${r.n.toFixed(1)}개, 맞힌 비율 ${(r.hit * 100).toFixed(0)}%`); } }
