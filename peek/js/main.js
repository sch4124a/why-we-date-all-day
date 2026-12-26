// '이상한거 봤어 안봤어' 화면과 진행. 규칙은 sim.js, 그림은 view.js
import { how, finger, button, word } from '../../js/how.js';
import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait, resultPic, gauge, tv } from './view.js';
import { sitter, stander } from './people.js';
import * as Fx from './sound.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';
import { watchUpdates, refresh } from '../../js/update.js';

const ID = 'peek';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], { sfx } = Snd;
const ROLES = Sim.ROLES, other = (x) => ({ look: 'sneak', sneak: 'look', man: 'crew', crew: 'man' })[x];
// 역할(look 몰래 보는 쪽, sneak 다가가는 쪽)과 캐릭터(man 뽀글이, crew 승무원)는 따로 골라요. 상대는 늘 다른 역할, 다른 캐릭터예요
const NAME = { man: '뽀글이', crew: '승무원' }, ROLE = { look: '몰래 보는 쪽', sneak: '다가가는 쪽' }, JOB = { look: '발소리 나면 휙! 돌아봐요', sneak: '돌아보면 얼음! 의자까지 가요' };
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cheekbite:peek:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:peek:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};

const view = new View($('#stage')), input = { go: false, act: false, hold: false };
let screen = 'title', game = null; // { s, mode: 'solo'|'duo', me, judge, ai, net, … }
let duo = null; // { room, peer, role, who, kits(친구가 고른 차림), score }
const solo = { role: store.get('role', 'sneak'), who: store.get('who', 'crew'), level: store.get('level', 'normal') };
if (!ROLE[solo.role]) solo.role = 'sneak'; if (!NAME[solo.who]) solo.who = 'crew';
const cast = () => duo || solo, nowRole = () => cast().role;
const whoOf = (role) => (role === cast().role ? cast().who : other(cast().who));
// 차림(옷과 소품)은 샵에서 캐릭터마다 하나씩 골라요. 상대 차림은 상대가 보낸 것을 규칙에 맞게 고쳐서 써요
const myKits = () => ({ man: Shop.kit('man'), crew: Shop.kit('crew') });
const safeKits = (k) => ({ man: Shop.check('man', k?.man), crew: Shop.check('crew', k?.crew) });
const lookOf = (role) => { const who = whoOf(role); return { who, ...(role === cast().role || !duo ? Shop.kit(who) : duo.kits[who]) }; };
const lineup = () => ({ look: lookOf('look'), sneak: lookOf('sneak') });
const safeLineup = (k) => Object.fromEntries(ROLES.map((r) => { const who = NAME[k?.[r]?.who] ? k[r].who : r === 'look' ? 'man' : 'crew'; return [r, { who, ...Shop.check(who, k?.[r]) }]; }));

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  $('#hud').hidden = !(id === 'play' || id === 'menu'); $('#skill').hidden = id !== 'play' || !!game?.done;
  if (id !== 'play') letGo();
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { Snd.unlock(); Fx.unlock(); }, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.id !== 'skill') sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 혼자 하기 ─────────────
const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: ID, who: () => cast().who, role: nowRole }));
Shop.watch(sendKits);
function sendKits() { if (duo?.peer) duo.room.send({ t: 'kit', k: myKits() }); }
const syncPicks = () => { for (const f of syncFits) f(); };
function syncSolo() { for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === solo[k]); syncPicks(); }
function setSolo(k, v) { solo[k] = v; store.set(k, v); syncSolo(); }
for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => setSolo(k, b.dataset[k]);
$('#solo-start').onclick = () => start('solo', solo.role);

