// '이상한거 봤어 안봤어' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요. 무궁화 꽃이 피었습니다를 방 안에서 해요.
//   몰래 보는 쪽(look): 누르면 휙! 돌아보고, 누르고 있는 동안 계속 노려봐요. 떼면 다시 화면을 봐요. 돌아본 동안 상대가 움직이면 바로 이겨요 (처음으로 돌아가지 않아요, 사용자 결정).
//     영상은 화면을 보고 있을 때만 흘러가고, 끝까지 다 보면 이겨요. 그래서 자꾸 돌아보면 안전하지만 영상이 안 끝나요.
//     돌아보면 목이 뻐근해져요(e, 휙 몇 번을 할 수 있는지). 화면을 보면 다시 차요. 쉬었다가 연달아 휙! 휙! 속일 수 있어요.
//   다가가는 쪽(sneak): 누르고 있으면 걷고, 떼면 멈춰요. 오래 누를수록 빨라지고, 빠를수록 늦게 멈추고 발소리도 커요. 의자까지 가면 뒤통수를 톡! 이겨요.
// 심판은 언제나 다가가는 쪽 휴대폰이 맡아요. 돌아보는 모습을 자기 화면에서 보고 멈추니, 인터넷이 느려도 억울하지 않아요.
import { POWER, hasPower, side } from '../../js/goods.js';

