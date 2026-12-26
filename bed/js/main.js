import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait, resultPic, gauge, pushWord, pushTurn } from './view.js';
import * as Fx from './sound.js';
import { C, ell, fs, line, rr, drawMan, drawCrew, star } from '../../js/art.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';
import { how, finger, word, button, arrow } from '../../js/how.js';
import { watchUpdates, refresh } from '../../js/update.js';

const ID = 'bed', TITLE = '자는데 찌부해서 백룸에 가뒀어';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd, { other } = Sim;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cheekbite:bed:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:bed:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
// 자리(wall 벽 쪽, floor 바닥 쪽)와 캐릭터(man 뽀글이, crew 여자친구)는 따로 골라요. 상대는 늘 다른 자리, 다른 캐릭터예요
const NAME = { man: '뽀글이', crew: '여자친구' }, ROLE = { wall: '벽 쪽', floor: '바닥 쪽' }, JOB = { wall: '찌부되지 말고 밀어요', floor: '떨어지지 말고 밀어요' };
const mate = (who) => (who === 'man' ? 'crew' : 'man');

const view = new View($('#stage'));
const input = { on: false };
let screen = 'title', game = null, duo = null;
// 내 선택. 다음에 와도 그대로 있어요
const my = { role: store.get('role', 'floor'), who: store.get('who', 'crew'), level: store.get('level', 'normal') };
if (!ROLE[my.role]) my.role = 'floor'; if (!NAME[my.who]) my.who = 'crew';
const cast = () => duo || my, role = () => cast().role, whoOf = (r) => (r === role() ? cast().who : mate(cast().who));
const lookOf = (r) => { const who = whoOf(r); return { who, ...(r === role() || !duo ? Shop.kit(who) : Shop.check(who, duo.kits?.[who])) }; }; // 그 자리의 { who, wear, props }

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  $('#hud').hidden = !(id === 'play' || id === 'menu'); $('#push').hidden = id !== 'play';
  if (id !== 'play') drop();
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { Snd.unlock(); Fx.unlock(); }, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.id !== 'push') sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// 그림으로 보는 게임 방법
const lie = (g, who, x, y, sx, k, o) => { g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(k * sx, k * (1 + (1 - sx) * 0.2)); (who === 'man' ? drawMan : drawCrew)(g, { t: 0, puff: 0.5, ...o }); g.restore(); };
const mat = (g, a, b) => { rr(g, a, 8, b - a, 150, 14); fs(g, '#fffdf7', C.line, 2.6); rr(g, a + 6, 14, b - a - 12, 50, 14); fs(g, '#ffe1e8', C.line, 2); };
const HOW = [
  ['꾹 눌러서\n힘을 모아요', (g, t) => { const q = Math.min(1, (t % 1.7) / 1.1); ell(g, 100, 58, 48, 48); fs(g, '#fff8ec', C.line, 3.4); g.beginPath(); g.moveTo(100, 58); g.arc(100, 58, 46, -Math.PI / 2, -Math.PI / 2 + q * Math.PI * 2); g.closePath(); g.fillStyle = q >= 1 ? '#ff7d8c' : '#ffd84d'; g.fill(); button(g, 100, 56, '꾹!', '#59c3b5', 33, 1); finger(g, 112, 74, 1.1); }],
  ['꽉 찼을 때 떼면\n팡!', (g, t) => { const u = t % 1.5, h = u < 0.5 ? Math.sin((u / 0.5) * Math.PI) : 0; mat(g, 22, 178); lie(g, 'crew', 134 + h * 13, 128, 1, 1.18, { face: { eye: h > 0.2 ? 'squeeze' : 'closed', mo: h > 0.2 ? 'eek' : 'smile' }, fx: -0.3 }); lie(g, 'man', 68 + h * 13, 128, 1, 1.18, { face: { eye: h > 0.1 ? 'happy' : 'closed', mo: h > 0.1 ? 'open' : 'o' }, fx: 0.4, ra: h > 0.1 ? -1.4 : -0.4, la: 0.4 }); if (h > 0.15) { star(g, 106, 84, 9, t * 3); fs(g, '#ffd84d', C.line, 1.6); word(g, '팡!', 104, 26, 30); } }],
  ['벽에 붙어 있으면\n찌부! 눈금이 차요', (g, t) => { const q = 0.5 + 0.5 * Math.sin(t * 2.6), sx = 0.82 - q * 0.36; mat(g, 34, 230); g.fillStyle = '#f0dc84'; g.fillRect(0, 0, 36, 130); for (let a = -4; a < 34; a += 14) for (let b = 0; b < 130; b += 15) line(g, [a, b + 5, a + 5, b, a + 10, b + 5], 1.8, '#e2c964'); line(g, [36, 0, 36, 130], 3); lie(g, 'man', 38 + 31 * sx, 128, sx, 1.18, { face: { eye: 'squeeze', mo: 'eek' } }); lie(g, 'crew', 72 + 62 * sx, 128, 1, 1.18, { face: { eye: 'happy', mo: 'smile' }, fx: -0.4, la: 1.4, ra: -0.4 }); rr(g, 128, 12, 62, 17, 8.5); fs(g, '#fff8ec', C.line, 2.6); rr(g, 130, 14, 12 + 46 * ((t * 0.35) % 1), 13, 6.5); fs(g, '#ffb055', null); }],
  ['바닥에 떨어지면\n바로 져요!', (g, t) => { const u = (t * 0.55) % 1, q = Math.min(1, Math.max(0, u * 2.4 - 0.5)); mat(g, -30, 112); lie(g, 'man', 62, 128, 1, 1.18, { face: { eye: 'closed', mo: 'cat' }, la: 1.7, ra: -1.6 }); lie(g, 'crew', 118 + q * 40, 122 - Math.sin(q * Math.PI) * 22, 1, 1.12, { rot: 0.2 + q * 1.0, face: { eye: 'scared', mo: 'eek' }, la: 2, ra: -2 }); if (q >= 1) word(g, '쿵!', 168, 34, 28); else arrow(g, 172, 34, 0.6, 0.95); }],
];
how($('#help .bd'), HOW);

