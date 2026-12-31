import { drawDodger, drawPuffer } from './chars.js';
import { drawGas } from './food.js';
import { how, finger, button, arrow } from '../../js/how.js';
import * as Sim from './sim.js';
import { AI } from './ai.js';
import { View, portrait, mainPic, plates, resultPic, fit, pic } from './view.js';
import * as Fx from './sound.js';
import { NAME, ROLE, FOOD, SNACK, perkOf, other } from './data.js';
import { heart, C } from '../../js/art.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { tipOf as tipFor, wearId, wearOf } from '../../js/goods.js';
import { pairUp } from '../../js/pair.js';
import { watchUpdates, refresh } from '../../js/update.js';

const ID = 'fart';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const { sfx } = Snd;
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('cheekbite:fart:' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:fart:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
const shuffle = (a) => [...a].map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
const MENU = { puff: Object.keys(Sim.FOODS), dodge: Sim.SNACKS };
const TEXT = { puff: FOOD, dodge: SNACK };

const view = new View($('#stage'));
const input = { x: 0, y: 0, act: false };
let screen = 'title', game = null, duo = null;
// 내 선택. 다음에 와도 그대로 있어요
const my = { role: store.get('role', 'dodge'), who: store.get('who', 'man'), level: store.get('level', 'normal') };
if (!ROLE[my.role]) my.role = 'dodge';
if (!NAME[my.who]) my.who = 'man'; if (!['easy', 'normal', 'hard'].includes(my.level)) my.level = 'normal';
// 역할마다 고른 음식. 처음에는 빈 접시라 직접 골라야 하고, 고른 것은 다음 판에도 그대로 남아요
const foods = { puff: [], dodge: [] };
// 차림: { wear: 옷 id, props: [소품 id] }. 고르고 사는 것은 모두 샵(js/shop.js)이 맡아요
const lookFor = (who) => Shop.kit(who, ID);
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
function toast(msg, ms = 2600, warn = false) { const t = $('#toast'); t.textContent = msg; t.classList.remove('warn'); if (warn) { void t.offsetWidth; t.classList.add('warn'); } t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, () => { Snd.unlock(); Fx.unlock(); }, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && b.id !== 'skill' && !b.dataset.food) sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 혼자 하기 ─────────────
function syncSolo() { for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.setAttribute('aria-checked', b.dataset[k] === my[k]); }
for (const k of ['role', 'who', 'level']) for (const b of $$(`#solo [data-${k}]`)) b.onclick = () => { my[k] = b.dataset[k]; save(); syncSolo(); syncPrep(); };
const gas = (g, k, x, y, r, t) => drawGas(g, { id: 1, k, x, y, r, age: 1, on: 0, out: 0, vx: 0, vy: 0 }, t);
const HOW = [
  ['뀌는 쪽은 뿡!\n세 번 맞히면 승리', (g, t) => { const q = (t * 0.7) % 1; g.save(); g.translate(56, 118); g.scale(1.02, 1.02); drawPuffer(g, { who: 'man', t, fx: 0.4, kick: q < 0.2 ? 1 - q * 5 : 0 }); g.restore(); g.globalAlpha = 1 - Math.max(0, q - 0.75) * 4; gas(g, 'beans', 104 + q * 58, 82 - q * 18, 14 + q * 18, t); }],
  ['피하는 쪽은\n45초 버티면 승리', (g, t) => { const x = 128 + Math.sin(t * 1.8) * 36; for (const [a, b, r] of [[34, 38, 21], [78, 88, 15], [176, 28, 13]]) gas(g, 'potato', a, b + Math.sin(t * 2 + a) * 5, r, t + a); g.save(); g.translate(x, 122); g.scale(0.98, 0.98); drawDodger(g, { who: 'crew', t, moving: true, walk: t * 12, fx: Math.cos(t * 1.8), mood: 'scared' }); g.restore(); }],
  ['끌어서 움직이고\n버튼을 톡!', (g, t) => { const p = t % 1.6; for (const s of [-1, 1]) arrow(g, 56 + s * 38, 50, s > 0 ? 0 : Math.PI, 0.95); finger(g, 56 + Math.sin(t * 2) * 20, 46, 1.15); button(g, 150, 62, p < 0.8 ? '뿡!' : '흡!', p < 0.8 ? '#ffa04d' : '#59c3b5', 33, p % 0.8 < 0.2 ? 1 : 0); finger(g, 158, 74 - (p % 0.8 < 0.2 ? 0 : 7), 1, p % 0.8 < 0.4 ? 1 - (p % 0.8) * 2.5 : 0); }],
  ['먹는 음식마다\n방구가 달라요', (g, t) => { ['potato', 'beans', 'soda'].forEach((k, i) => pic(g, k, 40 + i * 60, 66 + Math.sin(t * 3 + i) * 5, 1.55, t)); }],
];
// 그림으로 보는 게임 방법
how($('#help .bd'), HOW);
syncSolo();
$('#solo-start').onclick = () => { if (!hungry()) startSolo(); };

// ───────────── 옷과 음식 고르기 ─────────────
const cast = () => (duo ? { role: duo.role, who: duo.who } : { role: my.role, who: my.who });
let munch = 0, tipOf = null, from = 'solo'; // from: 음식 고르기를 연 화면. 다 고르면 거기로 돌아가요
// 시작(준비 완료) 버튼 바로 아래에 옷 고르기와 음식 고르기가 나란히 있어요 (사용자 요청). 시작 카드, 대기실, 결과 화면이 모두 같아요
const preps = $$('.prep').map((row) => {
  const make = (name, sub, go) => { const b = document.createElement('button'), n = document.createElement('b'); b.type = 'button'; b.className = 'btn mini'; b.dataset.shop = ''; n.textContent = name; b.append(n, sub); b.onclick = go; row.append(b); return b; };
  const label = document.createElement('small'), cv = document.createElement('canvas');
  return { label, cv, wear: make('옷 고르기', label, () => { const { role, who } = cast(); Shop.open({ game: ID, who, role }); }), food: make('음식 고르기', cv, () => { from = screen; openPick(); }) };
});
function syncPrep() {
  const { role, who } = cast(), max = Sim.PICKS[role], n = foods[role].length;
  for (const p of preps) {
    p.label.textContent = wearOf(who, lookFor(who).wear).name;
    p.food.setAttribute('aria-label', `음식 고르기. ${max}가지 중 ${n}가지 골랐어요`); p.food.classList.toggle('todo', n < max);
  }
  for (const b of [$('#solo-start'), $('#lobby-start'), $('#again')]) b.classList.toggle('lack', n < max && !(b.id === 'again' && duo && !duo.peer));
}
// 음식을 덜 골랐으면 시작하지 않고 경고해요 (사용자 요청)
function hungry() {
  const { role } = cast(), max = Sim.PICKS[role], left = max - foods[role].length;
  if (left <= 0) return false;
  toast(left === max ? `음식 ${max}가지를 먼저 골라 주세요!` : `음식을 ${left}가지 더 골라 주세요!`, 3000, true);
  sfx.bonk(); Snd.buzz([40, 40, 40]);
  for (const { food } of preps) { food.classList.remove('nope'); void food.offsetWidth; food.classList.add('nope'); food.onanimationend = () => food.classList.remove('nope'); }
  return true;
}
function openPick() {
  const { role } = cast();
  munch = 0; tipOf = null; Snd.music(false); $('#toast').classList.remove('on');
  $('#pick-title').textContent = role === 'puff' ? '뭘 먹고 뀔까요?' : '뭘 먹고 피할까요?';
  $('#foods').replaceChildren(...MENU[role].map((f) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'), n = document.createElement('span'), i = document.createElement('i');
    b.dataset.food = f; b.type = 'button'; n.textContent = TEXT[role][f][0]; b.title = TEXT[role][f][1]; b.append(cv, n, i); b.onclick = () => toggle(f); return b;
  }));
  show('pick'); syncPick();
}
function toggle(f) {
  const { role } = cast(), L = foods[role], i = L.indexOf(f);
  if (i >= 0) L.splice(i, 1); else { if (L.length >= Sim.PICKS[role]) L.shift(); L.push(f); munch = 0.7; Fx.nom(); }
  if (i >= 0) sfx.tap();
  tipOf = f; syncPick();
}
function syncPick() {
  const { role } = cast(), L = foods[role], left = Sim.PICKS[role] - L.length;
  for (const b of $$('#foods button')) { const i = L.indexOf(b.dataset.food), tag = b.querySelector('i'); b.setAttribute('aria-pressed', i >= 0); tag.hidden = i < 0; tag.textContent = i + 1; }
  const say = (p, bold, txt) => { const b = document.createElement('b'); b.textContent = bold; p.replaceChildren(b, txt); };
  if (tipOf) say($('#food-tip'), TEXT[role][tipOf][0], TEXT[role][tipOf][1]);
  else $('#food-tip').textContent = role === 'puff' ? '고른 순서대로 방구가 나와요' : '먹은 음식이 도와줘요';
  const b = $('#eat'); b.disabled = left > 0; b.textContent = left > 0 ? `${left}가지 더 골라 주세요` : '다 골랐어요!';
  syncPrep();
}
$('#random').onclick = () => { const { role } = cast(); foods[role] = shuffle(MENU[role]).slice(0, Sim.PICKS[role]); tipOf = null; munch = 0.7; Fx.nom(); syncPick(); };
const closePick = () => { show(from); syncPrep(); if (from === 'lobby') syncLobby(); else if (from === 'result') pair.sync(); };
$('#pick-back').onclick = $('#pick-out').onclick = $('#eat').onclick = closePick;
const mine = () => { const { role, who } = cast(); return side(role, who, foods[role], lookFor(who)); };
// 메뉴에 있는 것만 받아요. 친구가 보낸 값도 여기를 거쳐요
function side(role, who, f, look) {
  const foods = (Array.isArray(f) ? f : []).filter((x) => MENU[role].includes(x)).slice(0, Sim.PICKS[role]), k = Shop.check(who, look);
  for (const x of MENU[role]) if (foods.length < Sim.PICKS[role] && !foods.includes(x)) foods.push(x);
  return { who, foods, ...k, perk: perkOf(who, k.wear) };
}
function startSolo() {
  const foe = other(my.role), who = other(my.who);
  start('solo', my.role, { [my.role]: mine(), [foe]: side(foe, who, shuffle(MENU[foe]), Shop.randomKit(who)) });
}

// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => !!busy(), role: () => cast().role, other, name: (r) => (r === 'puff' ? '뀌는 쪽' : '피하는 쪽'), job: (r) => (r === 'puff' ? '참았다가 뿡!' : '코를 지켜요'),
  who: (r) => { const c = cast(); return NAME[r === c.role ? c.who : other(c.who)]; }, key: () => (duo.room.lead ? `${duo.role} ${duo.who}` : `${other(duo.role)} ${other(duo.who)}`),
  begin: () => leadStart(), tell: () => duo.room.send(seatMsg()), last: () => duo.last, screens: ['pick'], ask: '옷과 음식을 고르고 준비 완료!',
  pack: () => { const m = mine(); return { eat: m.foods, look: { wear: m.wear, props: m.props } }; }, // f는 net.js가 보낸 사람 이름표로 써서 못 써요
  got: (m) => { duo.theirs = { eat: m.eat, look: m.look }; if (screen === 'pick' && !pair.friend()) toast('친구는 준비 끝!'); },
  draw: (cv, r, me, t) => { const { role, who } = cast(), w = r === role ? who : other(who); portrait(cv, r, pose(r, w, true, t, me || !duo ? {} : foeLook(w))); } });
const foeLook = (who) => (pair.friend() ? Shop.check(who, duo.theirs.look) : { wear: '', props: [] }); // 친구 차림은 준비를 마쳐야 알아요

