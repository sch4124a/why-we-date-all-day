// '이상한거 봤어 안봤어' 규칙. 화면이나 통신을 전혀 모르는 순수 로직이에요.
//   몰래 보는 쪽(look): 깜깜한 등 뒤에서 아주 작은 점이 반짝이면 콕! 눌러서 쓰레기를 집어요. 아래에 빠른 게이지가 뜨면 초록 칸에서 멈춰요. 성공하면 쓰레기가 날아가 맞고, 발견해서 바로 이겨요 (사용자 결정).
//     점은 상대가 움직이면 보이고, 가만히 있으면 사라져요. 쓰레기는 두 개까지 모여요. 던지려고 재는 동안은 영상이 멈춰서, 오래 잰다고 이득은 없어요.
//   다가가는 쪽(sneak): 누르고 있으면 걷고, 떼면 멈춰요. 오래 누를수록 빨라져요. 상대가 쓰레기를 집고 돌아보면 얼음! 움직이면 초록 칸이 커져요. 의자까지 가면 뒤통수를 톡! 이겨요.
// 심판은 언제나 다가가는 쪽 휴대폰이 맡아요. 초록 칸에 멈췄는지만은 던진 사람 휴대폰이 정해서 알려 줘요. 자기 화면에서 본 그대로라 인터넷이 느려도 억울하지 않아요.
import { POWER, hasPower, side } from '../../js/goods.js';

export const LEN = 40, ROUND = 28, LAST = 8, HOT = 18; // LEN: 문에서 의자까지 몇 걸음인지, ROUND: 영상이 몇 초짜리인지, HOT: 핫팩이 따끈해지는 남은 시간
export const BALLS = 2, FIRST = 0.5, REST = 3.8; // 쓰레기가 몇 개까지 모이는지, 하나를 다시 줍는 시간
export const AIM = 2.9, READY = 0.5, SWEEP = 0.42; // 던지려고 재는 가장 긴 시간(지나면 저절로 던져요), 바늘이 움직이기 전에 기다리는 시간(상대가 알아채고 멈출 틈이기도 해요), 게이지가 끝에서 끝까지 가는 시간
export const GREEN = 0.038, MOVE = 1.3, CLOSE = 1, LUCK = 0.2; // 초록 칸의 너비(막대가 1), 상대가 걷고 있으면 더 넓어지는 정도, 가까울수록 더 넓어지는 정도, 빗나갈 때마다 조금씩 넓어지는 정도 (뒤진 쪽 돕기)
export const TURN = 0.26, FLY = 0.42, BACK = 0.3; // 쓰레기를 들고 돌아보는 시간, 날아가는 시간, 다시 화면으로
export const PACE = 3.3, UP = 1.2, DOWN = 0.4, WALK = 2.4; // 가장 빠른 걸음(1초에 몇 걸음), 다 빨라지는 데 걸리는 시간, 가장 빠를 때 멈추는 데 걸리는 시간, 살금살금 걸음(금방 이만큼 걷고, 여기까지는 거의 바로 멈춰요)
export const QUIET = 0.8, SEEN = 0.25; // 이보다 작으면 발소리가 안 들려요 (살금살금은 조용해요), 점이 이만큼 밝아지면 보이고 누를 수 있어요
const SOFT = 0.4, SHOW = 0.5, FADE = 1.8; // 살금살금 걸을 때 점이 밝아지는 정도(뛰면 1), 뛸 때 다 밝아지는 시간, 멈추면 사라지는 시간. 사라지는 것이 너무 빠르면 끊어 걷는 사람을 영영 못 찾아요
export const NEAR = 0.68; // 길의 이만큼을 오면 몰래 보는 쪽의 등골이 오싹해요
export const COUNT_TIME = 3, THROWN = 9, FLEE = 18; // 한 번 봐주기: 통! 튕기면 물러나는 걸음, 쓰레기에 맞고도 안 들키면 물러나는 걸음
export const ROLES = ['look', 'sneak'];

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
export const prop = (c, k) => c.props.includes(k);
const pw = (c, k) => hasPower(c.perk, k);

