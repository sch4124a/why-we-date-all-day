// 혼자 놀 때 상대해 주는 컴퓨터. 사람처럼 빨라졌다 느려졌다 하면서 연타해요
// rate: 1초에 누르는 횟수, wave: 빨라지고 느려지는 정도, tire: 끝으로 갈수록 지치는 정도
export const LEVELS = {
  easy: { rate: 4, wave: 0.16, tire: 0.1 },
  normal: { rate: 6, wave: 0.14, tire: 0.08 },
  hard: { rate: 9, wave: 0.12, tire: 0.06 },
};
export class AI {
  constructor(role, level = 'normal', rand = Math.random) {
    this.role = role; this.L = typeof level === 'string' ? LEVELS[level] || LEVELS.normal : level; this.rand = rand; this.out = { n: 0 };
    this.mood = 1 + (rand() + rand() - 1) * 0.12; this.pace = 1; this.turn = 0; this.wait = 0.25 + rand() * 0.3; // mood: 오늘의 컨디션
  }
  step(s, dt) {
    const L = this.L, R = this.rand; if (s.phase !== 'play') return this.out;
    if ((this.turn -= dt) <= 0) { this.turn = 0.8 + R() * 1.4; this.pace = 1 + (R() * 2 - 1) * L.wave; }
    if ((this.wait -= dt) <= 0) { this.out.n++; this.wait += (0.75 + R() * 0.5) / (L.rate * this.mood * this.pace * (1 - L.tire * (1 - s.time / 20))); }
    return this.out;
  }
}
