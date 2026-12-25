// 게임 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
// 길 위의 사람과 물건은 모두 '달린 거리'로만 정해져서, 두 휴대폰이 씨앗(seed)만 같으면 같은 길을 봐요.
import { OUTFITS } from '../../js/wardrobe.js';
import { ACE, check, hasPower, POWER } from '../../js/goods.js';

export const LIMIT = 58; // 약속 시간까지 (초)
export const LANES = 5; // 뛰는 길의 줄 수. 세 줄에서 넓혔어요 (사용자 요청: 뛸 공간을 크게)
export const SPOTS = 4; // 지하철과 버스 안에서 숨을 곳
export const RUG = 92; // 우산 자리의 앞뒤 반폭. 여기 있는 동안은 잔소리를 우산으로 막아요 (사용자 요청: 피할 곳을 더)
const MID = (LANES - 1) / 2;
export const COUNT_TIME = 3;
export const SPEED = 205;
export const HIDE_TIME = 4, REVEAL_TIME = 2.1, BOARD_TIME = 0.75, WAIT_TIME = 3.6;
export const PROPS = ['shoes', 'battery', 'clover', 'band', 'watch']; // 공통 소품. 옷 효과보다 작게
export const CAUGHT = 3; // 숨바꼭질에서 들키면 줄어드는 시간
export const MAX_CHARGE = 3;
export const NAG_FROM = 430;
export const DOOR = 44; // 문 앞이라고 봐주는 폭

export const JERSEYS = ['red', 'blue', 'green', 'yellow', 'purple']; // 길에서 줍는 유니폼. 하늘 유니폼은 샵에서 산 사람만 입어요
// 옷마다 나는 힘(0~1.12). 어느 옷에 어떤 힘이 있는지는 js/goods.js의 POWER.where에 있어요. 힘이 두 가지인 옷은 하나하나가 조금 약하고, 가장 센 옷(ACE)은 모두 조금 더 세요
//   뽀글이: fast 빠르기, jump 높이뛰기, tough 부딪힘 회복, coffee 커피 오래, shrug 잔소리 회복, magnet 아이템 끌기
//   여자친구: charge 잔소리 충전, zip 잔소리 빠르기, long 잔소리 여운, wave 큰소리, gift 아이템 자주, hint 숨바꼭질 힌트
const power = (who, wear, k) => { const p = POWER.where[who][wear]; return !hasPower(p, k) ? 0 : wear === ACE[who] ? 1.12 : p.includes(' ') ? 0.6 : 1; };
const can = (m, k) => Math.max(power('man', m.base, k), power('man', m.wear, k)); // 유니폼을 주워 입어도 처음 옷의 힘은 남아요
const gcan = (g, k) => power('girl', g.wear, k);
const mix = (a, b, q) => a + (b - a) * q;

export const SEGS = [
  { k: 'run', place: 'town', len: 3000, end: 'train' },
  { k: 'hide', veh: 'train' },
  { k: 'run', place: 'city', len: 2800, end: 'bus' },
  { k: 'hide', veh: 'bus' },
  { k: 'run', place: 'cafe', len: 3300, end: 'goal' },
];
const MAP = [[0, 0.27], [0.27, 0.38], [0.38, 0.64], [0.64, 0.75], [0.75, 1]];
export function progress(s) {
  const [a, b] = MAP[s.seg], g = SEGS[s.seg];
  const q = g.k === 'run' ? s.d / (g.len + (g.end === 'goal' ? 0 : 700)) : 1 - s.pt / (s.phase === 'hide' ? HIDE_TIME + REVEAL_TIME : REVEAL_TIME * 3);
  return a + (b - a) * Math.max(0, Math.min(1, q));
}

export const DOORS = [240, 500, 760, 1020]; // 승강장이 시작된 뒤 지하철 문까지의 거리
const TRAIN_END = 1110;
const BUS_AHEAD = 300, BUS_RATE = 0.5, BUS_END = 760; // 버스는 느릿느릿 출발해요
// 지금 뛰어들 수 있는 문이 얼마나 앞에 있는지 (없으면 null)
export function doorOff(s) {
  const g = SEGS[s.seg], p = s.d - g.len;
  if (g.k !== 'run' || p < -500) return null;
  if (g.end === 'train') { for (const q of DOORS) if (q - p > -DOOR) return q - p; return null; }
  if (g.end === 'bus') { const o = BUS_AHEAD - Math.max(0, p) * BUS_RATE - Math.min(0, p); return o > -DOOR ? o : null; }
  return null;
}

