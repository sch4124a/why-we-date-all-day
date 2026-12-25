// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 골목마다 가게가 두 곳 나와요. 여자친구가 한 곳을 가리키며 물어보면("라면 먹을래?") 남자친구가 좋아! 싫어~로 대답하고(거짓말이면 가끔 땀이 나요),
// 둘이 손을 잡고 서로 원하는 가게로 끌어요. 진짜 메뉴 가게에 들어가면 여자친구 승, 하트를 다 쓰거나 골목이 끝나면 남자친구 승.
// 할 일은 언제나 버튼 두 개 중 하나(남자친구는 변덕 하나 더)예요. 취향, 바늘, 아이템 같은 것을 더하지 않아요 (사용자 요청: 쉽고 귀엽게).
import { check, hasPower, POWER, side } from '../../js/goods.js';

export const BLOCKS = 5, HEARTS = 3, SIZE = 6; // 지나는 골목 수, 하트, 오늘의 메뉴 수
export const T = { intro: 3.4, walk: 1.7, ask: 7, ans: 7, show: 1.7, shop: 7.5, enter: 2.8, over: 99 };
export const SWEAT = 0.5; // 거짓말할 때 땀이 날 확률. 참말이면 절대 안 나요

export const MENU_NAME = {
  kimbap: '김밥', omurice: '오므라이스', jjajang: '짜장면', pasta: '크림파스타', seolleong: '설렁탕', samgye: '삼계탕', kalguksu: '칼국수', udon: '우동',
  bibimbap: '비빔밥', jeyuk: '제육덮밥', naengmyeon: '비빔냉면', jjolmyeon: '쫄면', kimchi: '김치찌개', sundubu: '순두부찌개', jjamppong: '짬뽕', ramyeon: '라면',
};
// 옷마다 나는 힘. 어느 옷에 어떤 힘이 있는지와 샵 설명은 js/goods.js의 POWER.lunch에 있어요
const can = (s, who, k) => hasPower(POWER.lunch[side(who)][s.wear[who]], k);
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
    menus: [], truth: 0, blk: 0, pair: [0, 1], away: Array(SIZE).fill(1), // away: 안 나온 지 몇 골목째인지
    hearts: HEARTS, tried: Array(SIZE).fill(0), safe: false, winner: null, how: '',
    q: 0, log: [], hurt: 0, x: 0, pull: { man: 0, crew: 0 }, st: { man: 1, crew: 1 }, burst: 0, tugged: 0, door: 0, still: 0, whim: 1, whims: 0,
    ev: [], evn: 0,
  };
  s.safe = can(s, 'crew', 'save'); if (can(s, 'man', 'whim')) s.whim = 2;
  const all = Object.keys(MENU_NAME); while (s.menus.length < SIZE) s.menus.push(all.splice(Math.floor(rnd(s) * all.length), 1)[0]);
  s.truth = Math.floor(rnd(s) * SIZE);
  deal(s);
  return s;
}
export function emit(s, k, d = {}) {
  s.rev++;
  s.ev.push({ n: ++s.evn, k, ...d });
  if (s.ev.length > 10) s.ev.shift();
}
function go(s, phase) { s.phase = phase; s.pt = s.pd = T[phase]; s.rev++; }

// 다음 골목의 두 가게. 꽝이었던 가게는 안 나오고, 진짜 메뉴는 적어도 세 골목에 한 번은 나와요
function deal(s) {
  const w = s.away.map((a, i) => (s.tried[i] ? -1 : a * (0.5 + rnd(s)) + (i === s.truth && a >= 3 ? 99 : 0)));
  s.pair = w.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((v) => v[1]);
  if (rnd(s) < 0.5) s.pair.reverse();
  s.away = s.away.map((a, i) => (s.pair.includes(i) ? 0.2 : Math.floor(a) + 1));
}

const power = (s, who) => (has(s, who, 'shoes') ? 1.04 : 1) * (can(s, who, 'strong') ? 1.1 : 1) * (has(s, who, 'band') && s.hurt === s.blk && s.blk ? 1.1 : 1)
  * (who === 'man' ? 0.43 * (s.burst > 0 && s.pull.man ? (can(s, 'man', 'start') ? 2.1 : 1.55) * (can(s, 'crew', 'firm') ? 0.7 : 1) : 1) : 0.52);
const hold = (s, who) => (has(s, who, 'battery') ? 1.08 : 1) * (who === 'man' ? 3.4 * (can(s, 'man', 'stamina') ? 1.25 : 1) * (can(s, 'crew', 'tire') ? 0.74 : 1) : 6 * (can(s, 'crew', 'stamina') ? 1.35 : 1)); // 온 힘으로 끌 수 있는 시간
const sweaty = (s) => SWEAT * (can(s, 'man', 'calm') ? 0.65 : 1) * (can(s, 'crew', 'detect') ? 1.4 : 1) * (has(s, 'man', 'clover') ? 0.88 : 1) * (has(s, 'crew', 'clover') ? 1.12 : 1);
export const canWhim = (s) => s.whim > 0 && ['walk', 'ask', 'ans', 'show', 'shop'].includes(s.phase);

