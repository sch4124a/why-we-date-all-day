import { how, man, girl, finger, button, word, arrow } from './how.js';
import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait } from './render.js';
import { Room, newCode } from './net.js';
import * as Snd from './audio.js';
import { drawMochi } from './art.js';
import { drawThumb } from './scenes.js';
import { watchUpdates, refresh } from './update.js';
import { initHub, drawHub, SITE } from './hub.js';
import * as Account from './account.js';
import * as Shop from './shop.js';
import * as Rank from './rank.js';
import { pairUp } from './pair.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd;
const other = (r) => (r === 'man' ? 'crew' : 'man');
// 역할(man 깨무는 쪽, crew 피하는 쪽)과 캐릭터(man 뽀글이, crew 승무원)는 따로 골라요 (사용자 요청). 상대는 늘 다른 역할, 다른 캐릭터예요
const NAME = { man: '뽀글이', crew: '승무원' }, ROLE = { man: '깨무는 쪽', crew: '피하는 쪽' }, JOB = { man: '볼을 세 번 앙!', crew: '60초 동안 볼을 지켜요' };
const store = {
  get(k, d) { try { return localStorage.getItem('cheekbite:' + k) || d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:' + k, v); } catch { /* 저장 못 해도 괜찮아요 */ } },
};

const view = new View($('#stage'));
const input = { x: 0, y: 0, act: false };
let screen = 'hub';
let game = null; // {s, mode:'solo'|'lead'|'guest', me, ai, net, mid, lastEv, remEv, sendT, paused, done}
let duo = null; // {room, peer, role, who, map, kits(친구가 고른 차림), score:{me,you}}
let solo = { role: store.get('role', 'crew'), who: '', level: store.get('level', 'normal'), map: Sim.safeMap(store.get('map', 'plane')) };
if (!ROLE[solo.role]) solo.role = 'crew'; if (!['easy', 'normal', 'hard'].includes(solo.level)) solo.level = 'normal';
solo.who = NAME[store.get('who', '')] ? store.get('who') : solo.role;
const cast = () => duo || solo; // 지금 내가 맡은 { role, who }
const whoOf = (role) => (role === cast().role ? cast().who : other(cast().who));
// 차림(옷과 소품)은 샵에서 캐릭터마다 하나씩 골라요. 상대 차림은 상대가 보낸 것을 규칙에 맞게 고쳐서 써요
const myKits = () => ({ man: Shop.kit('man'), crew: Shop.kit('crew') });
const safeKits = (k) => ({ man: Shop.check('man', k?.man), crew: Shop.check('crew', k?.crew) });
const lookOf = (role) => { const who = whoOf(role); return { who, ...(role === cast().role || !duo ? Shop.kit(who) : duo.kits[who]) }; };
const lineup = () => ({ man: lookOf('man'), crew: lookOf('crew') }); // 역할마다 누가 무엇을 입었는지. 판을 시작할 때 규칙에 넘겨요
const safeLineup = (k) => Object.fromEntries(['man', 'crew'].map((r) => { const who = NAME[k?.[r]?.who] ? k[r].who : r; return [r, { who, ...Shop.check(who, k?.[r]) }]; }));

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id;
  document.body.dataset.screen = id;
  document.title = id === 'hub' ? SITE : '볼깨물기 게임';
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  const playing = id === 'play' || id === 'menu' || id === 'result';
  $('#hud').hidden = !playing || id === 'result';
  $('#skill').hidden = id !== 'play';
  if (id !== 'play') { joy.id = null; input.x = input.y = 0; }
  drawPics();
}
let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}
function syncMute() {
  for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); }
}
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();

