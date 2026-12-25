// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요 (사용자가 정한 규칙, 2026-12-25).
// 카드 25장(중식 12장, 다른 음식 12장, 꽝 1장)을 잠깐 보고 뒤집어요. 번갈아 한 장씩 골라서 남자친구는 중식을, 여자친구는 중식이 아닌 음식을 찾아요.
// 많이 찾은 쪽이 이기고 동점이면 여자친구가 이겨요. 꽝을 고르면 바로 져요. 남자친구가 이기면 중식을, 여자친구가 이기면 가장 많이 찾은 종류를 먹으러 가요.
// 할 일은 언제나 카드 한 장 누르기뿐이에요. 게임 안 아이템이나 다른 버튼을 더하지 않아요 (사용자 요청: 쉽고 귀엽게).
import { check, hasPower, POWER, side } from '../../js/goods.js';

export const COLS = 5, SIZE = 25, TURNS = 7; // 한 사람이 고르는 횟수
export const T = { intro: 3, look: 8, hide: 1.1, pick: 6, open: 1.4, boom: 2.4, end: 2.8, go: 3.6, over: 99 };

// 음식 종류. 중식은 두 장씩 여섯 가지, 나머지는 한 장씩 세 가지
export const KIND = {
  cn: { name: '중식', foods: ['jjajang', 'jjamppong', 'tangsu', 'mandu', 'mala', 'bokkeum'] },
  kr: { name: '한식', foods: ['bibimbap', 'kimchi', 'samgye'] },
  jp: { name: '일식', foods: ['sushi', 'udon', 'donkatsu'] },
  ws: { name: '양식', foods: ['pasta', 'pizza', 'burger'] },
  sn: { name: '분식', foods: ['tteok', 'kimbap', 'ramyeon'] },
};
export const FOOD_NAME = {
  jjajang: '짜장면', jjamppong: '짬뽕', tangsu: '탕수육', mandu: '군만두', mala: '마라탕', bokkeum: '볶음밥', bibimbap: '비빔밥', kimchi: '김치찌개', samgye: '삼계탕',
  sushi: '초밥', udon: '우동', donkatsu: '돈가스', pasta: '파스타', pizza: '피자', burger: '햄버거', tteok: '떡볶이', kimbap: '김밥', ramyeon: '라면', boom: '꽝',
};
const KIND_OF = Object.fromEntries(Object.entries(KIND).flatMap(([k, v]) => v.foods.map((f) => [f, k])));
export const kindOf = (id) => KIND_OF[id] || 'boom';
export const ownerOf = (id) => (id === 'boom' ? '' : KIND_OF[id] === 'cn' ? 'man' : 'crew'); // 누가 찾는 카드인지
export const other = (who) => (who === 'man' ? 'crew' : 'man');

// 옷마다 나는 힘. 어느 옷에 어떤 힘이 있는지와 샵 설명은 js/goods.js의 POWER.lunch에 있어요
export const can = (s, who, k) => hasPower(POWER.lunch[side(who)][s.wear[who]], k);
const has = (s, who, k) => s.prop[who].includes(k);

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];

// gear: { man: { wear, props }, crew: { wear, props } }
export function newGame(seed = (Math.random() * 1e9) | 0, gear = {}) {
  const gm = check('man', gear.man), gc = check('crew', gear.crew);
  const s = {
    seed, phase: 'intro', pt: T.intro, pd: T.intro, time: 0, rev: 1, wear: { man: gm.wear, crew: gc.wear }, prop: { man: gm.props, crew: gc.props },
    deck: [], open: Array(SIZE).fill(0), look: {}, turn: 'man', n: 0, k: 0, // n: 지금까지 지난 차례, k: 고르기가 몇 번째 열렸는지
    score: { man: 0, crew: 0 }, got: { man: [], crew: [] }, // got: 차례마다 찾은 카드 번호, 못 찾았으면 -1
    safe: {}, again: {}, miss: { man: 0, crew: 0 }, hint: -1, last: null, winner: null, how: '', kind: '', food: '', ev: [], evn: 0,
  };
  const cards = [...KIND.cn.foods, ...Object.values(KIND).flatMap((v) => v.foods), 'boom'];
  while (cards.length) s.deck.push(cards.splice(Math.floor(rnd(s) * cards.length), 1)[0]);
  for (const w of ['man', 'crew']) {
    s.look[w] = T.look + (can(s, w, 'look') ? 1.5 : 0) + (has(s, w, 'shoes') ? 0.6 : 0) - (can(s, other(w), 'hush') ? 1 : 0);
    s.safe[w] = +can(s, w, 'safe'); s.again[w] = +can(s, w, 'again');
  }
  return s;
}
export function emit(s, k, d = {}) { s.rev++; s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 10) s.ev.shift(); }
function go(s, phase, d = T[phase]) { s.phase = phase; s.pt = s.pd = d; s.rev++; }