export const LEN = 31, ROUND = 30, LAST = 8, HOT = 12; // LEN: 문에서 의자까지 몇 걸음인지, ROUND: 영상이 몇 초짜리인지, HOT: 핫팩이 따끈해지는 남은 시간
export const TURN = 0.82, LOOK = 0.45, BACK = 0.25; // 휙 도는 시간(이때는 움직여도 괜찮아요), 톡 눌렀을 때 보는 시간, 다시 화면으로
export const NECK = 3, REST = 1.45, STARE = 1; // 목 힘: 휙 몇 번까지 모이는지, 휙 한 번이 다시 차는 시간, 노려보는 동안 1초에 닳는 힘
const WOB = 0.48; // 도는 시간은 그때그때 조금 달라요. 그래서 손이 빨라도 방심할 수 없고, 느려도 기회가 있어요
export const PACE = 3.3, UP = 1.2, DOWN = 0.54, WALK = 1.55; // 가장 빠른 걸음(1초에 몇 걸음), 다 빨라지는 데 걸리는 시간, 가장 빠를 때 멈추는 데 걸리는 시간, 살금살금 걸음(금방 이만큼 걷고, 여기까지는 거의 바로 멈춰요)
export const SLIP = 0.9, QUIET = 0.5; // 이보다 느리면 멈춘 것으로 쳐요, 이보다 작으면 발소리가 안 들려요 (살금살금은 조용해요)
export const NEAR = 0.68; // 길의 이만큼을 오면 몰래 보는 쪽의 등골이 오싹해요
export const COUNT_TIME = 3, THROWN = 1.3, FLEE = 2; // 한 번 봐주기: 통! 튕기면 물러나는 걸음, 들킬 뻔하면 물러나는 걸음
export const ROLES = ['look', 'sneak'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r2 = (v) => Math.round(v * 100) / 100;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

// 옷의 힘은 js/goods.js의 POWER.peek 하나예요. 같은 힘도 역할마다 하는 일이 달라요:
//           다가가는 쪽              몰래 보는 쪽
//   fast    걸음이 빨라요            더 빨리 휙 돌아요
//   time    시간이 2초 늘어요        영상이 2초 일찍 끝나요
//   hold    금방 멈춰요              바닥이 미끌, 상대가 늦게 멈춰요
//   ear     발소리가 작아요          발소리가 크게 들려요
//   head    몇 걸음 앞에서 시작      상대가 몇 걸음 뒤에서 시작
//   save    한 번은 안 들켜요        한 번은 튕겨 내요
const newChar = (role, o) => {
  const c = { role, who: o?.who || (role === 'look' ? 'man' : 'crew'), wear: o?.wear || '', props: o?.props || [] };
  c.perk = POWER.peek[side(c.who)][c.wear] || ''; c.save = pw(c, 'save') ? 1 : 0;
  return Object.assign(c, role === 'look' ? { st: 'watch', t: 0, T: 1, e: NECK, n: 0, on: false, let: false } : { d: 0, v: 0, stun: 0 }); // on: 아직 누르고 있어요, let: 이번에는 눈감아 줬어요
};

// cfg: { look: { who, wear, props }, sneak: { who, wear, props } }
export function newGame(seed, cfg = {}) {
  const look = newChar('look', cfg.look), sneak = newChar('sneak', cfg.sneak);
  const s = { id: seed | 0, phase: 'count', pt: COUNT_TIME, time: 0, round: 0, winner: null, why: '', seed: seed | 0, look, sneak, itch: 4, ev: [], evn: 0 };
  s.round = s.time = ROUND + (pw(sneak, 'time') ? 2 : 0) + (prop(sneak, 'watch') ? 2 : 0) - (pw(look, 'time') ? 2 : 0) - (prop(look, 'watch') ? 2 : 0) + (prop(sneak, 'pad') ? 2.5 : 0) - (prop(look, 'pad') ? 2.5 : 0);
  s.len = LEN + (pw(look, 'head') ? 2 : 0) + (prop(look, 'clover') ? 1 : 0) + (prop(look, 'bag') ? 2 : 0); // 방이 이만큼 더 길어요
  sneak.d = (pw(sneak, 'head') ? 2 : 0) + (prop(sneak, 'clover') ? 1 : 0);
  return s;
}
export function rnd(s) { // 작은 난수 생성기 (mulberry32)
  s.seed = (s.seed + 0x6d2b79f5) | 0;
  let t = Math.imul(s.seed ^ (s.seed >>> 15), 1 | s.seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 14) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
const early = (s, c) => s.round - s.time < 8 && prop(c, 'cleats'); // 축구화는 처음 8초에 힘이 나요
const late = (s, c) => s.time <= HOT && prop(c, 'hotpack');
export const paceOf = (s) => PACE * (pw(s.sneak, 'fast') ? 1.1 : 1) * (prop(s.sneak, 'shoes') ? 1.06 : 1) * (prop(s.sneak, 'pill') ? 0.97 : 1) * (late(s, s.sneak) ? 1.15 : 1) * (early(s, s.sneak) ? 1.15 : 1);
const downOf = (s) => /* 상대가 돌아볼 때만 */ DOWN * (pw(s.sneak, 'hold') ? 0.85 : 1) * (prop(s.sneak, 'band') ? 0.92 : 1) * (pw(s.look, 'hold') ? 1.15 : 1) * (prop(s.look, 'band') ? 1.06 : 1) * (prop(s.sneak, 'gloves') ? 0.9 : 1) * (prop(s.look, 'gloves') ? 1.08 : 1) * (prop(s.sneak, 'tag') ? 0.93 : 1) * (prop(s.look, 'tag') ? 1.05 : 1);
const turnOf = (s) => TURN * (pw(s.look, 'fast') ? 0.94 : 1) * (prop(s.look, 'shoes') ? 0.97 : 1) * (prop(s.sneak, 'sun') ? 1.03 : 1);
export const restOf = (s) => REST * (prop(s.look, 'battery') ? 0.9 : 1) * (prop(s.look, 'sun') ? 0.93 : 1) * (prop(s.look, 'pill') ? 1.04 : 1) * (late(s, s.look) ? 0.8 : 1) * (early(s, s.look) ? 0.8 : 1) * (prop(s.look, 'flats') ? 0.95 : 1) * (prop(s.sneak, 'battery') ? 1.1 : 1);
// 몰래 보는 쪽에 들리는 발소리 0~1.4. 살살 걸으면 안 들려요
export const loud = (s) => (s.sneak.v / paceOf(s)) * (pw(s.sneak, 'ear') ? 0.75 : 1) * (prop(s.sneak, 'bag') ? 0.75 : 1) * (prop(s.sneak, 'flats') ? 0.8 : 1) * (pw(s.look, 'ear') ? 1.5 : 1);
export const heard = (s) => loud(s) > QUIET * (pw(s.look, 'ear') ? 1.35 : 1);
// 등골이 오싹: 가까이 오면 몰래 보는 쪽이 두근두근해요. 0(아직 멀어요) ~ 1(바로 뒤)
export const chill = (s) => { const from = NEAR + (pw(s.sneak, 'ear') ? 0.08 : 0) - (pw(s.look, 'ear') ? 0.15 : 0); return clamp((s.sneak.d / s.len - from) / (1 - from), 0, 1); };

// ───────────── 움직이기 ─────────────
export const canTurn = (s) => s.phase === 'play' && s.look.st === 'watch' && s.look.e >= 1;
export const away = (s) => s.look.st === 'watch' || s.look.st === 'back'; // 등을 돌리고 있어요
export function turn(s, mul = 1) { const c = s.look; c.st = 'turn'; c.T = c.t = turnOf(s) * mul * (1 + (rnd(s) - 0.5) * WOB); c.on = true; c.let = false; c.n++; c.e = Math.max(0, c.e - 1); emit(s, 'turn'); }

// 다가가는 쪽 inp: { go }  몰래 보는 쪽 inp: { act(방금 눌렀어요), hold(누르고 있어요) }. mul은 컴퓨터의 빠르기
// wait: 몰래 보는 쪽 휴대폰에서 둘이 할 때. 심판이 알려 줄 때까지 도는 중으로 있어요
export function stepChar(s, role, inp, dt, wait = false) {
  const c = s[role], live = s.phase === 'play';
  if (role === 'sneak') {
    c.stun = Math.max(0, c.stun - dt);
    const top = paceOf(s) * (inp.mul || 1);
    if (live && inp.go && !c.stun && !(s.look.let && s.look.st === 'look')) c.v = Math.min(top, c.v + (c.v < WALK ? WALK / 0.25 : (top - WALK) / UP) * dt); else c.v = Math.max(0, c.v - (top / (away(s) ? DOWN : downOf(s))) * dt);
    if (live) c.d = Math.min(s.len, c.d + c.v * dt);
    return;
  }
  if (!live) { inp.act = false; return; }
  if (inp.act && c.st !== 'back') { inp.act = false; if (canTurn(s)) turn(s, inp.mul); else if (c.st !== 'watch') c.on = true; } // 화면으로 돌아가는 중에 누르면 기다렸다가 바로 또 휙!
  if (!inp.hold) c.on = false;
  stepLook(s, dt, wait);
}
function stepLook(s, dt, wait) {
  const c = s.look; c.t -= dt;
  if (c.st === 'watch') { c.e = Math.min(NECK, c.e + dt / restOf(s)); return; }
  if (c.st === 'look') { c.e = Math.max(0, c.e - dt * STARE); if (c.t <= 0 && (!c.on || c.e <= 0)) { c.on = false; c.st = 'back'; c.t = BACK; } return; } // 목이 뻐근하면 저절로 돌아가요
  if (c.t > 0) return;
  if (c.st === 'back') { c.st = 'watch'; return; }
  if (!wait) { c.st = 'look'; c.t = LOOK; } else if (c.t < -1.6) { c.st = 'watch'; c.on = false; }
}

// ───────────── 심판 ─────────────
export function stepRules(s, dt) {
  const { look: L, sneak: S } = s;
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time; s.time = Math.max(0, s.time - dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  if ((s.itch -= dt) <= 0) { s.itch = 5 + rnd(s) * 6; if (L.st === 'watch') emit(s, 'itch'); } // 몰래 보는 쪽이 저 혼자 움찔. 돌아보는 게 아니라 놀라게만 해요
  if (L.st === 'look' && !L.let && S.v > SLIP * (paceOf(s) / PACE)) { // 빠른 신발을 신어도 멈추는 데 걸리는 시간은 같아요
    if (!S.save) return finish(s, 'look', 'seen');
    S.save--; S.v = 0; S.d = Math.max(0, S.d - FLEE); S.stun = 0.3; L.let = true; emit(s, 'save'); return;
  }
  if (S.d >= s.len) {
    if (!L.save) return finish(s, 'sneak', 'tap');
    L.save--; S.d -= THROWN; S.v = 0; S.stun = 0.3; emit(s, 'boing'); return;
  }
  if (s.time <= 0) finish(s, 'look', 'time');
}
function finish(s, w, why) { s.phase = 'over'; s.pt = 0; s.winner = w; s.why = why; emit(s, 'over', { w, y: why }); }
// 몰래 보는 쪽 휴대폰용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) { if (s.phase === 'count') s.pt = Math.max(0, s.pt - dt); if (s.phase !== 'play') return; s.time = Math.max(0, s.time - dt); }

// ───────────── 통신용 압축 ─────────────
export const packLook = (c) => [c.n, c.st === 'turn' || c.st === 'look' ? 1 : 0]; // 몇 번째 휙인지, 아직 보고 있는지
export const packSneak = (c) => [r2(c.d), r2(c.v)];
export const unpackLook = (a) => ({ n: a[0], on: !!a[1] });
export const unpackSneak = (a) => ({ d: a[0], v: a[1], age: 0 });
export const packRules = (s) => ({ p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, y: s.why, l: [s.look.st, s.look.n], h: [s.look.save, s.sneak.save], u: r2(s.sneak.stun), e: s.ev.filter((e) => e.k !== 'turn').slice(-6) });
export function applyRules(s, r) {
  s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.why = r.y; [s.look.save, s.sneak.save] = r.h; s.sneak.stun = r.u;
  const [st, n] = r.l, c = s.look; if (n === c.n && c.st === 'turn' && st === 'look') { c.st = 'look'; c.t = LOOK; } // 심판 화면에서 다 돌았어요
}
// 상대를 따라가기. 몰래 보는 쪽은 돌아본 횟수와 아직 보고 있는지만 보고 이쪽에서 똑같이 돌려요. 목 힘은 돌아보는 사람 휴대폰만 알아요
// 얼마나 돌아봤는지 0(화면) ~ 1(뒤)
export const facing = (c) => (c.st === 'watch' ? 0 : c.st === 'look' ? 1 : c.st === 'back' ? clamp(c.t / BACK, 0, 1) : 1 - Math.pow(clamp(c.t / c.T, 0, 1), 1.6)); // 처음에 확 돌아서 다가가는 쪽이 바로 알아채요
export function followNet(s, role, net, dt) {
  const c = s[role];
  if (role === 'look') { if (s.phase !== 'play') return; if (net.n > c.n) { turn(s); c.n = net.n; } c.e = NECK; c.on = net.on; stepLook(s, dt); return; }
  const k = 1 - Math.exp(-dt * 16); net.age += dt; c.d += (Math.min(s.len, net.d + net.v * Math.min(net.age, 0.2)) - c.d) * k; c.v += (net.v - c.v) * k;
}
