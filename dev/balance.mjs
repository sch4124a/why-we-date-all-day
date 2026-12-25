// 컴퓨터끼리 여러 판을 붙여 난이도 균형을 봐요: node dev/balance.mjs [판 수]
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import * as S from '../js/sim.js';
import { AI } from '../js/ai.js';

function play(map, level, seed) {
  const s = S.newGame(seed, map), man = new AI('man', level), crew = new AI('crew', level);
  while (s.phase !== 'over') {
    S.stepChar(s, 'man', man.step(s, 1 / 60), 1 / 60);
    S.stepChar(s, 'crew', crew.step(s, 1 / 60), 1 / 60);
    S.stepRules(s, 1 / 60);
  }
  return s;
}
if (isMainThread) {
  const N = +process.argv[2] || 24, jobs = [];
  for (const map of S.MAP_KEYS) for (const level of ['easy', 'normal', 'hard']) jobs.push({ map, level, N });
  const out = await new Promise((ok) => {
    const res = []; let next = 0, done = 0;
    const run = (w) => { const i = next++; if (i >= jobs.length) return w.terminate(); w.once('message', (m) => { res[i] = m; if (++done === jobs.length) ok(res); run(w); }); w.postMessage(jobs[i]); };
    for (let i = 0; i < Math.min(os.availableParallelism(), jobs.length); i++) run(new Worker(new URL(import.meta.url)));
  });
  out.forEach((l) => console.log(l));
} else {
  parentPort.on('message', ({ map, level, N }) => {
    let wins = 0, lives = 0;
    for (let i = 0; i < N; i++) { const s = play(map, level, 1 + i * 7919); wins += s.winner === 'man'; lives += s.lives; }
    parentPort.postMessage(`${S.MAPS[map].name} ${level}: 깨무는 쪽 승률 ${Math.round((wins / N) * 100)}%, 남은 볼 평균 ${(lives / N).toFixed(1)}`);
  });
}