// ───────────── 게임 시작과 진행 ─────────────
// mode: solo(컴퓨터 상대) / duo. 심판은 피하는 쪽이 맡아요
function start(mode, role, cfg, seed = 1 + ((Math.random() * 1e9) | 0)) {
  const { who, wear } = cfg[role];
  game = { s: Sim.newGame(seed, cfg), tip: tipFor(ID, who, wearId(who, wear), role), mode, role, mid: seed, ai: mode === 'solo' ? new AI(other(role), my.level) : null, level: mode === 'solo' ? my.level : null, net: null, lastEv: 0, remEv: 0, seen: 0, sendT: 0, paused: false, done: 0, lastTick: 0, ate: 0, noted: false };
  Object.assign(view, { parts: [], pops: [], bubs: {}, rush: 0 });
  input.act = false; food = '';
  const b = $('#skill'); b.className = role; b.querySelector('span').textContent = role === 'puff' ? '뿡!' : '흡!'; b.setAttribute('aria-label', role === 'puff' ? '방구 뀌기' : '코 막기');
  pair.clear(); Shop.shut(); Snd.music(true); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }
Shop.watch(syncPrep); syncPrep();
const judge = () => game.mode === 'solo' || game.role === 'dodge';

function onEvent(e) {
  const { s, role } = game;
  view.event(e, s);
  if (e.k === 'go') sfx.go();
  if (e.k === 'puff') { Fx.fart(e.f, e.p, e.b); if (role === 'puff') Snd.buzz(30 + e.p * 50); }
  if (e.k === 'hold') Fx.sniff();
  if (e.k === 'hit') { view.lastHit = e.f; setTimeout(() => Fx.fart(e.f, 1, 1), 330); setTimeout(sfx.lose, 800); Snd.buzz([30, 60, 140]); }
  if (e.k === 'block') { sfx.mochi(); Snd.buzz(50); }
  if (e.k === 'rush') { sfx.ding(); }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, role, mode } = G, foe = other(role), phase = s.phase;
  Sim.stepChar(s, role, input, DT);
  if (mode === 'solo') Sim.stepChar(s, foe, G.ai.step(s, DT), DT); else if (G.net) Sim.followNet(s, foe, G.net, DT);
  judge() ? Sim.stepRules(s, DT) : Sim.stepTimers(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  if (phase === 'hit' && s.phase === 'play') view.event({ k: 'after' }, s);
  if (s.phase === 'eat') { // 냠 냠 냠 꾸르륵
    const el = Sim.EAT_TIME - s.pt, B = [...Sim.BITES[Sim.PICKS[role]], 2.35], n = B.filter((q) => el > q).length;
    if (n > G.ate) { G.ate = n; n < B.length ? Fx.nom() : Fx.rumble(); }
  }
  const sec = Math.ceil(s.phase === 'count' ? s.pt : s.time);
  if (sec !== G.lastTick) {
    G.lastTick = sec;
    if (s.phase === 'count' && sec > 0) sfx.count();
    if (s.phase === 'play' && sec <= 10 && sec > 0) sfx.tick();
    if (s.phase === 'play') Snd.music(true, sec <= Sim.RUSH);
  }
  if (mode === 'duo' && duo?.room) {
    G.sendT -= DT;
    const shot = role === 'puff' && s.puff.shot !== G.sentShot;
    if (G.sendT <= 0 || shot || (role === 'dodge' && s.phase !== phase)) {
      G.sendT = 1 / duo.room.hz; G.sentShot = s.puff.shot;
      const m = { t: 's', m: G.mid, c: Sim.packChar(s[role]) };
      if (role === 'puff') m.h = s.shots.slice(-4); else m.r = Sim.packRules(s);
      duo.room.send(m);
    }
  }
  if (s.phase === 'over' && !G.done) {
    G.done = 0.0001; const won = s.winner === role; won ? sfx.win() : sfx.lose(); Snd.music(false);
    if (mode === 'duo' && duo) duo.score[won ? 'me' : 'you']++;
  }
  if (G.done) { G.done += DT; if (G.done > 1.3 && screen === 'play') result(); }
}