// 그림으로 보는 게임 방법
const at = (g, x, y, k, f) => { g.save(); g.translate(x, y); g.scale(k, k); f(); g.restore(); };
const tip = (g, x, y, k, o) => at(g, x, y, k, () => stander(g, 'crew', { props: [], fx: -0.6, la: 2, ra: -2, over: true, step: 1, puff: 0.35, ...o }));
const chair = (g, x, y, k, a, o) => at(g, x, y, k, () => sitter(g, 'man', a, { props: [], mo: 'o', eye: 'normal', puff: 0.3, ...o }));
how($('#help .bd'), [
  ['짧게 누르면 살금\n오래 누르면 우다다', (g, t) => { const p = t % 2.4 < 1.5; tip(g, 66, 122, 0.98, { t, walk: p ? t * 7 : 1, step: p ? 1 : 0, eye: p ? 'normal' : 'scared', mo: p ? 'smile' : 'eek', fx: 0.6 }); button(g, 150, 60, '살금', '#59c3b5', 34, p ? 1 : 0); finger(g, 160, 74 - (p ? 0 : 9), 1, p ? 0.5 : 0); }],
  ['돌아보면 손 떼기!\n움직이면 져요', (g, t) => { chair(g, 62, 128, 0.96, 1, { t, fx: Math.sin(t * 3) * 0.8 }); tip(g, 146, 122, 0.95, { t, walk: 1.2, step: 1, eye: 'scared', mo: 'eek', sweat: true, fx: 0 }); word(g, '얼음!', 146, 20, 24, '#6db7e8'); }],
  ['보는 쪽은 톡! 휙!\n꾹 누르면 노려봐요', (g, t) => { const u = t % 2.2, a = u < 0.9 ? 0 : u < 1.15 ? (u - 0.9) * 4 : u < 2 ? 1 : 1 - (u - 2) * 5; chair(g, 64, 128, 0.96, a, { t }); button(g, 150, 60, '휙!', '#ff7d8c', 34, u > 0.75 && u < 1 ? 1 : 0); finger(g, 160, 74 - (u > 0.75 && u < 1 ? 0 : 9), 1, u > 0.75 && u < 1.1 ? 0.6 : 0); }],
  ['의자까지 가면\n뒤통수를 톡!', (g, t) => { const u = (t * 0.9) % 1.6, hit = u < 0.35; tv(g, 42, 30, 44, t, 'work'); chair(g, 74, 128, 1, 0, { t, nod: hit ? 1 - u * 2.8 : 0 }); at(g, 132, 122 - (hit ? 8 : 0), 0.95, () => stander(g, 'crew', { t, props: [], fx: -0.7, la: hit ? 1.7 : 2.5, ra: -0.5, over: true, eye: 'squeeze', mo: 'open', puff: 0.8 })); if (u < 0.8) word(g, '톡!', 108, 22, 30, '#ffd35c'); }],
]);
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role: nowRole, other, name: (r) => ROLE[r], who: (r) => NAME[whoOf(r)], job: (r) => JOB[r],
  key: () => { const m = seatMsg(); return duo.room.lead ? [m.lr, m.lw].join() : [other(m.lr), other(m.lw)].join(); }, begin: () => go(), tell: () => duo.room.send(seatMsg()), last: () => duo.last,
  draw: (cv, r, mine, t) => portrait(cv, r, lookOf(r), t, true) });
syncSolo();

