// 컴퓨터끼리 여러 판을 붙여 난이도 균형을 봐요: node dev/balance.mjs [판 수]
import * as S from '../js/sim.js';
import { AI } from '../js/ai.js';

const N = +process.argv[2] || 16;
for (const [a, b] of [['easy', 'easy'], ['normal', 'normal'], ['hard', 'hard']]) {
  let wins = 0, lives = 0;
  for (let i = 0; i < N; i++) {
    const s = S.newGame(1 + i * 7919), man = new AI('man', a), crew = new AI('crew', b);
    while (s.phase !== 'over') {
      S.stepChar(s, 'man', man.step(s, 1 / 60), 1 / 60);
      S.stepChar(s, 'crew', crew.step(s, 1 / 60), 1 / 60);
      S.stepRules(s, 1 / 60);
    }
    wins += s.winner === 'man'; lives += s.lives;
  }
  console.log(`뽀글이 ${a} 대 승무원 ${b}: 뽀글이 승률 ${Math.round((wins / N) * 100)}%, 남은 볼 평균 ${(lives / N).toFixed(1)}`);
}