export const pickTime = (s, w) => T.pick + (can(s, w, 'think') ? 2 : 0) + (has(s, w, 'battery') ? 1 : 0) - (can(s, other(w), 'rush') ? 1.2 : 0) - (has(s, other(w), 'watch') ? 0.8 : 0);
// 이 사람 눈에 카드가 앞면으로 보이나 (외우는 시간은 옷에 따라 사람마다 조금 달라요)
export const faceUp = (s, who) => s.phase === 'look' && s.pd - s.pt < s.look[who];
export const mine = (s, who) => s.deck.map((id, i) => i).filter((i) => !s.open[i] && ownerOf(s.deck[i]) === who);

function turn(s) {
  const w = s.turn, t = s.n >> 1; s.k++; s.hint = -1;
  go(s, 'pick', pickTime(s, w));
  if ((t === 3 && can(s, w, 'mid')) || (t === TURNS - 1 && can(s, w, 'late')) || (s.miss[w] >= 2 && has(s, w, 'band'))) { const m = mine(s, w); if (m.length) s.hint = pick(s, m); }
}
function next(s) {
  s.n++; if (s.n >= TURNS * 2) return end(s, s.score.man > s.score.crew ? 'man' : 'crew', 'count'); // 동점이면 더 여러 가지를 외운 여자친구 승 (사용자 결정)
  s.turn = other(s.turn); turn(s);
}
// 카드 한 장 고르기: v = [카드 번호, 몇 번째 고르기인지(s.k)]. 할 수 없는 때면 조용히 무시해요
export function act(s, who, k, v) {
  if (k !== 'pick' || s.phase !== 'pick' || s.turn !== who || !Array.isArray(v) || v[1] !== s.k) return false;
  const i = v[0], id = Number.isInteger(i) && s.deck[i]; if (!id || s.open[i]) return false;
  s.open[i] = 1; s.hint = -1; let r = ownerOf(id) === who ? 'good' : 'bad', more = 0;
  if (id === 'boom') { // 꽝은 바로 져요. 옷이나 네잎클로버가 지켜 주면 차례만 지나가요
    r = s.safe[who] || (has(s, who, 'clover') && rnd(s) < 0.5) ? 'safe' : 'boom'; s.safe[who] = 0;
  }
  if (r === 'good') { s.score[who]++; s.got[who].push(i); s.miss[who] = 0; } else if (r === 'bad' && s.again[who]) { s.again[who] = 0; more = 1; } else if (r !== 'boom') { s.got[who].push(-1); s.miss[who]++; }
  s.last = { i, who, r, more };
  go(s, r === 'boom' ? 'boom' : 'open'); emit(s, 'flip', s.last);
  return true;
}
function end(s, winner, how) {
  s.winner = winner; s.how = how;
  // 먹으러 갈 음식: 남자친구가 이기면 중식, 여자친구가 이기면 가장 많이 찾은 종류 (같으면 나중에 찾은 것)
  const ids = s.got[winner].filter((i) => i >= 0).map((i) => s.deck[i]), cnt = {};
  for (const id of ids) cnt[kindOf(id)] = (cnt[kindOf(id)] || 0) + 1;
  s.kind = winner === 'man' ? 'cn' : ids.length ? kindOf(ids.reduce((a, b) => (cnt[kindOf(b)] >= cnt[kindOf(a)] ? b : a))) : pick(s, ['kr', 'jp', 'ws', 'sn']);
  s.food = ids.filter((id) => kindOf(id) === s.kind).pop() || pick(s, KIND[s.kind].foods);
  go(s, 'end'); emit(s, 'end', { winner, how });
}

// hold: 멀리 있는 사람의 차례면 소식이 늦게 올 수 있으니 조금 더 기다려요
export function step(s, dt, hold = '') {
  if (s.phase === 'over') return;
  s.time += dt; s.pt -= dt;
  if (s.pt > (s.phase === 'pick' && s.turn === hold ? -0.5 : 0)) return;
  if (s.phase === 'intro') go(s, 'look', Math.max(s.look.man, s.look.crew));
  else if (s.phase === 'look') go(s, 'hide');
  else if (s.phase === 'hide') turn(s);
  else if (s.phase === 'pick') { s.got[s.turn].push(-1); s.miss[s.turn]++; s.hint = -1; emit(s, 'pass', { who: s.turn }); next(s); }
  else if (s.phase === 'open') s.last.more ? turn(s) : next(s);
  else if (s.phase === 'boom') end(s, other(s.last.who), 'boom');
  else if (s.phase === 'end') go(s, 'go');
  else { go(s, 'over'); emit(s, 'over'); }
}
// 규칙을 맡지 않은 휴대폰: 다음 소식이 올 때까지 시간만 이어 가요
export function drift(s, dt) { if (s.phase !== 'over') { s.time += dt; s.pt = Math.max(0, s.pt - dt); } }
export const score = (s, role) => s.score[role]; // 기록에 남길 점수: 찾은 카드 수