// ───────────── 게임 시작과 진행 ─────────────
const rival = () => { const who = other(solo.who); return { who, ...Shop.randomKit(who) }; }; // 컴퓨터 상대
// 심판(judge)은 혼자 할 때는 이 휴대폰, 둘이 할 때는 다가가는 쪽 휴대폰이에요
function start(mode, me, seed = 1 + ((Math.random() * 1e9) | 0), wear = { [me]: lookOf(me), [other(me)]: rival() }) {
  game = { s: Sim.newGame(seed, wear), mode, me, mid: seed, judge: mode === 'solo' || me === 'sneak', ai: mode === 'solo' ? new AI(other(me), solo.level) : null, net: null, lastEv: 0, remEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, stepAt: 0, beat: 0 };
  view.reset(); letGo(); input.act = false; hudKey = '';
  const b = $('#skill'); b.className = me; b.firstElementChild.textContent = me === 'sneak' ? '살금' : '휙!'; b.setAttribute('aria-label', me === 'sneak' ? '누르고 있으면 걸어요' : '뒤돌아보기');
  $('#res-score').hidden = true; pair.clear(); Snd.music(false); Fx.rewind(); Fx.type(false); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
view.onHit = () => { Fx.smack(); Snd.buzz([60]); };
view.onOff = () => Fx.click();
view.onWork = () => { Fx.work(); Fx.type(true); };

function onEvent(e) {
  const { s, me } = game; view.event(e, s, me);
  if (e.k === 'go') sfx.go();
  if (e.k === 'turn') { me === 'sneak' ? Fx.alert() : Fx.spin(); if (me === 'sneak') Snd.buzz(50); }
  if (e.k === 'itch' && me === 'sneak') Fx.itch();
  if (e.k === 'save') { Fx.meow(); if (me === 'sneak') Snd.buzz([40, 40, 40]); }
  if (e.k === 'boing') { sfx.boing(); Snd.buzz(60); }
  if (e.k === 'last') sfx.ding();
}
const DT = 1 / 60;
function tick() {
  const G = game, { s, me, mode, judge } = G, foe = other(me), phase = s.phase, was = String(Sim.packLook(s.look));
  Sim.stepChar(s, me, input, DT, !judge);
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT); else if (G.net) Sim.followNet(s, foe, G.net, DT);
  judge ? Sim.stepRules(s, DT) : Sim.stepTimers(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  // 발소리: 한 걸음마다. 몰래 보는 쪽에는 크게 걸을 때만 들려요
  const foot = Math.floor(s.sneak.d * 0.86); if (foot !== G.stepAt) { const v = Sim.loud(s); if (foot > G.stepAt && s.phase === 'play' && (me === 'sneak' || Sim.heard(s))) { view.step1(s, v, me); Fx.step(me === 'sneak' ? v * 0.4 : v * (0.5 + 0.6 * (s.sneak.d / s.len))); } G.stepAt = foot; }
  Fx.tiptoe(s.phase === 'play' && s.look.st === 'watch' && !G.paused, s.time <= Sim.LAST); // 화면을 보는 동안만 음악이 나와요
  if (me === 'look' && s.phase === 'play' && Sim.chill(s) > 0 && (G.beat -= DT) <= 0) { const v = Sim.chill(s); G.beat = 1 - v * 0.55; Fx.heartbeat(v); Snd.buzz(12); } // 가까이 왔어요. 두근두근
  const sec = Math.ceil(s.phase === 'count' ? s.pt : s.time);
  if (sec !== G.lastTick) { G.lastTick = sec; if (s.phase === 'count' && sec > 0) sfx.count(); if (s.phase === 'play' && sec <= 5 && sec > 0) sfx.tick(); }
  if (mode !== 'solo' && duo?.room) {
    G.sendT -= DT;
    if (G.sendT <= 0 || (judge && s.phase !== phase) || (me === 'look' && String(Sim.packLook(s.look)) !== was)) { // 휙 돌아본 것과 다시 화면을 본 것은 바로 알려 줘요
      G.sendT = 1 / duo.room.hz; const m = { t: 's', m: G.mid, c: me === 'look' ? Sim.packLook(s.look) : Sim.packSneak(s.sneak) }; if (judge) m.r = Sim.packRules(s); duo.room.send(m);
    }
  }
  if (s.phase === 'over' && !G.done) { G.done = 0.0001; letGo(); $('#skill').hidden = true; setTimeout(() => (s.winner === me ? sfx.win() : sfx.lose()), 1500); if (duo) duo.score[s.winner === me ? 'me' : 'you']++; }
  if (G.done) { G.done += DT; if (G.done > 4.2 && screen === 'play') result(); }
}

function result() {
  const { s, me } = game, won = s.winner === me, secs = Math.round(s.round - s.time); Fx.type(false);
  $('#res-title').textContent = s.winner === 'sneak' ? '누가 이상한거 보래!!' : '시치미 떼기 성공!';
  $('#res-sub').textContent = me === 'sneak' ? (won ? `${secs}초 만에 뒤통수를 톡! 이겼어요` : s.why === 'time' ? '영상이 먼저 끝났어요. 조금만 더 빨리!' : `의자까지 ${Math.max(1, Math.ceil(s.len - s.sneak.d))}걸음 남기고 들켰어요!`)
    : (won ? (s.why === 'time' ? '끝까지 다 봤어요. 이겼어요!' : `${s.look.n}번 돌아보고 잡았어요. 이겼어요!`) : '바로 뒤에 있었어요! 뒤통수가 얼얼해요');
  if (duo) { $('#res-score').hidden = false; $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`; }
  $('#res-log').disabled = !!duo; // 방에 있을 때는 글자로만
  Account.note({ game: ID, duo: game.mode !== 'solo', role: me, level: game.mode !== 'solo' ? null : duo ? 'normal' : solo.level, map: null, won, score: s.look.n, secs }, $('#res-log'));
  lock?.release?.().catch(() => {}); lock = null; show('result'); pair.sync();
}
$('#again').onclick = () => { if (!duo) return start('solo', solo.role); if (!duo.peer) return openLobby(); pair.toggle(); };
function flip(k) { // 역할이나 캐릭터 바꾸기 (대기실과 결과 화면)
  if (!duo) { setSolo(k, other(solo[k])); return pair.sync(); }
  if (!duo.peer && screen === 'result') return openLobby();
  want({ [k]: other(duo[k]) });
}
$('#res-swap').onclick = $('#swap-role').onclick = () => flip('role');
$('#res-who').onclick = $('#swap-who').onclick = () => flip('who');
$('#res-fit').onclick = () => Shop.open({ game: ID, who: cast().who, role: nowRole() });
$('#res-log').onclick = () => Account.open(ID);
$('#res-home').onclick = goHome;
function hush() { Fx.tiptoe(false); Fx.type(false); }
function goHome() { game = null; pair.shut(); hush(); if (duo) leave(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => { if (screen !== 'play') return; $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속하고 있어요!'; game.paused = game.mode === 'solo'; show('menu'); if (game.paused) hush(); };
$('#resume').onclick = () => { game.paused = false; show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden) letGo(); if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 역할과 캐릭터를 정리하고 시작해요. 심판은 다가가는 쪽 휴대폰이에요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, false); };
const seatKey = (code) => 'cheekbite:peek:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: solo.role, who: solo.who } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: ROLE[seat?.role] ? seat.role : 'look', who: NAME[seat?.who] ? seat.who : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, kits: safeKits(), fresh: !seat });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, ID);
  d.room.pref = seat;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; hush(); show('lobby'); syncLobby(); }
function leave() { const d = duo; duo = null; d?.room.close(); syncPicks(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
const seatMsg = () => ({ t: 'lob', lr: duo.role, lw: duo.who });
function onPeer(p, why) {
  duo.peer = p;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (duo.fresh && ROLE[p.pref?.role] && NAME[p.pref?.who]) { duo.role = other(p.pref.role); duo.who = other(p.pref.who); } duo.room.send(seatMsg()); }
    duo.fresh = false; duo.kits = safeKits(); sendKits(); duo.score = { me: 0, you: 0 }; if (screen === 'result') toast('친구가 돌아왔어요!');
  } else if (game && game.mode !== 'solo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    game.mode = 'solo'; game.judge = true; game.ai = new AI(other(game.me), 'normal'); toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  syncLobby();
}
function want(seat) { // 자리 바꾸기
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ ...seatMsg(), t: 'want' }); else { duo.room.pref = { role: duo.role, who: duo.who }; if (duo.peer) duo.room.send(seatMsg()); }
  syncLobby();
}
function go() { // 방장 휴대폰에서 시작해요
  if (!duo?.peer) return; const sd = 1 + ((Math.random() * 1e9) | 0), k = lineup(); // 두 휴대폰이 똑같은 차림으로 시작하게 방장이 정해서 보내요
  duo.last = { t: 'start', lr: duo.role, lw: duo.who, sd, k }; duo.room.send(duo.last); start('duo', duo.role, sd, k);
}
const busy = () => game && game.mode !== 'solo' && !game.done;
function onMsg(m) {
  const lead = duo.room.lead; if (pair.msg(m)) return;
  const seat = ROLE[m.lr] && NAME[m.lw], move = () => { Object.assign(duo, { role: other(m.lr), who: other(m.lw), fresh: false }); syncLobby(); }; // 상대가 정한 자리에 맞추기
  if (m.t === 'lob' && !lead && seat) move();
  else if (m.t === 'want' && lead && !busy() && seat) { move(); duo.room.pref = { role: duo.role, who: duo.who }; duo.room.send(seatMsg()); }
  else if (m.t === 'kit') duo.kits = safeKits(m.k);
  else if (m.t === 'start' && !lead && seat && duo.seen !== m.sd) { duo.seen = m.sd; move(); start('duo', duo.role, m.sd, safeLineup(m.k)); }
  else if (m.t === 's' && game && game.mode !== 'solo' && m.m === game.mid && m.c.every(Number.isFinite)) {
    game.net = game.me === 'sneak' ? Sim.unpackLook(m.c) : Sim.unpackSneak(m.c);
    if (!game.judge && m.r) { Sim.applyRules(game.s, m.r); for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; onEvent(e); } }
  }
}
function syncLobby() {
  if (!duo) return; syncPicks(); $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role, who: duo.who })); } catch { /* 무시 */ }
  for (const r of ROLES) { const el = $('#seat-' + r), mine = r === duo.role; el.classList.toggle('mine', mine); el.classList.toggle('empty', !mine && !duo.peer); el.querySelector('small').textContent = mine ? `나 (${NAME[duo.who]})` : duo.peer ? `친구 (${NAME[other(duo.who)]})` : '기다리는 중'; }
  const p = !!duo.peer, odd = !p && (duo.status === 'older' || duo.status === 'newer'); // 친구와 게임 버전이 달라요
  $('#lobby-start').hidden = !p; $('#invite').hidden = p || odd; $('#lobby-refresh').hidden = !odd || duo.status !== 'older';
  $('#lobby-msg').textContent = p ? '둘 다 모였어요!'
    : duo.status === 'older' ? '친구는 새 버전이에요. 새로고침하면 바로 만나요.'
    : duo.status === 'newer' ? '친구가 예전 버전이에요. 친구 화면에서 새로고침을 누르면 바로 만나요.'
    : duo.status === 'full' ? '이미 두 명이 놀고 있는 방이에요.'
    : duo.status !== 'online' ? '연결하는 중이에요…'
    : duo.guest ? '친구를 기다려요. 친구가 게임 화면을 열면 바로 만나요.' : '링크를 받은 친구가 열면 바로 만나요.';
  pair.sync();
}
$('#lobby-start').onclick = pair.toggle;
$('#lobby-refresh').onclick = refresh;
$('#lobby-leave').onclick = goHome;
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: '이상한거 봤어 안봤어', text: '이상한거 봤어 안봤어? 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); } catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], false); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
// 버튼이든 화면 아무 데나든 똑같아요. 다가가는 쪽은 누르고 있는 동안 걷고, 몰래 보는 쪽은 누르면 휙! 누르고 있는 동안 계속 노려봐요
const holds = new Set();
function letGo() { holds.clear(); input.go = input.hold = false; $('#skill').classList.remove('on'); }
function press(id) { if (screen !== 'play' || !game) return; holds.add(id); $('#skill').classList.add('on'); if (game.me === 'sneak') { input.go = true; return; }
  const c = game.s.look; if (c.st === 'watch' && c.e < 1 && game.s.phase === 'play') { Fx.stiff(); $('#skill').classList.remove('no'); void $('#skill').offsetWidth; $('#skill').classList.add('no'); return; } // 아직 목이 뻐근해요
  input.act = input.hold = true;
}
function release(id) { if (!holds.delete(id)) return; if (!holds.size) letGo(); }
for (const el of [$('#stage'), $('#skill')]) {
  el.addEventListener('pointerdown', (e) => { if (screen !== 'play') return; e.preventDefault(); el.setPointerCapture?.(e.pointerId); press(e.pointerId); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, (e) => release(e.pointerId));
}
$('#skill').addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
const KEY = ['Space', 'Enter', 'ArrowUp', 'ArrowRight', 'KeyW', 'KeyD'];
addEventListener('keydown', (e) => { if (screen !== 'play') return; if (e.code === 'Escape') return $('#btn-menu').onclick(); if (KEY.includes(e.code)) { e.preventDefault(); if (!e.repeat) press(e.code); } });
addEventListener('keyup', (e) => release(e.code));
addEventListener('blur', letGo);

// ───────────── 그리기 루프 ─────────────
let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => view.resize(), 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
let hudKey = '';
function hud(t) {
  const { s, me } = game, live = s.phase === 'play', sec = Math.ceil(s.time), b = $('#skill'); gauge($('#gauge'), s, me, view.d ?? 0, t);
  const key = `${sec}|${live}`; if (key !== hudKey) { hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= Sim.LAST && live); $('#gauge').setAttribute('aria-label', me === 'sneak' ? `의자까지 ${Math.ceil(s.len - s.sneak.d)}걸음` : `영상이 ${sec}초 남았어요`); }
  if (me === 'look') { const c = s.look, on = live && c.st === 'look' && c.on; b.style.setProperty('--e', (c.e / Sim.NECK).toFixed(3)); b.classList.toggle('ready', Sim.canTurn(s)); b.classList.toggle('low', c.e < 1 && c.st === 'watch'); if (b.classList.contains('stare') !== on) { b.classList.toggle('stare', on); b.firstElementChild.textContent = on ? '빤히' : '휙!'; } }
  else { const stop = live && (s.look.st === 'turn' || s.look.st === 'look'); const run = !stop && input.go && Sim.heard(s), say = stop ? '얼음!' : run ? '우다다' : '살금'; b.classList.toggle('stop', stop); b.classList.toggle('run', run); if (b.firstElementChild.textContent !== say) b.firstElementChild.textContent = say; b.classList.toggle('ready', live && !stop && !input.go); } // 우다다: 발소리가 들리고, 늦게 멈춰요
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  if (!game?.paused) view.step(dt, live && game ? game.s : null); const t = view.t; pair.frame(t);
  if (game && ['play', 'menu', 'result'].includes(screen)) { view.game(game.s, { me: game.me }); if (screen !== 'result') hud(t); else resultPic($('#res-pic'), game.s, t); return; }
  view.title(screen === 'title', screen === 'title' && $('#title .stack').getBoundingClientRect().top, Shop.hair());
  if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role; portrait(b.firstElementChild, r, lookOf(r), t, r === solo.role); }
  if (screen === 'lobby' && duo) for (const r of ROLES) portrait($(`#seat-${r} canvas`), r, lookOf(r), t, !!duo.peer);
}
document.fonts?.load('20px Jua', '봤어').then(() => { view.baked = {}; }).catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
show('title'); fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input, start, solo }; // 개발용
