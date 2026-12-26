// 모든 게임에서 옷마다 얼마나 센지 컴퓨터끼리 붙여 봐요: node dev/wear-balance.mjs [판 수] [게임 id,…] [bare] [옷 이름,…]
// 상대는 예산을 채운 아무 차림. 내 차림은 그 옷에 남은 예산만큼 아무 소품 (bare를 붙이면 옷만).
// 남색 제복과 하늘 유니폼(goods.js의 ACE)이 모든 게임에서 맨 위에 있어야 해요 (사용자 결정). hit만 반대로, 모두 50 가까이여야 해요 (옷이 승률에 영향을 주지 않게, 사용자 결정).
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import * as G from '../js/goods.js';

const DT = 1 / 60, L = 'normal';
const mul = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function biteGame(swap) {
  const S = await import('../js/sim.js'), { AI } = await import('../js/ai.js');
  return (man, girl, i) => {
    const m = { who: 'man', ...man }, g = { who: 'crew', ...girl };
    const s = S.newGame(1 + i * 7919, S.MAP_KEYS[i % 3], swap ? { man: g, crew: m } : { man: m, crew: g }), a = new AI('man', L), b = new AI('crew', L);
    while (s.phase !== 'over') { S.stepChar(s, 'man', a.step(s, DT), DT); S.stepChar(s, 'crew', b.step(s, DT), DT); S.stepRules(s, DT); }
    return (s.winner === 'man') !== swap;
  };
}
// 게임마다 한 판. man과 girl 차림을 받아 남자가 이겼는지 돌려줘요
const GAMES = {
  // 볼깨물기는 역할마다 힘이 달라서 따로 봐요. bite는 뽀글이가 깨무는 판, swap은 승무원이 깨무는 판
  bite: () => biteGame(false), swap: () => biteGame(true),
  async where() {
    const S = await import('../where/js/sim.js'), { AI } = await import('../where/js/ai.js');
    return (man, girl, i) => {
      const s = S.newGame(1 + i * 7919, man, girl), a = new AI('man', L), b = new AI('girl', L);
      for (let t = 0; s.phase !== 'over' && t < 200; t += DT) { b.step(s, DT); S.step(s, a.step(s, DT), DT); }
      return s.winner === 'man';
    };
  },
  async fart() { // 뀌는 쪽과 피하는 쪽을 번갈아 해요
    const S = await import('../fart/js/sim.js'), { AI } = await import('../fart/js/ai.js'), FK = Object.keys(S.FOODS);
    const perk = (who, k) => G.POWER.fart[who][k] || G.POWER.fart[who][''];
    return (man, girl, i, rand) => {
      const some = (l, n) => [...l].map((x) => [rand(), x]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
      const m = { who: 'man', ...man, perk: perk('man', man.wear) }, g = { who: 'crew', ...girl, perk: perk('girl', girl.wear) }, turn = i % 2, puff = turn ? g : m, dodge = turn ? m : g;
      const s = S.newGame(1 + i * 7919, { puff: { ...puff, foods: some(FK, S.PICKS.puff) }, dodge: { ...dodge, foods: some(S.SNACKS, S.PICKS.dodge) } }), P = new AI('puff', L), D = new AI('dodge', L);
      while (s.phase !== 'over') { S.stepChar(s, 'puff', P.step(s, DT), DT); S.stepChar(s, 'dodge', D.step(s, DT), DT); S.stepRules(s, DT); }
      return (s.winner === 'puff') === !turn;
    };
  },
  async lunch() {
    const S = await import('../lunch/js/sim.js'), { AI } = await import('../lunch/js/ai.js');
    return (man, girl, i) => {
      const s = S.newGame(1 + i * 7919, { man, crew: girl }), a = new AI('man', L), b = new AI('crew', L);
      while (s.phase !== 'over') { a.step(s, DT); b.step(s, DT); S.step(s, DT); }
      return s.winner === 'man';
    };
  },
  async clean() {
    const S = await import('../clean/js/sim.js'), { AI } = await import('../clean/js/ai.js');
    return (man, girl, i) => {
      const s = S.newGame(1 + i * 7919, ['room', 'living'][i % 2], { man, girl }), a = new AI('man', L), b = new AI('girl', L);
      while (s.phase !== 'over') { S.stepChar(s, 'man', a.step(s, DT), DT); S.stepChar(s, 'girl', b.step(s, DT), DT); S.stepRules(s, DT); }
      return s.winner === 'man';
    };
  },
  async wake() {
    const S = await import('../wake/js/sim.js'), { AI } = await import('../wake/js/ai.js');
    return (man, girl, i, rand) => {
      const s = S.newGame(1 + i * 7919, { man, girl }), a = new AI('man', L, rand), b = new AI('girl', L, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'man', a.step(s, DT), DT); S.stepChar(s, 'girl', b.step(s, DT), DT); S.stepRules(s, DT); }
      return s.winner === 'man';
    };
  },
  async hit() { // 1:1. 늦게 고르는 사람은 없으니 처음 코인의 차이만 보여요
    const { play } = await import('./hit-balance.mjs');
    return (man, girl, i) => { const L2 = [{ who: 'man', ...man, cpu: L }, { who: 'crew', ...girl, cpu: L }], s = play(1 + i, i % 2 ? L2.reverse() : L2); return s.seats[s.winner].who === 'man'; };
  },
  async bed() { // 벽 쪽과 바닥 쪽에 번갈아 누워요
    const S = await import('../bed/js/sim.js'), { AI } = await import('../bed/js/ai.js');
    return (man, girl, i, rand) => {
      const m = { who: 'man', ...man }, g = { who: 'crew', ...girl }, turn = i % 2, s = S.newGame(turn ? { wall: g, floor: m } : { wall: m, floor: g }), a = new AI('wall', L, rand), b = new AI('floor', L, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'wall', a.step(s, DT), DT); S.stepChar(s, 'floor', b.step(s, DT), DT); S.stepRules(s, DT); }
      return s[s.winner].who === 'man';
    };
  },
  async peek() { // 몰래 보는 쪽과 다가가는 쪽을 번갈아 해요
    const S = await import('../peek/js/sim.js'), { AI } = await import('../peek/js/ai.js');
    return (man, girl, i, rand) => {
      const m = { who: 'man', ...man }, g = { who: 'crew', ...girl }, turn = i % 2;
      const s = S.newGame(1 + i * 7919, turn ? { look: g, sneak: m } : { look: m, sneak: g }), a = new AI('look', L, rand), b = new AI('sneak', L, rand);
      while (s.phase !== 'over') { S.stepChar(s, 'sneak', b.step(s, DT), DT); S.stepChar(s, 'look', a.step(s, DT), DT); S.stepRules(s, DT); }
      return (s.winner === 'look') === !turn;
    };
  },
};
function fill(who, wear, rand, bare) { // 그 옷에 남은 예산만큼 소품
  const kit = { wear, props: [] };
  if (!bare) for (const [, p] of G.PROPS.filter((x) => x.cost > 0).map((x) => [rand(), x]).sort((a, b) => a[0] - b[0])) if (G.costOf(who, kit) + p.cost <= G.BUDGET) kit.props.push(p.k);
  return kit;
}
if (isMainThread) {
  const N = +process.argv[2] || 200, games = process.argv[3] ? process.argv[3].split(',') : Object.keys(GAMES), bare = process.argv.includes('bare'), only = process.argv.slice(4).find((x) => x !== 'bare')?.split(','), list = (who) => G.wears(who).slice(1).filter((o) => !only || only.includes(o.k)), jobs = [], CUT = 40;
  for (const game of games) for (const who of ['man', 'girl']) for (const o of list(who)) for (let from = 0; from < N; from += CUT) jobs.push({ game, who, k: o.k, from, to: Math.min(N, from + CUT), bare });
  const win = {}; let next = 0, left = jobs.length;
  await new Promise((ok) => {
    for (let n = 0; n < Math.min(os.availableParallelism(), jobs.length); n++) {
      const w = new Worker(new URL(import.meta.url)), go = () => (next < jobs.length ? w.postMessage(jobs[next++]) : w.terminate());
      w.on('message', ([key, v]) => { win[key] = (win[key] || 0) + v; if (!--left) ok(); go(); }); go();
    }
  });
  for (const game of games) for (const who of ['man', 'girl']) {
    const row = list(who).map((o) => [Math.round((win[`${game} ${who} ${o.k}`] / N) * 100), o.k === G.ACE?.[who] ? `★${o.name}` : o.name]).sort((a, b) => b[0] - a[0]);
    console.log(`${game.padEnd(5)} ${who === 'man' ? '뽀글이  ' : '여자친구'} ${row.map(([p, n]) => `${n} ${p}`).join(', ')}`);
  }
} else {
  const ready = {};
  parentPort.on('message', async ({ game, who, k, from, to, bare }) => {
    const play = await (ready[game] ||= GAMES[game]()); let w = 0;
    for (let i = from; i < to; i++) {
      const rand = mul(i * 131 + 7), foe = G.randomKit(who === 'man' ? 'girl' : 'man', rand), me = fill(who, k, rand, bare), won = play(...(who === 'man' ? [me, foe] : [foe, me]), i, rand);
      w += who === 'man' ? won : !won;
    }
    parentPort.postMessage([`${game} ${who} ${k}`, w]);
  });
}
