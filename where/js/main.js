import { how, finger, word, arrow, button } from '../../js/how.js';
import { runner, girl, thing, nag, rug, umbrella } from './art.js';
import { doorway } from './world.js';
import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait } from './render.js';
import * as Snd from './audio.js';
import { Room, newCode } from '../../js/net.js';
import { watchUpdates, refresh } from '../../js/update.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd, ID = 'where';
const other = (r) => (r === 'man' ? 'girl' : 'man');
const NAME = { man: '뽀글이', girl: '여자친구' }, JOB = { man: '약속 장소로 뛰어가요', girl: '잔소리로 늦게 만들어요' };
const store = {
  get(k, d, ok) { try { const v = localStorage.getItem(`cheekbite:${ID}:${k}`); return v && (!ok || ok.includes(v)) ? v : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`cheekbite:${ID}:${k}`, v); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
// 역할마다 차림 하나: { wear: 옷, props: [소품] }. 고르고 사는 것은 모두 샵(js/shop.js)이 맡아요
const gear = () => ({ man: Shop.kit('man'), girl: Shop.kit('girl') });

const view = new View($('#stage'));
const input = { up: false, down: false, jump: false }; // 뽀글이의 조작: 위아래는 자리만, 점프는 버튼 (사용자 요청)
let ctl = store.get('ctl', 'swipe', ['swipe', 'button']); // 밀기식, 버튼식. 고른 것이 휴대폰에 남아요 (사용자 요청)
let screen = 'title';
let game = null; // {s, mode:'solo'|'host'|'guest', me, ai, lastEv, sendT, paused, done}. host는 남자친구를 맡은 쪽 (판정 담당)
let duo = null; // {room, peer, role, gear(상대 차림), score:{me,you}}
const solo = { role: store.get('role', 'man', ['man', 'girl']), level: store.get('level', 'easy', ['easy', 'normal', 'hard']) };

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  const play = id === 'play';
  $('#hud').hidden = !(play || id === 'menu');
  const man = play && game?.me === 'man';
  $('#skill').hidden = !play || man; $('#pad').hidden = !man; $('#pad').className = ctl; $('#swipe').hidden = !man || ctl !== 'swipe';
  if (id === 'menu') $('#menu .bd').hidden = game.me !== 'man';
  if (!play) touch.id = null;
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Snd.unlock, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.closest('#pad') && b.id !== 'skill') sfx.tap(); });
function syncCtl() {
  for (const b of $$('[data-ctl]')) b.setAttribute('aria-checked', b.dataset.ctl === ctl);
  view.how = !matchMedia('(pointer: coarse)').matches ? '위아래 방향키로 피하고, 스페이스로 점프!' : ctl === 'swipe' ? '위아래로 밀어 피하고, 버튼으로 점프!' : '위아래 버튼으로 피하고, 점프!';
}
for (const b of $$('[data-ctl]')) b.onclick = () => { ctl = b.dataset.ctl; store.set('ctl', ctl); syncCtl(); };
syncCtl();
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 혼자 하기 ─────────────
function syncSolo() { for (const b of $$('#solo [data-role]')) b.setAttribute('aria-checked', b.dataset.role === solo.role); for (const b of $$('#solo [data-level]')) b.setAttribute('aria-checked', b.dataset.level === solo.level); $('#solo .ctl').hidden = solo.role !== 'man'; syncFits(); }
for (const b of $$('#solo [data-role]')) b.onclick = () => { solo.role = b.dataset.role; store.set('role', solo.role); syncSolo(); };
for (const b of $$('#solo [data-level]')) b.onclick = () => { solo.level = b.dataset.level; store.set('level', solo.level); syncSolo(); };
// ───────────── 차림 ─────────────
const nowRole = () => (duo ? duo.role : solo.role);
const fits = $$('.fit').map((el) => Shop.mount(el, { game: ID, who: nowRole }));
function syncFits() { for (const f of fits) f(); }
for (const b of $$('[data-shop]')) b.onclick = () => Shop.open({ game: ID, who: b.dataset.shop === 'both' ? '' : nowRole() });
Shop.watch(() => sendGear());
// 게임 방법은 그림 네 장
const HOW = [
  ['뽀글이는\n위아래로 피해요', (g, t) => { const p = (t * 0.6) % 2, up = p < 1, q = Math.min(1, (p % 1) * 5), y = 96 + (up ? 1 - q : q) * 26 - 8; g.save(); g.translate(152 - (p % 1) * 70, up ? 122 : 92); g.scale(0.72, 0.72); thing(g, { k: 'walk', v: 4 }, { t, walk: t * 9 }); g.restore(); g.save(); g.translate(52, y); g.scale(0.82, 0.82); runner(g, { t, walk: t * 12, run: 1, wear: '', fx: 0.62, mood: 'hurry' }); g.restore(); arrow(g, 22, 48, -Math.PI / 2, 0.8); arrow(g, 22, 82, Math.PI / 2, 0.8); }],
  ['여자친구는 줄을 톡!\n잔소리를 보내요', (g, t) => { const q = (t * 0.7) % 1; g.save(); g.translate(44, 122); g.scale(0.9, 0.9); girl(g, { t, wear: 'dress', mood: 'shout', fx: 0.6 }); g.restore(); g.save(); g.translate(150 - q * 26, 92); g.scale(0.95, 0.95); nag(g, 'msg', t); g.restore(); finger(g, 158, 88, 0.95, Math.max(0, 1 - q * 2)); }],
  ['점프로 넘고\n노란 문에 쏙!', (g, t) => { ride(g, 156, t); const q = (t * 0.45) % 1, a = Math.max(0, Math.sin(((q - 0.16) / 0.26) * Math.PI)) * (q > 0.16 && q < 0.42 ? 1 : 0), b = q > 0.66 ? Math.min(1, (q - 0.66) / 0.16) : 0; g.save(); g.translate(76, 122); g.scale(0.9, 0.9); thing(g, { k: 'cone', v: 1 }, { t }); g.restore(); if (q < 0.84) { g.save(); g.translate(14 + Math.min(1, q / 0.82) * 142, 122 - a * 34 - b * 14 - Math.sin(b * 3.1) * 16); g.scale(0.8, 0.8); runner(g, { t, walk: t * 12, run: 1, air: a > 0.05 || b > 0, wear: '', fx: 0.62, mood: 'hurry' }); g.restore(); } else word(g, '탔다!', 150, 48, 26, '#59c3b5'); button(g, 32, 34, '점프!', '#59c3b5', 24, (q > 0.14 && q < 0.26) || (q > 0.64 && q < 0.74) ? 1 : 0); }],
  ['우산 자리와\n손님 뒤는 안전해요', (g, t) => { const q = (t * 0.6) % 1, hit = q > 0.55; g.save(); g.translate(52, 116); g.scale(0.62, 0.8); rug(g, 66, t, 1); g.restore(); g.save(); g.translate(46, 118); g.scale(0.8, 0.8); g.save(); g.translate(8, -74); g.rotate(0.1); umbrella(g, 40); g.restore(); runner(g, { t, walk: t * 12, run: 1, wear: '', fx: 0.62, mood: 'idle' }); g.restore(); if (hit) word(g, '통!', 92, 24, 22, '#59c3b5'); g.globalAlpha = hit ? Math.max(0, 1 - (q - 0.55) * 4) : 1; g.save(); g.translate(hit ? 96 + (q - 0.55) * 40 : 126 - q * 54, hit ? 84 - (q - 0.55) * 60 : 84); g.scale(0.62, 0.62); nag(g, 'msg', t); g.restore(); g.globalAlpha = 1; g.save(); g.translate(172, 112); g.scale(0.72, 0.72); runner(g, { t, run: 0, wear: '', fx: 0.4, mood: 'relief' }); g.restore(); view.passenger('bunny', 'bag', 154, 120, 0.86, 1, t, 'train', g); }],
];
function ride(g, x, t) { g.save(); g.fillStyle = '#59c3b5'; g.fillRect(0, 26, 200, 84); g.fillStyle = '#f3f6f7'; g.fillRect(0, 30, 200, 74); g.translate(x, 104); doorway(g, 52, 70, 1, t, true); g.restore(); }
how($('#help .bd'), HOW);
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => busy(), role: nowRole, other, name: (r) => NAME[r], job: (r) => JOB[r], foe: '상대',
  key: () => (duo.room.lead ? duo.role : other(duo.role)), begin: () => go(), tell: () => duo.room.send({ t: 'lob', lr: duo.role }), last: () => duo.last,
  draw: (cv, r, me, t) => portrait(cv, r, t, { on: true, fit: (!me && duo?.gear?.[r]) || Shop.kit(r) }) });
