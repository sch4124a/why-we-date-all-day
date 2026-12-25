import * as S from './sim.js';
import { AI } from './ai.js';
import { View, portrait, ending, still, drawFood, drawWhim, heart, fs, C } from './view.js';
import { person, couple } from './people.js';
import { how, finger, button, bubble, word } from '../../js/how.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { watchUpdates, refresh } from '../../js/update.js';

const GAME = 'lunch', TITLE = '변덕쟁이 남자친구의 점심 메뉴를 맞춰라';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const { sfx } = Snd;
const other = (r) => (r === 'man' ? 'crew' : 'man');
const NAME = { man: '남자친구', crew: '여자친구' };
const store = {
  get(k, d) { try { return localStorage.getItem('cheekbite:lunch:' + k) || d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:lunch:' + k, v); } catch { /* 저장 못 해도 괜찮아요 */ } },
};

const view = new View($('#stage'));
let screen = 'title';
let game = null; // { s, mode: 'solo' | 'lead' | 'guest', me, ai, mid, lastEv, sendT, paused, done }
let duo = null; // { room, peer, role, score, gear }
const solo = { role: store.get('role', 'crew') === 'man' ? 'man' : 'crew', level: ['easy', 'normal', 'hard'].find((l) => l === store.get('level')) || 'normal' };

// 역할마다 차림 하나: { wear: 옷, props: [소품] }. 고르고 사는 것은 모두 샵(js/shop.js)이 맡아요
const myGear = () => ({ man: Shop.kit('man'), crew: Shop.kit('crew') });
const cleanBoth = (g) => ({ man: Shop.check('man', g?.man), crew: Shop.check('crew', g?.crew) });
const gear = () => { const g = myGear(); return duo?.peer && duo.gear ? { [duo.role]: g[duo.role], [other(duo.role)]: duo.gear[other(duo.role)] } : g; };

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  const on = id === 'play' || id === 'menu';
  $('#hud').hidden = !on; $('#panel').hidden = !(on || id === 'result');
  if (!on) stopPull();
  layout();
}
function layout() { view.resize($('#panel').hidden ? null : $('#panel').getBoundingClientRect()); }
let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Snd.unlock, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.classList.contains('pull') && !b.closest('#acts')) sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 고르기 ─────────────
function syncSolo() {
  for (const b of $$('#solo [data-role]')) b.setAttribute('aria-checked', b.dataset.role === solo.role);
  for (const b of $$('#solo [data-level]')) b.setAttribute('aria-checked', b.dataset.level === solo.level);
  syncFits();
}
for (const b of $$('#solo [data-role]')) b.onclick = () => { solo.role = b.dataset.role; store.set('role', solo.role); syncSolo(); };
for (const b of $$('#solo [data-level]')) b.onclick = () => { solo.level = b.dataset.level; store.set('level', solo.level); syncSolo(); };
const nowRole = () => (duo ? duo.role : solo.role);
const fits = $$('.fit').map((e) => Shop.mount(e, { game: GAME, who: nowRole }));
function syncFits() { for (const f of fits) f(); }
$('#res-fit').onclick = () => Shop.open({ game: GAME, who: nowRole() });
const sendGear = () => { if (duo?.peer) duo.room.send({ t: 'gear', g: myGear() }); };
Shop.watch(() => sendGear());
syncSolo();
$('#solo-start').onclick = () => start('solo', solo.role);