for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Snd.unlock, { passive: true });
document.addEventListener('click', (e) => { if (e.target.closest('button') && e.target.closest('button').id !== 'skill') sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 혼자 하기 ─────────────
function syncSolo() {
  for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === solo[k]);
  syncPicks();
}
function setSolo(k, v) { solo[k] = v; store.set(k, v); syncSolo(); }
for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => setSolo(k, b.dataset[k]);
// ───────────── 맵과 옷 고르기 ─────────────
for (const box of $$('.maps')) for (const k of Sim.MAP_KEYS) {
  const b = document.createElement('button'), n = document.createElement('span');
  b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.map = k; b.setAttribute('aria-label', Sim.MAPS[k].name);
  n.textContent = Sim.MAPS[k].short;
  b.append(document.createElement('canvas'), n);
  b.onclick = () => pickMap(k);
  box.append(b);
}
const nowMap = () => (duo ? duo.map : solo.map);
function pickMap(k) {
  solo.map = k; store.set('map', k);
  if (duo) { if (duo.map !== k) want({ map: k }); } else syncPicks();
}
const nowRole = () => cast().role;
const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: 'bite', who: () => cast().who, role: nowRole }));
Shop.watch(sendKits);
function sendKits() { if (duo?.peer) duo.room.send({ t: 'kit', k: myKits() }); }
function syncPicks() {
  for (const b of $$('.maps button')) b.setAttribute('aria-checked', b.dataset.map === nowMap());
  for (const f of syncFits) f();
}
// 맵 그림은 화면에 처음 보일 때 한 번만 그려요
function drawPics(again = false) {
  for (const b of $$(`#${screen} .maps button`)) if (again || !b.dataset.drawn) { if (drawThumb(b.firstElementChild, b.dataset.map)) b.dataset.drawn = '1'; }
}
// 그림으로 보는 게임 방법
how($('#help .bd'), [
  ['깨무는 쪽은 볼을\n세 번 앙!', (g, t) => { const q = Math.max(0, Math.sin(t * 2.6)); girl(g, 62, 122, 1.02, { t, fx: 0.4, mood: q > 0.5 ? 'ouch' : 'scared', puff: 0.8 }); man(g, 142 - q * 22, 122, 1.02, { t, fx: -0.8, mood: 'hunt', moving: true, walk: t * 11, dash: q > 0.5 }); if (q > 0.5) word(g, '앙!', 106, 24, 28); }],
  ['피하는 쪽은 60초\n도망치면 승리!', (g, t) => { const q = (t * 0.6) % 1; girl(g, 40, 122, 0.95, { t, fx: 0.8, mood: 'sad' }); man(g, 96 + q * 62, 122, 1.02, { t, fx: 0.9, mood: 'yay', moving: true, walk: t * 13 }); for (let i = 0; i < 3; i++) { g.globalAlpha = 0.6 - i * 0.18; g.beginPath(); g.arc(78 + q * 62 - i * 13, 118 - i * 3, 5 - i, 0, 7); g.fillStyle = '#fff'; g.fill(); } g.globalAlpha = 1; }],
  ['끌어서 움직이고\n버튼을 톡!', (g, t) => { const a = Math.sin(t * 2) * 20, p = t % 1.6; for (const s of [-1, 1]) arrow(g, 56 + s * 38, 50, s > 0 ? 0 : Math.PI, 0.95); finger(g, 56 + a, 46, 1.15); button(g, 150, 62, '앙!', '#ff7d8c', 33, p < 0.25 ? 1 : 0); finger(g, 158, 74 - (p < 0.25 ? 0 : 7), 1, p < 0.5 ? 1 - p * 2 : 0); }],
  ['고른 옷이\n힘을 내요', (g, t) => { const q = t % 2.6 < 1.3; for (const [x, d] of [[62, 1], [140, -1]]) { g.beginPath(); g.ellipse(x, 122, 30, 10, 0, 0, 7); g.lineWidth = 4; g.strokeStyle = q ? '#ffd84d' : 'rgba(90,52,54,.14)'; g.stroke(); (d > 0 ? man : girl)(g, x, 122, 1.02, { t, wear: d > 0 ? 'lion' : 'bowler', fx: d * 0.4, mood: q ? 'win' : '', moving: q, walk: t * 13 }); } }],
]);
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role: nowRole, other, name: (r) => ROLE[r], who: (r) => NAME[whoOf(r)], job: (r) => JOB[r],
  key: () => { const m = seatMsg(); return duo.room.lead ? [m.lr, m.lw, m.mp].join() : [other(m.lr), other(m.lw), m.mp].join(); }, begin: () => go(), tell: () => duo.room.send(seatMsg()), last: () => duo.last,
  draw: (cv, r, me, t) => portrait(cv, r, lookOf(r), t, { on: true }) });