syncSolo();
$('#solo-start').onclick = () => start('solo', solo.role);

// ───────────── 게임 시작과 진행 ─────────────
function start(mode, me, seed) {
  const them = other(me), both = { [me]: Shop.kit(me), [them]: duo?.gear?.[them] || Shop.randomKit(them) };
  const s = Sim.newGame(seed, both.man, both.girl);
  game = { s, mode, me, mid: seed ?? 0, ai: mode === 'solo' ? new AI(them, solo.level) : null, lastEv: 0, sendT: 0, paused: false, done: 0, lastTick: 0, spot: null };
  view.parts = []; view.bub = {}; view.fly = []; view.mood = { k: 'wait', t: 0 }; view.iris = 0; view.was = ''; view.done = 0; view.bonk = null;
  input.up = input.down = input.jump = false;
  $('#res-score').hidden = true; clockKey = '';
  pair.clear(); Snd.music(true); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }

const SOUND = { go: 'go', jump: 'jump', bump: 'bump', send: 'send', wave: 'wave', nag: 'nag', boom: 'boom', dodge: 'dodge', cover: 'item', block: 'block', board: 'board', miss: 'miss', hide: 'hide' };
function onEvent(e) {
  const { s, me } = game;
  view.event(e, s, me);
  if (SOUND[e.k]) sfx[SOUND[e.k]]();
  if (e.k === 'hide') game.spot = null;
  if (e.k === 'reveal') { sfx.drum(); const hit = e.hit; setTimeout(() => { hit ? sfx.caught() : sfx.safe(); if (hit) Snd.buzz([60, 40, 90]); }, 720); }
  if (me === 'man' && (e.k === 'bump' || e.k === 'boom')) Snd.buzz(60);
  if (me === 'man' && e.k === 'nag') Snd.buzz([30, 40, 30]);
  if (me === 'man' && e.k === 'bump' && Sim.KINDS[e.i]?.low) tip('low', '낮은 물건은 점프로 넘어요!');
  if (me === 'man' && e.k === 'wave') tip('boom', '두 칸 옆으로 피하거나, 닿기 직전에 점프!');
  if (me === 'man' && e.k === 'cover') tip('rug', '우산 자리에서는 잔소리를 막아요!');
}
// 여자친구 쪽 행동. 둘이 할 때는 남자친구 휴대폰으로 보내서 판정받아요
function girlDo(a, l) {
  const G = game; if (!G) return;
  if (G.mode === 'guest') {
    if (a === 'spot') G.spot = G.s.hide ? (G.s.hide.g = l) : null;
    else if (a === 'msg' && G.s.girl.charge < 1) return;
    duo.room.send({ t: 'g', m: G.mid, a, l });
  } else Sim.girlAct(G.s, a, l);
}

