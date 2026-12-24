import * as S from './sim.js';
import { AI } from './ai.js';
import { View, portrait, ending, still, drawFood, drawItem, heart, fs, C, TCOL } from './view.js';
import { Room, newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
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

// 차림은 역할마다 { wear, props } 하나. 이 모양 그대로 저장하고, 친구에게도 통째로 보내요
const cleanBoth = (g) => ({ man: S.cleanGear('man', g?.man), crew: S.cleanGear('crew', g?.crew) });
let myGear = cleanBoth((() => { try { return JSON.parse(store.get('gear', '{}')); } catch { return {}; } })());
const gear = () => (duo?.peer && duo.gear ? { [duo.role]: myGear[duo.role], [other(duo.role)]: duo.gear[other(duo.role)] } : myGear);

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.hidden = s.id !== id;
  const on = id === 'play' || id === 'menu';
  $('#hud').hidden = !on; $('#panel').hidden = !(on || id === 'result');
  if (!on) stopPull();
  layout();
  if (id === 'help') drawHelp();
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
document.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.classList.contains('pull') && b.id !== 'tap') sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => show(b.dataset.go);

// ───────────── 고르기 ─────────────
function syncSolo() {
  for (const b of $$('#solo [data-role]')) b.setAttribute('aria-checked', b.dataset.role === solo.role);
  for (const b of $$('#solo [data-level]')) b.setAttribute('aria-checked', b.dataset.level === solo.level);
  syncGear();
}
for (const b of $$('#solo [data-role]')) b.onclick = () => { solo.role = b.dataset.role; store.set('role', solo.role); syncSolo(); };
for (const b of $$('#solo [data-level]')) b.onclick = () => { solo.level = b.dataset.level; store.set('level', solo.level); syncSolo(); };
for (const box of $$('.gear')) {
  const d = el('div', 'dress'), a = el('button', '', '◀'), sp = el('span'), b = el('button', '', '▶');
  a.setAttribute('aria-label', '이전 옷'); b.setAttribute('aria-label', '다음 옷'); sp.setAttribute('aria-live', 'polite'); a.type = b.type = 'button';
  d.append(a, sp, b); box.append(d);
  for (const [btn, step] of [[a, -1], [b, 1]]) btn.onclick = () => {
    const r = duo ? duo.role : solo.role, L = S.OUTFITS[r], i = L.findIndex((o) => o.k === myGear[r].wear);
    myGear = { ...myGear, [r]: { ...myGear[r], wear: L[(i + step + L.length) % L.length].k } };
    store.set('gear', JSON.stringify(myGear)); sendGear(); syncGear();
  };
}
function syncGear() {
  const r = duo ? duo.role : solo.role, o = S.OUTFITS[r].find((w) => w.k === myGear[r].wear);
  for (const sp of $$('.dress span')) sp.replaceChildren(o.name, el('small', '', o.tip));
}
const sendGear = () => { if (duo?.peer) duo.room.send({ t: 'gear', g: myGear }); };
syncSolo();
$('#solo-start').onclick = () => start('solo', solo.role);

let helped = false;
function drawHelp() {
  if (helped) return; helped = true;
  for (const [k, i] of Object.entries(S.ITEMS)) {
    const li = el('li'), cv = el('canvas'), sp = el('span'); sp.append(el('b', '', i.name), ' ' + i.tip); li.append(cv, sp); $('.items').append(li); still(cv, (g) => drawItem(g, k, 20, 0.5));
  }
  for (const r of ['crew', 'man']) { const li = el('li'); li.append(el('b', '', NAME[r]), ' ' + S.OUTFITS[r].slice(1).map((o) => `${o.name}: ${o.tip}`).join('. ') + '.'); $('.wears').append(li); }
}

