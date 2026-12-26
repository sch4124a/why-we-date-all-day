import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait, resultPic, gauge, nap } from './view.js';
import { quilt, quiltBall, pig } from './room.js';
import { C, ell, fs, rr, shadow, drawMan } from '../../js/art.js';
import * as Fx from './sound.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';
import { how, finger, word, bubble, arrow } from '../../js/how.js';
import { watchUpdates, refresh } from '../../js/update.js';

const ID = 'wake';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cheekbite:wake:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:wake:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
const NAME = { man: '뽀글이', girl: '여자친구' };
const other = (r) => (r === 'man' ? 'girl' : 'man');

const view = new View($('#stage'));
const input = { x: 0, y: null, on: false };
let screen = 'title', game = null, duo = null;
// 내 선택. 다음에 와도 그대로 있어요
const my = { role: store.get('role', 'girl'), level: store.get('level', 'normal') };
if (!NAME[my.role]) my.role = 'girl';
const save = () => { for (const k in my) store.set(k, my[k]); };

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  $('#hud').hidden = !(id === 'play' || id === 'menu');
  if (id !== 'play') drop();
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { Snd.unlock(); Fx.unlock(); }, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// 그림으로 보는 게임 방법
const sleepy = (g, x, y, k, t) => { g.save(); g.translate(x, y); g.scale(k, k); nap(g, '', [], t, true); g.restore(); };
const HOW = [
  ['뽀글이가\n더 자고 싶대요', (g, t) => { sleepy(g, 100, 84, 1.02, t); bubble(g, ['7분 14초만~', '6분 15초만~', '8분 8초만~'][Math.floor(t * 0.7) % 3], 100, 24, 18); }],
  ['문질문질! 가운데가\n제일 간지러워요', (g, t) => { // 가운데일수록 진하게. 게임 속 노란 자리와 같은 색이에요
    rr(g, 26, 5, 148, 150, 18); fs(g, '#fff', C.line, 2.6); rr(g, 52, 11, 96, 46, 15); fs(g, '#d3e6fb', C.line, 2.2);
    for (const [y, w, h, c] of [[117, 42, 12, '#ffeaa0'], [84, 58, 15 + Math.sin(t * 5) * 1.5, '#ffc93c']]) { ell(g, 100, y, w, h); fs(g, c, null); }
    g.save(); g.translate(100, 125); g.rotate(Math.sin(t * 17) * 0.03); g.scale(1.36, 1.36); drawMan(g, { t, mood: 'happy', la: 0.7, ra: -0.7 }); g.restore();
    finger(g, 104 + Math.sin(t * 11) * 14, 85, 1.05); word(g, '간질', 45, 78 + Math.sin(t * 9) * 3, 18, '#ffb347'); word(g, '간질', 160, 62 - Math.sin(t * 9) * 3, 18, '#ffb347');
  }],
  ['뽀글이는 이불을\n끌어서 막아요', (g, t) => { const u = Math.sin(t * 1.8) * 17; sleepy(g, 88, 52, 1, t); g.save(); g.translate(88, 104 + u); g.scale(0.62, 0.62); g.translate(-162, 0); quilt(g, 0, 96, t, 0, C.skin); g.restore(); finger(g, 128, 84 + u, 1.1); arrow(g, 180, 46, -Math.PI / 2, 0.85); arrow(g, 180, 84, Math.PI / 2, 0.85); }],
  ['눈금이 꽉 차면\n벌떡!', (g, t) => { const q = (t * 0.45) % 1, f = Math.min(1, q * 1.5), up = f >= 1; rr(g, 34, 12, 146, 24, 12); fs(g, '#fff8ec', C.line, 3); g.save(); rr(g, 35.5, 13.5, 143, 21, 10.5); g.clip(); g.fillStyle = up ? '#ff7d8c' : '#ffb055'; g.fillRect(34, 12, 146 * f, 24); g.restore(); g.save(); g.translate(32, 24); pig(g, 13, { lw: 2.2, awake: f > 0.6 }); g.restore(); if (!up) { sleepy(g, 100, 92, 0.86, t); return; } g.save(); g.translate(92, 124 - Math.abs(Math.sin(t * 8)) * 8); g.scale(0.94, 0.94); shadow(g, 0, 0, 17); drawMan(g, { t: t * 2, mood: 'sad', la: 2.2, ra: -2.2 }); g.restore(); quiltBall(g, 160, 100, t, 0.6); word(g, '벌떡!', 40, 62, 24); }],
];
how($('#help .bd'), HOW);