// 옷의 힘은 js/goods.js의 POWER.peek 하나예요. 같은 힘도 역할마다 하는 일이 달라요:
//           다가가는 쪽                     몰래 보는 쪽
//   fast    걸음이 빨라요                   쓰레기를 빨리 주워요
//   time    상대가 첫 쓰레기를 2초 늦게     첫 쓰레기를 2초 일찍 주워요
//   hold    멈추면 초록 칸이 더 좁아요      게이지가 느려요
//   ear     가까이 가도 초록 칸이 덜 커져요  가까이 오면 초록 칸이 더 커져요
//   head    몇 걸음 앞에서 시작             상대가 몇 걸음 뒤에서 시작
//   save    한 번은 맞아도 안 들켜요        한 번은 튕겨 내요
const newChar = (role, o) => {
  const c = { role, who: o?.who || (role === 'look' ? 'man' : 'crew'), wear: o?.wear || '', props: o?.props || [] };
  c.perk = POWER.peek[side(c.who)][c.wear] || ''; c.save = pw(c, 'save') ? 1 : 0;
  return Object.assign(c, role === 'look' ? { st: 'watch', t: 0, e: FIRST, n: 0, miss: 0, hit: false, x: 0, g: [0, 0] } : { d: 0, v: 0, stun: 0, glow: 0 }); // t: 지금 하는 일을 시작한 지 몇 초, e: 쓰레기 몇 개, n: 몇 번째 쓰레기, x: 게이지를 멈춘 자리, g: 그때의 초록 칸, glow: 점의 밝기
};