function result() {
  const { s, role, mode } = game, won = s.winner === role, hits = Sim.LIVES - s.lives, secs = Math.round(s.round - s.time);
  $('#res-title').textContent = s.winner === 'puff' ? '방구 대폭발!' : '코 지키기 성공!';
  $('#res-sub').textContent = role === 'puff'
    ? (won ? `${secs}초 만에 다 맞혔어요. 이겼어요!` : `${s.puff.shot}번이나 뀌었는데… 아까워요!`)
    : won ? (hits ? `방구 ${s.dodged}개를 피했어요. 이겼어요!` : s.dodged ? `방구 ${s.dodged}개를 모두 피했어요. 완벽해요!` : '코를 끝까지 지켰어요. 완벽해요!') : `방구 ${s.dodged}개는 피했는데… 다시 도전!`;
  $('#res-score').hidden = !duo; if (duo) $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 친구`;
  lock?.release?.().catch(() => {}); lock = null;
  if (!game.noted) {
    game.noted = true; $('#res-log').disabled = !!duo;
    Account.note({ game: ID, duo: !!game.wasDuo || mode === 'duo', role, level: mode === 'duo' ? null : game.level, map: null, won, score: role === 'puff' ? hits : s.dodged, secs }, $('#res-log'));
  }
  show('result'); pair.sync(); syncPrep();
}
$('#res-log').onclick = () => Account.open(ID);
$('#again').onclick = () => { if (duo && !duo.peer) return openLobby(); if (pair.ready() || !hungry()) duo ? pair.toggle() : startSolo(); };
$('#res-swap').onclick = () => {
  if (!duo) { my.role = other(my.role); save(); syncSolo(); syncPrep(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  want({ role: other(duo.role), who: duo.who });
};
$('#res-who').onclick = () => {
  if (!duo) { my.who = other(my.who); save(); syncSolo(); syncPrep(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  want({ role: duo.role, who: other(duo.who) });
};
$('#res-home').onclick = goHome;
function goHome() { game = null; pair.shut(); Snd.music(false); if (duo) leave(); show('title'); syncPrep(); }

// 메뉴
$('#btn-menu').onclick = () => {
  if (screen !== 'play') return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '친구는 계속하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { if (!game) return goHome(); game.paused = false; Snd.music(true); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 둘이 하기 ─────────────
// 먼저 들어온 사람(lead)이 역할과 캐릭터를 정리해요. 게임이 시작되면 심판은 피하는 쪽이에요
$('#duo-make').onclick = () => enter(newCode(), true);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, false); };
const seatKey = (code) => 'cheekbite:fart:seat:' + code;
function enter(code, host) {
  if (duo) leave();
  let seat = host ? { role: my.role, who: my.who } : null;
  try { seat ||= JSON.parse(sessionStorage.getItem(seatKey(code))); } catch { /* 무시 */ } // 새로고침해도 맡은 자리 그대로
  const d = (duo = { peer: null, role: seat?.role === 'dodge' ? 'dodge' : 'puff', who: seat?.who === 'crew' ? 'crew' : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest: !host, theirs: null, fresh: !seat });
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
const seatMsg = () => ({ t: 'lob', role: duo.role, who: duo.who });
function onPeer(p, why) {
  duo.peer = p; duo.theirs = null;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (duo.fresh && NAME[p.pref?.who] && ROLE[p.pref?.role]) { duo.role = other(p.pref.role); duo.who = other(p.pref.who); } duo.room.send(seatMsg()); }
    duo.fresh = false; duo.score = { me: 0, you: 0 };
    if (screen === 'result') toast('친구가 돌아왔어요!'); else if (screen === 'pick') toast('친구가 들어왔어요!');
  } else if (game && game.mode === 'duo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    Object.assign(game, { mode: 'solo', wasDuo: true, level: 'normal', ai: new AI(other(game.role), 'normal') });
    toast(why === 'bye' ? '친구가 나가서 컴퓨터가 이어서 해요' : '친구 연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('친구가 나갔어요');
  else if (screen === 'pick') toast('친구가 나갔어요. 다시 오면 이어서 해요', 3500);
  syncLobby();
}
// 역할이나 캐릭터 바꾸기
function want(seat) {
  Object.assign(duo, seat);
  if (duo.peer && !duo.room.lead) duo.room.send({ t: 'want', role: duo.role, who: duo.who });
  else { duo.room.pref = { role: duo.role, who: duo.who }; if (duo.peer) duo.room.send(seatMsg()); }
  syncLobby();
}
$('#swap-role').onclick = () => want({ role: other(duo.role), who: duo.who });
$('#swap-who').onclick = () => want({ role: duo.role, who: other(duo.who) });
$('#lobby-start').onclick = () => { if (pair.ready() || !hungry()) pair.toggle(); };
$('#lobby-refresh').onclick = refresh;
$('#lobby-leave').onclick = goHome;
const pack = (c) => [c.foods, { wear: c.wear, props: c.props }];
function leadStart() { // 방장 휴대폰에서 시작해요
  const foe = other(duo.role), cfg = { [duo.role]: mine(), [foe]: side(foe, other(duo.who), duo.theirs.eat, duo.theirs.look) }, sd = 1 + ((Math.random() * 1e9) | 0);
  duo.last = { t: 'start', sd, role: duo.role, who: duo.who, p: pack(cfg.puff), d: pack(cfg.dodge) };
  duo.room.send(duo.last); start('duo', duo.role, cfg, sd);
}
const busy = () => game && game.mode === 'duo' && !game.done;
function reseat(role, who) { // 옷이나 음식을 고르는 중에 친구가 역할이나 캐릭터를 바꿨을 때
  if (screen === 'pick' && duo.role !== role) openPick();
  if (duo.role !== role || duo.who !== who) Shop.shut(); // 다른 캐릭터의 옷장을 고치지 않게
}
function onMsg(m) {
  const lead = duo.room.lead;
  if (pair.msg(m)) return;
  if (m.t === 'lob' && !lead && ROLE[m.role] && NAME[m.who]) {
    const was = [duo.role, duo.who];
    duo.role = other(m.role); duo.who = other(m.who); duo.fresh = false; syncLobby(); reseat(...was);
  } else if (m.t === 'want' && lead && !busy() && ROLE[m.role] && NAME[m.who]) {
    const was = [duo.role, duo.who];
    duo.role = other(m.role); duo.who = other(m.who); duo.room.pref = { role: duo.role, who: duo.who }; duo.room.send(seatMsg()); syncLobby(); reseat(...was);
  } else if (m.t === 'start' && !lead && ROLE[m.role] && NAME[m.who] && duo.seen !== m.sd) {
    duo.seen = m.sd;
    duo.role = other(m.role); duo.who = other(m.who);
    const w = { [m.role]: m.who, [duo.role]: duo.who };
    start('duo', duo.role, { puff: side('puff', w.puff, ...m.p), dodge: side('dodge', w.dodge, ...m.d) }, m.sd);
  } else if (m.t === 's' && game && game.mode === 'duo' && m.m === game.mid) {
    if (!Array.isArray(m.c) || !m.c.every(Number.isFinite)) return;
    const { s } = game;
    game.net = Sim.unpackChar(m.c);
    if (game.role === 'dodge' && Array.isArray(m.h)) {
      for (const h of m.h) if (h.n > game.seen) { game.seen = h.n; if (s.phase === 'play' && [h.x, h.p, h.dx, h.ty].every(Number.isFinite)) Sim.addShot(s, h); }
    } else if (game.role === 'puff' && m.r) {
      const was = s.phase;
      Sim.applyRules(s, m.r);
      for (const e of m.r.e) if (e.n > game.remEv) { game.remEv = e.n; Sim.applyEvent(s, e); onEvent(e); }
      if (was === 'hit' && s.phase === 'play') view.event({ k: 'after' }, s);
    }
  }
}
function syncLobby() {
  if (!duo) return;
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(seatKey(duo.room.code), JSON.stringify({ role: duo.role, who: duo.who })); } catch { /* 무시 */ }
  for (const r of ['puff', 'dodge']) {
    const el = $('#seat-' + r), me = r === duo.role;
    el.classList.toggle('mine', me); el.classList.toggle('empty', !me && !duo.peer);
    el.querySelector('small').textContent = me ? `나 (${NAME[duo.who]})` : duo.peer ? `친구 (${NAME[other(duo.who)]})` : '기다리는 중';
  }
  const p = !!duo.peer, odd = !p && (duo.status === 'older' || duo.status === 'newer');
  $('#lobby-start').hidden = !p; $('#invite').hidden = p || odd; $('#lobby-refresh').hidden = !odd || duo.status !== 'older';
  $('#lobby-msg').textContent = p ? '둘 다 모였어요!'
    : duo.status === 'older' ? '친구는 새 버전이에요. 새로고침하면 바로 만나요.'
    : duo.status === 'newer' ? '친구가 예전 버전이에요. 친구 화면에서 새로고침을 누르면 바로 만나요.'
    : duo.status === 'full' ? '이미 두 명이 놀고 있는 방이에요.'
    : duo.status !== 'online' ? '연결하는 중이에요…'
    : duo.guest ? '친구를 기다려요. 친구가 게임 화면을 열면 바로 만나요.' : '링크를 받은 친구가 열면 바로 만나요.';
  pair.sync(); syncPrep();
}
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: '방구 피하기', text: '뿡! 방구 피하기 한 판 하자', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 친구에게 붙여넣어 주세요!'); } catch { prompt('이 링크를 친구에게 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], false); }
addEventListener('hashchange', fromHash);

// ───────────── 조작 ─────────────
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, t: 0, moved: false }, JR = 44, stage = $('#stage');
const ready = () => game && (game.role === 'puff' ? Sim.canPuff(game.s.puff) : Sim.canHold(game.s.dodge));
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
let hudKey = '', food = '';
function hud(t) {
  const { s, role } = game, c = s[role], q = fit($('#lives'));
  if (q) for (let i = 0; i < Sim.LIVES; i++) { const on = i < s.lives, b = on ? 1 + Math.sin(t * 4 + i) * 0.05 : 0.9; q.g.save(); q.g.translate(20 + i * 36, 21); q.g.scale(b, b); q.g.globalAlpha = on ? 1 : 0.3; heart(q.g, 0, 0, 13); q.g.fillStyle = on ? '#ff7d8c' : '#cbb'; q.g.fill(); q.g.strokeStyle = C.line; q.g.lineWidth = 2.6; q.g.stroke(); q.g.fillStyle = 'rgba(255,255,255,.8)'; q.g.beginPath(); q.g.ellipse(-6, -5, 3, 2, -0.6, 0, 7); q.g.fill(); q.g.restore(); }
  const sec = Math.ceil(s.time), key = sec + '|' + s.lives;
  if (key !== hudKey) { hudKey = key; $('#clock').textContent = sec; $('#clock').classList.toggle('hot', sec <= 10 && s.phase === 'play'); $('#lives').setAttribute('aria-label', `남은 하트 ${s.lives}개`); }
  const b = $('#skill'), live = s.phase === 'play';
  if (role === 'puff') {
    b.style.setProperty('--q', c.gas.toFixed(2)); b.classList.toggle('cool', live && c.cd > 0); b.classList.toggle('ready', live && Sim.canPuff(c) && c.gas < 1); b.classList.toggle('full', live && c.gas >= 1);
    const f = Sim.nextFood(c); if (f !== food) { food = f; const p = fit(b.querySelector('canvas')); if (p) pic(p.g, f, p.w / 2, p.h / 2, p.w / 46, 0); else food = ''; }
  } else { b.style.setProperty('--q', Math.min(1, c.cd / Sim.holdCd(c)).toFixed(3)); b.classList.toggle('ready', live && Sim.canHold(c)); }
}
function drawJoy() {
  if (joy.id === null || screen !== 'play') return;
  const g = view.g; g.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
  g.globalAlpha = 0.5; g.beginPath(); g.arc(joy.ox, joy.oy, JR, 0, 7); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = C.line; g.stroke();
  g.globalAlpha = 0.85; g.beginPath(); g.arc(joy.x, joy.y, 20, 0, 7); g.fillStyle = '#ffd873'; g.fill(); g.stroke(); g.globalAlpha = 1;
}
const pose = (role, who, live, t, o = {}) => ({ who, ...lookFor(who), t: live ? t : t * 0.4, fx: Math.sin(t * 1.2) * 0.3, blink: t % 3 < 0.12, ...(role === 'puff' ? { gas: live ? (t * 0.45) % 1.1 : 0.1, kick: live && (t * 0.45) % 1.1 > 1 ? 1 : 0 } : { moving: live, walk: t * 10 }), ...o });
function cards(t) { // 카드 속 그림
  if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const r = b.dataset.role, on = r === my.role; portrait(b.firstElementChild, r, pose(r, on ? my.who : other(my.who), on, t)); }
  if (screen === 'lobby' && duo) { const foe = other(duo.who); mainPic($('#main-pic'), { [duo.role]: { who: duo.who, ...lookFor(duo.who) }, [other(duo.role)]: duo.peer ? { who: foe, ...foeLook(foe) } : null }, duo.role === 'puff' ? foods.puff : null, t); }
  if (screen === 'pick') {
    const { role, who } = cast(); portrait($('#pick-pic'), munch > 0 ? 'dodge' : role, munch > 0 ? { who, ...lookFor(who), t, mood: 'chew' } : pose(role, who, true, t));
    for (const b of $$('#foods button')) { const q = fit(b.firstElementChild); if (q) pic(q.g, b.dataset.food, q.w / 2, q.h / 2 + 1, (q.w / 46) * (b.getAttribute('aria-pressed') === 'true' ? 1.04 + Math.sin(t * 5) * 0.04 : 0.96), t); }
  }
}
function prepPics(t) { const { role } = cast(); for (const p of preps) plates(p.cv, foods[role], Sim.PICKS[role], t); }
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now; munch = Math.max(0, munch - dt);
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live && game ? game.s : null); pair.frame(view.t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    view.game(game.s, { role: game.role, tip: game.tip }); if (screen !== 'result') hud(view.t); drawJoy();
    if (screen === 'result') resultPic($('#res-pic'), game.s, view.t);
  } else { view.title(screen === 'title', screen === 'title' && $('#title .stack').getBoundingClientRect().top, Shop.hair()); cards(view.t); }
  if (['solo', 'lobby', 'result'].includes(screen)) prepPics(view.t);
}
document.fonts?.load('20px Jua', '방구').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, input, my, foods }; // 개발용
