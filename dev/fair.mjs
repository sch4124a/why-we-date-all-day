// 모든 게임이 공정한지 한 번에 봐요 (사용자 결정: 모든 게임은 두 역할의 승률이 50:50): node dev/fair.mjs [게임 id,…] [kit] [solo] [x3]
//   아무것도 안 붙이면 옷 없이, 실력이 비슷한 두 사람을 흉내 내서 붙여요(dev/people.mjs). 하나라도 45~55%를 벗어나면 실패로 끝나요 (맵 하나만 볼 때는 42~58%).
//   kit: 둘 다 예산을 채운 아무 차림으로. solo: 보통 사람이 역할마다 컴퓨터 세 단계를 이기는 정도 (기준 없이 보기만 해요). x3: 판 수를 세 배로 (더 정확하게)
// 게임 규칙이나 숫자를 바꿨거나 새 게임을 만들었으면 꼭 돌려요. 새 게임은 people.mjs의 GAMES에 한 묶음 더해요.
import { Worker, isMainThread, parentPort } from 'node:worker_threads';
import os from 'node:os';
import { randomKit } from '../js/goods.js';
import { GAMES, mul } from './people.mjs';

const COUNT = { bite: 60, clean: 300, wake: 600 }, MANY = 900; // 손 빠르기와 맵마다 몇 판. 볼깨물기는 길을 찾느라 느려요
const pc = (w, n) => Math.round((w / n) * 100);
if (isMainThread) {
  const arg = process.argv.slice(2), opt = (k) => arg.includes(k), ids = arg.find((x) => !['kit', 'solo', 'x3'].includes(x))?.split(',') || Object.keys(GAMES), info = {}, jobs = [], sum = {}, CUT = 20;
  const LV = ['easy', 'normal', 'hard'], pairs = opt('solo') ? LV.flatMap((l) => [[1, l], [l, 1]]) : [[0, 0], [1, 1], [2, 2]];
  for (const id of ids) {
    const g = (info[id] = await GAMES[id]()), N = (COUNT[id] || MANY) * (opt('x3') ? 3 : 1);
    for (const map of g.maps || ['']) for (const p of pairs) for (let from = 0; from < N; from += CUT) jobs.push({ id, map, p, from, to: Math.min(N, from + CUT), kit: opt('kit') });
  }
  let next = 0, left = jobs.length;
  await new Promise((ok) => {
    for (let n = 0; n < Math.min(os.availableParallelism(), jobs.length); n++) {
      const w = new Worker(new URL(import.meta.url)), go = () => (next < jobs.length ? w.postMessage(jobs[next++]) : w.terminate());
      w.on('error', (e) => { throw e; });
      w.on('message', ({ keys, win, n: c, t }) => { for (const k of keys) { const a = (sum[k] ||= { win: 0, n: 0, t: 0 }); a.win += win; a.n += c; a.t += t; } if (!--left) ok(); go(); }); go();
    }
  });
  let bad = 0;
  for (const id of ids) {
    const g = info[id], at = (k) => sum[`${id} ${k}`], v = (k) => pc(at(k).win, at(k).n), all = v('all'), maps = (g.maps || []).map((m) => [m, v('m:' + m)]);
    if (opt('solo')) { console.log(`${g.name}: ${LV.map((l) => `${{ easy: '순한맛', normal: '보통맛', hard: '매운맛' }[l]} ${g.say[0]} ${v(`p:1,${l}`)}%, ${g.say[1]} ${100 - v(`p:${l},1`)}%`).join(' | ')}`); continue; }
    const off = all < 45 || all > 55 || maps.some(([, x]) => x < 42 || x > 58); bad += off;
    console.log(`${off ? '✗' : '✓'} ${g.name}: ${g.say[0]} ${all}%, ${g.say[1]} ${100 - all}%  (${maps.length ? maps.map(([m, x]) => `${m} ${x}`).join(', ') + ' / ' : ''}느린 손끼리 ${v('p:0,0')}, 보통 ${v('p:1,1')}, 빠른 ${v('p:2,2')}, 한 판 ${Math.round(at('all').t / at('all').n)}초, ${at('all').n}판)`);
  }
  if (bad) { console.log(`\n${bad}개가 반반에서 벗어났어요. 판 수가 적어서 그런지 x3으로 한 번 더 보고, 그래도 그러면 그 게임 sim.js의 균형 숫자를 조금씩 바꿔요.`); process.exitCode = 1; }
} else {
  const ready = {};
  parentPort.on('message', async ({ id, map, p, from, to, kit }) => {
    const g = await (ready[id] ||= GAMES[id]()), [ra, rb] = g.roles; let win = 0, t = 0;
    for (let i = from; i < to; i++) {
      // 캐릭터를 따로 고르는 게임은 번갈아 맡아요. 역할이 man과 girl인 게임은 늘 그대로
      const rand = mul(i * 977 + 13), swap = rb !== 'girl' && id !== 'lunch' && i % 2, kits = kit ? { [ra]: { who: swap ? 'crew' : 'man', ...randomKit(swap ? 'crew' : 'man', rand) }, [rb]: { who: swap ? 'man' : 'crew', ...randomKit(swap ? 'man' : 'crew', rand) } } : {};
      const r = g.play(i, p[0], p[1], kits, map || undefined); win += r.win === ra; t += r.t;
    }
    parentPort.postMessage({ keys: ['all', `p:${p}`, ...(map ? [`m:${map}`] : [])].map((k) => `${id} ${k}`), win, t, n: to - from });
  });
}