// 처음 두 번만 보여 주는 도움말
function tip(k, msg) { const n = +store.get('tip-' + k, 0); if (n < 2) { store.set('tip-' + k, n + 1); toast(msg, 2200); } }

const DT = 1 / 60;
let doorN = '';
function tick() {
  const G = game, { s, me, mode } = G, phase = s.phase, secWas = s.seg;
  if (mode === 'guest') Sim.coast(s, DT);
  else {
    let inp = input;
    if (mode === 'solo') { const a = G.ai.step(s, DT); if (me === 'girl') inp = a; }
    const lane = s.man.lane;
    Sim.step(s, inp, DT);
    if (me === 'man' && s.phase === 'run' && s.man.lane !== lane && s.seg === secWas) sfx.lane();
    for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  }
  // 초읽기 소리와 문 닫히는 소리
  const sec = Math.ceil(s.phase === 'count' ? s.pt : s.time);
  if (sec !== G.lastTick) { G.lastTick = sec; if (s.phase === 'count' && sec > 0) sfx.count(); if (s.phase === 'run') { if (sec <= 10 && sec > 0) sfx.tick(); Snd.music(true, sec <= 14); } }
  const d = Sim.doorOff(s); if (d !== null && d < 240 && s.phase === 'run') { const k = s.seg + ':' + Math.round((s.d + d) / 60); if (Sim.SEGS[s.seg].end === 'train' ? k !== doorN : !doorN.startsWith(s.seg + ':')) { doorN = k; sfx.door(); if (me === 'man') tip('ride', '맨 윗줄 노란 문에 점프!'); } }
  if (mode === 'host' && duo?.room) {
    G.sendT -= DT;
    if (G.sendT <= 0 || s.phase !== phase || s.seg !== secWas) { G.sendT = 1 / duo.room.hz; duo.room.send({ t: 's', m: G.mid, r: Sim.pack(s) }); }
  }
  if (s.phase === 'over' && !G.done) { G.done = 0.0001; s.winner === me ? sfx.win() : sfx.lose(); Snd.music(false); if (duo) duo.score[s.winner === me ? 'me' : 'you']++; }
  if (G.done) { G.done += DT; if (G.done > 2.4 && (screen === 'play' || screen === 'menu')) result(); }
}

