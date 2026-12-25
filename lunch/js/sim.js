// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 메뉴는 세 가지 취향(매콤, 국물, 면)의 조합 8가지라서 번호 0~7의 각 비트가 취향 하나예요.
import { check, hasPower, POWER, side } from '../../js/goods.js';

export const BLOCKS = 7; // 점심시간 동안 지나는 골목 수
export const HEARTS = 3;
export const T = { intro: 3.8, walk: 1.9, ask: 7, ans: 7.5, show: 1.9, shop: 8, enter: 3, over: 99 };

// 취향: 질문하면 b(1)인지 a(0)인지 대답해요
export const TASTE = [
  { k: 'hot', bit: 4, yes: '매콤', no: '순한', ask: ['매콤한 거?', '오늘 매운 거 당겨?', '진짜 매콤한 거야?'] },
  { k: 'soup', bit: 2, yes: '국물', no: '국물 없음', ask: ['국물 있는 거?', '뜨끈한 국물 먹을까?', '국물 맞아? 진짜?'] },
  { k: 'noodle', bit: 1, yes: '면', no: '밥', ask: ['면 먹을까?', '후루룩 면 요리?', '밥 말고 면이야?'] },
];
// 조합마다 메뉴가 둘씩. 한 판에는 하나씩만 나와요
export const MENUS = [
  ['kimbap', 'omurice'], ['jjajang', 'pasta'], ['seolleong', 'samgye'], ['kalguksu', 'udon'],
  ['bibimbap', 'jeyuk'], ['naengmyeon', 'jjolmyeon'], ['kimchi', 'sundubu'], ['jjamppong', 'ramyeon'],
];
export const MENU_NAME = {
  kimbap: '김밥', omurice: '오므라이스', jjajang: '짜장면', pasta: '크림파스타', seolleong: '설렁탕', samgye: '삼계탕', kalguksu: '칼국수', udon: '우동',
  bibimbap: '비빔밥', jeyuk: '제육덮밥', naengmyeon: '비빔냉면', jjolmyeon: '쫄면', kimchi: '김치찌개', sundubu: '순두부찌개', jjamppong: '짬뽕', ramyeon: '라면',
};

export const ITEMS = {
  candy: { name: '막대사탕', tip: '이번 골목에서 끄는 힘이 세져요' },
  lens: { name: '돋보기', tip: '다음 대답이 진짜인지 보여요' },
  snack: { name: '시식 꼬치', tip: '두 가게에 남친 배가 솔직하게 반응해요' },
  shade: { name: '선글라스', tip: '다음 대답은 식은땀도 돋보기도 막아요' },
  shut: { name: '재료 소진 팻말', tip: '지금 다가가는 가게가 문을 닫아요' },
};
const POOL = { man: ['shade', 'shut', 'candy'], crew: ['lens', 'snack', 'candy'] };
// 옷마다 나는 힘. 어느 옷에 어떤 힘이 있는지와 샵 설명은 js/goods.js의 POWER.lunch에 있어요
const can = (s, who, k) => hasPower(POWER.lunch[side(who)][s.wear[who]], k);
const first = (who, wear) => (POWER.lunch[side(who)][wear] || '').split(' ').find((k) => ITEMS[k]) || ''; // 아이템 이름과 같은 힘은 그 아이템을 들고 시작해요

const has = (s, who, k) => s.prop[who].includes(k);
export const match = (a, b) => 3 - ((((a ^ b) >> 2) & 1) + (((a ^ b) >> 1) & 1) + ((a ^ b) & 1));
export const isYes = (code, q) => (code & TASTE[q].bit) > 0;

export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (s, a) => a[Math.floor(rnd(s) * a.length)];