syncSolo();
$('#solo-start').onclick = () => start('solo', solo.role);

// ───────────── 게임 시작과 진행 ─────────────
const rival = () => { const who = other(solo.who); return { who, ...Shop.randomKit(who) }; }; // 컴퓨터 상대
function start(mode, me, seed, map = solo.map, wear = { [me]: lookOf(me), [other(me)]: rival() }) {
  const s = Sim.newGame(seed, map, wear);
  game = { s, mode, kits: wear, me, mid: seed ?? 0, ai: mode === 'solo' ? new AI(other(me), solo.level) : null, net: null, lastEv: 0, remEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, dashWas: 0 };
  view.reset(s.map);
  input.act = false;
  const b = $('#skill'); b.className = me; b.firstElementChild.textContent = me === 'man' ? '앙!' : '쏙!';
  $('#res-score').hidden = true;
  pair.clear(); Snd.music(true, false, s.map);
  keepAwake();
  show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }

function onEvent(e) {
  const { s, me } = game;
  view.event(e, s);
  if (e.k === 'dash') (e.who === 'man' ? sfx.dashM : sfx.dashC)();
  if (e.k === 'bonk') { sfx.bonk(); if (me === 'man') Snd.buzz(60); }
  if (e.k === 'go') sfx.go();
  if (e.k === 'bite') { setTimeout(sfx.chomp, 330); setTimeout(sfx.stretch, 420); setTimeout(sfx.squeak, 480); setTimeout(sfx.pop, 1330); Snd.buzz([40, 60, 120]); game.bitten = true; }
  if (e.k === 'kit') sfx.dress();
  if (e.k === 'bump') { sfx.bonk(); if (e.who === me) Snd.buzz(40); }
  if (e.k === 'boing') {
    sfx.boing(); Snd.buzz(50);
    if (game.mode === 'guest' && me === 'man' && Number.isFinite(e.vx + e.vy)) { s.man.dash = 0; s.man.vx = e.vx; s.man.vy = e.vy; } // 내 캐릭터는 내 휴대폰에서 튕겨요
  }
  if (e.k === 'turb') { if (e.m === 'tram') { sfx.tram(); setTimeout(sfx.tram, 1500); } else if (e.m === 'snow') sfx.snow(); else { sfx.ding(); setTimeout(sfx.rumble, 1400); } }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, me, mode } = G, foe = other(me);
  const phase = s.phase;
  Sim.stepChar(s, me, input, DT);
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT);
  else if (G.net) {
    Sim.followNet(s[foe], G.net, DT, s.map);
    if (G.net.dash > 0 && !G.dashWas) onEvent({ k: 'dash', who: foe });
    if (G.net.bonk > 0 && !G.bonkWas) onEvent({ k: 'bonk' });
    G.dashWas = G.net.dash > 0; G.bonkWas = G.net.bonk > 0;
  }
  mode === 'guest' ? Sim.stepTimers(s, DT) : Sim.stepRules(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  if (phase === 'bite' && s.phase === 'play') view.event({ k: 'afterbite' }, s);
  // 초읽기 소리
  const sec = Math.ceil(s.phase === 'count' ? s.pt : s.time);
  if (sec !== G.lastTick) {
    G.lastTick = sec;
    if (s.phase === 'count' && sec > 0) sfx.count();
    if (s.phase === 'play' && sec <= 10 && sec > 0) sfx.tick();
    if (s.phase === 'play') Snd.music(true, sec <= 15, s.map);
  }
  if (mode !== 'solo' && duo?.room) {
    G.sendT -= DT;
    if (G.sendT <= 0 || (mode === 'lead' && s.phase !== phase)) {
      G.sendT = 1 / duo.room.hz;
      const m = { t: 's', m: G.mid, c: Sim.packChar(s[me]) };
      if (mode === 'lead') m.r = Sim.packRules(s);
      duo.room.send(m);
    }
  }
  if (s.phase === 'over' && !G.done) {
    G.done = 0.0001;
    s.winner === me ? sfx.win() : sfx.lose();
    Snd.music(false);
    if (duo) { duo.score[s.winner === me ? 'me' : 'you']++; }
  }
  if (G.done) { G.done += DT; if (G.done > 1.1 && screen === 'play') result(); }
}