function result() {
  const { s, me } = game, won = s.winner === me, st = s.stat, left = Math.max(0, Math.round(s.time * 10) / 10), man = s.winner === 'man';
  $('#res-title').textContent = man ? '제시간에 도착!' : '지각이에요!';
  $('#res-sub').textContent = me === 'man'
    ? (won ? `${left}초 남기고 도착했어요. 오늘은 안 혼나요!` : `${Math.round(Sim.progress(s) * 100)}%까지 왔는데 시간이 다 됐어요. 다음엔 조금만 일찍 나와요!`)
    : (won ? '잔소리 대성공! 오늘 밥은 뽀글이가 사기로 했어요.' : `뽀글이가 ${left}초 남기고 도착했어요. 열심히 뛰었으니 봐줄까요?`);
  const hits = st.nag + st.caught;
  $('#res-stat').textContent = `잔소리 ${st.nag}번, 쿵 ${st.bump}번, 숨바꼭질 ${st.caught ? `${st.caught}번 들킴` : '안 들킴'}`;
  if (duo) { $('#res-score').hidden = false; $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 상대`; }
  game.pic = { win: s.winner, man: { wear: s.man.wear, props: s.man.props }, girl: { wear: s.girl.wear, props: s.girl.props } };
  $('#res-log').disabled = !!duo; // 방에 있을 때는 글자로만
  const real = game.mode !== 'solo';
  Account.note({ game: ID, duo: real, role: me, level: real ? null : duo ? 'normal' : solo.level, map: null, won, score: me === 'man' ? hits + st.bump : hits, secs: s.limit - s.time }, $('#res-log'));
  lock?.release?.().catch(() => {}); lock = null;
  show('result'); pair.sync();
}
$('#res-log').onclick = () => Account.open(ID);
$('#again').onclick = () => { if (!duo) return start('solo', solo.role); if (!duo.peer) return openLobby(); pair.toggle(); };
$('#res-swap').onclick = () => {
  if (!duo) { solo.role = other(solo.role); store.set('role', solo.role); syncSolo(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  swap();
};
$('#res-home').onclick = goHome;
function goHome() { game = null; pair.shut(); Snd.music(false); if (duo) leave(); show('title'); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play') return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '상대는 계속하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { game.paused = false; Snd.music(true); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
$('#duo-make').onclick = () => enter(newCode(), solo.role);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, null); };
function enter(code, pref) {
  if (duo) leave();
  const guest = !pref, key = `cheekbite:${ID}:role:${code}`;
  try { const v = sessionStorage.getItem(key); if (!pref && NAME[v]) pref = v; } catch { /* 무시 */ } // 새로고침해도 맡은 역할 그대로
  const d = (duo = { peer: null, role: pref || 'man', score: { me: 0, you: 0 }, status: 'connecting', guest, key, gear: null });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, ID);
  d.room.pref = pref;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Snd.music(false); show('lobby'); syncLobby(); }
function leave() { const d = duo; duo = null; d?.room.close(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
function sendGear() { if (duo?.peer) duo.room.send({ t: 'gear', gear: gear() }); }
function onPeer(p, why) {
  const had = duo.peer; duo.peer = p;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (!had && duo.guest && NAME[p.pref]) duo.role = other(p.pref); duo.room.send({ t: 'lob', lr: duo.role }); }
    sendGear(); duo.score = { me: 0, you: 0 };
    if (screen === 'result') toast('상대가 돌아왔어요!');
  } else if (game && game.mode !== 'solo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    if (game.mode === 'guest') { game.s.ev = []; game.s.evn = game.lastEv; }
    game.mode = 'solo'; game.ai = new AI(other(game.me), 'normal');
    toast(why === 'bye' ? '상대가 나가서 컴퓨터가 이어서 해요' : '연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('상대가 나갔어요');
  syncLobby();
}
function swap() {
  duo.role = other(duo.role);
  if (duo.peer && !duo.room.lead) duo.room.send({ t: 'swap', r: duo.role }); else { duo.room.pref = duo.role; if (duo.peer) duo.room.send({ t: 'lob', lr: duo.role }); }
  syncLobby();
}
function go() { // 방장 휴대폰에서 시작해요
  if (!duo?.peer) return;
  const sd = 1 + ((Math.random() * 1e9) | 0); duo.last = { t: 'start', lr: duo.role, sd, gear: gear() };
  duo.room.send(duo.last); start(duo.role === 'man' ? 'host' : 'guest', duo.role, sd);
}
const busy = () => game && game.mode !== 'solo' && !game.done;
const roleOf = (r) => other(r === 'man' ? 'man' : 'girl');
const tidy = (g) => ({ man: Shop.check('man', g?.man), girl: Shop.check('girl', g?.girl) });
function onMsg(m) {
  const lead = duo.room.lead;
  if (pair.msg(m)) return;
  if (m.t === 'gear') duo.gear = tidy(m.gear);
  else if (m.t === 'lob' && !lead) { duo.role = roleOf(m.lr); syncLobby(); }
  else if (m.t === 'swap' && lead && !busy()) { duo.role = roleOf(m.r); duo.room.pref = duo.role; duo.room.send({ t: 'lob', lr: duo.role }); syncLobby(); }
  else if (m.t === 'start' && !lead && duo.seen !== m.sd) { duo.seen = m.sd; duo.gear = tidy(m.gear); duo.role = roleOf(m.lr); start(duo.role === 'man' ? 'host' : 'guest', duo.role, m.sd); }
  else if (m.t === 'g' && game?.mode === 'host' && m.m === game.mid) Sim.girlAct(game.s, m.a, m.l | 0);
  else if (m.t === 's' && game?.mode === 'guest' && m.m === game.mid) {
    const r = m.r; if (![r.pt, r.t, r.d, r.sg, ...r.m].every(Number.isFinite) || !Sim.SEGS[r.sg]) return;
    Sim.apply(game.s, r);
    for (const e of r.e) if (e.n > game.lastEv) { game.lastEv = e.n; onEvent(e); }
    if (game.s.phase === 'hide' && game.spot !== null) game.s.hide.g = game.spot;
  }
}
function syncLobby() {
  if (!duo) return;
  syncFits(); $('#lobby .ctl').hidden = duo.role !== 'man';
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(duo.key, duo.role); } catch { /* 무시 */ }
  for (const r of ['man', 'girl']) { const el = $('#seat-' + r), mine = r === duo.role; el.classList.toggle('mine', mine); el.classList.toggle('empty', !mine && !duo.peer); el.querySelector('small').textContent = mine ? '나' : duo.peer ? '상대' : '기다리는 중'; }
  const p = !!duo.peer, st = duo.status, odd = !p && (st === 'older' || st === 'newer'); // 서로 게임 버전이 달라요
  $('#lobby-start').hidden = !p; $('#invite').hidden = p || odd; $('#lobby-refresh').hidden = !odd || st !== 'older';
  $('#lobby-msg').textContent = p ? '둘 다 모였어요!'
    : st === 'older' ? '상대는 새 버전이에요. 새로고침하면 바로 만나요.' : st === 'newer' ? '상대가 예전 버전이에요. 상대 화면에서 새로고침을 누르면 바로 만나요.'
    : st === 'full' ? '이미 두 명이 놀고 있는 방이에요.' : st !== 'online' ? '연결하는 중이에요…'
    : duo.guest ? '상대를 기다려요. 게임 화면을 열면 바로 만나요.' : '링크를 받은 사람이 열면 바로 만나요.';
  pair.sync();
}
$('#lobby-start').onclick = pair.toggle;
$('#lobby-refresh').onclick = refresh;
$('#lobby-swap').onclick = swap;
$('#lobby-leave').onclick = goHome;
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: '어디야? 대체 언제와?', text: '어디야? 대체 언제와? 한 판 하자!', url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 붙여넣어 보내 주세요!'); } catch { prompt('이 링크를 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], null); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
const touch = { id: null, y: 0, end: 0, t: 0, dir: 0 }; // y: 손을 댄 자리, end: 움직인 뒤로 가장 멀리 간 자리, dir: 이번에 민 쪽
const cv = $('#stage');
const hiding = () => game?.s.phase === 'hide';
function pickSpot(l) { if (l < 0 || l >= Sim.SPOTS) return; sfx.pick(); if (game.me === 'man') Sim.manSpot(game.s, l); else girlDo('spot', l); }
function sendLane(l) { view.tap = { l, t: view.t }; girlDo('msg', l); }
cv.addEventListener('pointerdown', (e) => {
  if (screen !== 'play') return;
  e.preventDefault();
  if (hiding()) return pickSpot(view.spotAt(e.clientX, e.clientY));
  if (game.me === 'girl') { const l = view.lane(e.clientY); if (l >= 0) sendLane(l); return; }
  if (touch.id !== null || ctl !== 'swipe') return;
  cv.setPointerCapture?.(e.pointerId);
  Object.assign(touch, { id: e.pointerId, y: e.clientY, end: e.clientY, t: performance.now(), dir: 0 });
});
// 아무리 길게 밀어도 한 번에 한 칸. 손을 떼지 않고 반대로 되돌려 밀면 또 움직여요
const swipe = (dir, y) => { touch.dir = dir; touch.end = y; input.up = dir < 0; input.down = dir > 0; };
cv.addEventListener('pointermove', (e) => {
  if (e.pointerId !== touch.id) return;
  const y = e.clientY;
  if (!touch.dir) { if (Math.abs(y - touch.y) >= 22) swipe(Math.sign(y - touch.y), y); return; }
  if ((y - touch.end) * touch.dir > 0) touch.end = y;
  if ((touch.end - y) * touch.dir >= 40) swipe(-touch.dir, y);
});
const touchEnd = (e) => { // 짧게 휙 튕긴 것도 밀기로 봐요
  if (e.pointerId !== touch.id) return;
  const dy = e.clientY - touch.y;
  if (e.type === 'pointerup' && !touch.dir && Math.abs(dy) >= 10 && performance.now() - touch.t < 300) swipe(Math.sign(dy), e.clientY);
  touch.id = null;
};
cv.addEventListener('pointerup', touchEnd); cv.addEventListener('pointercancel', touchEnd);
const press = (sel, f) => { const b = $(sel); b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (screen === 'play') f(); }); b.addEventListener('contextmenu', (e) => e.preventDefault()); };
const nudge = (d) => { const h = game.s.hide; pickSpot(h.m === null ? 1 : (h.m + d + Sim.SPOTS) % Sim.SPOTS); };
press('#btn-up', () => { hiding() ? nudge(-1) : (input.up = true); });
press('#btn-down', () => { hiding() ? nudge(1) : (input.down = true); });
press('#btn-jump', () => { if (!hiding()) input.jump = true; });
press('#skill', () => girlDo('wave'));
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => {
  if (screen !== 'play' || e.repeat) return;
  const c = e.code, man = game.me === 'man', n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(c);
  if (c === 'Escape') return $('#btn-menu').onclick();
  if (n >= 0) hiding() ? pickSpot(n) : man || sendLane(n);
  else if (hiding() && man && ['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(c)) nudge(/Left|KeyA/.test(c) ? -1 : 1);
  else if (man && (c === 'ArrowUp' || c === 'KeyW')) input.up = true;
  else if (man && (c === 'ArrowDown' || c === 'KeyS')) input.down = true;
  else if (c === 'Space') { if (man) input.jump = true; else girlDo('wave'); }
  else return;
  e.preventDefault();
});

// ───────────── 그리기 루프 ─────────────
let rz = 0;
const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { view.resize(); }, 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
let clockKey = '';
function hud() {
  const { s, me } = game, sec = Math.ceil(s.time);
  if (String(sec) !== clockKey) { clockKey = String(sec); $('#clock span').textContent = sec; $('#clock').classList.toggle('hot', sec <= 12 && s.phase !== 'over'); }
  const b = $('#skill'), q = me === 'girl' ? s.girl.wave / Sim.waveCd(s.girl) : 0;
  b.style.setProperty('--cd', Math.min(1, q).toFixed(3)); b.classList.toggle('ready', me === 'girl' && q <= 0 && s.phase === 'run');
  b.style.visibility = s.phase === 'hide' || s.phase === 'reveal' || s.phase === 'over' ? 'hidden' : ''; $('#pad').style.visibility = $('#swipe').style.visibility = b.style.visibility;
}
let last = performance.now(), acc = 0, floor = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = !!game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, game?.s, live && !!game);
  const t = view.t; pair.frame(t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    view.game(game.s, { me: game.me });
    if (screen === 'play' || screen === 'menu') hud();
    if (screen === 'result' && game.pic) portrait($('#res-pic'), 'both', t, game.pic);
  } else {
    const G = gear();
    if (screen === 'title') floor = $('#title .stack').getBoundingClientRect().top;
    view.title(screen === 'title', dt, Shop.hair(), floor);
    if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role, on = r === solo.role; portrait(b.firstElementChild, r, on ? t : t * 0.5, { on, fit: G[r] }); }
    if (screen === 'lobby') for (const r of ['man', 'girl']) portrait($(`#seat-${r} canvas`), r, t, { on: !!duo?.peer, fit: r === duo?.role ? G[r] : duo?.gear?.[r] || G[r] });
  }
}
document.fonts?.load('20px Jua', '어디야').catch(() => {});
document.body.dataset.screen = 'title';
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input, gear, start, Sim }; // 개발용