// gear: { man: { wear, props }, crew: { wear, props } }
export function newGame(seed = (Math.random() * 1e9) | 0, gear = {}) {
  const gm = check('man', gear.man), gc = check('crew', gear.crew), w = { man: gm.wear, crew: gc.wear };
  const s = {
    seed, phase: 'intro', pt: T.intro, pd: T.intro, time: 0, rev: 1, wear: w, prop: { man: gm.props, crew: gc.props },
    menus: [], truth: 0, blk: 0, pair: [0, 1], away: Array(8).fill(9),
    hearts: HEARTS, tried: Array(8).fill(-1), safe: false, winner: null, how: '',
    q: 0, log: [], streak: 0, hurt: 0, ease: 0, veil: false,
    x: 0, pull: { man: 0, crew: 0 }, st: { man: 1, crew: 1 }, burst: 0, tugged: 0, door: 0, will: 0, dir: 0, pass: false,
    whim: 1, whims: 0, flip: -1,
    item: { man: first('man', w.man), crew: first('crew', w.crew) }, on: { candyM: 0, candyC: 0, shade: 0, lens: 0 }, grr: null, shut: 0, gift: null,
    ev: [], evn: 0,
  };
  s.safe = can(s, 'crew', 'save'); s.veil = can(s, 'man', 'veil'); if (can(s, 'man', 'whim')) s.whim = 2;
  s.menus = MENUS.map((m) => pick(s, m));
  s.truth = Math.floor(rnd(s) * 8);
  deal(s);
  return s;
}
export function emit(s, k, d = {}) {
  s.rev++;
  s.ev.push({ n: ++s.evn, k, ...d });
  if (s.ev.length > 10) s.ev.shift();
}
function go(s, phase) { s.phase = phase; s.pt = s.pd = T[phase]; s.rev++; }

// 다음 골목의 두 가게. 오래 안 나온 가게일수록 잘 나오고, 진짜 메뉴도 끝나기 전에 꼭 다시 나와요
function deal(s) {
  const left = BLOCKS - s.blk, pool = [];
  const w = s.away.map((a, i) => (a <= 1 ? 0.001 : a) * (0.4 + rnd(s)) + (i === s.truth && (s.away[i] >= 5 && s.blk > 2 || (left <= 1 && a >= 2)) ? 99 : 0));
  for (let n = 0; n < 2; n++) {
    let b = -1;
    for (let i = 0; i < 8; i++) if (!pool.includes(i) && (b < 0 || w[i] > w[b])) b = i;
    pool.push(b);
  }
  if (rnd(s) < 0.5) pool.reverse();
  s.pair = pool;
  s.away = s.away.map((a, i) => (pool.includes(i) ? 0 : Math.min(9, a + 1)));
}

// 표정 관리 바늘: 하트 칸의 폭(0~1)과 바늘 빠르기. 거짓말은 어렵고, 이어서 거짓말하면 더 어려워요
export function poker(s, lie) {
  const k = (can(s, 'man', 'calm') ? 1.45 : 1) * (can(s, 'crew', 'detect') ? 0.72 : 1) * (s.ease ? 1.3 : 1), n = s.streak * (can(s, 'man', 'smooth') ? 0.35 : 1);
  return lie ? { w: Math.max(0.1, 0.27 - n * 0.045) * k, v: 0.95 + n * 0.2 } : { w: Math.min(0.8, 0.46 * k), v: 0.8 };
}
const power = (s, who) => (has(s, who, 'shoes') ? 1.04 : 1) * (who === 'man' ? 0.43 * (can(s, 'man', 'strong') ? 1.1 : 1) * (s.on.candyM ? 1.3 : 1) * (s.burst > 0 && s.pull.man ? (can(s, 'man', 'start') ? 2 : 1.55) * (can(s, 'crew', 'firm') ? 0.72 : 1) : 1)
  : 0.5 * (can(s, 'crew', 'strong') ? 1.1 : 1) * (s.on.candyC ? 1.3 : 1) * (s.hurt === s.blk && s.blk ? 1.12 : 1) * (1 + Math.min(0.3, Math.max(0, s.will - 1.2) * 0.1) * (can(s, 'crew', 'sure') ? 1.7 : 1))); // 한쪽으로 계속 끌면 확신이 생겨 세져요
const hold = (s, who) => (has(s, who, 'battery') ? 1.08 : 1) * (who === 'man' ? 3.6 * (can(s, 'man', 'stamina') ? 1.22 : 1) * (can(s, 'crew', 'tire') ? 0.76 : 1) : 6 * (can(s, 'crew', 'stamina') ? 1.3 : 1)); // 온 힘으로 끌 수 있는 시간