// cfg: { look: { who, wear, props }, sneak: { who, wear, props } }
export function newGame(seed, cfg = {}) {
  const look = newChar('look', cfg.look), sneak = newChar('sneak', cfg.sneak);
  const s = { id: seed | 0, phase: 'count', pt: COUNT_TIME, time: 0, round: 0, winner: null, why: '', seed: seed | 0, look, sneak, itch: 4, edge: 0, ev: [], evn: 0 };
  s.round = s.time = ROUND; look.e += ((pw(look, 'time') ? 2 : 0) + (prop(look, 'watch') ? 2 : 0) + (prop(look, 'pad') ? 2.5 : 0) - (pw(sneak, 'time') ? 2 : 0) - (prop(sneak, 'watch') ? 2 : 0) - (prop(sneak, 'pad') ? 2.5 : 0)) / REST; // 첫 쓰레기를 몇 초 일찍, 늦게 주워요
  s.len = LEN + (pw(look, 'head') ? 3 : 0) + (prop(look, 'clover') ? 2 : 0) + (prop(look, 'bag') ? 3 : 0); // 방이 이만큼 더 길어요
  sneak.d = (pw(sneak, 'head') ? 4 : 0) + (prop(sneak, 'clover') ? 3 : 0);
  return s;
}
function mix(v) { let t = Math.imul(v ^ (v >>> 15), 1 | v); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
export function rnd(s) { s.seed = (s.seed + 0x6d2b79f5) | 0; return mix(s.seed); } // 작은 난수 생성기 (mulberry32)
const dice = (s, k) => mix((s.id + Math.imul(s.look.n * 7 + k, 0x6d2b79f5)) | 0); // 몇 번째 쓰레기인지만으로 정해지는 운. 두 휴대폰에서 같은 게이지가 보여요
export function emit(s, k, d = {}) { s.ev.push({ n: ++s.evn, k, ...d }); if (s.ev.length > 14) s.ev.shift(); }

// ───────────── 차림이 바꾸는 숫자 ─────────────
const early = (s, c) => s.round - s.time < 8 && prop(c, 'cleats'); // 축구화는 처음 8초에 힘이 나요
const late = (s, c) => s.time <= HOT && prop(c, 'hotpack');
export const paceOf = (s) => PACE * (pw(s.sneak, 'fast') ? 1.15 : 1) * (prop(s.sneak, 'shoes') ? 1.1 : 1) * (prop(s.sneak, 'pill') ? 0.95 : 1) * (late(s, s.sneak) ? 1.2 : 1) * (early(s, s.sneak) ? 1.2 : 1);
export const restOf = (s) => REST * (0.5 + dice(s, 4 + Math.floor(s.look.e) * 9)) * (pw(s.look, 'fast') ? 0.88 : 1) * (prop(s.look, 'shoes') ? 0.92 : 1) * (prop(s.look, 'battery') ? 0.9 : 1) * (prop(s.look, 'pill') ? 1.04 : 1) * (late(s, s.look) ? 0.8 : 1) * (early(s, s.look) ? 0.85 : 1) * (prop(s.sneak, 'battery') ? 1.1 : 1);
const sweepOf = (s) => SWEEP * (0.88 + dice(s, 3) * 0.24) * (pw(s.look, 'hold') ? 1.1 : 1) * (prop(s.look, 'flats') ? 1.07 : 1) * (prop(s.sneak, 'sun') ? 0.96 : 1);
const wideOf = (s) => (prop(s.look, 'band') ? 1.12 : 1) * (prop(s.look, 'gloves') ? 1.16 : 1) * (prop(s.look, 'tag') ? 1.1 : 1);
const stillOf = (s) => (pw(s.sneak, 'hold') ? 0.8 : 1) * (prop(s.sneak, 'band') ? 0.9 : 1) * (prop(s.sneak, 'gloves') ? 0.86 : 1) * (prop(s.sneak, 'tag') ? 0.92 : 1); // 멈췄을 때만
const nearOf = (s) => (pw(s.look, 'ear') ? 1.35 : 1) * (prop(s.look, 'sun') ? 1.2 : 1) * (pw(s.sneak, 'ear') ? 0.7 : 1) * (prop(s.sneak, 'bag') ? 0.7 : 1) * (prop(s.sneak, 'flats') ? 0.8 : 1); // 가까이 왔을 때 초록 칸이 얼마나 커지는지. 조용하면 점도 그만큼 늦게 보여요
// 몰래 보는 쪽에 들리는 발소리 0~1.4. 살살 걸으면 안 들려요
export const loud = (s) => (s.sneak.v / paceOf(s)) * (pw(s.sneak, 'ear') ? 0.75 : 1) * (pw(s.look, 'ear') ? 1.3 : 1);
export const heard = (s) => loud(s) > QUIET * (pw(s.look, 'ear') ? 1.2 : 1);
// 등골이 오싹: 가까이 오면 몰래 보는 쪽이 두근두근해요. 0(아직 멀어요) ~ 1(바로 뒤)
export const chill = (s) => clamp((s.sneak.d / s.len - NEAR) / (1 - NEAR), 0, 1);

// ───────────── 게이지 ─────────────
// 초록 칸의 가운데. 쓰레기마다 달라요
const mid = (s) => 0.22 + dice(s, 2) * 0.56;
// 바늘의 자리 0(왼쪽) ~ 1(오른쪽). 초록 칸에서 먼 쪽 끝에서 출발해 왔다 갔다 해요. 그래서 마구 누르기만 하면 늘 빗나가요
export const needle = (s, t = s.look.t) => { const u = ((mid(s) < 0.5 ? 1 : 0) + Math.max(0, t - READY) / sweepOf(s)) % 2; return u > 1 ? 2 - u : u; };
// 초록 칸 [가운데, 너비]. 상대가 움직이거나 가까이 있으면 넓어요
export function green(s) {
  const S = s.sneak, mv = clamp((S.v - 0.3) / (WALK - 0.3), 0, 1), w = GREEN * wideOf(s) * (stillOf(s) + (1 - stillOf(s)) * mv) * (1 + CLOSE * nearOf(s) * clamp(S.d / s.len, 0, 1)) * (1 + MOVE * mv) * (1 + LUCK * s.look.miss);
  return [mid(s), Math.min(0.4, w)];
}
export const inGreen = (s, x) => { const [c, w] = green(s); return Math.abs(x - c) <= w / 2; };

// ───────────── 움직이기 ─────────────
export const spotted = (s) => s.sneak.glow >= SEEN; // 점이 보여요
export const canPick = (s) => s.phase === 'play' && s.look.st === 'watch' && s.look.e >= 1 && spotted(s);
export const away = (s) => s.look.st === 'watch' || s.look.st === 'back'; // 등을 돌리고 있어요
function pick(s) { const c = s.look; c.st = 'aim'; c.t = 0; c.hit = false; c.n++; c.e = Math.max(0, c.e - 1); emit(s, 'aim'); }
function toss(s, x, hit) { const c = s.look; c.st = 'toss'; c.t = 0; c.x = x; c.hit = hit; c.g = green(s); emit(s, 'toss'); }

// 다가가는 쪽 inp: { go }  몰래 보는 쪽 inp: { pick(점을 콕 눌렀어요), act(게이지를 멈췄어요) }. mul은 컴퓨터의 빠르기
// wait: 몰래 보는 쪽 휴대폰에서 둘이 할 때. 맞혔으면 심판이 알려 줄 때까지 그대로 있어요
export function stepChar(s, role, inp, dt, wait = false) {
  const c = s[role], live = s.phase === 'play';
  if (role === 'sneak') {
    c.stun = Math.max(0, c.stun - dt);
    const top = paceOf(s) * (inp.mul || 1);
    if (live && inp.go && !c.stun && !caught(s)) c.v = Math.min(top, c.v + (c.v < WALK ? WALK / 0.25 : (top - WALK) / UP) * dt); else c.v = Math.max(0, c.v - (top / DOWN) * dt);
    if (live) c.d = Math.min(s.len, c.d + c.v * dt);
    return;
  }
  if (live) {
    if (inp.pick && canPick(s)) pick(s);
    else if (inp.act && c.st === 'aim' && c.t >= READY && !(wait && s.sneak.d > s.len - 0.1)) /* 이미 바로 뒤에 왔으면 늦었어요 */ toss(s, needle(s), inGreen(s, needle(s)));
    stepLook(s, dt, wait ? 'mine' : 'solo');
  }
  inp.pick = inp.act = false;
}
// who: 'solo'는 이 휴대폰이 다 정해요, 'mine'은 내가 던지고 심판은 친구, 'net'은 친구가 던지고 심판은 나
function stepLook(s, dt, who) {
  const c = s.look, end = (st) => { c.st = st; c.t = 0; }; c.t += dt;
  if (c.st === 'watch') c.e = Math.min(BALLS, c.e + dt / restOf(s));
  else if (c.st === 'aim') { if (who === 'net') { if (c.t > AIM + 1.5) end('back'); } else if (c.t >= AIM) toss(s, needle(s), inGreen(s, needle(s))); }
  else if (c.st === 'toss') { if (!c.hit) { if (c.t >= FLY) { c.miss++; emit(s, 'miss'); end('back'); } } else if (c.t > FLY + 1.8) end('back'); } // 맞혔는데 심판 소식이 없으면 그냥 이어서 해요
  else if (c.t >= BACK) end('watch');
}
const caught = (s) => s.look.st === 'toss' && s.look.hit; // 이미 맞을 쓰레기가 날아오고 있어요
// 점의 밝기와 시계는 두 휴대폰이 똑같이 흘러가요. 영상은 화면을 보고 있을 때만 흘러가요
function flow(s, dt) {
  const S = s.sneak; const k = S.v > 0.3 ? SOFT + (1 - SOFT) * Math.max(0, (S.v / paceOf(s) - WALK / PACE) / (1 - WALK / PACE)) : 0; S.glow = clamp(S.glow + (k > 0 ? (dt / SHOW) * nearOf(s) * k : -dt / (FADE * nearOf(s))), 0, 1);
  if (s.look.st === 'watch') s.time = Math.max(0, s.time - dt);
}

// ───────────── 심판 ─────────────
// slack: 둘이 할 때, 의자에 닿는 순간 상대가 이미 던졌는지 소식을 기다리는 시간. "명중!"을 보고도 지는 일이 없게요
export function stepRules(s, dt, slack = 0) {
  const { look: L, sneak: S } = s;
  if (s.phase === 'count') { if ((s.pt -= dt) <= 0) { s.phase = 'play'; s.pt = 0; emit(s, 'go'); } return; }
  if (s.phase !== 'play') return;
  const was = s.time; flow(s, dt);
  if (was > LAST && s.time <= LAST) emit(s, 'last');
  if ((s.itch -= dt) <= 0) { s.itch = 5 + rnd(s) * 6; if (L.st === 'watch') emit(s, 'itch'); } // 몰래 보는 쪽이 저 혼자 움찔. 놀라게만 해요
  if (caught(s)) {
    if (L.t < FLY) return;
    if (!S.save) return finish(s, 'look', 'hit');
    S.save--; S.v = 0; S.d = Math.max(0, S.d - FLEE); S.stun = 0.3; L.hit = false; L.st = 'back'; L.t = 0; L.e = Math.min(BALLS, L.e + 1); emit(s, 'save'); return;
  }
  if (S.d >= s.len) {
    if (L.st === 'aim' && (s.edge += dt) < slack) return; s.edge = 0;
    if (!L.save) return finish(s, 'sneak', 'tap');
    L.save--; S.d -= THROWN; S.v = 0; S.stun = 0.3; emit(s, 'boing'); return;
  }
  if (s.time <= 0) finish(s, 'look', 'time');
}
function finish(s, w, why) { s.phase = 'over'; s.pt = 0; s.winner = w; s.why = why; emit(s, 'over', { w, y: why }); }
// 몰래 보는 쪽 휴대폰용: 판정 없이 시계만 흐르게
export function stepTimers(s, dt) { if (s.phase === 'count') s.pt = Math.max(0, s.pt - dt); if (s.phase === 'play') flow(s, dt); }

// ───────────── 통신용 압축 ─────────────
const STEP = { watch: 0, back: 0, aim: 1, toss: 2 }, MINE = ['aim', 'toss', 'miss']; // MINE: 두 휴대폰이 따로 알아내는 일이라 보내지 않아요
export const packLook = (c) => [c.n, STEP[c.st], c.hit ? 1 : 0, r3(c.x)]; // 몇 번째 쓰레기인지, 재는 중인지 던졌는지, 맞혔는지, 멈춘 자리
export const packSneak = (c) => [r2(c.d), r2(c.v)];
export const unpackLook = (a) => ({ n: a[0], st: a[1], hit: !!a[2], x: a[3] });
export const unpackSneak = (a) => ({ d: a[0], v: a[1], age: 0 });
export const packRules = (s) => ({ p: s.phase, pt: r2(s.pt), t: r2(s.time), w: s.winner, y: s.why, h: [s.look.save, s.sneak.save], u: r2(s.sneak.stun), e: s.ev.filter((e) => !MINE.includes(e.k)).slice(-6) });
export function applyRules(s, r) {
  const was = s.sneak.save; s.phase = r.p; s.pt = r.pt; s.time = r.t; s.winner = r.w; s.why = r.y; [s.look.save, s.sneak.save] = r.h; s.sneak.stun = r.u;
  if (s.sneak.save < was && caught(s)) { s.look.hit = false; s.look.st = 'back'; s.look.t = 0; } // 한 번 봐줬어요
}
// 얼마나 돌아봤는지 0(화면) ~ 1(뒤)
export const facing = (c) => (c.st === 'watch' ? 0 : c.st === 'back' ? 1 - clamp(c.t / BACK, 0, 1) : c.st === 'toss' ? 1 : 1 - Math.pow(1 - clamp(c.t / TURN, 0, 1), 1.6)); // 처음에 확 돌아서 다가가는 쪽이 바로 알아채요
// 상대를 따라가기. 몰래 보는 쪽은 몇 번째 쓰레기인지, 어디에서 멈췄는지만 보고 이쪽에서 똑같이 그려요
export function followNet(s, role, net, dt) {
  const c = s[role];
  if (role === 'look') {
    if (s.phase !== 'play') return;
    if (net.n > c.n) { pick(s); c.n = net.n; } c.e = BALLS;
    if (c.st === 'aim' && net.n === c.n && net.st !== 1) toss(s, net.x, net.hit); // 던지는 순간을 놓쳤어도 멈춘 자리와 결과는 남아 있어요
    stepLook(s, dt, 'net'); return;
  }
  const k = 1 - Math.exp(-dt * 16); net.age += dt; c.d += (Math.min(s.len, net.d + net.v * Math.min(net.age, 0.2)) - c.d) * k; c.v += (net.v - c.v) * Math.min(1, k * 2); // 멈춘 것은 바로 보여야 초록 칸이 억울하지 않아요
}