// 그림으로 보는 게임 방법
const food = (g, k, x, y, r, t, mood) => { g.save(); g.translate(x, y); drawFood(g, k, r, { t, mood }); g.restore(); };
const who = (g, w, x, y, z, p) => { g.save(); g.translate(x, y); g.scale(z, z); person(g, w, { la: 0.35, ra: -0.35, ...p }); g.restore(); };
how($('#help .bd'), [
  ['남친이 진짜 먹고\n싶은 메뉴를 맞혀요', (g, t) => { who(g, 'man', 58, 122, 1, { t, fx: 0.4, eye: 'normal', mo: 'cat' }); for (const [x, y, r] of [[92, 66, 3], [101, 57, 5]]) { g.beginPath(); g.arc(x, y, r, 0, 7); fs(g, '#fff', C.line, 2); } g.beginPath(); g.ellipse(142, 46, 42, 34, 0, 0, 7); fs(g, '#fff', C.line, 2.6); food(g, ['ramyeon', 'omurice', 'jjajang'][Math.floor(t * 1.4) % 3], 142, 46, 25, t, 'happy'); }],
  ['물어보면 남친이\n좋아! 싫어~', (g, t) => { const q = (t * 0.5) % 1, yes = Math.floor(t * 0.5) % 2; who(g, 'crew', 58, 124, 0.9, { t, fx: 0.4, eye: 'sparkle', mo: 'o' }); who(g, 'man', 142, 124, 0.9, { t, fx: -0.4, eye: q > 0.4 && yes ? 'happy' : 'normal', mo: q > 0.4 ? 'smile' : 'o' }); bubble(g, '라면 먹을래?', 60, 20, 16, '#fff4f5'); if (q > 0.4) bubble(g, yes ? '좋아!' : '싫어~', 150, 20, 17, '#fff'); }],
  ['땀이 나면\n거짓말이에요!', (g, t) => { who(g, 'man', 100, 122, 1.05, { t, fx: Math.sin(t * 2) * 0.8, eye: 'scared', mo: 'eek', sweat: 1 }); bubble(g, '조, 좋아!', 46, 24, 17, '#fff'); word(g, '땀!', 158, 40, 26, '#58b7ea'); }],
  ['가고 싶은 가게로\n꾹 눌러 끌어요', (g, t) => { const x = Math.sin(t * 1.5) * 14; food(g, 'kimbap', 26, 40, 17, t); food(g, 'ramyeon', 174, 40, 17, t, 'happy'); g.save(); g.translate(100 + x, 88); g.scale(0.72, 0.72); couple(g, { link: true, man: { t, x: -27, lean: -0.2, la: 1.7, eye: 'sparkle', mo: 'open', fx: -0.7 }, crew: { t, x: 27, lean: 0.24, ra: -1.7, eye: 'squeeze', mo: 'eek', fx: 0.7, puff: 0.4 } }); g.restore(); const p = t % 1 < 0.5 ? 1 : 0; button(g, 46, 110, '◀', '#ffb8c0', 15, 0); button(g, 154, 110, '▶', '#ff7d8c', 15, p); finger(g, 160, 118, 0.7, 0); }],
]);

// ───────────── 게임 시작과 진행 ─────────────
function start(mode, me, seed, g = { ...gear(), ...(mode === 'solo' && { [other(me)]: Shop.randomKit(other(me)) }) }) {
  const s = S.newGame(seed, g);
  game = { s, mode, me, mid: seed ?? 0, ai: mode === 'solo' ? new AI(other(me), solo.level) : null, lastEv: 0, sendT: 0, sentRev: -1, fullT: 0, acts: [], an: 0, ack: 0, seen: 0, paused: false, done: 0, tickSec: 0 };
  view.reset(); ui = { key: '', phase: '' }; pulls.clear();
  buildPanel(); $('#res-score').hidden = true;
  Snd.music(true, false, 'plane'); keepAwake(); show('play');
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }

// 내가 한 일: 규칙을 맡은 휴대폰이면 바로, 아니면 친구 휴대폰으로 보내요 (받았다고 할 때까지 다시 보내요)
function act(k, v) {
  const G = game; if (!G || G.paused) return;
  if (G.mode === 'guest') { G.acts.push([++G.an, k, v]); if (G.acts.length > 8) G.acts.shift(); G.sendT = 0; } else S.act(G.s, G.me, k, v);
}