// 한 사람이 한 일. 지금 할 수 없는 일이면 조용히 무시해요
export function act(s, who, k, v) {
  if (k === 'pull') { s.pull[who] = v > 0 ? 1 : v < 0 ? -1 : 0; return true; }
  if (who === 'crew') {
    if (k === 'ask' && s.phase === 'ask' && (v === 0 || v === 1)) { s.q = s.pair[v]; go(s, 'ans'); emit(s, 'ask', { c: s.q, i: v }); return true; }
  } else {
    if (k === 'ans' && s.phase === 'ans') { answer(s, !!v); return true; }
    if (k === 'whim' && canWhim(s)) { // 갑자기 다른 게 먹고 싶어져요
      s.whim--; s.whims++; s.truth = pick(s, s.menus.map((_, i) => i).filter((i) => i !== s.truth && !s.tried[i]));
      s.log.forEach((l) => { l.old = 1; }); emit(s, 'whim'); return true;
    }
  }
  return false;
}
function answer(s, yes, dazed = false) {
  const lie = yes !== (s.q === s.truth), sweat = lie && rnd(s) < sweaty(s);
  s.log.push({ c: s.q, yes: +yes, sweat: +sweat, lie: +lie, blk: s.blk });
  go(s, 'show'); emit(s, 'ans', { yes: +yes, sweat: +sweat, dazed: +dazed });
}

function enter(s, i) {
  const c = s.pair[i], hit = c === s.truth;
  s.x = i ? 1 : -1;
  go(s, 'enter'); s.door = i;
  if (hit) { s.how = 'hit'; emit(s, 'hit', { c }); return; }
  s.tried[c] = 1;
  const free = s.safe; s.safe = false;
  if (!free) s.hearts--;
  s.hurt = s.blk + 1;
  emit(s, 'miss', { c, free: +free });
}
function end(s, winner, how) { s.winner = winner; s.how = how; go(s, 'over'); emit(s, 'over', { winner, how }); }
function next(s) {
  if (s.blk + 1 >= BLOCKS) return end(s, 'man', 'time');
  s.blk++; s.x = 0; s.st.man = s.st.crew = 1;
  deal(s); go(s, 'walk');
}

// 가게 앞 밀고 당기기: 두 사람의 힘을 더한 만큼 움직여요
export function tug(s, dt) {
  let v = 0;
  for (const who of ['man', 'crew']) {
    const p = s.pull[who];
    v += p * power(s, who) * (s.st[who] > 0 ? 1 : 0.35);
    s.st[who] = p ? Math.max(0, s.st[who] - dt / hold(s, who)) : Math.min(1, s.st[who] + dt * 0.09);
  }
  if (s.pull.man && s.burst > 0) s.burst -= dt;
  s.x += v * dt;
}

export function step(s, dt) {
  if (s.phase === 'over') return;
  s.time += dt; s.pt -= dt;
  if (s.phase === 'shop') {
    tug(s, dt);
    if (s.pull.man && !s.tugged) { s.tugged = 1; emit(s, 'drag', { d: s.pull.man }); }
    if (Math.abs(s.x) >= 1) return enter(s, s.x > 0 ? 1 : 0);
    s.still = s.pull.man || s.pull.crew ? 0 : s.still + dt; // 아무도 안 끌면 그냥 지나가요
    if (s.still > 2.4) s.pt = 0;
  }
  if (s.pt > 0) return;
  if (s.phase === 'intro' || s.phase === 'walk') go(s, 'ask');
  else if (s.phase === 'ask') act(s, 'crew', 'ask', rnd(s) < 0.5 ? 0 : 1);
  else if (s.phase === 'ans') answer(s, s.q === s.truth, true); // 멍하니 있으면 진심이 나와요
  else if (s.phase === 'show') { go(s, 'shop'); s.burst = 0.8; s.tugged = 0; s.still = 0; s.pt = s.pd = T.shop + (can(s, 'crew', 'stay') ? 1.6 : 0) - (can(s, 'man', 'rush') ? 1.2 : 0) + (has(s, 'crew', 'watch') ? 0.6 : 0) - (has(s, 'man', 'watch') ? 0.6 : 0); }
  else if (s.phase === 'shop') { emit(s, 'pass'); next(s); }
  else if (s.phase === 'enter') {
    if (s.how === 'hit') end(s, 'crew', 'hit');
    else if (s.hearts <= 0) end(s, 'man', 'hearts');
    else next(s);
  }
}

// 규칙을 맡지 않은 휴대폰: 다음 소식이 올 때까지 시간과 줄다리기만 이어 가요
export function drift(s, dt) {
  if (s.phase === 'over') return;
  s.time += dt; s.pt = Math.max(0, s.pt - dt);
  if (s.phase === 'shop') { tug(s, dt); s.x = Math.max(-0.99, Math.min(0.99, s.x)); }
}
// 메뉴마다 마지막으로 들은 대답 (변덕을 부리기 전의 말은 빼요)
export const heard = (s, c) => s.log.filter((l) => l.c === c && !l.old).pop();
// 그 대답을 짧게. 땀이 났으면 거짓말이니 반대로 알 수 있어요
export const gist = (l) => (l.sweat ? (l.yes ? '아냐!' : '이거!') : l.yes ? '좋대' : '싫대');
// 기록에 남길 점수
export function score(s, role) {
  if (role === 'crew') return s.winner === 'crew' ? s.hearts * 100 + (BLOCKS - 1 - s.blk) * 50 + 100 : 0;
  const fooled = s.log.filter((l) => l.lie && !l.sweat).length;
  return s.winner === 'man' ? (HEARTS - s.hearts) * 100 + fooled * 50 : fooled * 20;
}
