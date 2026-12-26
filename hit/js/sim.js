// '변덕쟁이 남자친구는 몇 번 옷을 갈아입을까?' 규칙. 화면을 모르는 순수 로직이에요 (힛 스테이 방식, 사용자 요청으로 규칙은 그대로).
// 한 라운드: 기본 코인 내기 → 여자친구가 참아 주는 횟수(5~12) → 카드 3장 받고 1장 공개 → 1차로 걸기 → 갈아입기(HIT)나 그만(STAY) → 2차로 걸기 → 공개
// 합이 한도를 넘지 않으면서 가장 가까운 사람이 코인을 모두 가져가요. 코인을 다 쓰면 탈락, 마지막 한 명이 이겨요.
// 숨긴 카드와 남은 더미는 규칙을 맡은 휴대폰만 알아요. 다른 사람(컴퓨터도)에게는 view()로 가린 것만 줘요.
import { POWER } from '../../js/goods.js';

export const COUNT = { 7: 1, 6: 2, 5: 3, 4: 4, 3: 5, 2: 6, 1: 7, '-1': 7 }; // 카드 35장
export const DECK = Object.entries(COUNT).flatMap(([v, n]) => Array(n).fill(+v));
export const COINS = 30, TURN = 30, PICK = 10, MIN = 2, MAX = 5, LOW = 5, HIGH = 12;
export const DEAL = 2.6, SHOW = 9; // 한도가 정해지는 시간, 같이 할 때 결과를 보는 시간

// 옷과 소품의 효과는 세 가지뿐이에요 (사용자 결정: 이기는 데는 거의 영향이 없는 것만): coin 처음 코인, time 고민할 시간, pick 공개할 카드를 고를 시간
const PROP = { shoes: 'coin1', battery: 'time5', clover: 'pick3', band: 'time3', watch: 'time5', pill: 'time-3', sun: 'pick2', hotpack: 'time5', bag: 'coin1 time5', cleats: 'time5', gloves: 'pick3', flats: 'time3', pad: 'time5 pick3', tag: 'pick2' };
export function perks(who, kit) {
  const out = { coin: 0, time: 0, pick: 0 };
  for (const w of [POWER.hit[who === 'man' ? 'man' : 'girl'][kit?.wear || ''], ...(kit?.props || []).map((k) => PROP[k])]) for (const p of (w || '').split(' ')) { const m = /^(coin|time|pick)(-?\d+)$/.exec(p); if (m) out[m[1]] += +m[2]; }
  return out;
}
export const anteOf = (round) => { const n = Math.ceil(round / 2); return n <= 8 ? n : 8 + 5 * (n - 8); }; // 1, 1, 2, 2, … 8, 8, 13, 13, 18, …
export const sum = (cards) => cards.reduce((a, b) => a + (b || 0), 0);