export const eased = (s) => (can(s, 'crew', 'detect') ? 1.3 : 1) * (can(s, 'man', 'calm') ? 0.6 : 1); // 컴퓨터 남친이 식은땀을 흘릴 확률에 곱해요
export const canPass = (s) => s.phase === 'shop' && !s.pass && s.pd - s.pt > 2.2 && Math.abs(s.x) < 0.4;
export const canWhim = (s) => s.whim > 0 && s.blk >= 1 && (s.phase === 'ask' || s.phase === 'walk');
export const canUse = (s, who) => {
  const it = s.item[who];
  if (!it || s.phase === 'over' || s.phase === 'intro' || s.phase === 'enter') return false;
  if (it === 'snack') return ['ask', 'ans', 'show', 'shop'].includes(s.phase);
  if (it === 'shut') return s.phase === 'shop' && Math.abs(s.x) > 0.12;
  return true;
};

// 한 사람이 한 일. 지금 할 수 없는 일이면 조용히 무시해요
export function act(s, who, k, v) {
  if (k === 'pull') { s.pull[who] = v > 0 ? 1 : v < 0 ? -1 : 0; return true; }
  if (k === 'grab') {
    if (!s.gift || s.gift.by) return false;
    s.gift.by = who; s.gift.t = 0.7; s.item[who] = pick(s, POOL[who].filter((i) => i !== s.item[who]));
    const foe = who === 'man' ? 'crew' : 'man', luck = (has(s, foe, 'clover') ? 0.35 : 0) + (can(s, foe, 'gift') ? 0.6 : 0), two = luck > 0 && rnd(s) < luck;
    if (two) s.item[foe] = pick(s, POOL[foe]);
    emit(s, 'gift', { who, i: s.item[who], two: +two }); return true;
  }
  if (k === 'item') {
    if (!canUse(s, who)) return false;
    const i = s.item[who]; s.item[who] = '';
    if (i === 'candy') s.on[who === 'man' ? 'candyM' : 'candyC'] = 1;
    if (i === 'lens') s.on.lens = 1;
    if (i === 'shade') s.on.shade = 1;
    if (i === 'snack') s.grr = s.pair.map((c) => (match(c, s.truth) >= 2 ? 1 : 0));
    if (i === 'shut') s.shut = Math.sign(s.x);
    emit(s, 'use', { who, i }); return true;
  }
  if (who === 'crew') {
    if (k === 'ask' && s.phase === 'ask' && TASTE[v]) { s.q = v; go(s, 'ans'); emit(s, 'ask', { q: v }); return true; }
    if (k === 'pass' && canPass(s)) { s.pass = true; s.pt = Math.min(s.pt, 1.2); emit(s, 'pass'); return true; }
  } else {
    if (k === 'ans' && s.phase === 'ans' && v) { answer(s, !!v.yes, !v.cool); return true; }
    if (k === 'whim' && canWhim(s) && match(v, s.truth) === 2) {
      const q = TASTE.findIndex((t) => t.bit === (v ^ s.truth)), told = can(s, 'crew', 'told');
      s.whim--; s.whims++; s.truth = v;
      s.log.forEach((l) => { if (!told || l.q === q) l.old = 1; });
      s.tried = s.tried.map((m) => (m >= 0 ? 9 : m)); // 꽝이었던 가게도 이제는 진짜일 수 있어요
      s.grr = null; s.flip = told ? q : -1; emit(s, 'whim', { q: s.flip }); return true;
    }
  }
  return false;
}
function answer(s, yes, sweat, dazed = false) {
  const lie = yes !== isYes(s.truth, s.q);
  if (s.on.shade) sweat = false;
  const seen = s.on.lens && !s.on.shade;
  let veiled = false;
  if (sweat && s.veil) { sweat = false; s.veil = false; veiled = true; }
  s.log.push({ q: s.q, yes: +yes, sweat: +sweat, lie: +lie, proof: +!!seen, blk: s.blk });
  s.streak = lie ? s.streak + 1 : 0; s.ease = +(!!sweat && has(s, 'man', 'band'));
  const shade = s.on.shade; s.on.shade = 0; s.on.lens = 0;
  go(s, 'show');
  emit(s, 'ans', { yes: +yes, sweat: +sweat, proof: +!!seen, lie: +lie, shade: +!!shade, veiled: +veiled, dazed: +dazed });
}

