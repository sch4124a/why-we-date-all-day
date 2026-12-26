import * as S from './sim.js';
import { AI } from './ai.js';
import { View, portrait, ending, still, cardPic, drawFood, drawLid, cardTint, C } from './view.js';
import { person, couple, star, heart, fs } from './people.js';
import { how, finger, bubble, word } from '../../js/how.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { pairUp } from '../../js/pair.js';
import { watchUpdates, refresh } from '../../js/update.js';

const GAME = 'lunch', TITLE = '변덕쟁이 남자친구의 점심 메뉴를 맞춰라';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const { sfx } = Snd;
const { other } = S;
const NAME = { man: '남자친구', crew: '여자친구' }, SHORT = { man: '남친', crew: '여친' };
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
  $('#hud').hidden = $('#panel').hidden = !on || away();
  layout();
}
const away = () => !!game && (game.s.phase === 'go' || game.s.phase === 'over'); // 먹으러 가는 길에는 식탁을 치워요
function layout() { view.resize($('#panel').hidden ? null : $('#panel').getBoundingClientRect()); }
let toastT = 0;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Snd.unlock, { passive: true });
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.closest('#board')) sfx.tap(); });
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
// 둘 다 준비 완료를 눌러야 시작하고, 다음 판의 역할을 크게 보여 줘요
const pair = pairUp({ duo: () => duo, screen: () => screen, busy: () => busy(), role: nowRole, other, name: (r) => NAME[r], job: (r) => ({ man: '중식을 찾아요', crew: '중식 말고 다른 음식을 찾아요' })[r], foe: '상대',
  key: () => (duo.room.lead ? duo.role : other(duo.role)), begin: () => go(), tell: () => duo.room.send({ t: 'lob', lr: duo.role }), last: () => duo.last,
  draw: (cv, r, me, t) => portrait(cv, r, t, { on: true, fit: gear()[r] }) });
syncSolo();
$('#solo-start').onclick = () => start('solo', solo.role);

// 그림으로 보는 게임 방법
const food = (g, k, x, y, r, t, mood) => { g.save(); g.translate(x, y); drawFood(g, k, r, { t, mood }); g.restore(); };
const who = (g, w, x, y, z, p) => { g.save(); g.translate(x, y); g.scale(z, z); person(g, w, { la: 0.35, ra: -0.35, ...p }); g.restore(); };
const turned = (t, at) => Math.max(0, Math.min(1, (t - at) / 0.3)); // at초부터 뒤집히는 정도
how($('#help .bd'), [
  ['카드 자리를\n잠깐 외워요', (g, t) => { const c = t % 4, q = 1 - turned(c, 2.4) + turned(c, 3.7); ['jjajang', 'pizza', 'mandu', 'kimbap', 'jjamppong', 'sushi'].forEach((k, i) => cardPic(g, 50 + (i % 3) * 50, 37 + (i > 2) * 54, 43, k, q, t)); }],
  ['남친은 중식,\n여친은 다른 음식!', (g, t) => { who(g, 'man', 52, 126, 0.8, { t, fx: 0.4, eye: 'sparkle', mo: 'open' }); who(g, 'crew', 148, 126, 0.8, { t, fx: -0.4, eye: 'happy', mo: 'smile' }); const n = Math.floor(t * 1.1); food(g, ['jjajang', 'tangsu', 'mandu'][n % 3], 52, 25, 19, t, 'happy'); food(g, ['pizza', 'kimbap', 'sushi', 'bibimbap'][n % 4], 148, 25, 19, t, 'happy'); }],
  ['세 번 틀리면 져요\n꽝은 바로 져요!', (g, t) => {
    const c = t % 5, a = turned(c, 1), b = turned(c, 3), x = c < 2.4 ? 44 : 104; if (b < 1) for (let i = 0; i < 3; i++) { const lost = i === 2 && a === 1; heart(g, 72 + i * 28, 15, lost ? 8 : 10.5); fs(g, lost ? '#e6d8cc' : '#ff5f74', lost ? '#cdb39c' : C.line, 2); }
    cardPic(g, 40, 68, 50, 'pizza', a, t); cardPic(g, 100, 68, 50 + 6 * b, 'boom', b, t); cardPic(g, 160, 68, 50, 'mandu', 0, t); if (c < 3.4) finger(g, x, 80, 0.8, (c > 0.8 && c < 1.4) || c > 2.8 ? 1 : 0); if (b === 1) word(g, '꽝!', 100, 18, 23, '#ffd84d');
  }],
  ['이긴 사람이 원하는\n음식을 먹으러 가요', (g, t) => { g.save(); g.translate(76, 122); g.scale(0.86, 0.86); couple(g, { link: true, man: { t, x: -24, moving: true, walk: t * 9, eye: 'normal', mo: 'cat', fx: 0.6 }, crew: { t, x: 24, moving: true, walk: t * 9 + 1, eye: 'happy', mo: 'open', fx: 0.6, puff: 0.4 } }); g.restore(); food(g, 'pizza', 160, 74, 27, t, 'happy'); bubble(g, '내가 이겼다!', 100, 20, 16); star(g, 182, 40, 7, t * 2); fs(g, '#ffd84d', C.line, 1.4); }],
]);