// ───────────── 난수와 길 만들기 ─────────────
export function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// hw: 앞뒤 반폭, h: 뛰어넘어야 하는 높이, f: 마주 오는 빠르기, stun: 부딪히면 멈추는 시간
export const KINDS = {
  walk: { hw: 11, h: 46, f: 0.28, stun: 0.75 },
  phone: { hw: 11, h: 46, f: 0.12, stun: 0.75 },
  couple: { hw: 12, h: 46, f: 0.16, stun: 0.8 },
  dog: { hw: 22, h: 46, f: 0.2, stun: 0.75 },
  rider: { hw: 15, h: 50, f: 1.15, stun: 0.95 },
  stall: { hw: 28, h: 60, f: 0, stun: 0.8 },
  sign: { hw: 10, h: 44, f: 0, stun: 0.7 },
  stand: { hw: 11, h: 46, f: 0, stun: 0.7 },
  pillar: { hw: 13, h: 99, f: 0, stun: 0.8 },
  cone: { hw: 9, h: 12, f: 0, stun: 0.55, low: 1 },
  puddle: { hw: 20, h: 3, f: 0, stun: 0.5, low: 1 },
  scoot: { hw: 20, h: 12, f: 0, stun: 0.6, low: 1 },
  bags: { hw: 13, h: 14, f: 0, stun: 0.55, low: 1 },
  doves: { hw: 16, h: 10, f: 0, stun: 0.4, low: 1 },
  bar: { hw: 8, h: 14, f: 0, stun: 0.6, low: 1 },
  case: { hw: 11, h: 14, f: 0, stun: 0.55, low: 1 },
  wet: { hw: 9, h: 13, f: 0, stun: 0.5, low: 1 },
};
export const ITEMS = ['coffee', 'buds', 'flower', 'jersey'];