// ───────────── 고르기 ─────────────
const syncFits = $$('.fit').map((el) => Shop.mount(el, { game: ID, who: () => cast().who }));
function syncPick() {
  for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === my[k]);
  for (const f of syncFits) f();
}
function setMy(k, v) { my[k] = v; store.set(k, v); syncPick(); }
for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => setMy(k, b.dataset[k]);
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 자리를 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role, other, name: (r) => ROLE[r], who: (r) => NAME[whoOf(r)], job: (r) => JOB[r],
  key: () => (duo.room.lead ? [duo.role, duo.who] : [other(duo.role), mate(duo.who)]).join(), begin: () => leadStart(), tell: () => duo.room.send(seatMsg()), last: () => duo.last,
  draw: (cv, r, _me, t) => portrait(cv, r, lookOf(r), t, true) });
$('#res-fit').onclick = () => Shop.open({ game: ID, who: cast().who });
$('#solo-start').onclick = startSolo;
function startSolo() { const foe = other(my.role), who = mate(my.who); start('solo', my.role, { [my.role]: lookOf(my.role), [foe]: { who, ...Shop.randomKit(who) } }); }

// ───────────── 게임 시작과 진행 ─────────────
// mode: solo(컴퓨터 상대) / duo. 심판은 바닥 쪽이 맡아요
function start(mode, r, cfg, seed = 0) {
  game = { s: Sim.newGame(cfg), mode, role: r, mid: seed, ai: mode === 'solo' ? new AI(other(r), my.level) : null, level: mode === 'solo' ? my.level : null, net: null, lastEv: 0, remEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, sent: '', noted: false, snore: 1.5, was: 0, full: false };
  view.reset(); input.on = false; hudKey = ''; $('#clock').textContent = Sim.ROUND; pair.clear(); Fx.song(true); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
const judge = () => game.mode === 'solo' || game.role === 'floor';

function onEvent(e) {
  const { s, role: r } = game;
  if (e.k === 'push') {
    if (e.r === r) { if (!game.early) view.event(e, s); game.early = false; } else { view.event(e, s); Fx.shove(e.p); if (e.p > 0.5) Snd.buzz(30); if (!judge()) Sim.spill(s[r], e.p); }
    return;
  }
  view.event(e, s);
  if (e.k === 'go') sfx.go();
  if (e.k === 'press' || e.k === 'hang') Fx.squeak();
  if (e.k === 'last') { sfx.ding(); Fx.song(true, true); }
  if (e.k === 'over') { Fx.song(false); if (e.w === 'floor') Fx.poof(); else Fx.fall(); Snd.buzz([60, 50, 120]); }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, role: r, mode } = G, foe = other(r), me = s[r];
  Sim.stepChar(s, r, input, DT);
  if (me.n !== G.was) { G.was = me.n; Fx.shove(me.lp); Snd.buzz(me.lp >= 1 ? 40 : 12); if (!judge()) { G.early = true; view.event({ k: 'push', r, p: me.lp }, s); } } // 내가 민 것은 심판을 기다리지 않고 바로 보여 줘요
  if (Sim.full(me) !== G.full) { G.full = !G.full; if (G.full) { Fx.ready(); Snd.buzz(8); } }
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT); else if (G.net) Sim.followNet(s, foe, G.net, DT);
  judge() ? Sim.stepRules(s, DT) : Sim.stepTimers(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  const sec = Math.ceil(s.phase === 'count' ? Math.min(3, s.pt) : s.time);
  if (sec !== G.lastTick) { G.lastTick = sec; if (s.phase === 'count' && sec > 0) sfx.count(); if (s.phase === 'play' && sec <= 10 && sec > 0) sfx.tick(); }
  if (s.phase === 'play') { if (Math.abs(s.x) > Sim.EDGE + 12) Fx.squeak(); if ((G.snore -= DT) <= 0) { G.snore = 3.4; Fx.snore(); } }
  if (mode === 'duo' && duo?.room) {
    G.sendT -= DT; const now = `${me.on}|${me.n}|${s.phase}`; // 누르고 떼는 순간에는 바로 보내요
    if (G.sendT <= 0 || now !== G.sent) { G.sendT = 1 / duo.room.hz; G.sent = now; const m = { t: 's', m: G.mid, c: Sim.packChar(me) }; if (judge()) m.r = Sim.packRules(s); duo.room.send(m); }
  }
  if (s.phase === 'over' && !G.done) { G.done = 0.0001; drop(); if (mode === 'duo' && duo) duo.score[s.winner === r ? 'me' : 'you']++; }
  if (G.done) {
    const was = G.done; G.done += DT; const at = (x) => was < x && G.done >= x;
    if (at(1.3)) s.winner === r ? sfx.win() : sfx.lose(); if (at(2.2)) Fx.cry();
    if (G.done > 4 && screen === 'play') result();
  }
}