function onEvent(e) {
  const { s, me } = game; view.event(e, s);
  if (e.k === 'ask') sfx.tap();
  if (e.k === 'ans') { (e.sweat ? sfx.squeak : sfx.pop)(); if (e.sweat && me === 'man') Snd.buzz(60); }
  if (e.k === 'drag') { sfx.dashM(); if (me === 'crew') Snd.buzz(40); }
  if (e.k === 'pass') sfx.dashC();
  if (e.k === 'whim') { sfx.shrink(); setTimeout(sfx.dress, 260); toast(me === 'crew' ? '변덕이다! 진짜 메뉴가 바뀌었어요' : `이제 진짜는 ${S.MENU_NAME[s.menus[s.truth]]}!`, 2800); }
  if (e.k === 'hit' || e.k === 'miss') {
    const at = (ms, f) => setTimeout(() => { if (game?.s === s) f(); }, ms);
    sfx.go(); at(700, sfx.chomp); at(1050, sfx.chomp); at(1560, e.k === 'hit' ? sfx.win : () => { sfx.pop(); sfx.lose(); Snd.buzz([50, 60, 90]); });
  }
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, me, mode } = G;
  s.pull[me] = s.phase === 'shop' ? pullDir() : 0;
  if (mode === 'solo') G.ai.step(s, DT);
  mode === 'guest' ? S.drift(s, DT) : S.step(s, DT);
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  if (s.phase === 'shop') { const sec = Math.ceil(s.pt); if (sec !== G.tickSec && sec <= 3 && sec > 0) sfx.tick(); G.tickSec = sec; }
  if (mode !== 'solo' && duo?.room) net(G);
  if (s.phase === 'over' && !G.done) {
    G.done = 0.0001; Snd.music(false); if (s.how !== 'hit') sfx.lose();
    if (duo) duo.score[s.winner === me ? 'me' : 'you']++;
  }
  if (G.done) { G.done += DT; if (G.done > (s.how === 'time' ? 1.6 : 0.3) && screen === 'play') result(); }
}
// 주고받기. 방장은 자주 바뀌는 값(f)을 계속, 전체(d)는 바뀌었거나 1초가 지났을 때 보내요
function net(G) {
  const { s, me } = G; G.sendT -= DT; G.fullT -= DT;
  const p = s.pull[me], turn = p !== G.sentPull;
  if (G.sendT > 0 && !turn && !(G.mode === 'lead' && s.rev !== G.sentRev)) return;
  G.sendT = 1 / duo.room.hz; G.sentPull = p;
  if (G.mode === 'guest') return duo.room.send({ t: 'i', m: G.mid, p, a: G.acts });
  const m = { t: 's', m: G.mid, r: s.rev, a: G.seen, f: [s.pt, s.x, p, s.st.man, s.st.crew, s.time, s.burst] };
  if (s.rev !== G.sentRev || G.fullT <= 0) { m.d = s; G.sentRev = s.rev; G.fullT = 1; }
  duo.room.send(m);
}

