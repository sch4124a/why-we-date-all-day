import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait, thumb, resultPic, meter } from './view.js';
import * as Fx from './sound.js';
import { trash, cloth, stack, washer, bin } from './stuff.js';
import { how, man, girl, finger, button, bubble, word, arrow } from '../../js/how.js';
import { C } from '../../js/art.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';
import { watchUpdates, refresh } from '../../js/update.js';

const ID = 'clean';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cheekbite:clean:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:clean:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
const NAME = { man: '뽀글이', girl: '여자친구' }, MAP = { room: '방', living: '거실' };
const DO = { room: { man: '쓰레기 만들기', girl: '쓰레기 치우기' }, living: { man: '빨래 널기', girl: '빨래 개기' } };
const other = (r) => (r === 'man' ? 'girl' : 'man');

const view = new View($('#stage'));
const input = { x: 0, y: 0, act: false };
let screen = 'title', game = null, duo = null;
// 내 선택. 다음에 와도 그대로 있어요
const my = { role: store.get('role', 'girl'), map: store.get('map', 'room'), level: store.get('level', 'normal') };
if (!NAME[my.role]) my.role = 'girl';
if (!MAP[my.map]) my.map = 'room'; if (!['easy', 'normal', 'hard'].includes(my.level)) my.level = 'normal';
const save = () => { for (const k in my) store.set(k, my[k]); };

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  $('#hud').hidden = !(id === 'play' || id === 'menu');
  $('#skill').hidden = id !== 'play';
  if (id !== 'play') { joy.id = null; input.x = input.y = 0; }
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { Snd.unlock(); Fx.unlock(); }, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.id !== 'skill') sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 고르기 ─────────────
const role = () => (duo ? duo.role : my.role), map = () => (duo ? duo.map : my.map);
const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: ID, who: role }));
for (const box of $$('.maps')) for (const m of Object.keys(MAP)) {
  const b = document.createElement('button'), cv = document.createElement('canvas'), n = document.createElement('b'), s = document.createElement('small');
  b.type = 'button'; b.dataset.map = m; b.setAttribute('role', 'radio'); n.textContent = MAP[m]; s.textContent = m === 'room' ? '쓰레기' : '빨래'; b.append(cv, n, s);
  b.onclick = () => { if (duo) { if (duo.map !== m) want({ map: m }); } else { my.map = m; save(); } syncPick(); };
  box.append(b);
}
// 게임 방법은 그림 네 장. 고른 맵에 맞는 그림을 보여 줘요
const put = (g, k, x, y) => { g.save(); g.translate(x, y); trash(g, k, 0.95); g.restore(); };
const wear = (g, k, x, y, t, wet) => { g.save(); g.translate(x, y); cloth(g, k, t, wet); g.restore(); };
const rope = (g, x0, x1) => { for (const [w, c] of [[6, C.line], [3, '#eaf4f6']]) { g.beginPath(); g.moveTo(x0, 38); g.lineTo(x1, 38); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
const controls = (name) => ['끌어서 움직이고\n버튼을 톡!', (g, t) => { const p = t % 1.6; for (const s of [-1, 1]) arrow(g, 56 + s * 38, 50, s > 0 ? 0 : Math.PI, 0.95); finger(g, 56 + Math.sin(t * 2) * 20, 46, 1.15); button(g, 150, 62, p < 0.8 ? name : '치웠어?', p < 0.8 ? '#ff9f43' : '#59c3b5', 34, p % 0.8 < 0.2 ? 1 : 0); finger(g, 158, 76 - (p % 0.8 < 0.2 ? 0 : 7), 1, p % 0.8 < 0.4 ? 1 - (p % 0.8) * 2.5 : 0); }];
const FREEZE = ['"치웠어?"에 걸리면\n얼음!', (g, t) => { girl(g, 52, 122, 0.95, { t, fx: 0.6, mood: 'scared', la: 2.2, ra: -2.2 }); man(g, 148, 122, 0.95, { t: 0, mood: 'sad', la: 2.6, ra: -2.6 }); bubble(g, '치웠어?!', 60, 18, 18, '#fff'); for (const d of [-1, 0, 1]) { g.save(); g.translate(148 + d * 13, 22 + Math.abs(d) * 4 + Math.sin(t * 9) * 1.5); g.rotate(d * 0.4); word(g, '!', 0, 0, 22); g.restore(); } }];
const HOW = {
  room: [
    ['뽀글이는 모아서 휙!\n목표보다 많으면 승리', (g, t) => { const q = (t * 1.1) % 1, n = Math.floor(t * 1.1); [[128, 112, 0], [170, 104, 3], [150, 88, 5]].forEach(([x, y, k]) => put(g, k, x, y)); man(g, 58, 120, 0.98, { t, fx: 0.4, la: 0.9, ra: q < 0.25 ? -2 : -1.1 }); g.save(); g.translate(82 + q * 92, 74 - Math.sin(q * 3.1) * 34 + q * 26); g.rotate(q * 6); trash(g, n % 8, 0.95); g.restore(); }],
    ['여자친구는 줍고 쏙!\n목표까지 줄이면 승리', (g, t) => { g.save(); g.translate(174, 122); bin(g, (t * 0.32) % 1 > 0.8 ? 1 - ((t * 0.32) % 1 - 0.8) * 5 : 0, t); g.restore(); const x = 22 + Math.min(1, ((t * 0.32) % 1) * 1.25) * 112; [66, 102, 138].forEach((X, i) => { if (X > x + 12) put(g, [0, 4, 7][i], X, 112); else if (x - X < 34) word(g, '쏙!', X, 60, 22, '#59c3b5'); }); girl(g, x, 118, 0.98, { t, moving: true, walk: t * 12, fx: 0.7 }); }],
    controls('휙!'), FREEZE,
  ],
  living: [
    ['뽀글이는 빨래 널기\n목표보다 많으면 승리', (g, t) => { const q = (t * 0.45) % 1, x = 74 + q * 74; rope(g, 96, 196); wear(g, 0, 114, 40, t, 0); if (q > 0.85) wear(g, 2, 150, 40, t, 1); wear(g, 1, 182, 40, t, 0); g.save(); g.translate(8, 120); g.scale(0.72, 0.72); washer(g, 0, 0, t, 1); g.restore(); man(g, x, 124, 0.86, { t, fx: 0.6, moving: true, walk: t * 12 }); if (q < 0.85) wear(g, 2, x + 22, 74, t, 1); }],
    ['여자친구는 빨래 개기\n목표까지 줄이면 승리', (g, t) => { const q = (t * 0.45) % 1, n = q > 0.35 ? (q > 0.7 ? 3 : 2) : 1; rope(g, 14, 190); [40, 92, 144].forEach((x, i) => { if (i + 1 > n || (i === 0 && q < 0.05)) wear(g, [0, 3, 4][i], x, 40, t, 0); }); girl(g, 30 + q * 130, 124, 0.86, { t, fx: 0.6, moving: true, walk: t * 12 }); g.save(); g.translate(56 + q * 130, 96); stack(g, n, t); g.restore(); }],
    controls('탈탈!'), FREEZE,
  ],
};
let howMap = '';
function syncHow() { const m = map(); if (m !== howMap) how($('#help .bd'), HOW[howMap = m]); }

function syncPick() {
  syncHow();
  for (const k of ['role', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === my[k]);
  for (const b of $$('.maps button')) b.setAttribute('aria-checked', b.dataset.map === map());
  $('#res-map').textContent = `${map() === 'room' ? '거실' : '방'}에서 하기`;
  for (const r of Sim.ROLES) $(`#solo [data-role=${r}] small`).textContent = DO[my.map][r];
  for (const f of syncFits) f();
}
for (const k of ['role', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => { my[k] = b.dataset[k]; save(); syncPick(); };
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role, other, name: (r) => NAME[r], job: (r) => DO[map()][r],
  key: () => `${duo.room.lead ? duo.role : other(duo.role)} ${duo.map}`, begin: () => leadStart(), tell: () => duo.room.send(seatMsg()), last: () => duo.last,
  draw: (cv, r, me, t) => portrait(cv, r, me || !duo ? Shop.kit(r) : Shop.check(r, duo.kits?.[r]), map(), t, true) });
$('#res-fit').onclick = () => Shop.open({ game: ID, who: role() });
$('#solo-start').onclick = startSolo;
function startSolo() { const foe = other(my.role); start('solo', my.role, my.map, { [my.role]: Shop.kit(my.role), [foe]: Shop.randomKit(foe) }); }

// ───────────── 게임 시작과 진행 ─────────────
// mode: solo(컴퓨터 상대) / duo. 심판은 여자친구 쪽이 맡아요
function start(mode, r, mp, cfg, seed = 1 + ((Math.random() * 1e9) | 0)) {
  game = { s: Sim.newGame(seed, mp, cfg), mode, role: r, mid: seed, ai: mode === 'solo' ? new AI(other(r), my.level) : null, level: mode === 'solo' ? my.level : null, net: null, lastEv: 0, remEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, sentShot: 0, sentSk: 0, noted: false, lostT: 0 };
  view.reset(); view.banner = null; input.act = false; skillKey = '';
  const b = $('#skill'), txt = r === 'girl' ? '치웠어?' : mp === 'room' ? '휙!' : '탈탈!';
  b.className = `${r} ${mp}`; b.querySelector('span').textContent = txt; b.setAttribute('aria-label', r === 'girl' ? '치웠냐고 물어보기' : mp === 'room' ? '쓰레기 던지기' : '물 털기');
  $('#clock').textContent = Sim.ROUND; pair.clear(); Snd.music(true, false, mp === 'room' ? 'plane' : 'campus'); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
const judge = () => game.mode === 'solo' || game.role === 'girl';

function onEvent(e) {
  const { s, role: r } = game;
  view.event(e, s);
  if (e.k === 'go') sfx.go();
  if (e.k === 'toss') { Fx.toss(e.c); if (r === 'man') Snd.buzz(20 + e.c * 10); }
  if (e.k === 'pick' || e.k === 'fold') { Fx.pick(s.girl.n); if (r === 'girl') Snd.buzz(8); }
  if (e.k === 'dump' || e.k === 'store') { Fx.dump(e.c); if (r === 'girl') Snd.buzz(30); }
  if (e.k === 'hang') { Fx.hang(); if (r === 'man') Snd.buzz(8); }
  if (e.k === 'load') Fx.splash();
  if (e.k === 'nag') { Fx.yell(); if (e.h === 1) { setTimeout(sfx.bonk, 260); if (r === 'man') Snd.buzz([40, 40, 80]); } }
  if (e.k === 'roar') { sfx.grow(); sfx.bonk(); }
  if (e.k === 'shake') Fx.splash();
  if (e.k === 'wet') { sfx.squeak(); if (r === 'girl') Snd.buzz([30, 40, 60]); }
  if (e.k === 'belly') sfx.boing();
  if (e.k === 'luck') sfx.item();
  if (e.k === 'pet') s.map === 'room' ? Fx.meow() : Fx.bark();
  if (e.k === 'rush') sfx.ding();
  if (e.k === 'over') { sfx.ding(); Snd.music(false); }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, role: r, mode } = G, foe = other(r), phase = s.phase;
  Sim.stepChar(s, r, input, DT);
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT); else if (G.net) Sim.followNet(s, foe, G.net, DT);
  judge() ? Sim.stepRules(s, DT) : Sim.stepTimers(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  const sec = Math.ceil(s.phase === 'count' ? Math.min(3, s.pt) : s.time);
  if (sec !== G.lastTick) {
    G.lastTick = sec;
    if (s.phase === 'count' && sec > 0) sfx.count();
    if (s.phase === 'play') { if (sec <= 10 && sec > 0) sfx.tick(); Snd.music(true, sec <= Sim.RUSH, s.map === 'room' ? 'plane' : 'campus'); }
  }
  if (mode === 'duo' && duo?.room) {
    G.sendT -= DT;
    const me = s[r], now = me.shot !== G.sentShot || me.sk !== G.sentSk || (judge() && s.phase !== phase);
    if (G.sendT <= 0 || now) {
      G.sendT = 1 / duo.room.hz; G.sentShot = me.shot; G.sentSk = me.sk;
      const m = { t: 's', m: G.mid, c: Sim.packChar(me) };
      if (r === 'man') m.h = s.shots.slice(-4); else m.r = Sim.packRules(s);
      duo.room.send(m);
    }
  }
  if (s.phase === 'over' && !G.done) { G.done = 0.0001; if (mode === 'duo' && duo) duo.score[s.winner === r ? 'me' : 'you']++; }
  if (G.done) {
    const was = G.done; G.done += DT;
    if (was < 1.6 && G.done >= 1.6) s.winner === r ? sfx.win() : sfx.lose(); // 다 세고 나서
    if (G.done > 3.1 && screen === 'play') result();
  }
}

function result() {
  const { s, role: r, mode } = game, won = s.winner === r, n = Sim.count(s), room = s.map === 'room', what = room ? '쓰레기' : '널린 빨래', gap = Math.abs(n - s.goal);
  $('#res-title').textContent = s.winner === 'girl' ? '치웠어!' : '안 치웠어!';
  $('#res-sub').textContent = `${what} ${n}개, 목표는 ${s.goal}개\n${won ? (gap <= 1 ? '아슬아슬하게 이겼어요!' : '이겼어요!') : gap <= 1 ? '아깝다, 딱 한 끗!' : '다시 도전!'}`;
  $('#res-score').hidden = !duo; if (duo) $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`;
  lock?.release?.().catch(() => {}); lock = null;
  if (!game.noted) {
    game.noted = true; $('#res-log').disabled = !!duo;
    Account.note({ game: ID, duo: !!game.wasDuo || mode === 'duo', role: r, level: mode === 'duo' ? null : game.level, map: s.map, won, score: r === 'man' ? s.made : s.done, secs: Sim.ROUND }, $('#res-log'));
  }
  show('result'); pair.sync();
}
$('#res-log').onclick = () => Account.open(ID);
$('#again').onclick = () => { if (!duo) return startSolo(); if (!duo.peer) return openLobby(); pair.toggle(); };
$('#res-map').onclick = () => { const m = (game?.s.map || map()) === 'room' ? 'living' : 'room'; if (!duo) { my.map = m; save(); syncPick(); return startSolo(); } if (!duo.peer) return openLobby(); want({ map: m }); pair.set(true); };
$('#res-swap').onclick = () => {
  if (!duo) { my.role = other(my.role); save(); syncPick(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  want({ role: other(duo.role) });
};
$('#res-home').onclick = goHome;
function goHome() { game = null; pair.shut(); Snd.music(false); if (duo) leave(); syncPick(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play' || game.done) return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { if (!game) return goHome(); game.paused = false; show('play'); if (!game.done) Snd.music(true, false, game.s.map === 'room' ? 'plane' : 'campus'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 역할과 맵을 정리해요. 게임이 시작되면 심판은 여자친구 쪽이에요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, false); };
const seatKey = (code) => 'cheekbite:clean:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: my.role, map: my.map } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: seat?.role === 'girl' ? 'girl' : 'man', map: MAP[seat?.map] ? seat.map : 'room', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, kits: null, fresh: !seat });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, ID);
  d.room.pref = seat;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Snd.music(false); show('lobby'); syncLobby(); }
function leave() { const d = duo; duo = null; d?.room.close(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
const seatMsg = () => ({ t: 'lob', role: duo.role, map: duo.map });
const tellKit = () => { if (duo?.peer) duo.room.send({ t: 'kit', m: Shop.kit('man'), g: Shop.kit('girl') }); };
Shop.watch(tellKit); // 차림을 바꾸면 친구에게도
function onPeer(p, why) {
  duo.peer = p; duo.kits = null;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (duo.fresh && NAME[p.pref?.role]) { duo.role = other(p.pref.role); if (MAP[p.pref.map]) duo.map = p.pref.map; } duo.room.send(seatMsg()); }
    duo.fresh = false; duo.score = { me: 0, you: 0 }; tellKit();
    if (screen === 'result') toast('친구가 돌아왔어요!');
  } else if (game && game.mode === 'duo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    const { s } = game; s.seen.man = s.man.sk; s.seen.girl = s.girl.sk;
    Object.assign(game, { mode: 'solo', wasDuo: true, level: 'normal', ai: new AI(other(game.role), 'normal') });
    toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  syncLobby();
}
// 역할이나 맵 바꾸기
function want(seat) {
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ t: 'want', role: duo.role, map: duo.map });
  else { duo.room.pref = { role: duo.role, map: duo.map }; if (duo.peer) duo.room.send(seatMsg()); }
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
  duo.last = { t: 'start', sd, role: duo.role, map: duo.map, m: cfg.man, g: cfg.girl };
  duo.room.send(duo.last); start('duo', duo.role, duo.map, cfg, sd);
}
function moveTo(m) { // 상대가 정한 자리에 맞추기
  const far = duo.map !== m.map;
  duo.role = other(m.role); duo.map = m.map; duo.fresh = false; syncLobby();
  if (screen === 'result' && far) toast(`이번에는 ${MAP[duo.map]}에서!`);
}
function onMsg(m) {
  const lead = duo.room.lead, seat = NAME[m.role] && MAP[m.map];
  if (pair.msg(m)) return;
  if (m.t === 'lob' && !lead && seat) moveTo(m);
  else if (m.t === 'want' && lead && !busy() && seat) { moveTo(m); duo.room.pref = { role: duo.role, map: duo.map }; duo.room.send(seatMsg()); }
  else if (m.t === 'kit') { duo.kits = { man: m.m, girl: m.g }; syncLobby(); }
  else if (m.t === 'kit?') tellKit();
  else if (m.t === 'lost' && lead && duo.last && game?.mode === 'duo') duo.room.send(duo.last);
  else if (m.t === 'start' && !lead && seat && Number.isFinite(m.sd) && duo.seen !== m.sd) {
    duo.seen = m.sd;
    duo.role = other(m.role); duo.map = m.map;
    start('duo', duo.role, m.map, { man: Shop.check('man', m.m), girl: Shop.check('girl', m.g) }, m.sd);
  } else if (m.t === 's') {
    if (!game || game.mode !== 'duo' || m.m !== game.mid) { // 시작 신호를 놓쳤으면 다시 받아요
      const now = performance.now(); if (!lead && !busy() && now - (duo.lostT || 0) > 1000 && m.m !== game?.mid) { duo.lostT = now; duo.room.send({ t: 'lost' }); }
      return;
    }
    if (!Array.isArray(m.c) || m.c.length < 8 || !m.c.every(Number.isFinite)) return;
    const { s } = game;
    game.net = Sim.unpackChar(m.c);
    if (game.role === 'girl' && Array.isArray(m.h)) {
      if (s.phase === 'play') for (const h of m.h) if ([h.n, h.x, h.y].every(Number.isFinite) && Array.isArray(h.p) && h.p.length <= 6 && h.p.every((q) => Array.isArray(q) && q.length === 3 && q.every(Number.isFinite))) Sim.addShot(s, h);
    } else if (game.role === 'man' && m.r) {
      Sim.applyRules(s, m.r);
      for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; Sim.applyEvent(s, e); onEvent(e); }
    }
  }
}
function syncLobby() {
  if (!duo) return;
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role, map: duo.map })); } catch { /* 무시 */ }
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
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: '치웠어? 안치웠어?', text: '치웠어? 안치웠어? 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); } catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], false); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, t: 0, moved: false }, JR = 44, stage = $('#stage');
const ready = () => game && game.s.phase === 'play' && Sim.canSkill(game.s, game.role);
stage.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || joy.id !== null) return;
  e.preventDefault(); stage.setPointerCapture?.(e.pointerId);
  Object.assign(joy, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, t: performance.now(), moved: false });
});
stage.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joy.id) return;
  joy.x = e.clientX; joy.y = e.clientY;
  let dx = joy.x - joy.ox, dy = joy.y - joy.oy; const d = Math.hypot(dx, dy);
  if (d > 9) joy.moved = true;
  if (d > JR) { joy.ox += (dx / d) * (d - JR); joy.oy += (dy / d) * (d - JR); dx = joy.x - joy.ox; dy = joy.y - joy.oy; }
  if (d < 6) { input.x = input.y = 0; return; }
  const m = Math.min(1, d / 22), n = Math.min(d, JR) || 1; input.x = (dx / n) * m; input.y = (dy / n) * m;
});
const joyEnd = (e) => {
  if (e.pointerId !== joy.id) return;
  if (e.type === 'pointerup' && !joy.moved && performance.now() - joy.t < 220 && ready()) input.act = true; // 톡 치면 기술
  joy.id = null; input.x = input.y = 0;
};
stage.addEventListener('pointerup', joyEnd); stage.addEventListener('pointercancel', joyEnd);
$('#skill').addEventListener('pointerdown', (e) => { e.preventDefault(); if (ready()) input.act = true; });
$('#skill').addEventListener('contextmenu', (e) => e.preventDefault());
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
const keys = new Set(), KEY = { ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0], ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1] };
function keyMove() { let x = 0, y = 0; for (const k of keys) { x += KEY[k][0]; y += KEY[k][1]; } if (joy.id === null) { input.x = Math.sign(x); input.y = Math.sign(y); } }
addEventListener('keydown', (e) => {
  if (screen !== 'play') return;
  if (KEY[e.code]) { keys.add(e.code); keyMove(); e.preventDefault(); }
  if (e.code === 'Space') { if (!e.repeat && ready()) input.act = true; e.preventDefault(); }
  if (e.code === 'Escape') $('#btn-menu').onclick();
});
addEventListener('keyup', (e) => { if (keys.delete(e.code)) keyMove(); });
addEventListener('blur', () => { keys.clear(); keyMove(); });

// ───────────── 그리기 루프 ─────────────
let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => view.resize(), 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
let hudKey = '', skillKey = '', lastN = 0, bump = 0;
function hud(t, dt) {
  const { s, role: r } = game, c = s[r], n = Sim.count(s);
  if (n !== lastN) { lastN = n; bump = 0.3; } bump = Math.max(0, bump - dt);
  meter($('#meter'), s, t, bump);
  const sec = Math.ceil(s.time), key = `${sec}|${n}|${s.phase}`;
  if (key !== hudKey) { hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= 10 && s.phase === 'play'); $('#meter').setAttribute('aria-label', `${s.map === 'room' ? '쓰레기' : '널린 빨래'} ${n}개, 목표 ${s.goal}개`); }
  const b = $('#skill'), live = s.phase === 'play', toss = r === 'man' && s.map === 'room';
  b.style.setProperty('--q', toss ? (c.ammo >= Sim.ammoMax(c) ? 0 : 1 - (c.ammo % 1)).toFixed(2) : Math.min(1, c.cd / Sim.skillCd(s, r)).toFixed(2));
  const k = `${live && Sim.canSkill(s, r)}|${toss ? Math.floor(c.ammo) : ''}|${c.stun > 0}`;
  if (k !== skillKey) { skillKey = k; b.classList.toggle('ready', live && Sim.canSkill(s, r)); b.classList.toggle('off', c.stun > 0); b.querySelector('em').textContent = toss ? '●'.repeat(Math.floor(c.ammo)) + '○'.repeat(Math.max(0, Sim.ammoMax(c) - Math.floor(c.ammo))) : ''; }
}
function drawJoy() {
  if (joy.id === null || screen !== 'play') return;
  const g = view.g; g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  g.globalAlpha = 0.5; g.beginPath(); g.arc(joy.ox, joy.oy, JR, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke();
  g.globalAlpha = 0.85; g.beginPath(); g.arc(joy.x, joy.y, 20, 0, 7); g.fillStyle = '#ffd873'; g.fill(); g.stroke(); g.globalAlpha = 1;
}
function cards(t) { // 카드 속 그림
  if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role; portrait(b.firstElementChild, r, Shop.kit(r), my.map, t, r === my.role); }
  if (screen === 'lobby' && duo) for (const r of Sim.ROLES) { const me = r === duo.role; portrait($(`#seat-${r} canvas`), r, me ? Shop.kit(r) : Shop.check(r, duo.kits?.[r]), duo.map, t, me || !!duo.peer); }
  for (const b of $$(`#${screen} .maps button`)) thumb(b.firstElementChild, b.dataset.map, b.getAttribute('aria-checked') === 'true' ? t : 0);
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live && game ? game.s : null); pair.frame(view.t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    view.game(game.s, { role: game.role }); if (screen !== 'result') hud(view.t, dt); drawJoy();
    if (screen === 'result') resultPic($('#res-pic'), game.s, view.t);
  } else { view.title(screen === 'title', screen === 'title' && $('#title .stack').getBoundingClientRect().top, Shop.hair()); cards(view.t); }
}
document.fonts?.load('20px Jua', '치웠어').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
syncPick(); show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input, my, Sim }; // 개발용