function rnd(s) { s.rs = (s.rs + 0x6d2b79f5) | 0; let t = Math.imul(s.rs ^ (s.rs >>> 15), 1 | s.rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export const live = (x) => !x.out; // 아직 코인이 있는 사람
export const inPlay = (x) => !x.out && !x.fold; // 이번 라운드에 남아 있는 사람
export const actives = (s) => s.seats.filter(inPlay);
const ev = (s, k, i, v) => { s.ev.push({ n: ++s.en, k, i, v }); if (s.ev.length > 24) s.ev.shift(); s.rev++; };
const after = (s, i, ok) => { for (let d = 1; d <= s.seats.length; d++) { const j = (i + d) % s.seats.length; if (ok(s.seats[j], j)) return j; } return -1; };

// seats: [{ id, name, who: 'man' | 'crew', wear, props, cpu: null | 'easy' | 'normal' | 'hard', tone }]
export function newGame(seed, seats, gid = 0) {
  const s = { g: gid, rs: seed | 0, round: 0, lead: 0, phase: 'deal', el: 0, time: 0, turn: -1, k: 0, b: 1, limit: 0, ante: 0, cap: 0, level: 0, pot: 0, win: [], got: 0, open: false, hold: false, winner: -1, rev: 1, en: 0, ev: [], deck: [],
    seats: seats.map((o) => { const p = perks(o.who, o), c = COINS + p.coin; return { id: o.id || '', name: o.name, who: o.who === 'man' ? 'man' : 'crew', wear: o.wear || '', props: o.props || [], cpu: o.cpu || null, tone: o.tone || 0, coins: c, base: c, bet: 0, fold: false, stay: false, did: false, raised: 0, out: 0, op: -1, nx: false, cards: [], tm: TURN + p.time, pk: PICK + p.pick, big: 0 }; }) };
  s.lead = (rnd(s) * seats.length) | 0; // 첫 라운드의 선은 추첨
  deal(s, true); return s;
}
function deal(s, same) { // same: 선을 넘기지 않아요 (첫 라운드, 다시 나누기)
  s.round++; if (!same) s.lead = after(s, s.lead, live);
  const on = s.seats.filter(live), d = [...DECK];
  for (let i = d.length - 1; i > 0; i--) { const j = (rnd(s) * (i + 1)) | 0; [d[i], d[j]] = [d[j], d[i]]; }
  s.cap = Math.min(...on.map((x) => x.coins)); s.ante = s.level = Math.min(anteOf(s.round), s.cap); s.limit = LOW + ((rnd(s) * (HIGH - LOW + 1)) | 0);
  for (const x of s.seats) { const up = live(x); x.base = x.coins; x.bet = up ? s.ante : 0; x.coins -= x.bet; x.cards = up ? d.splice(-3) : []; x.op = -1; x.fold = x.stay = x.did = x.nx = false; x.raised = 0; }
  s.pot = s.ante * on.length; s.deck = d; s.win = []; s.got = 0; s.open = false; s.turn = -1; s.phase = 'deal'; s.el = 0; s.k++; ev(s, 'deal', s.lead, s.limit);
}
// 방장이 나가서 다른 휴대폰이 규칙을 이어받을 때. 숨긴 카드를 모르니 이번 라운드만 처음부터 다시 나눠요
export function redeal(v, seed) {
  const s = structuredClone(v); s.rs = seed | 0; delete s.dk;
  if (s.phase === 'over') return s;
  if (s.phase === 'show') { s.deck = []; s.el = 0; return s; }
  for (const x of s.seats) x.coins = x.base;
  s.round--; deal(s, true); return s;
}

function turnTo(s, i) { s.turn = i; s.el = 0; s.k++; s.rev++; }
function startBet(s, b) {
  s.b = b; for (const x of s.seats) x.did = false;
  if (s.level >= s.cap) return b === 1 ? startHit(s) : showdown(s); // 더 걸 수 없으면 거는 단계를 건너뛰어요
  s.phase = 'bet'; ev(s, 'bet', -1, b); nextBet(s, s.lead - 1);
}
function nextBet(s, from) {
  if (actives(s).length < 2) return showdown(s);
  const i = after(s, (from + s.seats.length) % s.seats.length, (x) => inPlay(x) && (!x.did || x.bet < s.level));
  if (i >= 0) turnTo(s, i); else if (s.b === 1) startHit(s); else showdown(s);
}
function startHit(s) { s.phase = 'hit'; ev(s, 'hits'); nextHit(s, s.lead - 1); }
function nextHit(s, from) {
  const i = s.deck.length ? after(s, (from + s.seats.length) % s.seats.length, (x) => inPlay(x) && !x.stay) : -1;
  if (i >= 0) turnTo(s, i); else startBet(s, 2);
}
// 넘지 않은 사람 중 가장 가까운 사람. 모두 넘었으면 가장 적게 넘은 사람. 합이 같으면 카드가 많은 쪽, 그것도 같으면 나눠 가져요
export function best(list, limit) { // list: [{ cards }]
  const v = list.map((x) => { const d = limit - sum(x.cards); return (d >= 0 ? 1000 - d * 20 : d * 20) + x.cards.length; }), m = Math.max(...v);
  return list.filter((_, i) => v[i] === m);
}
function showdown(s) {
  const on = actives(s), n = s.seats.length; s.open = on.length > 1; s.turn = -1;
  const w = s.open ? best(on, s.limit) : on, order = (x) => (s.seats.indexOf(x) - s.lead + n) % n; w.sort((a, b) => order(a) - order(b));
  const share = Math.floor(s.pot / w.length); let rest = s.pot - share * w.length;
  for (const x of w) { const got = share + (rest-- > 0 ? 1 : 0); x.coins += got; x.big = Math.max(x.big, got); } // 나머지는 선에서 가장 가까운 사람부터 하나씩
  s.win = w.map((x) => s.seats.indexOf(x)); s.got = s.pot; s.pot = 0;
  const up = s.seats.filter((x) => live(x) && x.coins > 0).length; for (const x of s.seats) if (live(x) && x.coins <= 0) x.out = up + 1; // 같은 라운드에 탈락하면 같은 순위
  s.phase = 'show'; s.el = 0; s.k++; ev(s, 'show', s.win[0], s.got); for (const [i, x] of s.seats.entries()) if (x.out === up + 1) ev(s, 'out', i);
}
function next(s) {
  const on = s.seats.filter(live); if (on.length > 1) return deal(s);
  s.phase = 'over'; s.el = 0; s.winner = s.seats.indexOf(on[0]); s.k++; ev(s, 'over', s.winner);
}

// i번 자리가 하는 일. 규칙에 맞을 때만 true
export function act(s, i, k, v) {
  const x = s.seats[i]; if (!x) return false;
  if (k === 'next') { if (s.phase !== 'show' || x.nx) return false; x.nx = true; s.rev++; return true; }
  if (!inPlay(x)) return false;
  if (k === 'open') { if (s.phase !== 'open' || x.op >= 0 || !(v >= 0 && v < 3)) return false; x.op = v | 0; ev(s, 'open', i); return true; }
  if (s.turn !== i) return false;
  if (s.phase === 'bet') {
    const put = (to) => { const c = to - x.bet; x.coins -= c; s.pot += c; x.bet = to; };
    if (k === 'fold') { x.fold = true; ev(s, 'fold', i); }
    else if (k === 'call') { const c = s.level - x.bet; put(s.level); ev(s, c ? 'call' : 'check', i, c); }
    else if (k === 'raise') { v = Math.round(v); if (!(v > s.level && v <= s.cap)) return false; put(v); s.level = v; x.raised++; for (const y of s.seats) if (y !== x) y.did = false; ev(s, 'raise', i, v); }
    else return false;
    x.did = true; nextBet(s, i); return true;
  }
  if (s.phase === 'hit') {
    if (k === 'hit') { const c = s.deck.pop(); x.cards.push(c); ev(s, 'hit', i, c); } else if (k === 'stay') { x.stay = true; ev(s, 'stay', i); } else return false;
    nextHit(s, i); return true;
  }
  return false;
}
// 시간 흐르기. humans(): 결과를 다 봤다고 누를 수 있는 사람들의 자리
export function step(s, dt, humans = []) {
  if (s.phase === 'over') return; s.el += dt; s.time += dt;
  if (s.phase === 'deal' && s.el >= DEAL) { s.phase = 'open'; s.el = 0; s.k++; s.rev++; }
  else if (s.phase === 'open' && s.seats.every((x) => !live(x) || x.op >= 0)) startBet(s, 1);
  else if (s.phase === 'show' && (humans.length && humans.every((i) => s.seats[i].nx) ? s.el > 0.4 : s.el >= SHOW && !s.hold)) next(s);
}
// 시간을 넘긴 자리들. 컴퓨터가 대신 골라 줘요
export const late = (s, grace = 0) => (s.phase === 'open' ? s.seats.flatMap((x, i) => (live(x) && x.op < 0 && s.el > x.pk + grace ? [i] : [])) : (s.phase === 'bet' || s.phase === 'hit') && s.el > s.seats[s.turn].tm + grace ? [s.turn] : []);

// me번 자리에서 보이는 것만 남겨요. -1이면 모두에게 보이는 것만. 공개할 카드는 모두 고른 뒤에 한꺼번에 보여요
export function view(s, me = -1) {
  const { rs, deck, ...pub } = s;
  return { ...pub, dk: deck.length, seats: s.seats.map((x, i) => ({ ...x, cards: x.cards.map((c, j) => (i === me || (j === x.op && s.phase !== 'open') || j > 2 || (s.open && !x.fold) ? c : null)) })) };
}