function result() {
  const { s, me } = game, won = s.winner === me, girl = me === 'crew', n = s.blk + 1, truth = S.MENU_NAME[s.menus[s.truth]];
  $('#res-title').textContent = s.how === 'hit' ? (girl ? '진짜 메뉴 찾기 성공!' : '들켰다! 여친의 승리') : s.how === 'hearts' ? '변덕쟁이의 승리!' : '오늘 점심은 삼각김밥!';
  $('#res-sub').textContent = s.how === 'hit'
    ? (girl ? `${n}번째 골목에서 ${truth}! 남친 마음을 다 알아요.` : `${n}번째 골목에서 ${truth}! 그래도 맛있으니까 좋아요.`)
    : `진짜는 ${truth}였어요. ${won ? '끝까지 안 들켰어요!' : s.how === 'hearts' ? '배만 부르고 못 찾았어요.' : '다음엔 꼭 찾아요!'}`.replace('면였', '면이었').replace(/([가-힣])였어요/, (_, c) => c + ((c.charCodeAt(0) - 44032) % 28 ? '이었어요' : '였어요'));
  const L = $('#res-list'); L.replaceChildren();
  for (const l of s.log) { const li = el('li', l.lie ? 'lie' : ''); li.append(`${S.MENU_NAME[s.menus[l.c]]} ${l.yes ? '좋아' : '싫어'}`, el('b', '', l.lie ? '거짓말' : '참말')); L.append(li); }
  if (s.whims) L.append(el('li', 'note', `변덕 ${s.whims}번`));
  if (duo) { $('#res-score').hidden = false; $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 상대`; }
  $('#again').disabled = false; $('#res-log').disabled = !!duo;
  const real = game.mode !== 'solo';
  Account.note({ game: GAME, duo: real, role: me, level: real ? null : duo ? 'normal' : solo.level, map: null, won, score: S.score(s, me), secs: s.time }, $('#res-log'));
  lock?.release?.().catch(() => {}); lock = null;
  show('result');
}
$('#again').onclick = () => { if (!duo) return start('solo', game.me); if (!duo.peer) return openLobby(); go(); };
$('#res-swap').onclick = () => {
  if (!duo) { solo.role = other(game.me); store.set('role', solo.role); syncSolo(); return start('solo', solo.role); }
  if (!duo.peer) return openLobby();
  swap(); toast(`이번에는 내가 ${NAME[duo.role]}!`);
};
$('#res-home').onclick = goHome;
$('#res-log').onclick = () => Account.open(GAME);
function goHome() { game = null; Snd.music(false); if (duo) leave(); show('title'); }

$('#btn-menu').onclick = () => {
  if (screen !== 'play') return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '상대는 계속 하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { game.paused = false; Snd.music(true, false, 'plane'); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 조작판 ─────────────
// 큰 버튼 두 개가 늘 같은 자리에 있어요. 왼쪽 버튼은 왼쪽 가게, 오른쪽 버튼은 오른쪽 가게 (남자친구가 대답할 때만 좋아!와 싫어~)
let ui = { key: '', phase: '' };
const [actL, actR] = $$('#acts .btn'), ACTS = [actL, actR];
function buildPanel() { // 판마다 달라지는 그림
  const { s, me } = game, box = $('#cands'); box.replaceChildren();
  $('#panel').hidden = false;
  s.menus.forEach((id) => { const d = el('div'), cv = el('canvas'); d.append(cv, el('span', '', S.MENU_NAME[id]), el('b')); box.append(d); still(cv, (g) => drawFood(g, id, 23, { t: 0.3 })); });
  $('#whim').hidden = me !== 'man'; if (me === 'man') still($('#whim canvas'), (g) => drawWhim(g, 20, 0.5));
}
const GUIDE = {
  crew: { intro: '남친이 진짜 먹고 싶은 메뉴는 뭘까요?', walk: '다음 골목으로 총총!', ask: '한 곳을 골라 물어보세요', ans: '남친이 뭐라고 할까요?', shop: '가고 싶은 쪽을 꾹! 아니면 그냥 지나가요', enter: '두근두근, 이 메뉴가 맞을까요?', over: '' },
  man: { intro: '진짜 메뉴를 들키지 마세요!', walk: '다음 골목으로 총총!', ask: '여친이 고르고 있어요', ans: '거짓말하면 땀이 날 수도 있어요', enter: '두근두근, 들켰을까요?', over: '' },
};
function panel() {
  const { s, me } = game, man = me === 'man', ph = s.phase, pk = ph + s.blk;
  if (pk !== ui.phase) ui = { key: '', phase: pk }; // 단계가 바뀌면 누른 것을 잊어요
  const sec = view.secret(s), key = [pk, s.rev, ui.sent, !sec, screen].join('|'); // sec: 아직 정답을 보여 주기 전
  if (key === ui.key) return; ui.key = key;
  const last = s.log[s.log.length - 1], names = s.pair.map((c) => S.MENU_NAME[s.menus[c]]), can = !ui.sent && ((ph === 'ask' && !man) || (ph === 'ans' && man) || ph === 'shop'), ans = ph === 'ans' && man;
  // 메뉴 여섯 장과 들은 말
  [...$('#cands').children].forEach((d, c) => {
    const l = S.heard(s, c), out = s.tried[c] && sec?.c !== c;
    d.className = [s.pair.includes(c) && !['walk', 'over'].includes(ph) && 'here', out && 'x', man && c === s.truth && 'real'].filter(Boolean).join(' ');
    d.lastChild.className = out ? 'no' : l ? (l.sweat ? 'sweat' : l.yes ? 'yes' : 'no') : ''; d.lastChild.textContent = out ? '꽝' : l ? (man && l.sweat ? '들킴' : S.gist(l)) : '';
  });
  let g = GUIDE[me][ph] ?? '';
  if (ph === 'show' && last) g = man ? (last.sweat ? '앗, 땀이 났어요!' : '표정 관리 성공!') : last.sweat ? (last.yes ? '땀이 났어요! 사실은 싫대요' : '땀이 났어요! 사실은 이게 진짜예요') : '진짜일까요, 거짓말일까요?';
  if (ph === 'shop' && man) { const i = s.pair.indexOf(s.truth); g = i < 0 ? '여긴 진짜가 없어요. 아무 데나 꾹!' : `진짜는 ${i ? '오른쪽' : '왼쪽'}! ${i ? '왼쪽' : '오른쪽'}으로 꾹!`; }
  if (ph === 'enter' && !sec && view.scene) { const { hit, free } = view.scene; g = hit ? (man ? '들켰다! 그래도 맛있어요' : '정답! 남친 마음을 읽었어요') : free ? '이번 꽝은 괜찮아요!' : man ? '좋아요, 아직 안 들켰어요!' : '이게 아니에요. 하트가 줄었어요'; }
  $('#guide').textContent = g;
  ACTS.forEach((b, i) => {
    const [cv, tx, sm] = b.children; b.className = ['btn', ans && 'say', ans ? (i ? 'pink' : 'mint') : 'pink', !can && 'off', ph === 'shop' && 'pull'].filter(Boolean).join(' '); b.disabled = !can;
    cv.hidden = ans; tx.textContent = ans ? (i ? '싫어~' : '좋아!') : ph === 'shop' ? (i ? `${names[i]} ▶` : `◀ ${names[i]}`) : ph === 'ask' && !man ? `${names[i]}?` : names[i];
    sm.textContent = ans ? ((s.q === s.truth) === !i ? '참말' : '거짓말') : ''; sm.hidden = !ans; b.classList.toggle('long', tx.textContent.length > 6);
    const k = s.menus[s.pair[i]]; if (!ans && cv.dataset.k !== k) { cv.dataset.k = k; still(cv, (x) => drawFood(x, k, 23, { t: 0.3 })); }
  });
  const wb = $('#whim'); wb.disabled = !S.canWhim(s); wb.lastChild.textContent = s.whim ? `변덕 ${s.whim}` : '변덕 끝';
}
$('#whim').onclick = () => act('whim');
function choose(i) { // 물어보기와 대답하기
  if (!game || ui.sent || screen !== 'play') return;
  const ph = game.s.phase, man = game.me === 'man';
  if (ph === 'ask' && !man) { ui.sent = 1; act('ask', i); } else if (ph === 'ans' && man) { ui.sent = 1; act('ans', !i); }
}
ACTS.forEach((b, i) => { b.onclick = () => choose(i); });

// 끌기: 버튼이나 화면 양쪽을 누르고 있는 동안
const pulls = new Map();
const grip = (n, e) => { try { n.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } };
const pullDir = () => { let d = 0; for (const v of pulls.values()) d = v; return d; };
function stopPull() { pulls.clear(); for (const b of ACTS) b.classList.remove('on'); }
function setPull(id, d) { d ? pulls.set(id, d) : pulls.delete(id); const n = pullDir(); ACTS.forEach((b, i) => b.classList.toggle('on', n === (i ? 1 : -1))); }
ACTS.forEach((b, i) => b.addEventListener('pointerdown', (e) => { if (game?.s.phase !== 'shop') return; e.preventDefault(); setPull(e.pointerId, i ? 1 : -1); grip(b, e); }));
const cv = $('#stage');
cv.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || !game) return; e.preventDefault();
  const i = e.clientX < view.sw / 2 ? 0 : 1;
  if (game.s.phase === 'shop') { setPull(e.pointerId, i ? 1 : -1); grip(cv, e); } else if (game.s.phase === 'ask' && e.clientY < view.sh) choose(i); // 가게를 바로 눌러도 돼요
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(ev, (e) => setPull(e.pointerId, 0));
addEventListener('contextmenu', (e) => { if (e.target.id !== 'code') e.preventDefault(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
const KEY = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', (e) => {
  if (screen !== 'play' || !game) return;
  if (KEY[e.code]) { e.preventDefault(); game.s.phase === 'shop' ? setPull(e.code, KEY[e.code]) : e.repeat || choose(KEY[e.code] > 0 ? 1 : 0); }
  if (e.code === 'Digit1' || e.code === 'Digit2') choose(+e.code[5] - 1);
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); if (game.me === 'man') act('whim'); }
  if (e.code === 'Escape') $('#btn-menu').onclick();
});
addEventListener('keyup', (e) => setPull(e.code, 0));
addEventListener('blur', stopPull);

// ───────────── 둘이 하기 ─────────────
$('#duo-make').onclick = () => enter(newCode(), solo.role);
$('#duo-join').onsubmit = (e) => {
  e.preventDefault(); const c = $('#code').value.replace(/\D/g, '');
  if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요');
  $('#code').blur(); enter(c, null);
};
function enter(code, pref) {
  if (duo) leave();
  const guest = !pref, rk = 'cheekbite:role:lunch:' + code;
  try { pref ||= sessionStorage.getItem(rk); } catch { /* 무시 */ } // 새로고침해도 맡은 역할 그대로
  const d = (duo = { peer: null, role: pref === 'man' || pref === 'crew' ? pref : 'man', score: { me: 0, you: 0 }, status: 'connecting', guest, gear: null, rk });
  d.room = new Room(code, {
    peer: (p, why) => { if (duo === d) onPeer(p, why); },
    msg: (m) => { if (duo === d) { try { onMsg(m); } catch { /* 이상한 메시지는 무시 */ } } },
    status: (st) => { if (duo === d) { d.status = st; syncLobby(); } },
  }, GAME);
  d.room.pref = pref;
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ }
  openLobby();
}
function openLobby() { game = null; Snd.music(false); show('lobby'); syncLobby(); }
function leave() {
  const d = duo; duo = null; d?.room.close(); syncFits();
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ }
}
function onPeer(p, why) {
  const had = duo.peer; duo.peer = p;
  if (p) {
    sfx.item();
    if (duo.room.lead) { if (!had && duo.guest && p.pref) duo.role = other(p.pref); duo.room.send({ t: 'lob', lr: duo.role }); }
    duo.gear = cleanBoth({}); sendGear(); duo.score = { me: 0, you: 0 };
    if (screen === 'result') toast('상대가 돌아왔어요!');
  } else if (game && game.mode !== 'solo' && !game.done) { // 하던 판은 컴퓨터가 이어받기
    game.mode = 'solo'; game.ai = new AI(other(game.me), 'normal');
    toast(why === 'bye' ? '상대가 나가서 컴퓨터가 이어서 해요' : '연결이 끊겨서 컴퓨터가 이어서 해요', 3500);
  } else if (screen === 'result') toast('상대가 나갔어요');
  syncLobby();
}
function swap() {
  duo.role = other(duo.role);
  if (duo.peer && !duo.room.lead) duo.room.send({ t: 'swap', r: duo.role });
  else { duo.room.pref = duo.role; if (duo.peer) duo.room.send({ t: 'lob', lr: duo.role }); }
  syncLobby();
}
function go() {
  if (!duo?.peer) return;
  if (duo.room.lead) {
    const sd = 1 + ((Math.random() * 1e9) | 0), g = gear();
    duo.room.send({ t: 'start', lr: duo.role, sd, g }); start('lead', duo.role, sd, g);
  } else { $('#again').disabled = true; setTimeout(() => { $('#again').disabled = false; }, 1500); duo.room.send({ t: 'go' }); }
}
const busy = () => game && game.mode !== 'solo' && !game.done;
const okState = (d) => d && Array.isArray(d.menus) && d.menus.length === S.SIZE && Array.isArray(d.tried) && Array.isArray(d.pair) && Array.isArray(d.log) && Array.isArray(d.ev) && d.pull && d.st && d.wear && d.prop && Number.isFinite(d.x + d.pt + d.blk + d.truth + d.rev);
function onMsg(m) {
  const lead = duo.room.lead, role = (r) => (r === 'man' ? 'man' : 'crew');
  const setRole = (r) => { const ch = duo.role !== r; duo.role = r; syncLobby(); if (ch && screen === 'result') toast(`이번에는 내가 ${NAME[r]}!`); };
  if (m.t === 'lob' && !lead) setRole(other(role(m.lr)));
  else if (m.t === 'swap' && lead && !busy()) { setRole(other(role(m.r))); duo.room.pref = duo.role; duo.room.send({ t: 'lob', lr: duo.role }); }
  else if (m.t === 'gear') duo.gear = cleanBoth(m.g);
  else if (m.t === 'go' && lead && !busy()) { if (game && game.mode === 'solo' && !game.done) return; go(); }
  else if (m.t === 'start' && !lead) { duo.role = other(role(m.lr)); syncLobby(); start('guest', duo.role, m.sd, cleanBoth(m.g)); }
  else if (!game || m.m !== game.mid || game.mode === 'solo') { /* 지난 판 소식 */ }
  else if (m.t === 'i' && game.mode === 'lead') {
    const s = game.s, foe = other(game.me); S.act(s, foe, 'pull', +m.p || 0);
    for (const [n, k, v] of m.a || []) if (n > game.seen) { game.seen = n; S.act(s, foe, k, v); }
  } else if (m.t === 's' && game.mode === 'guest') {
    const s = game.s, mine = s.pull[game.me], x = s.x, f = m.f, was = s.phase + s.blk;
    game.acts = game.acts.filter(([n]) => n > m.a);
    if (m.d && okState(m.d) && m.d.rev >= (game.rev || 0)) { game.rev = m.d.rev; Object.assign(s, m.d); s.pull = { ...m.d.pull, [game.me]: mine }; if (s.phase + s.blk === was) s.x = x; }
    if (m.r === game.rev && f.every(Number.isFinite)) { s.pt = f[0]; s.x += (f[1] - s.x) * (s.phase === 'shop' ? 0.5 : 1); s.pull[other(game.me)] = Math.sign(f[2]); s.st = { man: f[3], crew: f[4] }; s.time = f[5]; s.burst = f[6]; }
  }
}
function syncLobby() {
  if (!duo) return; syncFits();
  $('#room-code').textContent = duo.room?.code || '';
  if (duo.room && duo.peer) try { sessionStorage.setItem(duo.rk, duo.role); } catch { /* 무시 */ }
  for (const r of ['man', 'crew']) {
    const e = $('#seat-' + r), mine = r === duo.role;
    e.classList.toggle('mine', mine); e.classList.toggle('empty', !mine && !duo.peer); e.querySelector('small').textContent = mine ? '나' : duo.peer ? '상대' : '기다리는 중';
  }
  const p = !!duo.peer, odd = !p && (duo.status === 'older' || duo.status === 'newer'); // 상대와 게임 버전이 달라요
  $('#lobby-start').hidden = !p; $('#invite').hidden = p || odd; $('#lobby-refresh').hidden = !odd || duo.status !== 'older';
  $('#lobby-msg').textContent = p ? '둘 다 모였어요!'
    : duo.status === 'older' ? '상대는 새 버전이에요. 새로고침하면 바로 만나요.'
    : duo.status === 'newer' ? '상대가 예전 버전이에요. 상대 화면에서 새로고침을 누르면 바로 만나요.'
    : duo.status === 'full' ? '이미 두 명이 놀고 있는 방이에요.'
    : duo.status !== 'online' ? '연결하는 중이에요…'
    : duo.guest ? '상대를 기다려요. 상대가 게임 화면을 열면 바로 만나요.' : '링크를 받은 사람이 열면 바로 만나요.';
}
$('#lobby-start').onclick = go;
$('#lobby-refresh').onclick = refresh;
$('#lobby-swap').onclick = swap;
$('#lobby-leave').onclick = goHome;
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: TITLE, text: '내 진짜 점심 메뉴를 맞혀 봐!', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 붙여넣어서 보내 주세요!'); } catch { prompt('이 링크를 보내 주세요', url); }
};
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && duo?.room.code !== m[1]) enter(m[1], null); }
addEventListener('hashchange', fromHash);

// ───────────── 그리기 루프 ─────────────
let rz = 0;
const onResize = () => { clearTimeout(rz); rz = setTimeout(layout, 60); };
addEventListener('resize', onResize); addEventListener('orientationchange', onResize);
new ResizeObserver(onResize).observe($('#panel'));

let hudKey = '';
function hud(t) {
  const { s } = game, c = $('#hearts'), dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (c.width !== 108 * dpr) { c.width = 108 * dpr; c.height = 40 * dpr; }
  const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, 108, 40);
  const sec = view.secret(s), left = s.hearts + (sec && !sec.hit && !sec.free ? 1 : 0);
  for (let i = 0; i < S.HEARTS; i++) { const on = i < left; g.globalAlpha = on ? 1 : 0.45; heart(g, 20 + i * 33, 20 + (on ? Math.sin(t * 3 + i) * 1.2 : 0), 14); fs(g, on ? '#ff6f82' : '#e9dcd2', C.line, 2.8); if (on) { g.beginPath(); g.ellipse(13.5 + i * 33, 14, 3, 2, -0.6, 0, 7); g.fillStyle = 'rgba(255,255,255,.85)'; g.fill(); } }
  const part = { intro: 0, walk: 0, ask: 0.12, ans: 0.3, show: 0.45, shop: 0.52 + 0.46 * (1 - s.pt / s.pd), enter: 0.95, over: 1 }[s.phase] ?? 0, min = s.how === 'time' ? 60 : Math.floor(((s.blk + part) / S.BLOCKS) * 60);
  const clock = `${min >= 60 ? '1' : '12'}:${String(min % 60).padStart(2, '0')}`, k = clock + s.blk + s.hearts;
  if (k !== hudKey) { hudKey = k; $('#clock b').textContent = clock; $('#clock small').textContent = `골목 ${s.blk + 1}/${S.BLOCKS}`; $('#clock').classList.toggle('hot', s.blk === S.BLOCKS - 1); c.setAttribute('aria-label', `남은 하트 ${s.hearts}개`); }
  $('#bar i').style.transform = `scaleX(${['ask', 'ans', 'shop'].includes(s.phase) ? Math.max(0, s.pt / s.pd) : 0})`;
}
let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live ? game?.s : null);
  const t = view.t;
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    if (screen !== 'result') { panel(); hud(t); }
    view.game(game.s, { me: game.me });
    if (screen === 'result') ending($('#res-pic'), game.s, t);
  } else {
    const w = gear(); view.title(screen === 'title', w, screen === 'title' && $('#title .stack').getBoundingClientRect().top);
    if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const on = b.dataset.role === solo.role; portrait(b.firstElementChild, b.dataset.role, on ? t : t * 0.5, { on, fit: w[b.dataset.role] }); }
    if (screen === 'lobby') for (const r of ['man', 'crew']) portrait($(`#seat-${r} canvas`), r, t, { on: !!duo?.peer, fit: (r === duo?.role || duo?.peer) ? w[r] : null });
  }
}
document.fonts?.load('20px Jua', '점심').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, get ui() { return ui; }, view, S }; // 개발용