// ───────────── 고르기 ─────────────
const role = () => (duo ? duo.role : my.role);
const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: ID, who: role }));
function syncPick() {
  for (const k of ['role', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === my[k]);
  for (const f of syncFits) f();
}
for (const k of ['role', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => { my[k] = b.dataset[k]; save(); syncPick(); };
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role, other, name: (r) => NAME[r], job: (r) => ({ man: '이불로 막고 더 자요', girl: '간질간질 깨워요' })[r],
  key: () => (duo.room.lead ? duo.role : other(duo.role)), begin: () => leadStart(), tell: () => duo.room.send(seatMsg()), last: () => duo.last,
  draw: (cv, r, me, t) => portrait(cv, r, me || !duo ? Shop.kit(r) : Shop.check(r, duo.kits?.[r]), t, true) });
$('#res-fit').onclick = () => Shop.open({ game: ID, who: role() });
$('#solo-start').onclick = startSolo;
function startSolo() { const foe = other(my.role); start('solo', my.role, { [my.role]: Shop.kit(my.role), [foe]: Shop.randomKit(foe) }); }

// ───────────── 게임 시작과 진행 ─────────────
// mode: solo(컴퓨터 상대) / duo. 심판은 여자친구 쪽이 맡아요
function start(mode, r, cfg, seed = 1 + ((Math.random() * 1e9) | 0)) {
  game = { s: Sim.newGame(seed, cfg), mode, role: r, mid: seed, ai: mode === 'solo' ? new AI(other(r), my.level) : null, level: mode === 'solo' ? my.level : null, net: null, lastEv: 0, remEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, sent: '', noted: false, snore: 1 };
  view.reset(); kb.i = -1; Object.assign(input, { x: 0, y: null, on: false }); hudKey = '';
  $('#clock').textContent = game.s.round; pair.clear(); Fx.lullaby(true); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
const judge = () => game.mode === 'solo' || game.role === 'girl';

function onEvent(e) {
  const { s, role: r } = game;
  view.event(e, s);
  if (e.k === 'go') sfx.go();
  if (e.k === 'block') { sfx.pop(); if (r === 'man') Snd.buzz(12); }
  if (e.k === 'last') { sfx.ding(); Fx.lullaby(true, true); }
  if (e.k === 'over') { Fx.lullaby(false); if (e.w === 'girl') Fx.up(); else Fx.snore(); }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, role: r, mode } = G, foe = other(r);
  if (kb.i >= 0 && r === 'girl' && hold.id === null) { const p = Sim.SPOTS[Sim.SPOT_KEYS[kb.i]], a = view.t * 16; Object.assign(input, { on: true, x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a * 0.7) * 9 }); }
  if (kb.dy && r === 'man') input.y = s.man.y + kb.dy * 60;
  Sim.stepChar(s, r, input, DT);
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT); else if (G.net) Sim.followNet(s, foe, G.net, DT);
  judge() ? Sim.stepRules(s, DT) : Sim.stepTimers(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  const sec = Math.ceil(s.phase === 'count' ? Math.min(3, s.pt) : s.time);
  if (sec !== G.lastTick) { G.lastTick = sec; if (s.phase === 'count' && sec > 0) sfx.count(); if (s.phase === 'play' && sec <= 10 && sec > 0) sfx.tick(); }
  if (s.phase === 'play') { if (s.man.giggle > 0) { Fx.giggle(); G.snore = 1.4; } else if ((G.snore -= DT) <= 0) { G.snore = 3.2; Fx.snore(); } }
  if (mode === 'duo' && duo?.room) {
    G.sendT -= DT;
    const me = s[r], now = r === 'man' ? '' : `${me.on}|${s.phase}`; // 중요한 순간에는 바로 보내요
    if (G.sendT <= 0 || now !== G.sent) {
      G.sendT = 1 / duo.room.hz; G.sent = now;
      duo.room.send(r === 'man' ? { t: 's', m: G.mid, c: Sim.packMan(me) } : { t: 's', m: G.mid, c: Sim.packGirl(me), r: Sim.packRules(s) });
    }
  }
  if (s.phase === 'over' && !G.done) { G.done = 0.0001; drop(); if (mode === 'duo' && duo) duo.score[s.winner === r ? 'me' : 'you']++; }
  if (G.done) {
    const was = G.done; G.done += DT;
    if (was < 0.9 && G.done >= 0.9) s.winner === r ? sfx.win() : sfx.lose();
    if (G.done > 3 && screen === 'play') result();
  }
}

