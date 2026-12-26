import * as S from './sim.js';
import { Brains, TONES, decide } from './ai.js';
import { View, portrait, headshot, ending, person, poof, die, outlined, drawCoin } from './view.js';
import { paintCard, drawCard } from './cards.js';
import { Party } from './net.js';
import { how, finger, bubble, word } from '../../js/how.js';
import { newCode } from '../../js/net.js';
import * as Snd from '../../js/audio.js';
import * as Account from '../../js/account.js';
import * as Shop from '../../js/shop.js';
import { watchUpdates, refresh } from '../../js/update.js';

const GAME = 'hit', TITLE = '변덕쟁이 남자친구는 몇 번 옷을 갈아입을까?';
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const { sfx } = Snd;
const LV = { easy: '순한맛', normal: '보통맛', hard: '매운맛' }, LVS = Object.keys(LV), isLv = (l) => (LVS.includes(l) ? l : 'normal'), NUM = ['', '', '두', '세', '네', '다섯'];
const store = {
  get(k, d) { try { return localStorage.getItem('cheekbite:hit:' + k) || d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('cheekbite:hit:' + k, v); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
// 이름은 계정의 닉네임이고, 길면 앞 네 글자만 보여요 (사용자 요청). 캐릭터는 생김새만 정해요. 남이 지은 글자라 글자와 숫자만 남겨요
const text = (v, n) => [...String(v ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').trim()].slice(0, n).join(''), short = (v) => text(v, 4), myNick = () => short(Account.nick()), myName = () => myNick() || '나';
const clampN = (n) => Math.max(S.MIN, Math.min(S.MAX, n | 0)), cleanLv = (a) => Array.from({ length: S.MAX - 1 }, (_, i) => isLv(a?.[i]));

const view = new View($('#stage'), $('#fx'));
let screen = 'title', G = null, R = null; // G: 지금 판, R: 같이 하는 방
const me = { who: store.get('who', 'man') === 'crew' ? 'crew' : 'man' };
const solo = { n: clampN(+store.get('n', '3')), lv: cleanLv(store.get('lv', '').split(',')) };

// 컴퓨터들의 이름과 차림. 방 번호로 정해서 모두에게 같은 얼굴로 보여요
const mul = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function looks(seed) {
  const rand = mul(seed), tone = TONES.map((_, i) => [rand(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), first = rand() < 0.5, used = new Set();
  return Array.from({ length: S.MAX - 1 }, (_, i) => { const who = (i % 2 === 0) === first ? 'man' : 'crew'; let k; for (let j = 0; j < 12; j++) { k = Shop.randomKit(who, rand); if (!used.has(who + k.wear)) break; } used.add(who + k.wear); return { name: TONES[tone[i]].name, tone: tone[i], who, ...k }; });
}
let cast = looks((Math.random() * 1e9) | 0);

// ───────────── 화면 전환 ─────────────
function show(id) {
  screen = id; document.body.dataset.screen = id; for (const s of $$('.screen')) s.hidden = s.id !== id;
  $('#table').hidden = !(G && !G.cut && (id === 'play' || id === 'menu')); $('#skip').hidden = !(G?.cut && id === 'play'); view.resize(); ui.key = '';
}
let toastT = 0;
function toast(msg, ms = 2600) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); }
function syncMute() { for (const b of $$('.mute')) { b.textContent = Snd.isMuted() ? '소리 꺼짐' : '소리 켜짐'; b.setAttribute('aria-pressed', Snd.isMuted()); } }
for (const b of $$('.mute')) b.onclick = () => { Snd.setMuted(!Snd.isMuted()); syncMute(); };
syncMute();
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown']) addEventListener(ev, Snd.unlock, { passive: true });
document.addEventListener('click', (e) => { if (e.target.closest('button')) sfx.tap(); });
for (const b of $$('[data-go]')) b.onclick = () => { if (b.dataset.go === 'solo') cast = looks((Math.random() * 1e9) | 0); show(b.dataset.go); if (screen === 'solo') syncSolo(); };

// ───────────── 고르기 ─────────────
const kit = () => Shop.kit(me.who), fits = $$('.fit').map((e) => Shop.mount(e, { game: GAME, who: () => me.who, effect: true })), syncFits = () => { for (const f of fits) f(); };
$('#res-fit').onclick = () => { unready(); Shop.open({ game: GAME, who: me.who }); };
Shop.watch(() => { if (R) { unready(); R.party.hello(); syncLobby(); } });
for (const b of $$('[data-who]')) b.onclick = () => { me.who = b.dataset.who; store.set('who', me.who); if (R) { unready(); R.party.hello(); syncLobby(); } else syncSolo(); };
function syncWho() { for (const b of $$('[data-who]')) b.setAttribute('aria-checked', b.dataset.who === me.who); syncFits(); }
function segNum(box, n, min, on) { // 2명~5명
  if (!box.children.length) for (let i = S.MIN; i <= S.MAX; i++) { const b = el('button', '', `${i}명`); b.setAttribute('role', 'radio'); b.type = 'button'; box.append(b); }
  [...box.children].forEach((b, i) => { const v = i + S.MIN; b.setAttribute('aria-checked', v === n); b.disabled = !on || v < min; b.onclick = () => on(v); });
}
function cpuRow(li, c, lv, on) { // 컴퓨터 한 줄: 이름과 세기 고르기
  const seg = el('div', 'seg'); seg.setAttribute('role', 'radiogroup'); seg.setAttribute('aria-label', `${c.name} 실력`);
  for (const l of LVS) { const b = el('button', '', LV[l]); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', l === lv); b.disabled = !on; b.onclick = () => on(l); seg.append(b); }
  const name = el('b', '', c.name); name.append(el('small', '', '컴퓨터')); li.append(el('canvas'), name, seg); li._face = c;
}
function syncSolo() {
  syncWho(); segNum($('#solo .num'), solo.n, S.MIN, (v) => { solo.n = v; store.set('n', v); syncSolo(); });
  $('#solo-seats').replaceChildren(...cast.slice(0, solo.n - 1).map((c, i) => { const li = el('li'); cpuRow(li, c, solo.lv[i], (l) => { solo.lv[i] = l; store.set('lv', solo.lv.join(',')); syncSolo(); }); return li; }));
}
$('#solo-start').onclick = () => startSolo();

// ───────────── 게임 방법 ─────────────
const card = (g, x, y, w, v, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); g.translate(-w / 2, -w * 0.7); drawCard(g, w, w * 1.4, v); g.restore(); };
const who = (g, w, x, y, z, p) => { g.save(); g.translate(x, y); g.scale(z, z); person(g, w, p); g.restore(); };
how($('#help .bd'), [
  ['여친이 몇 번까지\n참을지 정해져요', (g, t) => { const c = t % 3.2, roll = c < 1; who(g, 'crew', 52, 124, 1.15, { t, fx: 0.5, mo: roll ? 'o' : 'smile', up: roll, ra: roll ? -2.2 : -0.35, puff: 0.3 }); die(g, 138, 56, 30, roll ? 5 + ((t * 14) | 0) % 8 : 9, roll ? Math.sin(t * 18) * 0.5 : 0); if (!roll) word(g, '9번까지만!', 136, 108, 20, '#ffd84d'); }],
  ['한 벌 더? 그만?\n카드 합을 맞춰요', (g, t) => { const c = t % 4, on = c > 1.7; card(g, 44, 66, 46, 5, -0.05); card(g, 94, 66, 46, 3, 0.03); if (on) card(g, 144, 66 - Math.max(0, 1 - (c - 1.7) * 5) * 40, 46, 1, 0.06); word(g, on ? '9번 딱!' : '8번', 100, 116, 20, on ? '#59c3b5' : '#ffb347'); if (!on) finger(g, 160, 84, 0.8, c > 1.2 ? 1 : 0); }],
  ['넘기지 않고 가장\n가까우면 이겨요', (g, t) => { const y = Math.abs(Math.sin(t * 6)) * 5; who(g, 'man', 50, 122 - y, 1, { t, la: 2, ra: -2, up: true, eye: 'happy', mo: 'open' }); word(g, '9번!', 50, 22, 22, '#59c3b5'); who(g, 'man', 146, 122, 1, { t, wear: 'bear', eye: 'cry', mo: 'sad' }); word(g, '11번…', 146, 22, 20, '#ff5f74'); }],
  ['끝까지 코인이\n남으면 승리!', (g, t) => { for (let i = 0; i < 4; i++) { const q = Math.max(0, Math.min(1, ((t * 0.7) % 1.6) * 1.6 - i * 0.18)), e = q * q * (3 - 2 * q); drawCoin(g, 36 + (i % 2) * 20 + (110 - (i % 2) * 20 + i * 5) * e, 96 - i * 9 + (4) * e - Math.sin(q * Math.PI) * 34, 12); } bubble(g, '3개 걸게!', 62, 24, 17); who(g, 'crew', 152, 128, 0.86, { t, wear: 'navy', eye: 'happy', fx: -0.5 }); }],
]);

// ───────────── 판 시작 ─────────────
const seatOf = (x) => ({ who: x.who, wear: x.wear, props: x.props });
function begin(s, o) { // o: { mode: 'solo' | 'room', host, me, e, hostId }
  G = { s, lastEv: 0, tags: {}, paused: false, done: 0, cut: null, sentRev: -1, handRound: 0, hand: null, pend: null, lost: 0, say: '', al: false, e: 1, at: performance.now(), ...o, brains: o.host ? new Brains() : null };
  if (R) R.rd = ''; Shop.shut(); Snd.music(true, false, 'campus'); keepAwake(); build(); show('play'); if (R) R.party.hello();
}
function startSolo() {
  const s = S.newGame((Math.random() * 2 ** 31) | 0, [{ id: 'me', name: myName(), who: me.who, ...kit() }, ...cast.slice(0, solo.n - 1).map((c, i) => ({ ...c, cpu: solo.lv[i] }))], 1);
  s.hold = true; begin(s, { mode: 'solo', host: true, me: 0 });
}
let lock = null;
async function keepAwake() { try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; } }

// 지금 화면에 보일 상태: 내 카드는 보이고 남의 숨긴 카드는 가려져요
function shown() {
  if (G.host) { if (G.vr !== G.s.rev || G.vs !== G.s) { G.v = S.view(G.s, G.me); G.vr = G.s.rev; G.vs = G.s; } G.v.el = G.s.el; return G.v; }
  const x = G.s.seats[G.me]; if (G.hand?.k === G.s.round && x.cards.length) for (let j = 0; j < 3; j++) x.cards[j] = G.hand.c[j]; return G.s;
}
// 내가 한 일. 규칙을 맡은 휴대폰이면 바로, 아니면 보내고 받아들여질 때까지 다시 보내요
function act(k, v) {
  if (!G || G.paused || G.cut) return; G.up = null;
  if (G.host) S.act(G.s, G.me, k, v); else { G.pend = { k: G.s.k, r: G.s.round, a: k, v, t: 0 }; }
  ui.key = '';
}

// ───────────── 흐름 ─────────────
const present = (i) => { const x = G.s.seats[i]; return !x.cpu && (G.mode === 'solo' ? i === G.me : R.party.has(x.id)); };
const humans = () => G.s.seats.flatMap((x, i) => (present(i) ? [i] : []));
function rush() { // 사람이 모두 탈락하면 남은 컴퓨터끼리 바로 끝내요
  const s = G.s; s.hold = false; for (let n = 0; s.phase !== 'over' && n < 6000; n++) { if (s.phase === 'open') s.seats.forEach((x, i) => { if (S.live(x) && x.op < 0) S.act(s, i, ...decide(s, i, 'easy')); }); else if (s.phase === 'bet' || s.phase === 'hit') S.act(s, s.turn, ...decide(s, s.turn, s.seats[s.turn].cpu === 'hard' ? 'normal' : 'easy')); S.step(s, 10); }
}
function tick(dt) {
  if (!G || G.paused) return;
  const s = G.s; if (G.host) {
    const hs = humans().filter((i) => S.live(s.seats[i])), busy = hs.some((i) => S.inPlay(s.seats[i])), quick = !busy && (s.phase === 'bet' || s.phase === 'hit') ? 2.2 : 1; // 내가 쉬는 라운드는 빨리 넘어가요
    S.step(s, dt * quick, hs);
    G.brains.step(s, (i, k, v) => S.act(s, i, k, v), (i) => s.seats[i].cpu || (present(i) ? null : ''));
    for (const i of S.late(s, G.mode === 'room' && s.turn !== G.me ? 0.8 : 0)) { S.act(s, i, ...decide(s, i, null)); if (i === G.me) toast('시간이 지나서 컴퓨터가 대신 골랐어요'); }
    if (!hs.length && s.phase !== 'over' && G.mode === 'room' && s.phase !== 'show') rush();
  } else s.el += dt;
  if (R && G.mode === 'room') net(dt);
  if (!G) return; const v = shown(); for (const e of v.ev) if (e.n > G.lastEv) { G.lastEv = e.n; onEvent(e, v); }
  const x = v.seats[G.me], mine = (v.phase === 'open' && x.op < 0 && S.live(x)) || ((v.phase === 'bet' || v.phase === 'hit') && v.turn === G.me), left = Math.ceil((v.phase === 'open' ? x.pk : x.tm) - v.el);
  if (mine && left !== G.sec && left <= 5 && left > 0) sfx.tick(); G.sec = left;
  if (v.phase !== 'open' && mine && G.turnK !== v.k) { G.turnK = v.k; sfx.count(); Snd.buzz(25); }
  if (v.phase === 'over') { if (!G.cut) finish(v); G.cut.t += dt; const c = G.cut; if (c.k === 'angry' && c.t > 2.9) { G.cut = { ...c, k: 'dress', t: 0 }; sfx.dress(); } else if (c.k === 'dress') { const n = Math.floor(c.t / 0.95); if (n !== c.n) { c.n = n; if (n) sfx.dashC(); } if (c.t > 4.6 && screen === 'play') result(); } }
}
function finish(v) { // 마지막에 한 번만: 여자친구 폭발, 그다음 이긴 사람 마음대로 갈아입기
  const losers = v.seats.filter((x) => x.out === 2), over = losers.some((x) => v.open && !x.fold && S.sum(x.cards) > v.limit);
  G.cut = { k: 'angry', t: 0, losers, text: over ? `${v.limit}번 넘게 갈아입어서 화났어요!` : `${losers.map((x) => nameOf(x)).join(', ')}, 이제 옷 그만!` }; G.done = 1; Snd.music(false); sfx.rumble(); sfx.bonk(); Snd.buzz([70, 50, 160]); if (screen === 'menu' || screen === 'play') show('play');
}
$('#skip').onclick = () => { if (!G?.cut) return; if (G.cut.k === 'angry') G.cut.t = Math.max(G.cut.t, 2.9); else result(); };
const nameOf = (x) => (x === G.s.seats[G.me] || (G.host && x === G.v?.seats[G.me]) || x.id && x.id === G.s.seats[G.me].id ? myName() : x.name);

const mid = (e) => { const r = e?.getBoundingClientRect(); return r?.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null; };
const spotOf = (i) => mid(i === G.me ? $('#me .coin') : $(`.foe[data-i="${i}"] .coin`)), potAt = () => mid($('#pot .coin')), hopPot = () => { const p = $('#pot'); p.classList.remove('hop'); void p.offsetWidth; p.classList.add('hop'); };
function onEvent(e, v) {
  const { k, i } = e, on = screen === 'play', tag = (t, c = k) => { G.tags[i] = { t, c, n: e.n }; };
  if (k === 'deal') { G.tags = {}; G.up = null; if (on) { v.seats.forEach((x, j) => { if (S.live(x)) view.coins(spotOf(j), potAt(), 1, j * 0.05); }); [0, 0.13, 0.26, 0.39].forEach((_, j) => setTimeout(() => sfx.tap(), j * 130)); setTimeout(() => { if (G?.s.round === v.round) sfx.item(); }, 1300); } }
  if (k === 'open') { if (on) sfx.pop(); }
  if (k === 'bet' || k === 'hits') { for (const j in G.tags) if (!['fold', 'stay'].includes(G.tags[j].c) || (k === 'bet' && G.tags[j].c === 'stay')) delete G.tags[j]; G.say = k === 'hits' ? '더 갈아입을까, 그만할까?' : e.v === 1 ? '코인을 걸어요' : '마지막으로 한 번 더 걸어요'; }
  if (k === 'check') { tag('체크'); sfx.tap(); } if (k === 'fold') { tag('포기'); sfx.shrink(); } if (k === 'stay') { tag('그만!'); sfx.squeak(); }
  if (k === 'call') { tag(`콜 +${e.v}`); sfx.count(); view.coins(spotOf(i), potAt(), e.v); hopPot(); } if (k === 'raise') { tag(`${e.v}개로 올려요!`); sfx.dashM(); view.coins(spotOf(i), potAt(), 5); hopPot(); }
  if (k === 'hit') { tag('한 벌 더!'); sfx.dress(); }
  if (k === 'show') { G.tags = {}; if (on) { v.win.forEach((w) => view.coins(potAt(), spotOf(w), 7, 0.5)); setTimeout(() => (v.win.includes(G?.me) ? sfx.win : sfx.ding)(), 250); } }
  if (k === 'out' && G.mode === 'room' && i !== G.me) toast(`${v.seats[i].name}, 코인을 다 썼어요!`);
}

// ───────────── 게임 화면 ─────────────
const ui = { key: '', cards: {} };
function build() { // 판마다 자리를 새로 깔아요. 내 다음 사람부터 차례대로
  const v = shown(), n = v.seats.length, box = $('#foes'); box.dataset.n = n - 1; ui.key = ''; ui.cards = {};
  box.replaceChildren(...Array.from({ length: n - 1 }, (_, j) => (G.me + 1 + j) % n).map((i) => {
    const x = v.seats[i], f = el('div', 'foe'), nm = el('div', 'nm'), co = el('span', 'co'), tm = el('div', 'tm'), cs = el('div', 'cs'); f.dataset.i = i; co.append(el('i', 'coin'), el('b', '', x.coins)); nm.append(el('b', '', x.name), co); tm.append(el('i')); f.append(el('canvas'), nm, cs, el('em', 'tag'), tm); return f;
  }));
  $('#me-name').textContent = myName(); $('#cards').replaceChildren();
}
function setCards(box, id, cards, make) { // 바뀐 카드만 새로 그려요
  const old = (ui.cards[id] ||= []); while (box.children.length > cards.length) box.lastChild.remove(); old.length = Math.min(old.length, cards.length);
  cards.forEach((c, j) => {
    let e = box.children[j]; if (!e) { e = make(j); box.append(e); } const cv = e.matches('canvas') ? e : e.firstChild, key = `${c}|${cv.clientWidth}|${G.s.round}`;
    if (old[j] === key) return; const turned = old[j]?.split('|')[0] !== String(c) || !old[j]?.endsWith('|' + G.s.round); if (!paintCard(cv, c)) return; old[j] = key; if (turned) { cv.classList.remove('flip'); void cv.offsetWidth; cv.classList.add('flip'); }
  });
  const w = box.firstChild?.offsetWidth || 0, room = box.clientWidth - 2, gap = cards.length > 1 ? Math.min(w > 40 ? 6 : 3, (room - w) / (cards.length - 1) - w) : 0; for (const e of box.children) e.style.marginRight = e === box.lastChild ? 0 : gap + 'px';
}
function setTag(e, t) { const text = t?.t || '', c = 'tag ' + (t?.c || ''); if (e.textContent !== text || !e.className.startsWith(c)) { e.textContent = text; e.className = c; void e.offsetWidth; if (text) e.classList.add('new'); } }
const sumTag = (v, x) => { const n = S.sum(x.cards), won = v.win.includes(v.seats.indexOf(x)); return { t: v.open && !x.fold ? `${n}번${n > v.limit ? ' 넘음' : ''}` : won ? '승리' : '', c: `sum${won ? ' won' : v.open && n > v.limit ? ' over' : ''}` }; };
function btn(text, small, cls, fn) { const b = el('button', 'btn ' + cls, text); if (small) b.append(el('small', '', small)); b.onclick = fn; return b; }

function paint() {
  const v = shown(), x = v.seats[G.me], p = G.pend, wait = !!p && p.k === v.k && !(p.a === 'open' && x.op >= 0) && !(p.a === 'next' && x.nx), my = !wait && !x.out;
  const key = [v.rev, wait, G.up, G.lastEv, screen, innerWidth, innerHeight, G.mode === 'room' && G.lost > 1, x.cards.some((c) => c == null)].join('|'); if (key === ui.key) return; ui.key = key;
  $('#rd').textContent = `${v.round}라운드`; $('#ante').textContent = `기본 코인 ${v.ante}개`; $('#pot b').textContent = v.phase === 'show' ? 0 : v.pot;
  for (const f of $('#foes').children) {
    const i = +f.dataset.i, o = v.seats[i], show = v.phase === 'show'; f.className = ['foe', v.turn === i && 'turn', o.fold && 'fold', o.out && !(show && o.cards.length) && 'out', show && v.win.includes(i) && 'won'].filter(Boolean).join(' ');
    f.querySelector('.co b').textContent = o.coins; setCards(f.querySelector('.cs'), i, o.cards, () => el('canvas')); setTag(f.querySelector('.tag'), o.out && !(show && o.cards.length) ? { t: `${o.out}등`, c: 'fold' } : show ? sumTag(v, o) : G.tags[i] || (v.phase === 'open' && o.op >= 0 ? { t: '골랐어요', c: 'check' } : null));
  }
  // 나
  const open = v.phase === 'open' && x.op < 0 && my, turn = (v.phase === 'bet' || v.phase === 'hit') && v.turn === G.me && my, total = S.sum(x.cards), room = v.limit - total, showing = v.phase === 'show', known = x.cards.length && x.cards.every((c) => c != null);
  $('#mine').className = [(open || turn) && 'turn', showing && v.win.includes(G.me) && 'won'].filter(Boolean).join(' '); $('#me-co').textContent = x.coins; $('#me-bet').textContent = x.bet && !x.out && !showing ? `${x.bet}개 걸었어요` : ''; setTag($('#me-tag'), x.out && !(showing && x.cards.length) ? { t: `${x.out}등`, c: 'fold' } : showing ? sumTag(v, x) : G.tags[G.me]);
  $('#hand').className = open ? 'choose' : ''; $('#hand').style.opacity = x.fold || x.out ? 0.45 : '';
  setCards($('#cards'), 'me', x.cards, (j) => { const b = el('button', 'k'); b.append(el('canvas')); b.onclick = () => { if (shown().phase === 'open') act('open', j); }; return b; });
  [...$('#cards').children].forEach((b, j) => { const pub = j === x.op || j > 2; b.classList.toggle('pub', pub); if (v.phase === 'deal' || (v.phase === 'open' && x.op < 0) || showing) delete b.dataset.t; else if (pub && x.cards.length > 5) delete b.dataset.t; else b.dataset.t = pub ? '공개' : '비밀'; b.setAttribute('aria-label', `카드 ${x.cards[j]}${pub ? ', 공개' : ''}`); b.disabled = !open; });
  const roll = v.phase === 'deal'; $('#sum').className = !known || roll ? '' : room < 0 ? 'over' : room <= 1 ? 'good' : ''; $('#sum b').textContent = known ? total : '-'; $('#sum span').textContent = !known || roll ? '' : room < 0 ? `${-room}번 넘음` : room === 0 ? '딱 맞아요!' : `${room}번 남음`;
  $('#guide').textContent = guide(v, x, { open, turn, wait });
  buttons(v, x, { open, turn, wait });
}
function guide(v, x, { open, turn, wait }) {
  const who = v.turn >= 0 ? v.seats[v.turn].name : '';
  if (G.mode === 'room' && !G.host && G.lost > 1) return '방장을 다시 기다리고 있어요…';
  if (v.phase === 'deal') return '오늘은 몇 번까지 참아 줄까?';
  if (v.phase === 'open') return x.out ? '구경하고 있어요' : open ? '모두에게 보여 줄 카드 한 장을 눌러요' : '다른 사람이 고르고 있어요';
  if (v.phase === 'show') { const w = v.win.map((i) => (i === G.me ? '내' : v.seats[i].name)), n = v.win.includes(G.me) && w.length === 1; return w.length > 1 ? `비겼어요! 코인 ${v.got}개를 나눠 가져요` : v.open ? `${n ? '내가' : who2(w[0])} 코인 ${v.got}개를 가져가요!` : `모두 포기해서 ${n ? '내가' : who2(w[0])} ${v.got}개를 가져가요`; }
  if (wait) return '보내는 중…'; if (!turn) return x.out ? `구경 중이에요. ${who} 차례` : x.fold ? `이번에는 쉬어요. ${who} 차례` : `${who2(who)} 고민하고 있어요`;
  return v.phase === 'hit' ? '내 차례! 한 벌 더 갈아입을까?' : v.level > x.bet ? `내 차례! 따라가려면 ${v.level - x.bet}개 더` : '내 차례! 코인을 더 걸까?';
}
const who2 = (n) => { const c = n.charCodeAt(n.length - 1), k = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : /[013678lmnr]$/i.test(n); return n + (k ? '이' : '가'); }; // 이/가
function buttons(v, x, { turn }) {
  const box = $('#acts'), need = v.level - x.bet, can = v.cap - v.level; $('#up').hidden = !(turn && v.phase === 'bet' && G.up != null); let L = [];
  if (v.phase === 'show') {
    const alone = G.mode === 'solo', end = v.seats.filter((o) => S.live(o)).length < 2;
    if (alone) L = [btn(x.out ? '누가 이길까?' : end ? '끝!' : '다음 라운드', x.out ? '코인을 다 써서 끝까지 빨리 볼게요' : '', x.out ? 'gold' : 'pink', () => { if (x.out) { rush(); ui.key = ''; } else act('next'); })];
    else if (x.nx || x.out) L = [el('p', '', x.out ? '여기까지! 남은 사람을 구경해요' : '다른 사람을 기다려요')]; else L = [btn(end ? '끝!' : '다음 라운드', '모두 누르면 바로 넘어가요', 'pink', () => act('next'))];
  } else if (turn && v.phase === 'hit') L = [btn('한 벌 더!', 'HIT 카드 받기', 'gold', () => act('hit')), btn('그만!', 'STAY 이대로 멈추기', 'mint', () => act('stay'))];
  else if (turn && v.phase === 'bet' && G.up != null) L = [btn('취소', '', 'white', () => { G.up = null; ui.key = ''; }), btn('걸기!', '', 'pink', () => act('raise', G.up))];
  else if (turn && v.phase === 'bet') { L = [btn('포기', '이번엔 쉬기', 'white', () => act('fold')), btn(need ? '콜' : '체크', need ? `${need}개 더 내기` : '그냥 넘기기', 'mint', () => act('call')), btn('올리기', can ? '더 걸기' : '더 못 올려요', 'pink', () => { G.up = Math.min(v.cap, v.level + Math.max(1, v.ante)); ui.key = ''; })]; L[0].disabled = !need; L[2].disabled = !can; }
  else L = [el('p', '', v.phase === 'deal' ? (v.ante >= v.cap ? '이번엔 걸지 않고 카드만 맞춰요' : `모두 기본 코인 ${v.ante}개를 냈어요`) : v.phase === 'open' ? '나머지 두 장은 나만 볼 수 있어요' : x.out || x.fold ? '' : G.say)];
  box.replaceChildren(...L); if (!$('#up').hidden) { const r = $('#up-r'); r.min = v.level + 1; r.max = v.cap; r.value = G.up; upText(v, x); }
}
function upText(v, x) { $('#up p b').textContent = `모두 ${G.up}개`; $('#up p span').textContent = G.up >= v.cap ? '최대로 걸어요!' : `지금보다 ${G.up - x.bet}개 더 내요`; }
$('#up-r').oninput = (e) => { G.up = +e.target.value; const v = shown(); upText(v, v.seats[G.me]); };
for (const b of $$('.st')) b.onclick = () => { const v = shown(); G.up = Math.max(v.level + 1, Math.min(v.cap, G.up + +b.dataset.d)); $('#up-r').value = G.up; upText(v, v.seats[G.me]); };
function bars(v) { // 남은 시간
  const q = (i) => { const x = v.seats[i], m = v.phase === 'open' ? x.pk : x.tm; return Math.max(0, 1 - v.el / m); }; const x = v.seats[G.me];
  if ($('#mine').classList.contains('turn')) $('#bar i').style.transform = `scaleX(${v.phase === 'open' ? (x.op < 0 ? q(G.me) : 0) : q(G.me)})`; const f = v.turn >= 0 && v.turn !== G.me && $(`.foe[data-i="${v.turn}"] .tm i`); if (f) f.style.transform = `scaleX(${q(v.turn)})`;
}

// ───────────── 결과 ─────────────
function result() {
  const v = shown(), x = v.seats[G.me], win = v.seats[v.winner], won = v.winner === G.me, real = G.mode === 'room', people = v.seats.filter((o) => !o.cpu).length; $('#res-title').textContent = won ? '내가 이겼어요!' : `${win.name} 승리!`;
  $('#res-sub').textContent = `${v.round}라운드 만에 코인을 다 모아서 ${won ? '내' : ''} 마음대로 갈아입는 중!`.replace('  ', ' ');
  const cpus = v.seats.filter((o) => o.cpu), lv = LVS[Math.round(cpus.reduce((n, o) => n + LVS.indexOf(o.cpu), 0) / Math.max(1, cpus.length))] || 'normal';
  $('#res-log').disabled = real; if (!G.noted) { G.noted = true; Account.note({ game: GAME, duo: real && people > 1, role: x.who, level: real && people > 1 ? null : lv, map: `p${v.seats.length}`, won, score: x.big, secs: Math.min(3600, v.time) }, $('#res-log')); }
  lock?.release?.().catch(() => {}); lock = null; show('result'); syncResult();
}
function syncResult() {
  if (!G || screen !== 'result') return; const v = shown(), rank = (o) => o.out || 1, order = v.seats.map((o, i) => [o, i]).sort((a, b) => rank(a[0]) - rank(b[0]));
  $('#res-list').replaceChildren(...order.map(([o, i]) => {
    const li = el('li', [rank(o) === 1 && 'first', i === G.me && 'mine'].filter(Boolean).join(' ')), b = el('b', '', i === G.me ? myName() : o.name); if (i === G.me && myNick()) b.append(el('small', '', '나')); li.append(el('i', '', rank(o)), el('canvas'), b); li._face = o; li._mood = rank(o) === 1 ? 'happy' : '';
    if (R && !o.cpu) { const here = R.party.has(o.id), ok = here && readyOf(o.id); li.classList.toggle('ok', ok); li.append(el('em', '', ok ? '준비 완료!' : here ? '결과 보는 중' : '나갔어요')); } else li.append(el('small', '', o.cpu ? `${LV[o.cpu]}` : '')); return li;
  }));
  readyButton($('#again')); if (!R) $('#again').textContent = '한 판 더!'; $('#res-set').textContent = R ? '대기실' : '사람 바꾸기';
}
$('#again').onclick = () => { if (!R) return startSolo(); if (R.party.alone) return openLobby(); toggle(); };
$('#res-set').onclick = () => { if (R) return openLobby(); G = null; show('solo'); syncSolo(); };
$('#res-home').onclick = goHome; $('#res-log').onclick = () => Account.open(GAME);
function goHome() { G = null; Snd.music(false); if (R) leave(); show('title'); }

$('#btn-menu').onclick = () => { if (screen !== 'play' || !G || G.cut) return; $('#menu-title').textContent = G.mode === 'solo' ? '잠깐 쉬어요' : '다른 사람은 계속해요!'; G.paused = G.mode === 'solo'; show('menu'); if (G.paused) Snd.music(false); };
$('#resume').onclick = () => { if (!G) return; G.paused = false; Snd.music(true, false, 'campus'); show('play'); };
$('#quit').onclick = goHome;
document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play' && G?.mode === 'solo' && !G.done) $('#btn-menu').onclick(); });

// ───────────── 같이 하기: 방 ─────────────
$('#duo-make').onclick = () => enter(newCode(), false);
$('#duo-join').onsubmit = (e) => { e.preventDefault(); const c = $('#code').value.replace(/\D/g, ''); if (c.length !== 5) return toast('방 번호 다섯 자리를 적어 주세요'); $('#code').blur(); enter(c, true); };
function info() { return { w: me.who, k: kit(), nm: myNick(), rd: R?.rd || '', c: R ? { n: R.n, lv: R.lv } : null, b: G?.mode === 'room' && !G.done ? 1 : 0, g: G?.mode === 'room' ? [G.s.g, G.e, G.host ? G.s.rev : G.got || 0, G.hand?.k || 0] : 0 }; }
function enter(code, guest) {
  if (R) leave(); const r = (R = { code, guest, rd: '', n: S.MIN, lv: [...solo.lv], cast: looks(+code), fix: {}, status: 'connecting', gid: 0 });
  r.party = new Party(code, { hi: info, change: (why, id, was) => { if (R === r) onChange(why, id, was); }, msg: (m, from) => { if (R === r) { try { onMsg(m, from); } catch (e) { console.warn(e); } } }, status: (st) => { if (R === r) { r.status = st; syncLobby(); } } }, GAME);
  try { history.replaceState(null, '', '#' + code); } catch { /* 무시 */ } openLobby();
}
function openLobby() { G = null; Snd.music(false); show('lobby'); R.party.hello(); syncLobby(); }
function leave() { const r = R; R = null; r?.party.close(); try { history.replaceState(null, '', location.pathname + location.search); } catch { /* 무시 */ } }
$('#lobby-leave').onclick = goHome;

const people = () => R.party.order().slice(0, S.MAX), count = () => Math.max(R.n, people().length, S.MIN);
const readyKey = () => { const p = people(), n = count(); return [p.join(','), n, R.lv.slice(0, n - p.length).join(',')].join('|'); }; // 사람이나 컴퓨터가 바뀌면 준비를 다시 해요
const readyOf = (id) => !!R.party.u(id)?.rd && R.party.u(id).rd === readyKey();
const nameIn = (id) => (id === R.party.me ? myName() : short(R.party.u(id)?.nm) || `친구 ${R.party.order().indexOf(id) + 1}`);
function unready() { if (R?.rd) { R.rd = ''; R.party.hello(); } }
function toggle() { if (!R || people().length < 2 || !people().includes(R.party.me)) return; R.rd = readyOf(R.party.me) ? '' : readyKey(); R.party.hello(); sync(); check(); }
function sync() { syncLobby(); syncResult(); }
const busy = () => !!G && G.mode === 'room' && !G.done;
function check() { if (R.party.lead && !busy() && people().length > 1 && people().every(readyOf)) deal(); }
function deal() { // 방장 휴대폰에서 시작해요
  const p = people(), n = count(), seats = p.map((id, i) => { const u = R.party.u(id), who = u.w === 'crew' ? 'crew' : 'man'; return { id, who, name: short(u.nm) || `친구 ${i + 1}`, ...Shop.check(who, u.k) }; });
  for (let i = 0; i < n - p.length; i++) seats.push({ ...R.cast[i], cpu: R.lv[i] });
  R.gid = Math.max(Date.now(), R.gid + 1); begin(S.newGame((Math.random() * 2 ** 31) | 0, seats, R.gid), { mode: 'room', host: true, me: p.indexOf(R.party.me), hostId: R.party.me });
}
function setRoom(n, lv) { if (!R.party.lead) return; R.n = clampN(n); R.lv = cleanLv(lv); R.party.hello(); sync(); }
function readyButton(b) {
  const on = R && people().length > 1, mine = on && readyOf(R.party.me), others = on && people().every((id) => id === R.party.me || readyOf(id));
  b.classList.toggle('wait', !!mine); b.classList.toggle('now', !!on && others && !mine); if (R) b.textContent = !on ? '방에서 기다리기' : mine ? '준비 취소' : '준비 완료';
}
function syncLobby() {
  if (!R || screen !== 'lobby') return; syncWho(); const p = R.party, all = p.order(), list = people(), n = count(), lead = p.lead, mine = list.includes(p.me), odd = p.alone && (R.status === 'older' || R.status === 'newer'), going = [...p.all.values()].some((o) => o.u.b);
  $('#room-code').textContent = R.code; segNum($('#lobby .num'), n, Math.max(S.MIN, list.length), lead ? (v) => setRoom(v, R.lv) : null);
  const rows = list.map((id, i) => { const u = p.u(id), li = el('li', [id === p.me && 'mine', readyOf(id) && 'ok'].filter(Boolean).join(' ')), b = el('b', '', nameIn(id)); const tag = [i === 0 && '방장', id === p.me && myNick() && '나'].filter(Boolean).join(', '); if (tag) b.append(el('small', '', tag)); li.append(el('canvas'), b, el('em', '', u.b ? '게임 중' : readyOf(id) ? '준비 완료!' : id === p.me ? '준비 전' : '들어왔어요')); li._face = { who: u.w === 'crew' ? 'crew' : 'man', wear: text(u.k?.wear, 12), props: Array.isArray(u.k?.props) ? u.k.props.filter((k) => typeof k === 'string') : [] }; return li; });
  for (let i = 0; i < n - list.length; i++) { const li = el('li'); cpuRow(li, R.cast[i], R.lv[i], lead ? (l) => { const lv = [...R.lv]; lv[i] = l; setRoom(R.n, lv); } : null); rows.push(li); }
  $('#lobby-seats').replaceChildren(...rows); $('#lobby-start').hidden = list.length < 2 || !mine || going; $('#invite').hidden = odd || all.length >= S.MAX; $('#lobby-refresh').hidden = !odd || R.status !== 'older'; readyButton($('#lobby-start'));
  const left = list.filter((id) => !readyOf(id));
  $('#lobby-msg').textContent = R.status === 'older' && odd ? '친구는 새 버전이에요. 새로고침하면 바로 만나요.' : odd ? '친구가 예전 버전이에요. 친구 화면에서 새로고침을 누르면 만나요.' : R.status !== 'online' && R.status !== 'older' && R.status !== 'newer' ? '연결하는 중이에요…' : !mine ? '다섯 명이 다 찬 방이에요.' : going ? '친구들이 하고 있어요. 이 판이 끝나면 같이 해요.'
    : list.length < 2 ? '링크를 받은 사람이 열면 바로 만나요. 빈자리는 컴퓨터가 해요.' : readyOf(p.me) ? `${left.map(nameIn).join(', ')} 준비를 기다려요…` : left.length === 1 ? '나만 누르면 시작해요!' : `${NUM[list.length]} 명이 모두 준비 완료를 누르면 시작해요`;
}
$('#lobby-start').onclick = toggle; $('#lobby-refresh').onclick = refresh;
$('#invite').onclick = async () => {
  const url = `${location.origin}${location.pathname}#${R.code}`, data = { title: TITLE, text: '한 벌 더? 그만? 옷 갈아입기 한 판 하자!', url };
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share(data); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast('링크를 복사했어요. 붙여넣어서 보내 주세요!'); } catch { prompt('이 링크를 보내 주세요', url); }
};

// 사람이 들어오고 나가고 소식이 바뀔 때
function onChange(why, id, was) {
  const p = R.party; if (why === 'come') { sfx.item(); if (R.n < people().length) R.n = people().length; }
  if (!p.lead) { const c = p.u(p.leadId)?.c; if (c && typeof c === 'object') { R.n = clampN(c.n); R.lv = cleanLv(c.lv); } }
  if (busy()) {
    const x = G.s.seats.find((o) => o.id && o.id === id); if (x && (why === 'gone' || why === 'bye')) toast(`${x.name} 자리는 컴퓨터가 대신 해요`, 3000); if (x && why === 'come' && performance.now() - G.at > 4000) toast(`${x.name}, 다시 왔어요!`);
  } else if (why === 'bye' || why === 'gone') toast(`${short(was?.u?.nm) || '친구'}, 방에서 나갔어요`);
  if (G?.mode === 'room' && G.host && (why === 'news' || why === 'come')) repair(id);
  sync(); check();
}
function repair(id) { // 놓친 소식이 있는 사람에게 다시 보내요
  const i = G.s.seats.findIndex((o) => o.id === id), g = R.party.u(id)?.g, t = performance.now(); if (i < 0 || (G.done && g?.[0] !== G.s.g) || t - (R.fix[id] || 0) < 700) return;
  const old = !g || g[0] !== G.s.g, stale = old || g[1] !== G.e || g[2] < G.s.rev, card = S.live(G.s.seats[i]) && (old || g[3] !== G.s.round); if (!stale && !card) return;
  R.fix[id] = t; if (stale) sendState(id); if (card) sendHand(i);
}
const sendState = (to) => R.party.relay({ t: 's', e: G.e, al: G.al || R.party.napped, s: S.view(G.s, -1), ...(to && { to }) });
const sendHand = (i) => R.party.relay({ t: 'h', to: G.s.seats[i].id, g: G.s.g, e: G.e, k: G.s.round, c: G.s.seats[i].cards.slice(0, 3) });
function net(dt) {
  const p = R.party, s = G.s;
  if (G.host) {
    if (s.rev !== G.sentRev) { G.sentRev = s.rev; sendState(); } if (s.round !== G.handRound) { G.handRound = s.round; s.seats.forEach((x, i) => { if (x.id && x.id !== p.me && S.live(x)) sendHand(i); }); } return;
  }
  if (G.pend) { const x = s.seats[G.me], done = G.pend.k !== s.k || (G.pend.a === 'open' && x.op >= 0) || (G.pend.a === 'next' && x.nx); if (done) { G.pend = null; ui.key = ''; } else if ((G.pend.t -= dt) <= 0) { G.pend.t = 0.9; p.relay({ t: 'a', to: G.hostId, g: s.g, k: G.pend.k, a: G.pend.a, v: G.pend.v }); } }
  if (s.phase !== 'over' && S.live(s.seats[G.me]) && G.hand?.k !== s.round && s.el > 0.8 && (G.ask = (G.ask || 0) - dt) <= 0) { G.ask = 1; p.hello(); }
  // 규칙을 맡은 휴대폰이 사라지면 남은 사람 중 첫 자리가 이어받아요
  const h = p.u(G.hostId), ok = p.has(G.hostId) && (h?.g?.[0] === s.g || G.fresh > 0); G.fresh = (G.fresh ?? 5) - dt; G.lost = ok || !p.joined || s.phase === 'over' ? 0 : G.lost + dt;
  if (G.lost > (p.has(G.hostId) ? 5 : 1.5) && s.seats.findIndex((x) => x.id && x.id !== G.hostId && p.has(x.id)) === G.me) {
    const al = p.alone; G = { ...G, s: S.redeal(s, (Math.random() * 2 ** 31) | 0), host: true, hostId: p.me, e: G.e + 1, al, lost: 0, pend: null, brains: new Brains(), sentRev: -1, handRound: 0 }; if (s.phase !== 'show') toast('방장이 나가서 이번 라운드를 다시 나눠요', 3200); ui.key = ''; p.hello();
  }
}
const okState = (s) => s && Number.isFinite(s.g + s.rev + s.round + s.limit + s.k + s.cap + s.level + s.pot + s.el) && Array.isArray(s.ev) && Array.isArray(s.win) && Array.isArray(s.seats) && s.seats.length >= S.MIN && s.seats.length <= S.MAX && s.seats.every((x) => x && Array.isArray(x.cards) && x.cards.every((c) => c === null || S.COUNT[c]) && Number.isFinite(x.coins + x.bet + x.op + x.tm + x.pk));
function tidy(s) { for (const x of s.seats) { x.who = x.who === 'crew' ? 'crew' : 'man'; x.name = short(x.name); const k = Shop.check(x.who, x); x.wear = k.wear; x.props = k.props; } return s; }
function onMsg(m, from) {
  const p = R.party;
  if (m.t === 's' && okState(m.s)) {
    const s = tidy(m.s), i = s.seats.findIndex((x) => x.id === p.me), take = () => { G.s = s; G.got = s.rev; G.e = m.e; G.al = !!m.al; G.hostId = from; ui.key = ''; };
    if (i < 0) return; const same = G?.mode === 'room' && G.s.g === s.g;
    if (!same) { if (G?.mode === 'room' && s.g <= G.s.g) return; if (s.phase === 'over') return; R.gid = Math.max(R.gid, s.g); begin(s, { mode: 'room', host: false, me: i, e: m.e, hostId: from, al: !!m.al, got: s.rev }); G.lastEv = s.round > 1 || s.phase !== 'deal' ? s.en : 0; return; }
    if (!G.host && from === G.hostId && m.e === G.e) { if (s.rev >= G.s.rev) take(); return; }
    // 규칙을 맡았다는 휴대폰이 둘일 때: 혼자 떨어져 있던 쪽이 양보하고, 그다음은 나중에 이어받은 쪽이 맡아요
    const a = [m.al ? 0 : 1, m.e], b = [G.al || (G.host && p.napped) ? 0 : 1, G.e], win = a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : from < G.hostId;
    if (win) { G.host = false; G.brains = null; G.hand = null; G.fresh = 5; take(); G.lastEv = s.en; p.hello(); } else if (G.host) sendState(from);
  } else if (m.t === 'h' && G?.mode === 'room' && !G.host && m.g === G.s.g && Array.isArray(m.c) && m.c.length === 3 && m.c.every((c) => S.COUNT[c])) { G.hand = { k: m.k, c: m.c }; ui.key = ''; }
  else if (m.t === 'a' && G?.mode === 'room' && G.host && m.g === G.s.g) { const i = G.s.seats.findIndex((x) => x.id === from); if (i >= 0 && m.k === G.s.k) S.act(G.s, i, m.a, m.v); }
}
Account.on(() => { if (R) { R.party.hello(); syncLobby(); } }); // 닉네임이 바뀌면 바로 알려요
function fromHash() { const m = /^#(\d{5})$/.exec(location.hash); if (m && R?.code !== m[1]) enter(m[1], true); }
addEventListener('hashchange', fromHash);

// ───────────── 그리기 루프 ─────────────
for (const ev of ['gesturestart', 'dblclick']) document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
addEventListener('contextmenu', (e) => { if (e.target.id !== 'code') e.preventDefault(); });
document.addEventListener('touchmove', (e) => { if (screen === 'play' && e.target.id !== 'up-r') e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => { if (screen === 'play' && e.code === 'Escape') $('#btn-menu').onclick(); });
let rz = 0; const onResize = () => { clearTimeout(rz); rz = setTimeout(() => { view.resize(); ui.key = ''; }, 60); }; addEventListener('resize', onResize); addEventListener('orientationchange', onResize);

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; tick(dt); view.step(dt); const t = view.t;
  if (G && ['play', 'menu'].includes(screen)) {
    const v = shown(); if (G.cut) { if (G.cut.k === 'angry') view.angry(G.cut.t / 2.9, G.cut.losers, G.cut.text); else view.dress(v.seats[v.winner], G.cut.t, v.winner === G.me ? myNick() || '내' : v.seats[v.winner].name); if (!$('#table').hidden) show('play'); }
    else { paint(); bars(v); const r = $('#scene').getBoundingClientRect(); view.table(v, { x: r.left, y: r.top, w: r.width, h: r.height }, v.phase === 'deal' ? '오늘은' : v.phase === 'show' ? '이번 라운드 끝!' : v.phase === 'hit' ? '또 갈아입어?' : v.phase === 'open' ? '뭐 입었는지 보여 줘' : '참을 수 있는 건'); faces(v, t); }
  } else {
    view.title(screen === 'title', Shop.hair(), screen === 'title' && $('#title .stack').getBoundingClientRect().top);
    if (screen === 'solo') for (const b of $$('#solo [data-who]')) portrait(b.firstElementChild, b.dataset.who, t, { on: b.dataset.who === me.who, fit: Shop.kit(b.dataset.who) });
    if (screen === 'result' && G) { const v = shown(); ending($('#res-pic'), v.seats[v.winner], t); }
    for (const li of $$(`#${screen} .seats li`)) if (li._face) headshot(li.querySelector('canvas'), li._face.who, li._face, t, li._mood);
  }
  view.drawFx();
}
function faces(v, t) {
  const mood = (i) => { const x = v.seats[i]; return x.out && !(v.phase === 'show' && x.cards.length) ? 'out' : v.phase === 'show' ? (v.win.includes(i) ? 'happy' : x.out || (v.open && !x.fold) ? 'sad' : '') : v.turn === i ? 'think' : ''; };
  for (const f of $('#foes').children) { const i = +f.dataset.i, x = v.seats[i]; headshot(f.firstChild, x.who, x, t, mood(i)); } const x = v.seats[G.me]; headshot($('#me canvas'), x.who, x, t, mood(G.me) === 'think' ? '' : mood(G.me));
}
setInterval(() => { const n = performance.now(); if (document.hidden && R && G?.mode === 'room' && n - last > 400) { const dt = Math.min(1.2, (n - last) / 1000); last = n; tick(dt); } }, 500); // 컴퓨터에서 다른 탭을 볼 때도 같이 하는 판은 멈추지 않게
document.fonts?.load('20px Jua', '옷').then(() => { ui.cards = {}; ui.key = ''; }).catch(() => {});
requestAnimationFrame(frame);
watchUpdates(() => { if (screen === 'play') toast('새 버전이 나왔어요. 이 판이 끝나면 새로고침해 주세요', 3500); });
syncSolo(); show('title'); fromHash();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__t = { get G() { return G; }, get R() { return R; }, view, S, act, shown, show }; // 개발용
