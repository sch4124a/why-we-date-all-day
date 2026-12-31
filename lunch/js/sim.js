// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요 (사용자가 정한 규칙, 2026-12-25).
// 카드 36장(6x6: 중식 17장, 다른 음식 17장, 꽝 2장, 사용자 결정)을 잠깐 보고 뒤집어요. 번갈아 한 장씩 골라서 남자친구는 중식을, 여자친구는 중식이 아닌 음식을 찾아요.
// 틀리면 하트가 하나 줄고, 세 번 틀리면 져요 (사용자 결정). 꽝을 고르면 바로 져요. 시간이 지나도 틀린 것으로 쳐요 (모를 때 버티기만 하면 안 지는 것을 막아요).
// 자기 음식을 먼저 다 찾아도 이겨요. 여자친구가 먼저 시작해요. 그래야 둘 다 하나도 안 틀렸을 때 여자친구가 이기고 (동점이면 여자친구 승, 사용자 결정),
// 대신 하트는 여자친구가 먼저 걸어서 1초쯤 먼저 외워요(first). 그러면 실력이 같은 둘이 하면 반반이에요 (남자친구가 먼저 하면 여자친구가 60~75% 이겨요).
// 남자친구가 이기면 중식을, 여자친구가 이기면 가장 많이 찾은 종류를 먹으러 가요.
// 할 일은 언제나 카드 한 장 누르기뿐이에요. 게임 안 아이템이나 다른 버튼을 더하지 않아요 (사용자 요청: 쉽고 귀엽게).
import { check, POWER, side } from '../../js/goods.js';

export const COLS = 6, SIZE = 36, EACH = 17, BOOMS = 2, HEARTS = 3; // EACH: 중식과 다른 음식이 똑같이 몇 장씩인지. // 누구나 세 번 틀리면 져요. 옷이나 소품으로 늘지 않아요 (사용자 결정)
export const T = { intro: 3, look: 11, hide: 1.1, pick: 6, open: 1.4, boom: 2.4, end: 2.8, go: 3.6, over: 99 };

// 먼저 고르는 여자친구는 하트도 먼저 잃기 쉬워서 1초 먼저 봐요. 그래야 실력이 같은 둘이 반반이에요 (사용자 결정: 모든 게임은 50:50).
// 둘 다 오래 외우는 옷이면 다 외워 버려서 먼저 고르는 쪽이 유리해지니, 그만큼 줄여요. 바꾸면 node dev/fair.mjs lunch와 node dev/fair.mjs lunch kit을 같이 봐요
const first = (s) => Math.max(-1, 1 - 0.5 * Math.min(more(s, 'man', 'look'), more(s, 'crew', 'look')));

// 음식 종류. 몇 장씩 나오는지는 아래 deal이 정해요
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

// 옷과 소품의 힘은 두 가지뿐이에요: look 외우는 시간, pick 고르는 시간.
// 옷의 힘과 샵 설명은 js/goods.js의 POWER.lunch, 소품은 아래 표. 바꾸면 goods.js의 TIPS.lunch도 같이 바꿔요
const PROP = { shoes: 'pick3', battery: 'pick2', clover: 'look1', band: 'pick1', watch: 'look1', pill: 'pick-1', sun: 'pick1', hotpack: 'pick2', bag: 'look1 pick2', cleats: 'pick2', gloves: 'look1', flats: 'pick1', pad: 'look2', tag: 'pick1' }; // 감기약은 졸려서 고를 시간이 줄어요
export const more = (s, who, k) => [POWER.lunch[side(who)][s.wear[who]], ...s.prop[who].map((p) => PROP[p])].join(' ').split(' ').reduce((n, e) => n + (e.startsWith(k) ? +e.slice(k.length) : 0), 0);

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];

// 카드 나누기: 중식은 여섯 가지가 석 장씩인데 한 가지만 두 장, 다른 음식은 열두 가지가 한 장씩에 종류마다 한 장 더, 그리고 아무거나 한 장 더 (한 종류만 다섯 장)
const draw = (s, a) => a.splice(Math.floor(rnd(s) * a.length), 1)[0];
function deal(s) {
  const cn = [...KIND.cn.foods, ...KIND.cn.foods, ...KIND.cn.foods]; draw(s, cn);
  const left = Object.keys(KIND).filter((k) => k !== 'cn').map((k) => [...KIND[k].foods]), etc = left.flat();
  for (const a of left) etc.push(draw(s, a)); etc.push(draw(s, left.flat()));
  const cards = [...cn, ...etc, ...Array(BOOMS).fill('boom')], deck = []; while (cards.length) deck.push(draw(s, cards)); return deck;
}