// ───────────── 게임 시작과 진행 ─────────────
function start(mode, me, seed, g = gear()) {
  const s = S.newGame(seed, g);
  game = { s, mode, me, mid: seed ?? 0, ai: mode === 'solo' ? new AI(other(me), solo.level) : null, lastEv: 0, sendT: 0, sentRev: -1, fullT: 0, acts: [], an: 0, ack: 0, seen: 0, paused: false, done: 0, tickSec: 0 };
  view.reset(); ui = { key: '', phase: '' }; marks = new Set(); pulls.clear();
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
  if (e.k === 'ans') { (e.sweat ? sfx.squeak : e.proof ? sfx.ding : sfx.pop)(); if (e.sweat && me === 'man') Snd.buzz(60); if (e.veiled && me === 'man') toast('잎사귀가 식은땀을 가려 줬어요!'); }
  if (e.k === 'drag') { sfx.dashM(); if (me === 'crew') Snd.buzz(40); }
  if (e.k === 'pass') sfx.dashC();
  if (e.k === 'whim') { sfx.shrink(); setTimeout(sfx.dress, 260); if (me === 'crew') toast('변덕이다! 진짜 메뉴에서 취향 하나가 바뀌었어요', 3200); marks.clear(); }
  if (e.k === 'gift') { sfx.item(); const mine = e.who === me || e.two; if (mine && s.item[me]) { const i = S.ITEMS[s.item[me]]; toast(`${i.name}! ${i.tip}`, 3200); Snd.buzz(30); } }
  if (e.k === 'use') (e.i === 'shut' ? sfx.bonk : e.i === 'candy' ? sfx.grow : sfx.dress)();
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
  $('#res-title').textContent = s.how === 'hit' ? (girl ? '진짜 메뉴 찾기 성공!' : '들켰다! 여친의 승리') : s.how === 'hearts' ? '변덕쟁이의 승리!' : '점심시간 끝! 삼각김밥 당첨';
  $('#res-sub').textContent = s.how === 'hit'
    ? (girl ? `${n}번째 골목에서 ${truth}! 남친 마음을 다 알아요.` : `${n}번째 골목에서 ${truth}! 그래도 맛있으니까 좋아요.`)
    : `진짜는 ${truth}였어요. ${won ? '끝까지 안 들켰어요!' : s.how === 'hearts' ? '배만 부르고 못 찾았어요.' : '다음엔 꼭 찾아요!'}`.replace('면였', '면이었').replace(/([가-힣])였어요/, (_, c) => c + ((c.charCodeAt(0) - 44032) % 28 ? '이었어요' : '였어요'));
  const L = $('#res-list'); L.replaceChildren();
  for (const l of s.log) { const li = el('li', l.lie ? 'lie' : ''); li.append(`${S.TASTE[l.q].yes}? ${l.yes ? '응' : '아니'}`, el('b', '', l.lie ? '거짓말' : '참말')); L.append(li); }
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
let ui = { key: '', phase: '' }, marks = new Set();
const bit = (q, y) => TCOL[q][y];
for (const [q, T] of S.TASTE.entries()) {
  const d = el('div', 'taste');
  for (const y of [0, 1]) { const sp = el('span', '', y ? T.yes : T.no); sp.style.background = bit(q, y); sp.append(el('div', 'dots')); d.append(sp); }
  $('#tastes').append(d);
  const b = el('button', 'btn'); b.append(['매콤한 거?', '국물 있는 거?', '면 먹을까?'][q]); b.style.background = bit(q, 1); b.onclick = () => { if (!ui.sent) { ui.sent = 1; act('ask', q); } }; $('[data-act=ask]').append(b);
}
function buildPanel() { // 판마다 달라지는 그림
  const { s, me } = game, box = $('#cands'); box.replaceChildren();
  $('#panel').hidden = false;
  s.menus.forEach((id, c) => {
    const b = el('button'), cv = el('canvas'); b.append(cv, el('span', '', S.MENU_NAME[id])); b.setAttribute('aria-label', S.MENU_NAME[id]);
    b.onclick = () => { if (me !== 'crew') return; marks.has(c) ? marks.delete(c) : marks.add(c); ui.key = ''; };
    box.append(b); still(cv, (g) => drawFood(g, id, 23, { t: 0.3 }));
  });
  $('#mine').hidden = me !== 'man'; $('#pass').hidden = me !== 'crew';
}
const GUIDE = {
  crew: { intro: '남친이 진짜 먹고 싶은 메뉴를 맞혀요', walk: '이번 골목에는 뭐가 있을까요?', ask: '남친에게 뭘 물어볼까요?', ans: '대답을 기다려요. 표정을 잘 봐요!', shop: '진짜 같은 가게 쪽을 꾹 눌러 끌고 가요', enter: '두근두근, 이 메뉴가 맞을까요?', over: '' },
  man: { intro: '진짜 메뉴를 들키지 마세요', walk: '다음 골목으로 가는 중이에요', ask: '여친이 물어볼 말을 고르고 있어요', ans: '참말로 할까요, 거짓말로 할까요?', shop: '엉뚱한 가게로 끌거나, 진짜 가게를 모른 척해요', enter: '과연 진짜 메뉴였을까요?', over: '' },
};
function panel() {
  const { s, me } = game, man = me === 'man', ph = s.phase;
  const pk = ph + s.blk; if (pk !== ui.phase) ui = { key: '', phase: pk, open: ph === 'ask' && ui.open }; // 단계가 바뀌면 고르던 것을 비워요
  const mid = ph === 'shop' && S.canPass(s), near = ph === 'shop' && s.shut, sec = view.secret(s); // sec: 아직 정답을 보여 주기 전
  const key = [pk, s.rev, ui.sent, ui.yes, ui.open, mid, near, marks.size, [...marks].join(), S.canUse(s, me), !sec, screen].join('|');
  if (key === ui.key) return; ui.key = key;
  const last = s.log[s.log.length - 1];
  // 들은 말 모음
  $$('#tastes .taste').forEach((d, q) => d.querySelectorAll('.dots').forEach((box, y) => {
    box.replaceChildren(...s.log.filter((l) => l.q === q && (l.proof && l.lie ? 1 - l.yes : l.yes) === y).slice(-5).map((l) => el('i', [l.sweat && !l.proof && 'sweat', l.proof && 'proof', l.old && 'old', man && l.lie && 'fib'].filter(Boolean).join(' '))));
  }));
  const tl = S.tally(s), known = tl.some(([a, b]) => a !== b);
  [...$('#cands').children].forEach((b, c) => {
    const fit = known && tl.every(([n, y], q) => n === y || (y > n) === S.isYes(c, q)), out = marks.has(c) || (s.tried[c] >= 0 && s.tried[c] < 9 && sec?.c !== c);
    b.className = [fit && !out && 'fit', s.pair.includes(c) && !['walk', 'over'].includes(ph) && 'here', out && 'x', man && c === s.truth && 'real'].filter(Boolean).join(' ');
  });
  let g = GUIDE[me][ph] ?? '', a = 'wait';
  if (ph === 'ask' && !man) a = ui.sent ? 'wait' : 'ask';
  if (man && ui.open && S.canWhim(s)) a = 'whim';
  if (ph === 'ans' && man) { a = ui.sent ? 'wait' : ui.yes == null ? 'ans' : 'poker'; if (a === 'poker') g = '하트 칸에서 톡! 놓치면 식은땀이 나요'; if (a === 'wait') g = ''; }
  if (ph === 'show' && last) g = man ? (last.sweat ? '앗, 식은땀을 들켰어요!' : last.proof ? '돋보기에 다 보였어요!' : '표정 관리 성공!') : last.proof ? (last.lie ? '돋보기로 보니 거짓말이에요!' : '돋보기로 보니 진심이에요!') : last.sweat ? '식은땀이 났어요. 거짓말일지도 몰라요!' : '진심일까요, 시치미일까요?';
  if (ph === 'shop') a = 'tug';
  if (a === 'whim') g = '뭐가 갑자기 먹고 싶어졌어요?';
  if (ph === 'enter' && !sec && view.scene) { const { hit, m, free } = view.scene; g = hit ? (man ? '들켰다! 그래도 너무 맛있어요' : '정답! 남친 마음을 읽었어요') : man ? (free ? '하트가 안 줄었어요. 조심해요!' : '좋아요, 아직 안 들켰어요!') : `이 가게와 진짜 메뉴는 ${m ? `맛이 ${m}가지 같아요` : '맛이 모두 반대예요'}`; }
  if (s.pass) g = man ? '그냥 지나가요. 지금이라도 끌어 볼까요?' : '지나가는 중이에요. 끌려가지 마세요!';
  $('#guide').textContent = g; $('#panel').classList.toggle('idle', a === 'wait' && !(man && S.canWhim(s)));
  for (const d of $$('#acts > div')) d.hidden = d.dataset.act !== a;
  // 변덕
  const wb = $('#whim'), can = man && S.canWhim(s); wb.hidden = !can || a !== 'wait'; if (can) wb.lastChild.textContent = `진짜 메뉴 바꾸기, ${s.whim}번 남음`;
  if (a === 'whim' && ui.drawn !== s.truth) {
    ui.drawn = s.truth; const box = $('[data-act=whim]'); box.replaceChildren();
    for (const T of S.TASTE) { const c = s.truth ^ T.bit, b = el('button', 'btn'), cv = el('canvas'); b.append(cv, S.MENU_NAME[s.menus[c]]); b.onclick = () => { ui.open = 0; act('whim', c); ui.key = ''; }; box.append(b); requestAnimationFrame(() => still(cv, (x) => drawFood(x, s.menus[c], 23, { t: 0.3 }))); }
    const x = el('button', 'btn mini', '취소'); x.style.fontSize = '14px'; x.onclick = () => { ui.open = 0; ui.key = ''; }; box.append(x);
  }
  if (a === 'ans') for (const b of $$('[data-act=ans] button')) { const lie = !!+b.dataset.yes !== S.isYes(s.truth, s.q); b.lastChild.textContent = lie ? (s.streak ? `거짓말 (연속 ${s.streak + 1}번째)` : '거짓말') : '참말'; }
  if (a === 'tug') {
    $$('.pull').forEach((b, i) => { b.lastChild.textContent = S.MENU_NAME[s.menus[s.pair[i]]]; b.classList.toggle('shut', s.shut === (i ? 1 : -1)); });
    $('#pass').disabled = !mid;
    if (man && ui.mine !== s.truth) { ui.mine = s.truth; still($('#mine canvas'), (x) => drawFood(x, s.menus[s.truth], 24, { t: 0.3, mood: 'happy' })); }
  }
  // 아이템
  const it = s.item[me], ib = $('#item'); ib.hidden = !it || screen === 'result';
  if (it) { const use = S.canUse(s, me); ib.disabled = !use; ib.classList.toggle('ready', use); ib.lastChild.textContent = { shut: '팻말', snack: '꼬치', candy: '사탕' }[it] || S.ITEMS[it].name; if (ib.dataset.k !== it) { ib.dataset.k = it; still(ib.firstChild, (x) => drawItem(x, it, 18.5, 0.5)); } ib.setAttribute('aria-label', `${S.ITEMS[it].name} 쓰기: ${S.ITEMS[it].tip}`); }
  else ib.dataset.k = '';
}
$('#whim').onclick = () => { ui.open = 1; ui.key = ''; };
$('#item').onclick = () => act('item');
$('#pass').onclick = () => act('pass');
for (const b of $$('[data-act=ans] button')) b.onclick = () => {
  if (ui.yes != null || !game) return;
  const yes = !!+b.dataset.yes, z = S.poker(game.s, yes !== S.isYes(game.s.truth, game.s.q));
  Object.assign(ui, { yes, w: z.w, v: z.v, c: z.w / 2 + 0.06 + Math.random() * (0.88 - z.w), t0: performance.now() + 250, key: '' });
  const n = $('#needle b'); n.style.left = (ui.c - z.w / 2) * 100 + '%'; n.style.width = z.w * 100 + '%';
};
const needle = () => { const q = Math.max(0, performance.now() - ui.t0) / 1000 * ui.v; return 1 - Math.abs((q % 2) - 1); };
function hitPoker(e) {
  e?.preventDefault(); if (ui.yes == null || ui.sent || !game) return;
  const cool = Math.abs(needle() - ui.c) <= ui.w / 2 + 0.012 && performance.now() > ui.t0;
  ui.sent = 1; (cool ? sfx.pop : sfx.bonk)(); act('ans', { yes: ui.yes, cool });
}
$('#tap').addEventListener('pointerdown', hitPoker); $('#needle').addEventListener('pointerdown', hitPoker);

// 끌기: 버튼이나 화면 양쪽을 누르고 있는 동안
const pulls = new Map();
const grip = (n, e) => { try { n.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } };
const pullDir = () => { let d = 0; for (const v of pulls.values()) d = v; return d; };
function stopPull() { pulls.clear(); for (const b of $$('.pull')) b.classList.remove('on'); }
function setPull(id, d) { d ? pulls.set(id, d) : pulls.delete(id); const n = pullDir(); for (const b of $$('.pull')) b.classList.toggle('on', +b.dataset.dir === n); }
for (const b of $$('.pull')) { b.addEventListener('pointerdown', (e) => { e.preventDefault(); setPull(e.pointerId, +b.dataset.dir); grip(b, e); }); }
const cv = $('#stage');
cv.addEventListener('pointerdown', (e) => {
  if (screen !== 'play' || !game) return; e.preventDefault();
  if (view.hitGift(game.s, e.clientX, e.clientY)) return act('grab');
  if (game.s.phase === 'shop') { setPull(e.pointerId, e.clientX < view.sw / 2 ? -1 : 1); grip(cv, e); }
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) addEventListener(ev, (e) => setPull(e.pointerId, 0));
addEventListener('contextmenu', (e) => { if (e.target.id !== 'code') e.preventDefault(); });
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', (e) => { if (screen === 'play') e.preventDefault(); }, { passive: false });
const KEY = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1 };
addEventListener('keydown', (e) => {
  if (screen !== 'play' || !game) return;
  if (KEY[e.code]) { setPull(e.code, KEY[e.code]); e.preventDefault(); }
  if (e.code === 'Space' && !e.repeat) { e.preventDefault(); game.s.phase === 'shop' ? act('pass') : hitPoker(); }
  if (/^Digit[1-3]$/.test(e.code)) $$('#acts > div:not([hidden]) button:not([hidden])')[+e.code[5] - 1]?.click();
  if (e.code === 'KeyG') act('grab');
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
  const d = duo; duo = null; d?.room.close(); syncGear();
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
const okState = (d) => d && Array.isArray(d.menus) && d.menus.length === 8 && Array.isArray(d.pair) && Array.isArray(d.log) && Array.isArray(d.ev) && d.pull && d.st && d.item && d.on && d.wear && Number.isFinite(d.x + d.pt + d.blk + d.truth + d.rev);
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
  if (!duo) return; syncGear();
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
  if (ui.yes != null && !ui.sent) { $('#needle i').style.left = needle() * 100 + '%'; if (performance.now() - ui.t0 > 3600) hitPoker(); }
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
    const w = gear(); view.title(screen === 'title', w);
    if (screen === 'solo') for (const b of $$('#solo [data-role]')) { const on = b.dataset.role === solo.role; portrait(b.firstElementChild, b.dataset.role, on ? t : t * 0.5, { on, wear: myGear[b.dataset.role].wear }); }
    if (screen === 'lobby') for (const r of ['man', 'crew']) portrait($(`#seat-${r} canvas`), r, t, { on: !!duo?.peer, wear: (r === duo?.role || duo?.peer) ? w[r].wear : '' });
  }
}
document.fonts?.load('20px Jua', '점심').catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
show('title');
fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get game() { return game; }, get duo() { return duo; }, get ui() { return ui; }, view, S }; // 개발용
