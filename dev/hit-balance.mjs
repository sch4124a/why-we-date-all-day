// '몇 번 옷을 갈아입을까?'(힛 스테이)의 균형 확인: node dev/hit-balance.mjs [판 수]
//   세기끼리 1:1, 섞어서 5명, 코인을 더 가지고 시작할 때의 차이, 한 판이 몇 라운드인지
import { newGame, act, step, late } from '../hit/js/sim.js';
import { decide, TONES } from '../hit/js/ai.js';

const N = +process.argv[2] || 300;
const mul = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export function play(seed, seats) {
  const rand = mul(seed * 7 + 3), s = newGame(seed, seats.map((o, i) => ({ who: i % 2 ? 'crew' : 'man', tone: (seed + i) % TONES.length, ...o })));
  let guard = 0; const total = s.seats.reduce((n, x) => n + x.coins, s.pot);
  while (s.phase !== 'over') {
    if (++guard > 20000) throw new Error('끝나지 않아요');
    if (s.phase === 'open') s.seats.forEach((x, i) => { if (!x.out && x.op < 0) act(s, i, ...decide(s, i, x.cpu, rand)); });
    else if (s.phase === 'bet' || s.phase === 'hit') { const [k, v] = decide(s, s.turn, s.seats[s.turn].cpu, rand); if (!act(s, s.turn, k, v)) throw new Error(`못 하는 일: ${s.phase} ${k} ${v}`); }
    step(s, 0.5);
    if (s.seats.reduce((n, x) => n + x.coins, 0) + s.pot !== total || s.seats.some((x) => x.coins < 0)) throw new Error('코인 개수가 안 맞아요');
  }
  return s;
}
const c = (cpu, o) => ({ cpu, ...o });
function table(name, seats) { // 자리를 돌려 가며
  const win = seats.map(() => 0), rounds = []; let time = 0;
  for (let i = 0; i < N; i++) { const k = i % seats.length, order = seats.map((_, j) => (j + k) % seats.length), s = play(i + 1, order.map((j) => seats[j])); win[order[s.winner]]++; rounds.push(s.round); time += s.time; }
  rounds.sort((a, b) => a - b);
  console.log(`${name}: ${seats.map((x, i) => `${x.cpu}${x.wear ? '+' + x.wear : ''} ${Math.round((win[i] / N) * 100)}%`).join(', ')}  (라운드 가운데 ${rounds[N >> 1]}, 많으면 ${rounds[Math.floor(N * 0.95)]})`);
}
if (process.argv[1].endsWith('hit-balance.mjs')) {
  table('1:1 보통 대 순한', [c('normal'), c('easy')]); table('1:1 매운 대 보통', [c('hard'), c('normal')]); table('1:1 매운 대 순한', [c('hard'), c('easy')]);
  table('5명', [c('hard'), c('normal'), c('normal'), c('easy'), c('easy')]);
  const full = { who: 'man', wear: 'sky', props: ['shoes', 'band'] }, none = { who: 'man' };
  table('1:1 꽉 채운 차림 대 기본 옷', [c('normal', full), c('normal', none)]); table('5명 중 한 명만 꽉 채운 차림', [c('normal', full), ...Array(4).fill(c('normal', none))]);
}