function result() {
  const { s, role: r, mode } = game, won = s.winner === r, secs = +(Sim.ROUND - s.time).toFixed(1), WHY = { squash: `${Math.round(secs)}초 만에 벽에 찌부!`, fall: `${Math.round(secs)}초 만에 바닥으로 쿵!`, time: '시간 끝! 더 넓게 누운 쪽이 이겼어요' };
  $('#res-title').textContent = won ? '침대 독차지!' : '으앙, 밀려났다!';
  $('#res-sub').textContent = `${WHY[s.how] || ''}\n${won ? '이겼어요. 잘 자요~' : '백룸에서 눈을 떴어요. 다시 도전!'}`;
  $('#res-score').hidden = !duo; if (duo) $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`;
  lock?.release?.().catch(() => {}); lock = null;
  if (!game.noted) {
    game.noted = true; $('#res-log').disabled = !!duo;
    Account.note({ game: ID, duo: !!game.wasDuo || mode === 'duo', role: r, level: mode === 'duo' ? null : game.level, map: null, won, score: s[r].best, secs }, $('#res-log')); // 점수: 꽉 찬 힘으로 '팡!!' 민 횟수
  }
  show('result'); pair.sync();
}
$('#res-log').onclick = () => Account.open(ID);
$('#again').onclick = () => { if (!duo) return startSolo(); if (!duo.peer) return openLobby(); pair.toggle(); };
// 자리나 캐릭터 바꾸기 (대기실과 결과 화면)
function flip(k) {
  const v = k === 'role' ? other(cast().role) : mate(cast().who);
  if (!duo) { setMy(k, v); return pair.sync(); }
  if (!duo.peer && screen === 'result') return openLobby();
  want({ [k]: v });
}
$('#res-swap').onclick = $('#lobby-swap').onclick = () => flip('role');
$('#res-who').onclick = $('#lobby-who').onclick = () => flip('who');
$('#res-home').onclick = goHome;
function goHome() { game = null; pair.shut(); Fx.song(false); if (duo) leave(); syncPick(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play' || game.done) return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Fx.song(false);
};
$('#resume').onclick = () => { if (!game) return goHome(); game.paused = false; show('play'); if (!game.done) Fx.song(true, game.s.phase === 'play' && game.s.time <= Sim.LAST); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 자리와 캐릭터를 정리해요. 게임이 시작되면 심판은 바닥 쪽이에요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, false); };
const seatKey = (code) => 'cheekbite:bed:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: my.role, who: my.who } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: ROLE[seat?.role] ? seat.role : 'wall', who: NAME[seat?.who] ? seat.who : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, kits: null, fresh: !seat });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, ID);
  d.room.pref = seat;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Fx.song(false); show('lobby'); syncLobby(); }
function leave() { const d = duo; duo = null; d?.room.close(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
const seatMsg = () => ({ t: 'lob', role: duo.role, who: duo.who });
const tellKit = () => { if (duo?.peer) duo.room.send({ t: 'kit', m: Shop.kit('man'), g: Shop.kit('crew') }); };
Shop.watch(tellKit); // 차림을 바꾸면 친구에게도
function onPeer(p, why) {
  duo.peer = p; duo.kits = null;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (duo.fresh && ROLE[p.pref?.role] && NAME[p.pref?.who]) { duo.role = other(p.pref.role); duo.who = mate(p.pref.who); } duo.room.send(seatMsg()); }
    duo.fresh = false; duo.score = { me: 0, you: 0 }; tellKit();
    if (screen === 'result') toast('친구가 돌아왔어요!');
  } else if (game && game.mode === 'duo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    const { s } = game; if (s.nx !== undefined) s.v = s.nv; for (const r of Sim.ROLES) s[r].seen = s[r].n; s.evn = s.ev.length = 0; game.lastEv = 0;
    Object.assign(game, { mode: 'solo', wasDuo: true, level: 'normal', ai: new AI(other(game.role), 'normal') });
    toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  syncLobby();
}
function want(seat) {
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ ...seatMsg(), t: 'want' });
  else { duo.room.pref = { role: duo.role, who: duo.who }; if (duo.peer) duo.room.send(seatMsg()); }
  syncLobby();
}
$('#lobby-start').onclick = pair.toggle;
$('#lobby-refresh').onclick = refresh;
$('#lobby-leave').onclick = goHome;
const busy = () => game && !game.done;
function leadStart() { // 방장 휴대폰에서 시작해요
  if (!duo.peer || busy()) return;
  if (!duo.kits) { duo.room.send({ t: 'kit?' }); setTimeout(() => { if (duo?.peer && !busy()) { duo.kits ||= {}; leadStart(); } }, 700); return; } // 아직 못 받았으면 잠깐 기다려요
  const cfg = { wall: lookOf('wall'), floor: lookOf('floor') }, sd = 1 + ((Math.random() * 1e9) | 0);
  duo.last = { ...seatMsg(), t: 'start', sd, k: cfg };
  duo.room.send(duo.last); start('duo', duo.role, cfg, sd);
}
function moveTo(m) { Object.assign(duo, { role: other(m.role), who: mate(m.who), fresh: false }); syncLobby(); } // 상대가 정한 자리에 맞추기
const safe = (k) => { const w = k?.wall?.who === 'crew' ? 'crew' : 'man', f = mate(w); return { wall: { who: w, ...Shop.check(w, k?.wall) }, floor: { who: f, ...Shop.check(f, k?.floor) } }; };
const goodRules = (r) => r && [r.pt, r.t, r.x, r.v, r.k].every(Number.isFinite) && Array.isArray(r.e);
function onMsg(m) {
  const lead = duo.room.lead, seat = ROLE[m.role] && NAME[m.who];
  if (pair.msg(m)) return;
  if (m.t === 'lob' && !lead && seat) moveTo(m);
  else if (m.t === 'want' && lead && !busy() && seat) { moveTo(m); duo.room.pref = { role: duo.role, who: duo.who }; duo.room.send(seatMsg()); }
  else if (m.t === 'kit') { duo.kits = { man: m.m, crew: m.g }; syncLobby(); }
  else if (m.t === 'kit?') tellKit();
  else if (m.t === 'lost' && lead && duo.last && game?.mode === 'duo') duo.room.send(duo.last);
  else if (m.t === 'start' && !lead && seat && Number.isFinite(m.sd) && duo.seen !== m.sd) { duo.seen = m.sd; moveTo(m); start('duo', duo.role, safe(m.k), m.sd); }
  else if (m.t === 's') {
    if (!game || game.mode !== 'duo' || m.m !== game.mid) { // 시작 신호를 놓쳤으면 다시 받아요
      const now = performance.now(); if (!lead && !busy() && now - (duo.lostT || 0) > 1000 && m.m !== game?.mid) { duo.lostT = now; duo.room.send({ t: 'lost' }); }
      return;
    }
    if (Array.isArray(m.c) && m.c.length >= 4 && m.c.every(Number.isFinite)) game.net = Sim.unpackChar(m.c);
    if (game.role === 'wall' && goodRules(m.r)) { Sim.applyRules(game.s, m.r); for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; onEvent(e); } }
  }
}
function syncLobby() {
  if (!duo) return;
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role, who: duo.who })); } catch { /* 무시 */ }
  for (const r of Sim.ROLES) {
    const el = $('#seat-' + r), me = r === duo.role;
    el.classList.toggle('mine', me); el.classList.toggle('empty', !me && !duo.peer);
    el.querySelector('small').textContent = me ? `나 (${NAME[duo.who]})` : duo.peer ? `친구 (${NAME[mate(duo.who)]})` : '기다리는 중';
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
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: TITLE, text: '자는데 찌부해서 백룸에 가뒀어! 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); } catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], false); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
// 버튼이나 화면 아무 데나 꾹 누르고 있다가 떼요
const hold = { id: null }, stage = $('#stage'), push = $('#push');
function drop() { hold.id = null; input.on = false; }
for (const el of [stage, push]) {
  el.addEventListener('pointerdown', (e) => {
    if (screen !== 'play' || !game) return; e.preventDefault(); if (hold.id !== null) return;
    try { el.setPointerCapture(e.pointerId); } catch { /* 무시 */ } hold.id = e.pointerId; input.on = true;
  });
  const letGo = (e) => { if (e.pointerId === hold.id) drop(); };
  el.addEventListener('pointerup', letGo); el.addEventListener('pointercancel', letGo); el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('touchstart', (e) => { if (screen === 'play' && e.cancelable) e.preventDefault(); }, { passive: false }); // 아이폰에서 꾹 눌러도 돋보기나 선택이 안 뜨게
}
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => { if (screen !== 'play' || !game) return; if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); if (!e.repeat) input.on = true; } if (e.code === 'Escape') $('#btn-menu').onclick(); });
addEventListener('keyup', (e) => { if (screen === 'play' && (e.code === 'Space' || e.code === 'Enter')) { e.preventDefault(); input.on = false; } });
addEventListener('blur', drop);

// ───────────── 그리기 루프 ─────────────
let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { view.resize(); }, 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
let hudKey = '';
function hud(t) {
  const { s, role: r } = game, c = s[r]; gauge($('#gauge'), s, t);
  const txt = s.phase === 'play' ? pushWord(c) : s.phase === 'count' ? '준비' : '끝!', cls = s.phase === 'over' ? 'rest gone' : s.phase !== 'play' || c.cool > 0.05 ? 'rest' : Sim.tired(c) ? 'on tired' : Sim.full(c) ? 'on full' : c.on ? 'on' : ''; push.style.setProperty('--q', pushTurn(c).toFixed(3));
  const sec = Math.ceil(s.time), key = `${sec}|${s.phase}|${txt}|${cls}`; if (key === hudKey) return;
  hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= 10 && s.phase === 'play'); $('#gauge').setAttribute('aria-label', `찌부된 정도 ${Math.round(s.squash)}퍼센트`); push.className = cls; push.firstElementChild.textContent = txt;
}
// 첫 화면 뒤에서 컴퓨터끼리 밀어내요
let demo = null;
function play(dt) {
  if (!demo || demo.end > 3) { demo = { s: Sim.newGame({ wall: { who: 'man' }, floor: { who: 'crew', props: Shop.hair() } }), end: 0, n: 0, acc: 0 }; demo.a = new AI('wall', 'normal'); demo.b = new AI('floor', 'normal'); demo.s.pt = 0.4; view.reset(); }
  const { s } = demo; for (demo.acc += dt; demo.acc >= DT; demo.acc -= DT) { Sim.stepChar(s, 'wall', demo.a.step(s, DT), DT); Sim.stepChar(s, 'floor', demo.b.step(s, DT), DT); Sim.stepRules(s, DT); for (const e of s.ev) if (e.n > demo.n) { demo.n = e.n; if (e.k !== 'last') view.event(e, s); } if (s.phase === 'over') demo.end += DT; }
  s.floor.props = Shop.hair();
}
function cards(t) { // 카드 속 그림
  if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role; portrait(b.firstElementChild, r, lookOf(r), t, r === my.role); }
  if (screen === 'lobby' && duo) for (const r of Sim.ROLES) portrait($(`#seat-${r} canvas`), r, lookOf(r), t, r === duo.role || !!duo.peer);
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    demo = null; if (!game.paused) view.step(dt, game.s); pair.frame(view.t);
    view.game(game.s, { me: game.role }); if (screen !== 'result') hud(view.t); else resultPic($('#res-pic'), game.s, view.t);
  } else { play(dt); view.step(dt, demo.s); pair.frame(view.t); view.title(screen === 'title', screen === 'title' && $('#title .stack').getBoundingClientRect().top, demo.s); cards(view.t); }
}
document.fonts?.load('20px Jua', '찌부').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
syncPick(); show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, get demo() { return demo; }, view, input, my, Sim, start, Shop }; // 개발용