function enter(s, i) {
  const c = s.pair[i], hit = c === s.truth;
  s.x = i ? 1 : -1;
  go(s, 'enter'); s.door = i;
  if (hit) { s.how = 'hit'; emit(s, 'hit', { c }); return; }
  s.tried[c] = match(c, s.truth);
  const free = s.safe; s.safe = false;
  if (!free) s.hearts--;
  if (has(s, 'crew', 'band')) s.hurt = s.blk + 1;
  emit(s, 'miss', { c, m: s.tried[c], free: +free, by: s.pull.man === s.x && s.pull.crew !== s.x ? 'man' : 'crew' });
}
function end(s, winner, how) { s.winner = winner; s.how = how; go(s, 'over'); emit(s, 'over', { winner, how }); }
function next(s) {
  if (s.blk + 1 >= BLOCKS) return end(s, 'man', 'time');
  s.blk++; s.x = 0; s.will = 0; s.pass = false; s.grr = null; s.shut = 0; s.st.man = s.st.crew = 1;
  s.on.candyM = s.on.candyC = 0;
  deal(s); go(s, 'walk');
  s.gift = rnd(s) < 0.62 ? { t: 3, y: rnd(s), by: '' } : null;
}

// 가게 앞 밀고 당기기: 두 사람의 힘을 더한 만큼 움직여요
export function tug(s, dt) {
  let v = 0;
  if (s.pull.crew !== s.dir) { s.dir = s.pull.crew; s.will = 0; } else if (s.dir) s.will += dt;
  for (const who of ['man', 'crew']) {
    const p = s.pull[who];
    v += p * power(s, who) * (s.st[who] > 0 ? 1 : 0.35);
    s.st[who] = p ? Math.max(0, s.st[who] - dt / hold(s, who)) : Math.min(1, s.st[who] + dt * 0.09);
  }
  if (s.pull.man && s.burst > 0) s.burst -= dt;
  s.x += v * dt;
  if (s.shut && s.x * s.shut > 0.55) s.x = 0.55 * s.shut;
}

export function step(s, dt) {
  if (s.phase === 'over') return;
  s.time += dt; s.pt -= dt;
  if (s.gift) { s.gift.t -= dt; if (s.gift.t <= 0) { s.gift = null; s.rev++; } }
  if (s.phase === 'shop') {
    tug(s, dt);
    if (s.pull.man && !s.tugged) { s.tugged = 1; emit(s, 'drag', { d: s.pull.man }); }
    if (Math.abs(s.x) >= 1) return enter(s, s.x > 0 ? 1 : 0);
  }
  if (s.pt > 0) return;
  if (s.phase === 'intro' || s.phase === 'walk') go(s, 'ask');
  else if (s.phase === 'ask') act(s, 'crew', 'ask', Math.floor(rnd(s) * 3));
  else if (s.phase === 'ans') answer(s, isYes(s.truth, s.q), false, true); // 멍하니 있으면 진심이 나와요
  else if (s.phase === 'show') { go(s, 'shop'); s.burst = 0.8; s.tugged = 0; s.pt = s.pd = T.shop + (can(s, 'crew', 'stay') ? 2 : 0) - (can(s, 'man', 'rush') ? 1.3 : 0) + (has(s, 'crew', 'watch') ? 0.7 : 0) - (has(s, 'man', 'watch') ? 0.7 : 0); }
  else if (s.phase === 'shop') { emit(s, 'by'); next(s); }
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
  if (s.gift) s.gift.t -= dt;
  if (s.phase === 'shop') { tug(s, dt); s.x = Math.max(-0.99, Math.min(0.99, s.x)); }
}
// 지금까지 들은 말을 취향별로 모아요: [아니 쪽, 응 쪽]
export function tally(s) {
  return TASTE.map((_, q) => {
    const o = [0, 0];
    for (const l of s.log) if (l.q === q && !l.old) o[l.proof && l.lie ? 1 - l.yes : l.yes] += l.proof ? 3 : l.sweat ? -0.5 : 1;
    return o;
  });
}
// 기록에 남길 점수
export function score(s, role) {
  if (role === 'crew') return s.winner === 'crew' ? s.hearts * 100 + (BLOCKS - 1 - s.blk) * 50 + 100 : 0;
  const fooled = s.log.filter((l) => l.lie && !l.sweat && !l.proof).length;
  return s.winner === 'man' ? (HEARTS - s.hearts) * 100 + fooled * 50 : fooled * 20;
}