function result() {
  const { s, role: r, mode } = game, won = s.winner === r, girl = s.winner === 'girl', secs = +(s.round - s.time).toFixed(1);
  $('#res-title').textContent = girl ? '벌떡 일어났다!' : '결국 더 잤다!';
  $('#res-sub').textContent = `${girl ? `${secs}초 만에 깨웠어요` : `${Sim.span(s.say)} 더 잤어요`}\n${won ? '이겼어요!' : '다시 도전!'}`;
  $('#res-score').hidden = !duo; if (duo) $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`;
  lock?.release?.().catch(() => {}); lock = null;
  if (!game.noted) {
    game.noted = true; $('#res-log').disabled = !!duo;
    Account.note({ game: ID, duo: !!game.wasDuo || mode === 'duo', role: r, level: mode === 'duo' ? null : game.level, map: null, won, score: r === 'man' ? Math.floor((s.round - s.time) * Sim.FAST) : Math.floor(s.wake), secs }, $('#res-log')); // 점수: 뽀글이는 더 잔 시간(말한 시간으로 셈한 초), 여자친구는 깨운 정도(100이면 벌떡)
  }
  show('result'); pair.sync();
}
$('#res-log').onclick = () => Account.open(ID);
$('#again').onclick = () => { if (!duo) return startSolo(); if (!duo.peer) return openLobby(); pair.toggle(); };
$('#res-swap').onclick = () => {
  if (!duo) { my.role = other(my.role); save(); syncPick(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  want({ role: other(duo.role) });
};
$('#res-home').onclick = goHome;
function goHome() { game = null; pair.shut(); Fx.lullaby(false); if (duo) leave(); syncPick(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play' || game.done) return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Fx.lullaby(false);
};
$('#resume').onclick = () => { if (!game) return goHome(); game.paused = false; show('play'); if (!game.done) Fx.lullaby(true, game.s.phase === 'play' && game.s.time <= Sim.LAST); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 역할을 정리해요. 게임이 시작되면 심판은 여자친구 쪽이에요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, false); };
const seatKey = (code) => 'cheekbite:wake:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: my.role } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: seat?.role === 'girl' ? 'girl' : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, kits: null, fresh: !seat });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, ID);
  d.room.pref = seat;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Fx.lullaby(false); show('lobby'); syncLobby(); }
function leave() { const d = duo; duo = null; d?.room.close(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
const seatMsg = () => ({ t: 'lob', role: duo.role });
const tellKit = () => { if (duo?.peer) duo.room.send({ t: 'kit', m: Shop.kit('man'), g: Shop.kit('girl') }); };
Shop.watch(tellKit); // 차림을 바꾸면 친구에게도
function onPeer(p, why) {
  duo.peer = p; duo.kits = null;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (duo.fresh && NAME[p.pref?.role]) duo.role = other(p.pref.role); duo.room.send(seatMsg()); }
    duo.fresh = false; duo.score = { me: 0, you: 0 }; tellKit();
    if (screen === 'result') toast('친구가 돌아왔어요!');
  } else if (game && game.mode === 'duo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    Object.assign(game, { mode: 'solo', wasDuo: true, level: 'normal', ai: new AI(other(game.role), 'normal') });
    toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  syncLobby();
}
function want(seat) { // 역할 바꾸기
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ t: 'want', role: duo.role });
  else { duo.room.pref = { role: duo.role }; if (duo.peer) duo.room.send(seatMsg()); }
  syncLobby();
}
$('#swap-role').onclick = () => want({ role: other(duo.role) });
$('#lobby-start').onclick = pair.toggle;
$('#lobby-refresh').onclick = refresh;
$('#lobby-leave').onclick = goHome;
const busy = () => game && !game.done;
function leadStart() { // 방장 휴대폰에서 시작해요
  if (!duo.peer || busy()) return;
  if (!duo.kits) { duo.room.send({ t: 'kit?' }); setTimeout(() => { if (duo?.peer && !busy()) { duo.kits ||= {}; leadStart(); } }, 700); return; } // 아직 못 받았으면 잠깐 기다려요
  const foe = other(duo.role), cfg = { [duo.role]: Shop.kit(duo.role), [foe]: Shop.check(foe, duo.kits[foe]) }, sd = 1 + ((Math.random() * 1e9) | 0);
  duo.last = { t: 'start', sd, role: duo.role, m: cfg.man, g: cfg.girl };
  duo.room.send(duo.last); start('duo', duo.role, cfg, sd);
}
function moveTo(m) { // 상대가 정한 자리에 맞추기
  duo.role = other(m.role); duo.fresh = false; syncLobby();
}
const nums = (a, n) => Array.isArray(a) && a.length >= n && a.every(Number.isFinite);
const goodRules = (r) => r && [r.pt, r.t, r.k, r.m].every(Number.isFinite) && Array.isArray(r.g) && Array.isArray(r.e);
function onMsg(m) {
  const lead = duo.room.lead, seat = NAME[m.role];
  if (pair.msg(m)) return;
  if (m.t === 'lob' && !lead && seat) moveTo(m);
  else if (m.t === 'want' && lead && !busy() && seat) { moveTo(m); duo.room.pref = { role: duo.role }; duo.room.send(seatMsg()); }
  else if (m.t === 'kit') { duo.kits = { man: m.m, girl: m.g }; syncLobby(); }
  else if (m.t === 'kit?') tellKit();
  else if (m.t === 'lost' && lead && duo.last && game?.mode === 'duo') duo.room.send(duo.last);
  else if (m.t === 'start' && !lead && seat && Number.isFinite(m.sd) && duo.seen !== m.sd) {
    duo.seen = m.sd;
    duo.role = other(m.role); start('duo', duo.role, { man: Shop.check('man', m.m), girl: Shop.check('girl', m.g) }, m.sd);
  } else if (m.t === 's') {
    if (!game || game.mode !== 'duo' || m.m !== game.mid) { // 시작 신호를 놓쳤으면 다시 받아요
      const now = performance.now(); if (!lead && !busy() && now - (duo.lostT || 0) > 1000 && m.m !== game?.mid) { duo.lostT = now; duo.room.send({ t: 'lost' }); }
      return;
    }
    const { s } = game;
    if (game.role === 'girl') { if (nums(m.c, 2)) game.net = Sim.unpackMan(m.c); return; }
    if (nums(m.c, 4)) game.net = Sim.unpackGirl(m.c);
    if (goodRules(m.r)) { Sim.applyRules(s, m.r); for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; onEvent(e); } }
  }
}
function syncLobby() {
  if (!duo) return;
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role })); } catch { /* 무시 */ }
  for (const r of Sim.ROLES) {
    const el = $('#seat-' + r), me = r === duo.role;
    el.classList.toggle('mine', me); el.classList.toggle('empty', !me && !duo.peer);
    el.querySelector('small').textContent = me ? '나' : duo.peer ? '친구' : '기다리는 중';
  }
  const p = !!duo.peer, odd = !p && (duo.status === 'older' || duo.status === 'newer');
  $('#lobby-start').hidden = !p; $('#invite').hidden = p || odd; $('#lobby-refresh').hidden = !odd || duo.status !== 'older';
  $('#lobby-msg').textContent = p ? '둘 다 모였어요!'
    : duo.status === 'older' ? '친구는 새 버전이에요. 새로고침하면 바로 만나요.'
    : duo.status === 'newer' ? '친구가 예전 버전이에요. 친구 화면에서 새로고침을 누르면 바로 만나요.'
    : duo.status === 'full' ? '이미 두 명이 놀고 있는 방이에요.'
    : duo.status !== 'online' ? '연결하는 중이에요…'
    : duo.guest ? '친구를 기다려요. 친구가 게임 화면을 열면 바로 만나요.' : '링크를 받은 친구가 열면 바로 만나요.';
  syncPick(); pair.sync();
}
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: '일어나 이 뙈지야!', text: '일어나 이 뙈지야! 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); } catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], false); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
// 여자친구: 손가락이 닿은 곳을 문질러요. 뽀글이: 아무 데나 대고 위아래로 끌면 이불이 따라와요
const hold = { id: null, y0: 0, from: 0 }, kb = { i: -1, dy: 0 }, stage = $('#stage');
function drop() { hold.id = null; input.on = false; input.y = null; kb.i = -1; kb.dy = 0; }
function reach(e) { const [x, y] = view.at(e.clientX, e.clientY); if (game.role === 'girl') Object.assign(input, { on: true, x, y: y - 10 }); else input.y = hold.from + ((e.clientY - hold.y0) / view.k) * 1.25; }
stage.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || !game) return; e.preventDefault();
  if (hold.id !== null) return;
  try { stage.setPointerCapture(e.pointerId); } catch { /* 무시 */ }
  Object.assign(hold, { id: e.pointerId, y0: e.clientY, from: game.s.man.y }); kb.i = -1; reach(e);
});
stage.addEventListener('pointermove', (e) => { if (e.pointerId === hold.id && game) reach(e); });
const letGo = (e) => { if (e.pointerId === hold.id) { hold.id = null; input.on = false; input.y = null; } };
stage.addEventListener('pointerup', letGo); stage.addEventListener('pointercancel', letGo);
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
// 키보드: 위아래로 이불을 끌거나 문지를 곳을 옮겨요 (오른쪽은 손 떼기)
const DIR = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 };
addEventListener('keydown', (e) => {
  if (screen !== 'play' || !game) return; const d = DIR[e.code];
  if (d) { if (game.role === 'man') kb.dy = d; else if (!e.repeat) kb.i = kb.i < 0 ? (d > 0 ? 0 : Sim.SPOT_KEYS.length - 1) : Math.min(Sim.SPOT_KEYS.length - 1, Math.max(0, kb.i + d)); e.preventDefault(); }
  if (e.code === 'ArrowRight' || e.code === 'KeyD') { kb.i = -1; input.on = false; }
  if (e.code === 'Escape') $('#btn-menu').onclick();
});
addEventListener('keyup', (e) => { if (DIR[e.code] && DIR[e.code] === kb.dy) { kb.dy = 0; input.y = null; } });
addEventListener('blur', drop);

// ───────────── 그리기 루프 ─────────────
let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { view.resize(); }, 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
let hudKey = '';
function hud(t) {
  const { s } = game; gauge($('#gauge'), s, t);
  const sec = Math.ceil(s.time), key = `${sec}|${s.phase}`; if (key === hudKey) return;
  hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= 10 && s.phase === 'play'); $('#gauge').setAttribute('aria-label', `깬 정도 ${Math.round(s.wake)}퍼센트`);
}
function cards(t) { // 카드 속 그림
  if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role; portrait(b.firstElementChild, r, Shop.kit(r), t, r === my.role); }
  if (screen === 'lobby' && duo) for (const r of Sim.ROLES) { const me = r === duo.role; portrait($(`#seat-${r} canvas`), r, me ? Shop.kit(r) : Shop.check(r, duo.kits?.[r]), t, me || !!duo.peer); }
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live && game ? game.s : null); pair.frame(view.t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    view.game(game.s, { role: game.role }); if (screen !== 'result') hud(view.t); else resultPic($('#res-pic'), game.s, view.t);
  } else { view.title(screen === 'title', screen === 'title' && $('#title .stack').getBoundingClientRect().top, Shop.hair()); cards(view.t); }
}
document.fonts?.load('20px Jua', '일어나').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
syncPick(); show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input, my, Sim, start, Shop }; // 개발용