function result() {
  const { s, me } = game, won = s.winner === me;
  $('#res-title').textContent = s.winner === 'man' ? '볼 세 번 냠냠 성공!' : '볼 지키기 성공!';
  const bites = 3 - s.lives;
  $('#res-sub').textContent = won
    ? (me === 'man' ? `${Math.round(s.round - s.time)}초 만에 다 깨물었어요. 이겼어요!` : bites ? `${bites}번 물렸지만 끝까지 지켰어요. 이겼어요!` : '한 번도 안 물렸어요. 완벽해요!')
    : (me === 'man' ? `볼 ${bites}번에서 시간이 끝났어요. 아까워요!` : '볼이 말랑말랑해졌어요. 다시 도전!');
  if (duo) { $('#res-score').hidden = false; $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`; }
  game.pic = { win: s.winner, bitten: bites };
  $('#res-log').disabled = !!duo; // 방에 있을 때는 글자로만
  Account.note({ game: 'bite', duo: game.mode !== 'solo', role: me, level: game.mode !== 'solo' ? null : duo ? 'normal' : solo.level, map: s.map, won, score: bites, secs: s.round - s.time }, $('#res-log'));
  lock?.release?.().catch(() => {}); lock = null;
  show('result'); pair.sync();
}
$('#again').onclick = () => { if (!duo) return start('solo', solo.role); if (!duo.peer) return openLobby(); pair.toggle(); };
// 역할이나 캐릭터 바꾸기 (대기실과 결과 화면)
function flip(k) {
  if (!duo) { setSolo(k, other(solo[k])); return pair.sync(); }
  if (!duo.peer && screen === 'result') return openLobby();
  want({ [k]: other(duo[k]) });
}
$('#res-swap').onclick = $('#lobby-swap').onclick = () => flip('role');
$('#res-who').onclick = $('#lobby-who').onclick = () => flip('who');
$('#res-home').onclick = goHome;
$('#res-log').onclick = () => Account.open('bite');
$('#res-fit').onclick = () => Shop.open({ game: 'bite', who: cast().who, role: nowRole() });
Account.mount($('#account')); Shop.badge($('#shop')); Rank.badge($('#rank'));
function goHome() { game = null; pair.shut(); Snd.music(false); if (duo) leave(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play') return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속 뛰고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { game.paused = false; Snd.music(true, false, game.s.map); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 역할, 캐릭터, 맵을 정리하고 규칙도 맡아요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => {
  e.preventDefault();
  const c = $('#code').value.replace(/\D/g, '');
  if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요');
  $('#code').blur();
  enter(c, false);
};
const seatKey = (code) => 'cheekbite:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: solo.role, who: solo.who } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: ROLE[seat?.role] ? seat.role : 'man', who: NAME[seat?.who] ? seat.who : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, map: solo.map, kits: safeKits(), fresh: !seat });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  });
  d.room.pref = seat;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Snd.music(false); show('lobby'); syncLobby(); }
function leave() {
  const d = duo; duo = null; d?.room.close(); syncPicks();
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ }
}
const seatMsg = () => ({ t: 'lob', lr: duo.role, lw: duo.who, mp: duo.map });
function onPeer(p, why) {
  duo.peer = p;
  if (p) {
    sfx.item();
    if (duo.room.lead) {
      if (duo.fresh && ROLE[p.pref?.role] && NAME[p.pref?.who]) { duo.role = other(p.pref.role); duo.who = other(p.pref.who); }
      duo.room.send(seatMsg());
    }
    duo.fresh = false;
    duo.kits = safeKits(); sendKits();
    duo.score = { me: 0, you: 0 };
    if (screen === 'result') toast('친구가 돌아왔어요!');
  } else if (game && game.mode !== 'solo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    game.mode = 'solo'; game.ai = new AI(other(game.me), 'normal');
    toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  syncLobby();
}
function want(seat) { // 자리나 맵 바꾸기
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ ...seatMsg(), t: 'want' });
  else { duo.room.pref = { role: duo.role, who: duo.who }; if (duo.peer) duo.room.send(seatMsg()); }
  syncLobby();
}
function go() { // 방장 휴대폰에서 시작해요
  if (!duo?.peer) return;
  const sd = 1 + ((Math.random() * 1e9) | 0), k = lineup(); // 두 휴대폰이 똑같은 차림으로 시작하게 방장이 정해서 보내요
  duo.last = { t: 'start', lr: duo.role, lw: duo.who, sd, mp: duo.map, k };
  duo.room.send(duo.last); start('lead', duo.role, sd, duo.map, k);
}
const busy = () => game && game.mode !== 'solo' && !game.done;
function onMsg(m) {
  const lead = duo.room.lead;
  if (pair.msg(m)) return;
  const seat = ROLE[m.lr] && NAME[m.lw];
  const move = () => { // 상대가 정한 자리와 맵에 맞추기
    const far = duo.map !== Sim.safeMap(m.mp);
    Object.assign(duo, { role: other(m.lr), who: other(m.lw), map: Sim.safeMap(m.mp), fresh: false }); syncLobby();
    if (screen === 'result' && far) toast(`다음은 ${Sim.MAPS[duo.map].name}!`);
  };
  if (m.t === 'lob' && !lead && seat) move();
  else if (m.t === 'want' && lead && !busy() && seat) { move(); duo.room.pref = { role: duo.role, who: duo.who }; duo.room.send(seatMsg()); }
  else if (m.t === 'kit') duo.kits = safeKits(m.k);
  else if (m.t === 'start' && !lead && seat && duo.seen !== m.sd) { duo.seen = m.sd; move(); start('guest', duo.role, m.sd, duo.map, safeLineup(m.k)); }
  else if (m.t === 's' && game && game.mode !== 'solo' && m.m === game.mid) {
    if (!m.c.every(Number.isFinite)) return;
    game.net = Sim.unpackChar(m.c);
    if (game.mode === 'guest' && m.r) {
      const was = game.s.phase;
      Sim.applyRules(game.s, m.r);
      for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; onEvent(e); }
      if (was === 'bite' && game.s.phase === 'play') view.event({ k: 'afterbite' }, game.s);
    }
  }
}
function syncLobby() {
  if (!duo) return;
  syncPicks();
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role, who: duo.who })); } catch { /* 무시 */ }
  for (const r of ['man', 'crew']) {
    const el = $('#seat-' + r), mine = r === duo.role;
    el.classList.toggle('mine', mine); el.classList.toggle('empty', !mine && !duo.peer);
    el.querySelector('small').textContent = mine ? `나 (${NAME[duo.who]})` : duo.peer ? `친구 (${NAME[other(duo.who)]})` : '기다리는 중';
  }
  const p = !!duo.peer;
  const odd = !p && (duo.status === 'older' || duo.status === 'newer'); // 친구와 게임 버전이 달라요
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
  const url = `${location.origin}${location.pathname}#${duo.room.code}`;
  const data = { title: '볼깨물기', text: '앙! 볼깨물기 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); }
  catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() {
  if (location.hash === '#bite') { history.replaceState(null, '', location.pathname + location.search); if (!duo && !game) show('title'); return; } // 볼깨물기로 바로 가는 주소
  const m = /^#(\d{5})$/.exec(location.hash);
  if (m && duo?.room.code !== m[1]) enter(m[1], false);
}
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, t: 0, moved: false };
const JR = 46;
const cv = $('#stage');
cv.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || joy.id !== null) return;
  e.preventDefault();
  cv.setPointerCapture?.(e.pointerId);
  Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false });
});
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joy.id) return;
  joy.x = e.clientX; joy.y = e.clientY;
  let dx = joy.x - joy.ox, dy = joy.y - joy.oy;
  const d = Math.hypot(dx, dy);
  if (d > 9) joy.moved = true;
  if (d > JR) { joy.ox += (dx / d) * (d - JR); joy.oy += (dy / d) * (d - JR); dx = joy.x - joy.ox; dy = joy.y - joy.oy; }
  if (d < 7) { input.x = input.y = 0; return; }
  const m = Math.min(1, d / 24);
  input.x = (dx / (Math.min(d, JR) || 1)) * m; input.y = (dy / (Math.min(d, JR) || 1)) * m;
});
const joyEnd = (e) => {
  if (e.pointerId !== joy.id) return;
  if (e.type === 'pointerup' && !joy.moved && performance.now() - joy.t < 220) input.act = true; // 톡 치면 기술
  joy.id = null; input.x = input.y = 0;
};
cv.addEventListener('pointerup', joyEnd);
cv.addEventListener('pointercancel', joyEnd);
$('#skill').addEventListener('pointerdown', (e) => { e.preventDefault(); if (game && Sim.canDash(game.s[game.me])) input.act = true; });
$('#skill').addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });

const keys = new Set();
const KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
function keyMove() { let x = 0, y = 0; for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; } if (joy.id === null) { input.x = Math.sign(x); input.y = Math.sign(y); } }
addEventListener('keydown', (e) => {
  if (screen !== 'play') return;
  if (KEY[e.code]) { keys.add(e.code); keyMove(); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) { if (Sim.canDash(game.s[game.me])) input.act = true; e.preventDefault(); }
  if (e.code === 'Escape') $('#btn-menu').onclick();
});
addEventListener('keyup', (e) => { if (keys.delete(e.code)) keyMove(); });
addEventListener('blur', () => { keys.clear(); keyMove(); });

// ───────────── 그리기 루프 ─────────────
let rz = 0;
const onResize = () => { clearTimeout(rz); rz = setTimeout(() => view.resize(), 60); };
addEventListener('resize', onResize);
addEventListener('orientationchange', onResize);

function drawLives(cv, n, t) {
  const dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (cv.width !== 118 * dpr) { cv.width = 118 * dpr; cv.height = 40 * dpr; }
  const g = cv.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 118, 40);
  for (let i = 0; i < 3; i++) { g.save(); g.translate(20 + i * 37, 21); g.globalAlpha = i < n ? 1 : 0.28; drawMochi(g, 1.28, i < n ? t + i : 0); g.restore(); }
}
let hudKey = '';
function hud(t) {
  const { s, me } = game, c = s[me];
  drawLives($('#lives'), s.lives, t);
  const sec = Math.ceil(s.time), key = sec + '|' + s.lives;
  if (key !== hudKey) {
    hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= 10 && s.phase === 'play');
    $('#lives').setAttribute('aria-label', `남은 볼 ${s.lives}개`);
  }
  const b = $('#skill'), q = c.cd / Sim.SKILL[me].cd;
  b.style.setProperty('--cd', q.toFixed(3)); b.classList.toggle('ready', q <= 0 && s.phase === 'play'); b.classList.toggle('zip', c.zip > 0);
}
function drawJoy() {
  if (joy.id === null || screen !== 'play') return;
  const g = view.g;
  g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  g.globalAlpha = 0.5; g.beginPath(); g.arc(joy.ox, joy.oy, JR, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#5a3436'; g.stroke();
  g.globalAlpha = 0.85; g.beginPath(); g.arc(joy.x, joy.y, 21, 0, 7); g.fillStyle = '#ffb3bd'; g.fill(); g.stroke(); g.globalAlpha = 1;
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live ? game?.s : null);
  const t = view.t; pair.frame(t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    view.game(game.s, { me: game.me, taunt: game.ai?.emote === 'taunt' });
    if (screen !== 'result') hud(t);
    drawJoy();
    if (screen === 'result' && game.pic) portrait($('#res-pic'), 'both', game.kits, t, game.pic);
  } else {
    screen === 'hub' ? drawHub(view, Shop.hair()) : view.title(screen === 'title', Shop.hair());
    if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role, on = r === solo.role; portrait(b.firstElementChild, r, lookOf(r), on ? t : t * 0.5, { on }); }
    if (screen === 'lobby' && duo) for (const r of ['man', 'crew']) portrait($(`#seat-${r} canvas`), r, lookOf(r), t, { on: !!duo.peer });
  }
}
document.fonts?.load('20px Jua', '볼깨물기').then(() => drawPics(true)).catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
initHub({ open: show, say: toast });
show('hub');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input }; // 개발용