const cache = new Map();
export function track(seed, seg) {
  const key = seed + ':' + seg;
  if (cache.has(key)) return cache.get(key);
  const g = SEGS[seg], out = [];
  if (g.k !== 'run') return out;
  const r = rng(seed * 7 + seg * 1009), pick = (a) => a[(r() * a.length) | 0];
  let id = 1;
  const put = (k, x, lane, o = {}) => out.push({ id: id++, k, x, lane, span: 1, v: (r() * 1000) | 0, ...o });
  const TALL = ['walk', 'walk', 'walk', 'dog', 'sign'], LOW = ['cone', 'puddle', 'scoot', 'bags', 'doves'];
  const itemBag = [];
  const item = (x, lane) => {
    if (!itemBag.length) itemBag.push(...['jersey', 'coffee', 'flower', 'buds', 'coffee'].sort(() => r() - 0.5));
    const k = seg === 0 && !out.some((e) => e.item) ? 'jersey' : itemBag.pop();
    put(k, x, lane, { item: 1, j: pick(JERSEYS) });
  };
  const lanes = () => { const a = [0, 1, 2, 3, 4]; for (let i = LANES - 1; i > 0; i--) { const j = (r() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const near = () => (r() - 0.5) * 44;
  let x = 400, n = 0, last = '', extra = (r() * 3) | 0;
  const hard = seg / 4;
  while (x < g.len - 90) { // 한 무리마다 적어도 두 줄은 비워 둬요
    const [a, b, c, d] = lanes();
    let t = n < 2 ? (n ? 'low' : 'one') : pick(['two', 'two', 'three', 'mix', 'mix', 'couple', 'phone', 'rider', 'stall', 'bar', 'low3']);
    if (t === last) t = pick(['two', 'mix', 'low3']);
    last = t;
    if (t === 'one') put(pick(TALL), x, a);
    else if (t === 'low') { put(pick(LOW), x, a); put(pick(LOW), x + near(), b); }
    else if (t === 'two') { put(pick(TALL), x, a); put(pick(TALL), x + near(), b); if (r() < 0.5) put(pick(LOW), x + near(), c); }
    else if (t === 'three') { put(pick(TALL), x, a); put(pick(TALL), x + near(), b); put(pick(TALL), x + near(), c); }
    else if (t === 'mix') { put(pick(TALL), x, a); put(pick(LOW), x + near(), b); put(pick(LOW), x + near(), c); if (r() < 0.25 + hard * 0.3) put(pick(LOW), x + near(), d); }
    else if (t === 'couple') { const l = Math.min(a, LANES - 2), o = [0, 1, 2, 3, 4].filter((q) => q < l || q > l + 1); put('couple', x, l, { span: 2 }); put(pick(r() < 0.5 ? TALL : LOW), x + near(), pick(o)); }
    else if (t === 'phone') { const v = a === 0 ? 1 : a === LANES - 1 ? -1 : r() < 0.5 ? 1 : -1, o = [0, 1, 2, 3, 4].filter((q) => Math.abs(q - a) > 1); put('phone', x, a, { drift: v }); put(pick(LOW), x + near(), pick(o)); }
    else if (t === 'rider') { put('rider', x + 60, a); put(pick(TALL), x, b); x += 30; }
    else if (t === 'stall') { const l = r() < 0.5 ? 0 : LANES - 1, o = l ? -1 : 1; put('stall', x, l); put(pick(LOW), x + 6, l + o); put(pick(TALL), x + near(), l + o * (2 + ((r() * 2) | 0))); }
    else if (t === 'bar') put('bar', x, (r() * (LANES - 2)) | 0, { span: 3 });
    else { put(pick(LOW), x, a); put(pick(LOW), x + near(), b); put(pick(LOW), x + near(), c); }
    const gap = 262 - hard * 34 + r() * 60;
    if (n) { const l = (r() * LANES) | 0, q = extra++ % 4; if (q === 0) put('rug', x + gap * 0.5, l, { rug: 1 }); else if (q === 2) item(x + gap * 0.5, l); } // 우산 자리와 선물이 번갈아, 어쩌다 하나씩
    x += gap; n++;
  }
  if (g.end === 'train') {
    DOORS.forEach((q, i) => {
      const X = g.len + q;
      if (i) put('stand', X - 130, 0);
      if (i) put(pick(['stand', 'pillar']), X - 60 - r() * 40, 2 + ((r() * 3) | 0));
      put(pick(['case', 'wet', 'stand']), X - 150 + r() * 70, 1 + ((r() * 4) | 0));
    });
  }
  if (g.end === 'bus') {
    put('stand', g.len + 90, 0); put('stand', g.len + 104, 1); put('case', g.len + 120, 3);
    put('bags', g.len + 300, 2); put('stand', g.len + 310, 0); put('stand', g.len + 290, 4);
    put('cone', g.len + 470, 1); put('sign', g.len + 480, 2); put('sign', g.len + 460, 4);
  }
  out.sort((p, q) => p.x - q.x);
  if (cache.size > 24) cache.clear();
  cache.set(key, out);
  return out;
}
const smooth = (q) => { const t = Math.max(0, Math.min(1, q)); return t * t * (3 - 2 * t); };
export const offOf = (e, d) => (e.x - d) * (1 + (KINDS[e.k]?.f || 0));
export const laneOf = (e, off) => (e.drift ? e.lane + e.drift * smooth((250 - off) / 130) : e.lane);

// ───────────── 상태 ─────────────
// 차림: { wear: 옷 id, props: [소품 id] }
const has = (c, p) => c.props.includes(p);
export function newGame(seed = 1 + ((Math.random() * 1e9) | 0), gearM = null, gearG = null) {
  const M = check('man', gearM), G = check('girl', gearG), limit = LIMIT + (has(M, 'watch') ? 1 : 0) - (has(G, 'watch') ? 1 : 0);
  return {
    seed, phase: 'count', pt: COUNT_TIME, time: limit, limit, winner: null, seg: 0, d: 0, got: [],
    man: { lane: MID, y: MID, z: 0, vz: 0, spd: 0, stun: 0, reply: 0, boost: 0, mute: 0, inv: 0, cover: 0, wish: 0, base: M.wear, wear: M.wear, props: M.props }, // base: 처음 옷, wear: 지금 보이는 옷
    girl: { charge: 1, wave: 5, mega: 0, calm: 0, wear: G.wear, props: G.props, gift: null, next: 6, gid: 1 },
    nags: [], nid: 1, hide: null, rs: (seed ^ 0x5bd1e995) | 0,
    stat: { bump: 0, nag: 0, dodge: 0, caught: 0, item: 0, miss: 0 },
    ev: [], evn: 0,
  };
}
function rnd(s) { const f = rng(s.rs); const v = f(); s.rs = (s.rs + 0x6d2b79f5) | 0; return v; }
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 14) s.ev.shift(); }

export const canJump = (s) => s.man.z <= 0 && s.man.stun <= 0 && s.phase === 'run';
const J = { v: 250, g: 960 }, JB = { v: 345, g: 800 }; // 보통 폴짝, 높이뛰기
export const grav = (m) => { const q = can(m, 'jump'); return { v: mix(J.v, JB.v, q), g: mix(J.g, JB.g, q) }; };
export const waveCd = (g) => mix(10, 7.4, gcan(g, 'wave'));
const chargeRate = (g) => 1 / mix(2, 1.55, gcan(g, 'charge')) * (has(g, 'battery') ? 1.14 : 1);
const nagSpeed = (g) => mix(365, 440, gcan(g, 'zip')) * (has(g, 'shoes') ? 1.07 : 1);
const perk = (m) => 1.6 * can(m, 'coffee') + (has(m, 'battery') ? 0.6 : 0); // 커피 힘이 더 가는 시간
export const speedNow = (m) => SPEED * (1 + 0.06 * can(m, 'fast')) * (has(m, 'shoes') ? 1.02 : 1) * (m.boost > 0 ? 1.4 : 1) * (m.reply > 0 ? 0.3 : 1);

function nextSeg(s) {
  s.seg++; s.d = 0; s.got = []; s.nags = [];
  const m = s.man; m.lane = m.y = MID; m.z = m.vz = 0; m.stun = m.reply = m.cover = 0;
  if (SEGS[s.seg].k === 'hide') { s.phase = 'hide'; s.pt = HIDE_TIME; s.hide = { m: null, g: null, hit: null, x: null }; emit(s, 'hide', { v: SEGS[s.seg].veh }); }
  else { s.phase = 'run'; s.pt = 0; s.hide = null; emit(s, 'seg', { i: s.seg }); }
}
function finish(s, winner) { s.phase = 'over'; s.winner = winner; s.pt = 0; s.nags = []; emit(s, 'over', { winner }); }

// 여자친구가 하는 일. a: 'msg'(줄 l로 "어디야?"), 'wave'("대체 언제와?!"), 'gift'(아이템 줍기), 'spot'(숨은 곳 l 찍기)
export function girlAct(s, a, l) {
  const g = s.girl;
  if (a === 'spot') { if (s.phase === 'hide' && l >= 0 && l < SPOTS) { s.hide.g = l; return true; } return false; }
  if (s.phase !== 'run') return false;
  if (a === 'gift') {
    const q = g.gift; if (!q) return false;
    g.gift = null;
    if (q.k === 'boba') g.charge = MAX_CHARGE; else if (q.k === 'mega') g.mega = 1;
    else s.nags.push({ id: s.nid++, k: 'dove', lane: s.man.lane, span: 1, off: NAG_FROM });
    emit(s, 'gift', { i: q.k }); return true;
  }
  if (g.calm > 0) return false;
  if (a === 'msg') {
    if (g.charge < 1 || !(l >= 0 && l < LANES)) return false;
    g.charge -= 1;
    const span = g.mega ? 2 : 1, lane = span === 2 ? Math.min(LANES - 2, l) : l; g.mega = 0;
    s.nags.push({ id: s.nid++, k: 'msg', lane, span, off: NAG_FROM });
    emit(s, 'send', { l: lane, sp: span }); return true;
  }
  if (a === 'wave') {
    if (g.wave > 0) return false;
    g.wave = waveCd(g);
    const lane = Math.max(0, Math.min(LANES - 3, s.man.lane - 1)); // 남자친구가 있는 줄을 가운데로 세 줄. 두 칸 옆으로 피하거나 폴짝 넘어요
    s.nags.push({ id: s.nid++, k: 'wave', lane, span: 3, off: NAG_FROM });
    emit(s, 'wave', { l: lane }); return true;
  }
  return false;
}
export const manSpot = (s, l) => { if (s.phase === 'hide' && l >= 0 && l < SPOTS) s.hide.m = l; };

function moveMan(s, dt) {
  const m = s.man;
  for (const k of ['stun', 'reply', 'boost', 'mute', 'inv', 'cover']) m[k] = Math.max(0, m[k] - dt);
  m.y += Math.max(-dt * 7.2, Math.min(dt * 7.2, m.lane - m.y));
  if (m.z > 0 || m.vz > 0) { m.z += m.vz * dt; m.vz -= grav(m).g * dt; if (m.z <= 0) { m.z = 0; m.vz = 0; } }
  const go = s.phase === 'run' && m.stun <= 0 ? speedNow(m) : 0;
  m.spd += (go - m.spd) * (1 - Math.exp(-dt * (go > m.spd ? 5.5 : 22)));
}
const overlap = (y, lane, span) => y > lane - 0.6 && y < lane + span - 1 + 0.6;

// 한 걸음. inp: {up, down} (누른 순간만 true). 판정은 남자친구 쪽 휴대폰이 맡아요
// 조작은 위와 아래 둘뿐이에요 (사용자 요청). 움직이면 저절로 폴짝 뛰어서, 떠 있는 동안 낮은 물건과 "대체 언제와?!"를 넘어요.
// 맨 윗줄에서 위, 맨 아랫줄에서 아래를 누르면 제자리에서 뛰어요
export function step(s, inp, dt) {
  const m = s.man, g = s.girl, seg = SEGS[s.seg];
  const up = inp.up, down = inp.down;
  inp.up = inp.down = false;
  if (s.phase === 'over') { moveMan(s, dt); return; }
  if (s.phase === 'count') { s.pt -= dt; if (s.pt <= 0) { s.phase = 'run'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase === 'board') { s.pt -= dt; moveMan(s, dt); if (s.pt <= 0) nextSeg(s); return; }
  if (s.phase === 'hide') {
    const was = s.pt; s.pt -= dt;
    const h = s.hide;
    if (gcan(g, 'hint') && was > 1.7 && s.pt <= 1.7) { const o = [0, 1, 2, 3].filter((i) => i !== h.m); h.x = o[(rnd(s) * o.length) | 0]; emit(s, 'hint', { l: h.x }); }
    if (s.pt <= 0) {
      if (h.m === null) h.m = (rnd(s) * SPOTS) | 0;
      if (h.g === null) h.g = (rnd(s) * SPOTS) | 0;
      h.hit = h.m === h.g; s.phase = 'reveal'; s.pt = REVEAL_TIME;
      if (h.hit) { s.stat.caught++; s.time = Math.max(0.5, s.time - CAUGHT); }
      emit(s, 'reveal', { hit: h.hit });
    }
    return;
  }
  if (s.phase === 'reveal') {
    s.pt -= dt;
    if (s.pt <= 0) { const hit = s.hide.hit; nextSeg(s); if (!hit) m.boost = 2 + perk(m) * 0.6; }
    return;
  }

  // 여기부터 run, wait
  s.time = Math.max(0, s.time - dt);
  if (s.time <= 0) return finish(s, 'girl');
  if (s.phase === 'wait') {
    s.pt -= dt; moveMan(s, dt);
    if (s.pt <= 0) { s.phase = 'board'; s.pt = BOARD_TIME; emit(s, 'board', { v: seg.end }); }
    return;
  }

  // 여자친구 쪽 충전과 아이템
  if (g.calm > 0) g.calm = Math.max(0, g.calm - dt);
  else { g.charge = Math.min(MAX_CHARGE, g.charge + dt * chargeRate(g)); g.wave = Math.max(0, g.wave - dt); }
  if (g.gift) { g.gift.t -= dt; if (g.gift.t <= 0) g.gift = null; }
  else if ((g.next -= dt) <= 0) { g.next = mix(9, 5, gcan(g, 'gift')) - (has(g, 'clover') ? 2 : 0) + rnd(s) * 3; g.gift = { id: g.gid++, k: ['boba', 'mega', 'dove'][(rnd(s) * 3) | 0], t: 4.5 }; emit(s, 'spawn'); }

  // 달리기
  const door = doorOff(s), atDoor = door !== null && Math.abs(door) < DOOR && m.y < 0.45;
  s.swift = Math.max(0, (s.swift || 0) - dt); if (up || down) s.swift = 0.55; // 방금 줄을 바꿨으면 아슬아슬하게 피한 것
  m.wish = Math.max(0, m.wish - dt);
  if (up || down) { m.wish = 0.16; m.lane = Math.max(0, Math.min(LANES - 1, m.lane + (down ? 1 : 0) - (up ? 1 : 0))); } // 조금 일찍 눌러도 땅에 닿자마자 뛰어요
  if (m.wish > 0 && canJump(s)) { m.wish = 0; m.vz = grav(m).v; m.z = 0.01; emit(s, 'jump'); }
  moveMan(s, dt);
  s.d += m.spd * dt;
  if (atDoor && m.z > 0) { s.phase = 'board'; s.pt = BOARD_TIME; s.nags = []; emit(s, 'board', { v: seg.end }); return; }
  const past = s.d - seg.len;
  if (seg.end === 'goal' && past >= 0) return finish(s, 'man');
  if ((seg.end === 'train' && past > TRAIN_END) || (seg.end === 'bus' && past > BUS_END)) {
    s.phase = 'wait'; s.pt = WAIT_TIME; s.nags = []; s.stat.miss++; m.lane = 0; emit(s, 'miss', { v: seg.end }); return;
  }

  // 부딪히기와 줍기
  for (const e of track(s.seed, s.seg)) {
    const off = offOf(e, s.d);
    if (off > 60 + (e.rug ? 40 : 0)) { if (e.x - s.d > 160) break; continue; }
    if (off < -60 - (e.rug ? 40 : 0) || s.got.includes(e.id)) continue;
    const lane = laneOf(e, off);
    if (e.rug) { if (Math.abs(e.x - s.d) < RUG && Math.abs(m.y - e.lane) < 0.6) { if (m.cover <= 0) emit(s, 'cover'); m.cover = 0.35; } continue; }
    if (e.item) {
      const pull = can(m, 'magnet'), wide = Math.max(mix(0.62, 1.7, pull), has(m, 'clover') ? 0.95 : 0);
      if (Math.abs(off) < Math.max(mix(24, 34, pull), has(m, 'clover') ? 29 : 0) && Math.abs(m.y - lane) < wide) take(s, e);
      continue;
    }
    const K = KINDS[e.k];
    if (m.inv > 0 || Math.abs(off) > K.hw + 7 || !overlap(m.y, lane, e.span) || m.z > K.h) continue;
    s.got.push(e.id); s.stat.bump++;
    m.stun = K.stun * (1 - 0.5 * can(m, 'tough')) * (has(m, 'band') ? 0.9 : 1); m.inv = m.stun + 0.9; m.spd *= 0.2; m.reply = 0; m.boost = 0;
    emit(s, 'bump', { i: e.k, id: e.id });
  }

  // 잔소리
  const v = nagSpeed(g);
  for (const q of s.nags) {
    const was = q.off; q.off -= v * dt;
    if (q.done || was < -20 || q.off > 14) continue;
    if (!overlap(m.y, q.lane, q.span)) { if (q.off < -12) { q.done = 1; s.stat.dodge++; if (s.swift > 0) emit(s, 'dodge'); } continue; }
    if (m.z > (q.k === 'msg' ? 52 : 9)) { if (q.off < -12) { q.done = 1; s.stat.dodge++; emit(s, 'dodge'); } continue; }
    if (q.off < -14 || m.inv > 0) continue;
    q.done = 1;
    if (m.cover > 0) { s.stat.dodge++; emit(s, 'block'); continue; }
    if (m.mute > 0) { emit(s, 'mute'); continue; }
    const long = (1 + 0.4 * gcan(g, 'long')) * (1 - 0.5 * can(m, 'shrug')) * (has(m, 'band') ? 0.92 : 1);
    s.stat.nag++; m.boost = 0;
    if (q.k === 'msg') { m.reply = 1.5 * long; m.inv = m.reply * 0.5; emit(s, 'nag'); }
    else if (q.k === 'wave') { m.stun = 1.1 * long; m.inv = m.stun + 0.6; m.spd *= 0.2; emit(s, 'boom'); }
    else { m.stun = 0.5; m.inv = 1.2; m.spd *= 0.3; emit(s, 'bump', { i: 'doves' }); }
  }
  s.nags = s.nags.filter((q) => q.off > -160 && !(q.done && q.k === 'msg' && q.off > -14));
}
function take(s, e) {
  const m = s.man;
  s.got.push(e.id); s.stat.item++;
  if (e.k === 'coffee') m.boost = Math.max(m.boost, 2.4 + perk(m));
  if (e.k === 'buds') m.mute = 4.5;
  if (e.k === 'flower') s.girl.calm = has(s.girl, 'band') ? 2.6 : 3.5;
  if (e.k === 'jersey') { m.wear = e.j; m.boost = Math.max(m.boost, 1.2); }
  emit(s, 'item', { i: e.k, j: e.j, l: e.lane });
}

// 여자친구 쪽 화면용: 판정 없이 다음 소식이 올 때까지 부드럽게 흘려보내기
export function coast(s, dt) {
  const m = s.man, g = s.girl;
  if (['count', 'board', 'hide', 'reveal', 'wait'].includes(s.phase)) s.pt = Math.max(0, s.pt - dt);
  if (s.phase === 'run' || s.phase === 'wait') s.time = Math.max(0, s.time - dt);
  if (s.phase !== 'count') moveMan(s, dt);
  if (s.phase !== 'run') return;
  const lead = s.lead || 0, fix = lead * (1 - Math.exp(-dt * 10));
  s.lead = lead - fix; s.d += m.spd * dt + fix;
  for (const q of s.nags) q.off -= nagSpeed(g) * dt;
  if (g.calm > 0) g.calm = Math.max(0, g.calm - dt);
  else { g.charge = Math.min(MAX_CHARGE, g.charge + dt * chargeRate(g)); g.wave = Math.max(0, g.wave - dt); }
  if (g.gift) { g.gift.t -= dt; if (g.gift.t <= 0) g.gift = null; }
}

// ───────────── 통신용 압축 ─────────────
const no = (who, k) => OUTFITS[who].findIndex((o) => o.k === k), kOf = (who, n) => OUTFITS[who][n]?.k || ''; // 옷은 번호로
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
export function pack(s) {
  const m = s.man, g = s.girl, h = s.hide;
  return {
    p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, sg: s.seg, d: r1(s.d), o: s.got.slice(-14),
    m: [m.lane, r2(m.y), r1(m.z), r1(m.vz), r1(m.spd), r2(m.stun), r2(m.reply), r2(m.boost), r2(m.mute), r2(m.inv), no('man', m.wear), r2(m.cover)],
    g: [r2(g.charge), r2(g.wave), g.mega, r2(g.calm), no('crew', g.wear), r1(g.next), g.gid], q: g.gift ? [g.gift.id, g.gift.k, r1(g.gift.t)] : 0,
    n: s.nags.map((q) => [q.id, q.k, q.lane, q.span, r1(q.off), q.done || 0]), ni: s.nid, rs: s.rs,
    // 숨은 곳은 결과가 나온 뒤에만 알려 줘요
    h: h ? [h.hit === null ? null : h.m, h.g, h.hit, h.x] : 0,
    s: Object.values(s.stat), e: s.ev.slice(-6),
  };
}
export function apply(s, r) {
  const jump = s.seg !== r.sg || s.phase !== r.p;
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.seg = r.sg; s.got = r.o; s.rs = r.rs; s.nid = r.ni;
  if (jump || Math.abs(r.d - s.d) > 160) { s.d = r.d; s.lead = 0; } else s.lead = r.d - s.d;
  const m = s.man, v = r.m, y = m.y;
  [m.lane, m.y, m.z, m.vz, m.spd, m.stun, m.reply, m.boost, m.mute, m.inv] = v; m.wear = kOf('man', v[10]); m.cover = v[11];
  if (!jump && Math.abs(y - m.y) < 1.2) m.y = y + (m.y - y) * 0.5;
  const g = s.girl; let dr;
  [g.charge, g.wave, g.mega, g.calm, dr, g.next, g.gid] = r.g; g.wear = kOf('crew', dr);
  g.gift = r.q ? { id: r.q[0], k: r.q[1], t: r.q[2] } : null;
  s.nags = r.n.map(([id, k, lane, span, off, done]) => ({ id, k, lane, span, off, done }));
  s.hide = r.h ? { m: r.h[0], g: r.h[1], hit: r.h[2], x: r.h[3] } : null;
  Object.keys(s.stat).forEach((k, i) => { s.stat[k] = r.s[i]; });
}
