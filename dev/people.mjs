// 사람 흉내. 컴퓨터(ai.js)보다 사람답게 늦게 알아채고, 가끔 머뭇거려요. dev/fair.mjs가 모든 게임의 승률을 볼 때 써요.
// 게임마다 play(i, a, b, kits, map)가 한 판을 하고 이긴 역할(win), 그 게임의 점수 비슷한 것(n), 걸린 시간(t)을 돌려줘요.
// a, b는 역할 순서대로 손 빠르기 0(느린), 1(보통), 2(빠른). 'easy', 'normal', 'hard'를 넣으면 혼자 할 때 만나는 컴퓨터예요. kits는 역할마다 { who, wear, props }
// 숫자는 두 사람이 실제로 둘이 한 판의 기록(2026-12-25~27)과 비슷하게 맞췄어요. 새 의견이나 기록이 쌓이면 규칙보다 이 흉내가 맞는지 먼저 봐요
import * as G from '../js/goods.js';

const DT = 1 / 60, own = (a, name) => (typeof a === 'string' ? a : name + a);
const perkOf = (game, who, wear) => G.POWER[game][who === 'man' ? 'man' : 'girl'][wear || ''] || '';
export const mul = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 가끔 머뭇거려요: 1초에 slip번쯤, hold초 동안 방금 하던 방향 그대로 가거나 멈칫해요
function fumble(ai, L, rand) {
  let t = 0, x = 0, y = 0;
  return (s) => {
    const o = ai.step(s, DT);
    if (t > 0) { t -= DT; o.x = x; o.y = y; } else if (L.slip && rand() < L.slip * DT) { t = L.hold * (0.6 + rand() * 0.8); const stop = rand() < 0.4; x = stop ? 0 : o.x; y = stop ? 0 : o.y; }
    return o;
  };
}
export const GAMES = {
  async bite() {
    const S = await import('../js/sim.js'), { AI, LEVELS } = await import('../js/ai.js');
    Object.assign(LEVELS, { // 지금까지 둘이 한 21판(한 판에 1.6~2번 물림, 비행기가 가장 적음)과 비슷하게 맞춘 숫자예요
      man0: { man: 0.98, react: 0.54, dash: 0.8, aim: 0.1, think: 0.38, slip: 0.4, hold: 0.42 }, man1: { man: 1, react: 0.44, dash: 1.1, aim: 0.15, think: 0.32, slip: 0.35, hold: 0.38 }, man2: { man: 1, react: 0.38, dash: 1.6, aim: 0.22, think: 0.27, slip: 0.28, hold: 0.3 },
      crew0: { crew: 0.98, react: 0.38, dash: 1, think: 0.32, slip: 0.3, hold: 0.36 }, crew1: { crew: 1, react: 0.31, dash: 1.5, think: 0.26, slip: 0.23, hold: 0.32 }, crew2: { crew: 1, react: 0.22, dash: 2.6, think: 0.19, slip: 0.08, hold: 0.22 },
    });
    class Runner extends AI { flee(s, f, dt) { const q = this.L.react * 0.6; super.flee(s, { ...f, x: f.x + f.vx * q, y: f.y + f.vy * q }, dt); } } // 사람은 늦게 봐도 어디쯤 왔을지 짐작해요
    return { name: '볼깨물기', roles: ['man', 'crew'], say: ['깨무는 쪽', '피하는 쪽'], maps: S.MAP_KEYS, play(i, a, b, kits, map) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, map, kits), M = fumble(new AI('man', own(a, 'man'), rand), LEVELS[own(a, 'man')], rand), C = fumble(new (typeof b === 'string' ? AI : Runner)('crew', own(b, 'crew'), rand), LEVELS[own(b, 'crew')], rand);
      while (s.phase !== 'over') { S.stepChar(s, 'man', M(s), DT); S.stepChar(s, 'crew', C(s), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: 3 - s.lives, t: s.round - s.time };
    } };
  },
  async fart() { // 뀌는 쪽은 찰 때마다 바로 누르는 버릇이 있고, 피하는 쪽은 조금 늦게 알아채요. 둘이 한 판에서는 피하는 쪽이 거의 못 이겼어요 (15판에 1번)
    const S = await import('../fart/js/sim.js'), { AI, LEVELS } = await import('../fart/js/ai.js'), FK = Object.keys(S.FOODS);
    Object.assign(LEVELS, {
      puff0: { ...LEVELS.normal, mul: 1, off: 50, gap: 0.2, wait: [0.36, 0.9] }, puff1: { ...LEVELS.normal, mul: 1, off: 44, gap: 0.1, wait: [0.36, 0.7] }, puff2: { ...LEVELS.normal, mul: 1, off: 38, gap: 0.03, wait: [0.36, 0.4] },
      dodge0: { ...LEVELS.normal, mul: 0.95, react: 0.68, think: 0.45, wobble: 2.8, far: 0.5, hold: 0.1 }, dodge1: { ...LEVELS.normal, mul: 0.96, react: 0.64, think: 0.42, wobble: 2.6, far: 0.53, hold: 0.15 }, dodge2: { ...LEVELS.normal, mul: 0.98, react: 0.59, think: 0.38, wobble: 2.4, far: 0.57, hold: 0.22 },
    });
    return { name: '방구 피하기', roles: ['puff', 'dodge'], say: ['뀌는 쪽', '피하는 쪽'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), some = (l, n) => [...l].map((x) => [rand(), x]).sort((x, y) => x[0] - y[0]).slice(0, n).map((x) => x[1]), kit = (r, who) => ({ who, ...kits[r], perk: perkOf('fart', kits[r]?.who || who, kits[r]?.wear) });
      const s = S.newGame(1 + i * 7919, { puff: { ...kit('puff', 'man'), foods: some(FK, S.PICKS.puff) }, dodge: { ...kit('dodge', 'crew'), foods: some(S.SNACKS, S.PICKS.dodge) } }), P = new AI('puff', own(a, 'puff'), rand), D = new AI('dodge', own(b, 'dodge'), rand);
      while (s.phase !== 'over') { S.stepChar(s, 'puff', P.step(s, DT), DT); S.stepChar(s, 'dodge', D.step(s, DT), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: 3 - s.lives, t: s.round - s.time };
    } };
  },
  async where() { // 여자친구는 잔소리가 차면 바로바로 보내지만 자주 빗나가고, 남자친구는 서너 번에 한 번쯤 못 보고 부딪혀요 (둘이 한 6판에서 남자친구가 4번 이김)
    const S = await import('../where/js/sim.js'), { AI, LEVELS } = await import('../where/js/ai.js');
    Object.assign(LEVELS, {
      man0: { see: 185, slip: 0.38, think: 0.33 }, man1: { see: 200, slip: 0.31, think: 0.29 }, man2: { see: 216, slip: 0.26, think: 0.26 },
      girl0: { rate: 0.55, aim: 0, wave: 0.12, guess: 0, wild: 0.7 }, girl1: { rate: 0.75, aim: 0.1, wave: 0.2, guess: 0, wild: 0.6 }, girl2: { rate: 1, aim: 0.25, wave: 0.3, guess: 0, wild: 0.5 },
    });
    return { name: '어디야?', roles: ['man', 'girl'], say: ['뽀글이', '여자친구'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, kits.man, kits.girl), M = new AI('man', own(a, 'man'), rand), W = new AI('girl', own(b, 'girl'), rand);
      for (let t = 0; s.phase !== 'over' && t < 200; t += DT) { W.step(s, DT); S.step(s, M.step(s, DT), DT); }
      return { win: s.winner, n: s.stat.nag, t: s.limit - s.time };
    } };
  },
  async clean() { // 걸음과 간식은 사람 그대로이고, 다음에 갈 곳을 정하는 빠르기와 버튼을 제때 쓰는 정도만 달라요
    const S = await import('../clean/js/sim.js'), { AI, LEVELS } = await import('../clean/js/ai.js');
    [{ think: 0.5, skill: 0.25, look: 0.45, lazy: 0.16 }, { think: 0.38, skill: 0.45, look: 0.62, lazy: 0.1 }, { think: 0.27, skill: 0.7, look: 0.8, lazy: 0.06 }].forEach((L, i) => { LEVELS['p' + i] = { mul: 1, work: 1, ...L }; });
    return { name: '치웠어?', roles: ['man', 'girl'], say: ['뽀글이', '여자친구'], maps: Object.keys(S.MAPS), play(i, a, b, kits, map) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, map, kits), M = new AI('man', own(a, 'p'), rand), W = new AI('girl', own(b, 'p'), rand);
      while (s.phase !== 'over') { S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', W.step(s, DT), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: s.made, t: s.done };
    } };
  },
  async lunch() { // 둘이 한 판에서는 컴퓨터보다 훨씬 많이 외웠어요 (한 사람이 9~17장 찾음)
    const S = await import('../lunch/js/sim.js'), { AI, LV } = await import('../lunch/js/ai.js');
    [{ know: 0.42, boom: 0.85, slip: 0.05, late: 2 }, { know: 0.6, boom: 0.93, slip: 0.035, late: 1.7 }, { know: 0.78, boom: 0.97, slip: 0.02, late: 1.4 }].forEach((L, i) => { LV['p' + i] = L; });
    return { name: '점심 메뉴', roles: ['man', 'crew'], say: ['뽀글이', '여자친구'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, kits), M = new AI('man', own(a, 'p'), rand), W = new AI('crew', own(b, 'p'), rand);
      while (s.phase !== 'over') { M.step(s, DT); W.step(s, DT); S.step(s, DT); }
      return { win: s.winner, n: s.score[s.winner], t: s.time };
    } };
  },
  async peek() { // 쓰레기 던지기로 바꾼 판 (2027-01-01). see: 점을 찾아 콕 누르기까지, err: 게이지를 멈출 때 어긋나는 시간(초). 둘이 한 기록이 쌓이면 맞힌 비율(1번에 0.17쯤)과 견줘서 err부터 맞춰요. 다가가는 쪽은 쉬엄쉬엄 걸을 까닭이 없어서 거의 쭉 누르는 사람이에요
    const S = await import('../peek/js/sim.js'), { AI } = await import('../peek/js/ai.js');
    const EYE = [{ see: 1.2, slip: 0.2, err: 0.08, calm: 0.6 }, { see: 0.95, slip: 0.15, err: 0.058, calm: 0.45 }, { see: 0.75, slip: 0.08, err: 0.042, calm: 0.35 }], WALK = [[0.42, 2, 0.3, 0.3], [0.35, 3, 0.25, 0.4], [0.3, 4, 0.2, 0.5]].map(([see, walk, rest, dash]) => ({ see, walk, rest, dash, mul: 1 }));
    return { name: '이상한거 봤어', roles: ['look', 'sneak'], say: ['몰래 보는 쪽', '다가가는 쪽'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, kits), L = new AI('look', EYE[a] || a, rand), W = new AI('sneak', WALK[b] || b, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'sneak', W.step(s, DT), DT); S.stepChar(s, 'look', L.step(s, DT), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: s.look.n, t: s.round - s.time };
    } };
  },
  async bed() { // 1초에 몇 번 누르는지만 달라요
    const S = await import('../bed/js/sim.js'), { AI } = await import('../bed/js/ai.js'), HAND = [4, 6, 8.5].map((rate) => ({ rate, wave: 0.12, tire: 0.1 }));
    return { name: '찌부 백룸', roles: ['wall', 'floor'], say: ['벽 쪽', '바닥 쪽'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), s = S.newGame(kits), A = new AI('wall', HAND[a] || a, rand), B = new AI('floor', HAND[b] || b, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'wall', A.step(s, DT), DT); S.stepChar(s, 'floor', B.step(s, DT), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: s.wall.n, t: S.ROUND - s.time };
    } };
  },
  async hit() { // 역할이 없는 게임이라 먼저 앉은 사람과 나중 사람, 뽀글이와 여자친구가 똑같은지만 봐요
    const { play } = await import('./hit-balance.mjs'), CPU = ['easy', 'normal', 'hard'];
    return { name: '옷 갈아입기', roles: ['man', 'crew'], say: ['첫째 자리', '둘째 자리'], play(i, a, b, kits) {
      const s = play(1 + i, [{ who: 'man', ...kits.man, cpu: CPU[a] || a }, { who: 'crew', ...kits.crew, cpu: CPU[b] || b }]);
      return { win: s.winner ? 'crew' : 'man', n: s.round, t: s.time };
    } };
  },
  async wake() {
    const S = await import('../wake/js/sim.js'), { AI } = await import('../wake/js/ai.js'), hands = await wakeHands();
    return { name: '뙈지야!', roles: ['man', 'girl'], say: ['뽀글이', '여자친구'], play(i, a, b, kits) {
      const rand = mul(i * 131 + 7), s = S.newGame(1 + i * 7919, kits), M = hands[a]?.man(rand) || new AI('man', a, rand), W = hands[b]?.girl(rand) || new AI('girl', b, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'man', M.step(s, DT), DT); S.stepChar(s, 'girl', W.step(s, DT), DT); S.stepRules(s, DT); }
      return { win: s.winner, n: s.wake, t: s.round - s.time };
    } };
  },
};
const mood = (rand) => 0.7 + rand() * 0.6; // 같은 사람도 판마다 조금 굼뜨거나 재빨라요
// 뙈지야!의 손. 뽀글이는 slow초 늦게 손을 보고 이불을 끌고, 여자친구는 막힌 지 slow초쯤 지나야 빈 곳으로 옮겨요. wit: 빈 곳 중에 가장 잘 차는 곳을 고를 때가 많은 정도
export async function wakeHands() {
  const S = await import('../wake/js/sim.js');
  class Man {
    constructor(slow) { this.slow = slow; this.past = []; this.o = { y: null }; }
    step(s) {
      this.past.push([s.girl.x, s.girl.y, s.girl.on]); const [x, y, on] = this.past[Math.max(0, this.past.length - 1 - Math.round(this.slow / DT))], k = s.phase === 'play' && on && S.spotAt(x, y);
      if (k) { const half = S.QUILT.len / 2 - 14, to = S.SPOTS[k].y; this.o.y = Math.abs(to - s.man.y) < half ? s.man.y : to + (s.man.y > to ? half : -half); }
      return this.o;
    }
  }
  class Girl {
    constructor(slow, speed, mul, wit, rand) { Object.assign(this, { slow, speed, mul, wit, rand, t: 0, shut: 0, wait: slow, k: 'feet' }); }
    step(s) {
      this.t += DT; if (s.phase !== 'play') return { on: false, x: 0, y: 0 };
      this.shut = S.covered(s, this.k) ? this.shut + DT : 0;
      if (this.shut > this.wait) {
        const open = S.SPOT_KEYS.filter((k) => !S.covered(s, k)); this.shut = 0; this.wait = this.slow * (0.7 + this.rand() * 0.8);
        if (open.length) this.k = this.rand() < this.wit ? open.reduce((a, b) => (S.SPOTS[b].k > S.SPOTS[a].k ? b : a)) : open[(this.rand() * open.length) | 0];
      }
      const p = S.SPOTS[this.k], a = this.t * this.speed; return { on: true, x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a * 0.7) * 7, mul: this.mul };
    }
  }
  return [[0.8, 0.9, 4, 0.45, 0.3], [0.5, 0.6, 6, 0.65, 0.5], [0.3, 0.35, 9, 0.85, 0.8]].map(([m, ...g]) => ({ man: (rand) => new Man(m * mood(rand)), girl: (rand) => new Girl(g[0] * mood(rand), ...g.slice(1), rand) }));
}