// ───────────── 게임 시작과 진행 ─────────────
function rival(w, max) { // 컴퓨터의 차림. 하트가 나보다 많으면 억울하니 다시 골라요
  for (let i = 0; i < 30; i++) { const k = Shop.randomKit(w); if (S.heartsOf(w, k) <= max) return k; }
  return { wear: '', props: [] };
}
function start(mode, me, seed, g = { ...gear(), ...(mode === 'solo' && { [other(me)]: rival(other(me), S.heartsOf(me, gear()[me])) }) }) {
  const s = S.newGame(seed, g);
  game = { s, mode, me, mid: seed ?? 0, ai: mode === 'solo' ? new AI(other(me), solo.level) : null, lastEv: 0, sendT: 0, sentRev: -1, fullT: 0, acts: [], an: 0, seen: 0, sent: -1, paused: false, done: 0, tickSec: 0, turnK: 0 };
  view.reset(); $('#res-score').hidden = true;
  pair.clear(); Snd.music(true, false, 'plane'); keepAwake(); show('play'); buildBoard();
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }

// 내가 한 일: 규칙을 맡은 휴대폰이면 바로, 아니면 친구 휴대폰으로 보내요 (받았다고 할 때까지 다시 보내요)
function act(k, v) {
  const G = game; if (!G || G.paused) return;
  if (G.mode === 'guest') { G.acts.push([++G.an, k, v]); if (G.acts.length > 8) G.acts.shift(); G.sendT = 0; } else S.act(G.s, G.me, k, v);
}

function onEvent(e) {
  const { s, me } = game; view.event(e);
  if (e.k === 'flip') {
    sfx.pop(); const at = (ms, f) => setTimeout(() => { if (game?.s === s) f(); }, ms);
    if (e.r === 'good') at(260, sfx.item); if (e.r === 'bad') at(260, sfx.shrink);
    if (e.r === 'boom') at(260, () => { sfx.bonk(); sfx.rumble(); Snd.buzz([60, 50, 120]); });
  }
  if (e.k === 'pass') { sfx.dashC(); toast(e.who === me ? '시간이 지나서 하트가 하나 줄었어요' : `시간이 지나서 ${SHORT[e.who]} 하트가 줄었어요`, 1600); }
  if (e.k === 'end') (e.winner === me ? sfx.win : sfx.lose)();
}