// gear: { man: { wear, props }, crew: { wear, props } }
export function newGame(seed = (Math.random() * 1e9) | 0, gear = {}) {
  const gm = check('man', gear.man), gc = check('crew', gear.crew);
  const s = {
    seed, phase: 'intro', pt: T.intro, pd: T.intro, time: 0, rev: 1, wear: { man: gm.wear, crew: gc.wear }, prop: { man: gm.props, crew: gc.props },
    deck: [], open: Array(SIZE).fill(0), look: {}, turn: 'crew', k: 0, // k: 몇 번째 차례인지
    score: { man: 0, crew: 0 }, got: { man: [], crew: [] }, heart: { man: HEARTS, crew: HEARTS }, // got: 찾은 카드 번호, heart: 남은 하트
    last: null, winner: null, how: '', kind: '', food: '', ev: [], evn: 0,
  };
  s.deck = deal(s);
  for (const w of ['man', 'crew']) s.look[w] = T.look + (w === 'crew' ? first(s) : 0) + more(s, w, 'look');
  return s;
}
export function emit(s, k, d = {}) { s.rev++; s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 10) s.ev.shift(); }
function go(s, phase, d = T[phase]) { s.phase = phase; s.pt = s.pd = d; s.rev++; }

export const pickTime = (s, w) => T.pick + more(s, w, 'pick');
// 이 사람 눈에 카드가 앞면으로 보이나. 더 외우는 사람은 먼저 보기 시작하고, 끝나는 때는 둘이 똑같아요 (다 외우고 기다리는 동안 잊어버리지 않게)
export const faceUp = (s, who) => s.phase === 'look' && s.pt <= s.look[who];
export const mine = (s, who) => s.deck.map((id, i) => i).filter((i) => !s.open[i] && ownerOf(s.deck[i]) === who);

function turn(s) { s.k++; go(s, 'pick', pickTime(s, s.turn)); }
function next(s) { // 한 차례가 끝났어요
  if (s.heart[s.turn] <= 0) return end(s, other(s.turn), 'out');
  for (const w of ['crew', 'man']) if (!mine(s, w).length) return end(s, w, 'all');
  s.turn = other(s.turn); turn(s);
}
// 카드 한 장 고르기: v = [카드 번호, 몇 번째 고르기인지(s.k)]. 할 수 없는 때면 조용히 무시해요
export function act(s, who, k, v) {
  if (k !== 'pick' || s.phase !== 'pick' || s.turn !== who || !Array.isArray(v) || v[1] !== s.k) return false;
  const i = v[0], id = Number.isInteger(i) && s.deck[i]; if (!id || s.open[i]) return false;
  const r = id === 'boom' ? 'boom' : ownerOf(id) === who ? 'good' : 'bad'; // 꽝은 언제나 바로 져요
  s.open[i] = 1;
  if (r === 'good') { s.score[who]++; s.got[who].push(i); } else if (r === 'bad') s.heart[who]--;
  s.last = { i, who, r };
  go(s, r === 'boom' ? 'boom' : 'open'); emit(s, 'flip', s.last);
  return true;
}
function end(s, winner, how) {
  s.winner = winner; s.how = how;
  // 먹으러 갈 음식: 남자친구가 이기면 중식, 여자친구가 이기면 가장 많이 찾은 종류 (같으면 나중에 찾은 것)
  const ids = s.got[winner].map((i) => s.deck[i]), cnt = {};
  for (const id of ids) cnt[kindOf(id)] = (cnt[kindOf(id)] || 0) + 1;
  s.kind = winner === 'man' ? 'cn' : ids.length ? kindOf(ids.reduce((a, b) => (cnt[kindOf(b)] >= cnt[kindOf(a)] ? b : a))) : pick(s, ['kr', 'jp', 'ws', 'sn']);
  s.food = ids.filter((id) => kindOf(id) === s.kind).pop() || pick(s, KIND[s.kind].foods);
  go(s, 'end'); emit(s, 'end', { winner, how });
}

// hold: 멀리 있는 사람의 차례면 소식이 늦게 올 수 있으니 조금 더 기다려요 (제때 골랐는데 하트를 잃지 않게)
export function step(s, dt, hold = '') {
  if (s.phase === 'over') return;
  s.time += dt; s.pt -= dt;
  if (s.pt > (s.phase === 'pick' && s.turn === hold ? -0.9 : 0)) return;
  if (s.phase === 'intro') go(s, 'look', Math.max(s.look.man, s.look.crew));
  else if (s.phase === 'look') go(s, 'hide');
  else if (s.phase === 'hide') turn(s);
  else if (s.phase === 'pick') { s.heart[s.turn]--; emit(s, 'pass', { who: s.turn }); next(s); }
  else if (s.phase === 'open') next(s);
  else if (s.phase === 'boom') end(s, other(s.last.who), 'boom');
  else if (s.phase === 'end') go(s, 'go');
  else { go(s, 'over'); emit(s, 'over'); }
}
// 규칙을 맡지 않은 휴대폰: 다음 소식이 올 때까지 시간만 이어 가요
export function drift(s, dt) { if (s.phase !== 'over') { s.time += dt; s.pt = Math.max(0, s.pt - dt); } }
export const score = (s, role) => s.score[role]; // 기록에 남길 점수: 찾은 카드 수