const DT = 1 / 60;
function tick() {
  const G = game, { s, me, mode } = G;
  if (mode === 'solo') G.ai.step(s, DT);
  mode === 'guest' ? S.drift(s, DT) : S.step(s, DT, mode === 'lead' ? other(me) : '');
  for (const e of s.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e); }
  if (s.phase === 'look' || (s.phase === 'pick' && s.turn === me)) { const sec = Math.ceil(s.pt); if (sec !== G.tickSec && sec <= 3 && sec > 0) sfx.tick(); G.tickSec = sec; }
  if (s.phase === 'pick' && s.k !== G.turnK) { G.turnK = s.k; view.turn(s.turn); if (s.turn === me) { sfx.count(); Snd.buzz(25); } }
  if (mode !== 'solo' && duo?.room) net(G);
  if (s.phase === 'over' && !G.done) {
    G.done = 0.0001; Snd.music(false);
    if (duo) duo.score[s.winner === me ? 'me' : 'you']++;
  }
  if (G.done) { G.done += DT; if (G.done > 0.2 && screen === 'play') result(); }
}
// 주고받기. 방장은 남은 시간(f)을 계속, 전체(d)는 바뀌었거나 1초가 지났을 때 보내요
function net(G) {
  const { s } = G; G.sendT -= DT; G.fullT -= DT;
  if (G.sendT > 0 && !(G.mode === 'lead' && s.rev !== G.sentRev)) return;
  G.sendT = 1 / duo.room.hz;
  if (G.mode === 'guest') return duo.room.send({ t: 'i', m: G.mid, a: G.acts });
  const m = { t: 's', m: G.mid, r: s.rev, a: G.seen, f: [s.pt, s.time] };
  if (s.rev !== G.sentRev || G.fullT <= 0) { m.d = s; G.sentRev = s.rev; G.fullT = 1; }
  duo.room.send(m);
}

function result() {
  const { s, me } = game, won = s.winner === me, kind = S.KIND[s.kind].name;
  $('#res-title').textContent = `${kind} 먹으러 가요!`;
  $('#res-sub').textContent = s.how === 'boom' ? (won ? `${SHORT[other(me)]}이 꽝을 골라서 내가 이겼어요!` : '꽝을 골라서 졌어요. 새까맣게 탔네!')
    : s.how === 'out' ? (won ? `${SHORT[other(me)]}이 하트를 다 써서 내가 이겼어요!` : '하트를 다 써서 졌어요. 다음엔 꼭!')
    : `${won ? '' : SHORT[s.winner] + '이 '}${s.winner === 'man' ? '중식을' : '다른 음식을'} 먼저 다 찾아서 ${won ? '내가 이겼어요!' : '졌어요. 다음엔 꼭!'}`;
  if (s.winner === 'crew' && s.score.crew) $('#res-sub').textContent += ` ${me === 'crew' ? '내가' : '여친이'} 제일 많이 찾은 건 ${kind}!`;
  const L = $('#res-list'); L.replaceChildren();
  for (const w of ['man', 'crew']) {
    const li = el('li', w === s.winner ? 'best' : '', NAME[w]), box = el('div'); li.append(box); L.append(li);
    for (const id of [...s.got[w].map((i) => s.deck[i]), ...(s.how === 'boom' && w !== s.winner ? ['boom'] : [])]) { const c = el('canvas'); c.dataset.k = id; box.append(c); }
    li.setAttribute('aria-label', `${NAME[w]} ${s.score[w]}장`);
  }
  if (duo) { $('#res-score').hidden = false; $('#res-score').textContent = `나 ${duo.score.me} : ${duo.score.you} 상대`; }
  $('#res-log').disabled = !!duo;
  const real = game.mode !== 'solo';
  Account.note({ game: GAME, duo: real, role: me, level: real ? null : duo ? 'normal' : solo.level, map: null, won, score: S.score(s, me), secs: s.time }, $('#res-log'));
  lock?.release?.().catch(() => {}); lock = null;
  show('result'); pair.sync(); for (const c of $$('#res-list canvas')) still(c, (g) => drawFood(g, c.dataset.k, 23, { t: 0.3 }));
}
$('#again').onclick = () => { if (!duo) return start('solo', solo.role); if (!duo.peer) return openLobby(); pair.toggle(); };
$('#res-swap').onclick = () => {
  if (!duo) { solo.role = other(solo.role); store.set('role', solo.role); syncSolo(); return pair.sync(); }
  if (!duo.peer) return openLobby();
  swap();
};
$('#res-home').onclick = goHome;
$('#res-log').onclick = () => Account.open(GAME);
function goHome() { game = null; pair.shut(); Snd.music(false); if (duo) leave(); show('title'); }

$('#btn-menu').onclick = () => {
  if (screen !== 'play') return;
  $('#menu-title').textContent = game.mode === 'solo' ? '잠깐 쉬어요' : '상대는 계속 하고 있어요!';
  game.paused = game.mode === 'solo'; show('menu'); if (game.paused) Snd.music(false);
};
$('#resume').onclick = () => { game.paused = false; Snd.music(true, false, 'plane'); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && game.mode === 'solo' && !game.done) $('#btn-menu').onclick(); });

// ───────────── 카드 ─────────────
let cards = [], uiKey = '';
function buildBoard() { // 판마다 카드를 새로 깔아요
  const { s, me } = game, box = $('#board'); uiKey = '';
  cards = s.deck.map((id, i) => {
    const b = el('button', 'cd'), q = el('span'), bk = el('i', 'bk'), fr = el('i', id === 'boom' ? 'fr boom' : 'fr'), [bg, eg] = cardTint(id);
    b.style.setProperty('--i', i); fr.style.setProperty('--bg', bg); fr.style.setProperty('--eg', eg);
    bk.append(el('canvas')); fr.append(el('canvas'), el('em', '', S.FOOD_NAME[id])); q.append(bk, fr); b.append(q); b.onclick = () => choose(i); return b;
  });
  box.replaceChildren(...cards);
  const goal = $('#goal'); goal.className = 't-' + me; goal.firstChild.textContent = me === 'man' ? '중식을 찾아요!' : '중식 말고 다른 음식!';
  const [bg, eg] = cardTint(me === 'man' ? 'jjajang' : 'pizza'); goal.style.setProperty('--bg', bg); goal.style.setProperty('--eg', eg);
  goal.children[1].replaceChildren(...(me === 'man' ? S.KIND.cn.foods : ['bibimbap', 'sushi', 'pasta', 'tteok', 'burger', 'udon']).map((k) => { const c = el('canvas'); c.dataset.k = k; return c; }));
  $('#goal-miss').textContent = `${['세', '네', '다섯'][s.full[me] - S.HEARTS]} 번 틀리면 져요`; $('#goal p canvas').dataset.k = 'boom'; goal.hidden = false; for (const c of $$('#goal canvas')) still(c, (g) => drawFood(g, c.dataset.k, 25, { t: 0.3 }));
  for (const w of ['man', 'crew']) $(`#sc-${w} i`).replaceChildren(...Array.from({ length: s.full[w] }, () => el('u')));
  paint(); layout();
}
let inkW = 0;
function paint() { // 카드 그림은 크기가 바뀔 때만 다시 그려요
  inkW = cards[0]?.querySelector('canvas').clientWidth || 0; if (!inkW) return;
  cards.forEach((b, i) => { const [bk, fr] = b.querySelectorAll('canvas'); still(bk, (g) => drawLid(g, 22)); still(fr, (g) => drawFood(g, game.s.deck[i], 23, { t: 0.3 })); });
}
function guide(s, me) {
  const mine = s.turn === me, who = SHORT[s.turn], L = s.last, name = L && S.FOOD_NAME[s.deck[L.i]];
  if (s.phase === 'look') return S.faceUp(s, me) ? (me === 'man' ? '중식 자리를 외워요!' : '중식 말고 다른 음식을 외워요!') : `${SHORT[other(me)]}이 ${s.look[other(me)] - s.look[me]}초 먼저 봐요. 곧 나도!`;
  if (s.phase === 'hide') return '카드가 뒤집혀요~';
  if (s.phase === 'pick') return !mine ? `${who}이 고르고 있어요` : `${s.heart[me] === 1 ? '마지막 하트!' : '내 차례!'} ${me === 'man' ? '중식을 골라요' : '중식 말고 골라요'}`;
  if (s.phase === 'open') return L.r === 'good' ? `${name}! ${mine ? '한 장 찾았어요' : who + '이 찾았어요'}` : `앗, ${name}! ${mine ? '' : who + ' '}하트가 줄었어요`;
  if (s.phase === 'boom') return `꽝! ${who}이 탄 냄비를 골랐어요`;
  if (s.phase === 'end') return s.how === 'boom' ? `${SHORT[s.winner]} 승리!` : s.how === 'out' ? `${SHORT[other(s.winner)]}이 하트를 다 썼어요!` : `${SHORT[s.winner]}이 다 찾았어요!`;
  return me === 'man' ? '오늘은 중식이 당겨요!' : '중식은 이제 질렸어요!';
}
function panel() {
  const { s, me } = game, up = S.faceUp(s, me) && screen === 'play', my = s.phase === 'pick' && s.turn === me && game.sent !== s.k, key = [s.rev, up, my, screen].join('|');
  if (away() !== $('#panel').hidden && screen === 'play') show('play');
  if (key === uiKey) return; uiKey = key;
  const all = s.phase === 'end', box = $('#board'); box.className = [my && 'my', ['look', 'hide', 'end'].includes(s.phase) && 'wave'].filter(Boolean).join(' '); $('#goal').hidden = s.phase !== 'intro';
  cards.forEach((b, i) => {
    const w = s.got.man.includes(i) ? 'man' : s.got.crew.includes(i) ? 'crew' : '', open = !!s.open[i];
    b.className = ['cd', (up || open || all) && 'up', open && 'open', w && `got-${w}`, open && !w && s.deck[i] !== 'boom' && 'miss', (s.phase === 'open' || s.phase === 'boom') && s.last.i === i && 'now', game.sent === s.k && game.pick === i && !open && 'sent'].filter(Boolean).join(' ');
    b.setAttribute('aria-label', up || open || all ? S.FOOD_NAME[s.deck[i]] : `카드 ${i + 1}`); b.disabled = open || !my;
  });
  for (const w of ['man', 'crew']) {
    const e = $('#sc-' + w), n = String(s.score[w]), old = e.firstChild.textContent; e.classList.toggle('on', s.turn === w && ['pick', 'open', 'boom'].includes(s.phase));
    if (old !== n) { e.firstChild.textContent = n; e.classList.remove('plus'); if (n !== '0') { void e.offsetWidth; e.classList.add('plus'); } }
    [...e.lastChild.children].forEach((u, i) => { u.className = i < s.heart[w] ? '' : 'x'; }); e.setAttribute('aria-label', `${NAME[w]} 찾은 카드 ${n}장, 남은 하트 ${s.heart[w]}개`);
  }
  $('#panel').className = ['pick', 'open', 'boom'].includes(s.phase) ? 't-' + s.turn : ''; $('#guide').textContent = guide(s, me); $('#guide').className = s.phase === 'pick' && s.turn === me ? 'me' : '';
}
function choose(i) {
  if (!game || screen !== 'play' || game.paused) return; const { s, me } = game;
  if (s.phase !== 'pick' || s.turn !== me || game.sent === s.k || s.open[i]) return;
  game.sent = s.k; game.pick = i; uiKey = ''; act('pick', [i, s.k]);
}
addEventListener('contextmenu', (e) => { if (e.target.id !== 'code') e.preventDefault(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => { if (screen === 'play' && e.code === 'Escape') $('#btn-menu').onclick(); });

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
function go() { // 방장 휴대폰에서 시작해요
  if (!duo?.peer) return;
  const sd = 1 + ((Math.random() * 1e9) | 0), g = gear();
  duo.last = { t: 'start', lr: duo.role, sd, g }; duo.room.send(duo.last); start('lead', duo.role, sd, g);
}
const busy = () => game && game.mode !== 'solo' && !game.done;
const okState = (d) => d && Array.isArray(d.deck) && d.deck.length === S.SIZE && d.deck.every((k) => S.FOOD_NAME[k]) && Array.isArray(d.open) && Array.isArray(d.ev) && Array.isArray(d.got?.man) && Array.isArray(d.got.crew) && d.score && d.look && d.wear && Array.isArray(d.prop?.man) && Array.isArray(d.prop.crew) && Number.isFinite(d.pt + d.pd + d.k + d.rev + d.score.man + d.score.crew + d.heart?.man + d.heart?.crew);
function onMsg(m) {
  const lead = duo.room.lead, role = (r) => (r === 'man' ? 'man' : 'crew');
  const setRole = (r) => { duo.role = r; syncLobby(); };
  if (pair.msg(m)) return;
  if (m.t === 'lob' && !lead) setRole(other(role(m.lr)));
  else if (m.t === 'swap' && lead && !busy()) { setRole(other(role(m.r))); duo.room.pref = duo.role; duo.room.send({ t: 'lob', lr: duo.role }); }
  else if (m.t === 'gear') duo.gear = cleanBoth(m.g);
  else if (m.t === 'start' && !lead && duo.seen !== m.sd) { duo.seen = m.sd; duo.role = other(role(m.lr)); syncLobby(); start('guest', duo.role, m.sd, cleanBoth(m.g)); }
  else if (!game || m.m !== game.mid || game.mode === 'solo') { /* 지난 판 소식 */ }
  else if (m.t === 'i' && game.mode === 'lead') {
    for (const [n, k, v] of m.a || []) if (n > game.seen) { game.seen = n; S.act(game.s, other(game.me), k, v); }
  } else if (m.t === 's' && game.mode === 'guest') {
    const s = game.s, f = m.f; game.acts = game.acts.filter(([n]) => n > m.a);
    if (m.d && okState(m.d) && m.d.rev >= (game.rev || 0)) { game.rev = m.d.rev; Object.assign(s, m.d); }
    if (m.r === game.rev && f.every(Number.isFinite)) { s.pt = f[0]; s.time = f[1]; }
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
  pair.sync();
}
$('#lobby-start').onclick = pair.toggle;
$('#lobby-refresh').onclick = refresh;
$('#lobby-swap').onclick = swap;
$('#lobby-leave').onclick = goHome;
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${duo.room.code}`, data = { title: TITLE, text: '오늘 점심 메뉴 걸고 카드 맞히기 한 판!', url };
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

let last = performance.now(), acc = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const live = game && !game.paused;
  if (live) { acc = Math.min(acc + dt, 0.2); while (acc >= DT) { acc -= DT; tick(); if (!game) break; } }
  view.step(dt, live ? game?.s : null);
  const t = view.t; pair.frame(t);
  if (game && ['play', 'menu', 'result'].includes(screen)) {
    const s = game.s;
    if (screen !== 'result') { panel(); if (cards[0]?.querySelector('canvas').clientWidth !== inkW) paint(); $('#bar i').style.transform = `scaleX(${s.phase === 'look' || s.phase === 'pick' ? Math.max(0, s.pt / s.pd) : 0})`; }
    view.game(s, game.me);
    if (screen === 'result') ending($('#res-pic'), game.s, t);
  } else {
    const w = gear(); view.title(screen === 'title', Shop.hair(), screen === 'title' && $('#title .stack').getBoundingClientRect().top);
    if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const on = b.dataset.role === solo.role; portrait(b.firstElementChild, b.dataset.role, on ? t : t * 0.5, { on, fit: w[b.dataset.role] }); }
    if (screen === 'lobby') for (const r of ['man', 'crew']) portrait($(`#seat-${r} canvas`), r, t, { on: !!duo?.peer, fit: (r === duo?.role || duo?.peer) ? w[r] : null });
  }
}
document.fonts?.load('20px Jua', '점심').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, view, S, choose }; // 개발용
