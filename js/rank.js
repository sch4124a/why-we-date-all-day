// 랭킹 창. 이긴 판마다 받는 트로피가 많은 순서로, 전체 합산과 게임별로 보여 줘요. 모든 게임이 같이 써요.
// 트로피는 서버(supabase/playroom-rank.sql)가 기록을 저장할 때 세요. 게임 탭은 account.js의 GAMES를 그대로 따라가서, 새 게임은 저절로 생겨요.
//
//   import * as Rank from './rank.js';
//   Rank.badge(자리)      첫 화면의 랭킹 버튼
//   Rank.open('fart')     랭킹 창 열기. 비우면 전체
import * as Account from './account.js';
import { drawMan, drawCrew, shadow } from './art.js';
import { wearOf } from './goods.js';

// 한 판에 받는 트로피. 서버의 playroom.cups와 똑같아야 해요
const CUPS = [['순한맛', 1], ['보통맛', 2], ['매운맛', 3], ['친구', 3]];
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k != null)); return e; };
const CUP = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5H3v2a4.5 4.5 0 0 0 4.5 4.5M17.5 5H21v2a4.5 4.5 0 0 1-4.5 4.5" fill="none" stroke="#5a3436" stroke-width="2.2"/><path d="M6.5 3h11v6.5a5.5 5.5 0 0 1-11 0zM12 15v3.5M8 21c0-1.6 1-2.5 2.5-2.5h3c1.5 0 2.5.9 2.5 2.5z" fill="#ffc93c" stroke="#5a3436" stroke-width="2.2" stroke-linejoin="round"/></svg>';
const cup = (n) => { const e = el('span', 'cup'); e.innerHTML = CUP; e.append(el('span', 'sr-', '트로피 '), n); return e; };

const CSS = `
#rk { position: fixed; inset: 0; z-index: 7; display: flex; justify-content: center; align-items: center; overflow: hidden; background: rgba(90, 52, 54, .36); color: #5a3436;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 12px calc(16px + env(safe-area-inset-bottom, 0px)); font: 17px/1.4 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#rk[hidden], #rk [hidden] { display: none !important; }
#rk * { box-sizing: border-box; margin: 0; }
#rk .c { width: min(100%, 380px); margin: auto; text-align: center; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); }
#rk h2 { font-size: 26px; font-weight: 400; line-height: 1.25; }
#rk button:where(:not(.x)) { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; min-height: 44px; touch-action: manipulation; }
#rk button:focus-visible { outline: 3px solid #2f6fd6; outline-offset: 2px; }
#rk .b { width: 100%; font-size: 20px; padding: 10px 14px; border: 3.5px solid #5a3436; border-radius: 22px; background: #ff7d8c; color: #fff; box-shadow: inset 0 -5px 0 #e25a6d, 0 4px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); }
#rk .b:active { transform: translateY(3px); box-shadow: inset 0 -3px 0 #e25a6d, 0 1px 0 #5a3436; }
#rk .tabs { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
#rk .tabs button { flex: 1 1 auto; padding: 4px 11px; font-size: 16px; border: 3px solid #5a3436; border-radius: 16px; background: #fff; }
#rk .tabs [aria-checked=true] { background: #ffe27a; }
#rk .cup { display: inline-flex; align-items: center; justify-content: center; gap: 3px; font-variant-numeric: tabular-nums; white-space: nowrap; }
#rk .cup svg { width: 1.2em; height: 1.2em; flex: none; }
#rk .sr- { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
#rk .pod { list-style: none; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-items: end; gap: 5px; }
#rk .pod li { display: grid; justify-items: center; min-width: 0; }
#rk .pod li:nth-child(1) { order: 2; } #rk .pod li:nth-child(2) { order: 1; } #rk .pod li:nth-child(3) { order: 3; }
#rk .pod canvas { width: 100%; height: 108px; display: block; margin-bottom: -7px; position: relative; }
#rk .pod div { width: 100%; padding: 5px 4px 27px; border: 3px solid #5a3436; border-radius: 16px 16px 10px 10px; background: #ffd75e; display: grid; align-content: start; justify-items: center; }
#rk .pod li:nth-child(2) div { background: #dfe6ee; padding-bottom: 16px; } #rk .pod li:nth-child(3) div { background: #f3c096; padding-bottom: 6px; }
#rk .pod .no { font-size: 15px; line-height: 1.2; }
#rk .name { min-width: 0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; unicode-bidi: isolate; }
#rk .pod .name { font-size: 17px; line-height: 1.2; white-space: normal; overflow-wrap: anywhere; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
#rk .nm { display: grid; place-items: center; max-width: 100%; } #rk .long .nm { min-height: 42px; }
#rk .me .name { background: #fff; border-radius: 9px; padding: 0 7px; }
#rk .pod li.none div { min-height: 84px; background: #f6ebdc; border-style: dashed; border-color: #b79c8b; align-content: center; font-size: 15px; padding-block: 5px; }
#rk .rest { list-style: none; padding: 0; display: grid; gap: 5px; }
#rk .rest li { display: grid; grid-template-columns: 34px minmax(0, 1fr) auto 58px; align-items: center; gap: 8px; min-height: 40px; padding: 3px 8px 3px 4px; text-align: left; background: #fff; border: 3px solid #f3dcc0; border-radius: 16px; }
#rk .rest li.me { background: #fff0f1; border-color: #ff7d8c; } #rk .rest .me .name { padding: 0; background: none; }
#rk .rest .no { text-align: center; } #rk .rest .cup { justify-content: end; }
#rk small { font-size: 14px; white-space: nowrap; }
#rk .rule { text-align: center; display: grid; gap: 7px; padding: 9px 10px 10px; background: #dff3f0; border-radius: 20px; font-size: 15px; }
#rk .rule dl { display: grid; grid-template-columns: repeat(4, 1fr); gap: 5px; }
#rk .rule dl div { padding: 3px 2px; background: #fff; border-radius: 12px; } #rk .rule dd { font-size: 17px; }
#rk .say { min-height: 1.4em; }
@media (max-width: 350px) { #rk .pod .name { font-size: 15px; } #rk .pod small { font-size: 13px; } #rk .rest li { gap: 5px; grid-template-columns: 26px minmax(0, 1fr) auto 52px; } #rk .rest small { font-size: 13px; } }
@media (max-height: 620px) { #rk h2 { font-size: 22px; } #rk .b { font-size: 18px; } #rk .pod canvas { height: 84px; } #rk .tabs button { min-height: 38px; font-size: 15px; padding: 2px 9px; } }
`;
const HTML = `
<div class="c win" role="dialog" aria-modal="true" aria-labelledby="rk-t">
  <header><h2 id="rk-t">랭킹</h2><button type="button" class="x" aria-label="닫기"></button></header>
  <div class="bd">
    <div class="tabs" role="radiogroup" aria-label="어떤 랭킹을 볼까요"></div>
    <ol class="pod"></ol>
    <ol class="rest" start="4"></ol>
    <div class="rule"><p>이기면 트로피를 받아요</p><dl></dl><p><small>개수가 같으면 승률이 높은 사람이 위예요.<br>샵에서 쓰는 포인트와는 따로 쌓여요.</small></p></div>
  </div>
  <footer><p class="say" role="status" aria-live="polite"></p><button type="button" class="b"></button></footer>
</div>`;
let box = null, tab = '', back = null, raf = 0, stars = []; // stars: 시상대에 선 사람들
const got = {}; // 탭마다 마지막으로 받은 랭킹. 다시 열 때 먼저 보여 주고 새로 받아요
const $ = (s) => box.querySelector(s);

function build() {
  if (box) return;
  document.head.append(el('style', '', CSS));
  box = el('section'); box.id = 'rk'; box.hidden = true; box.innerHTML = HTML; // 정해진 틀만 넣어요. 닉네임은 항상 글자로만
  document.body.append(box);
  for (const { id, name } of [{ id: '', name: '전체' }, ...Account.games()]) {
    const b = el('button', '', name); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.tab = id; b.onclick = () => load(id); $('.tabs').append(b);
  }
  $('.rule dl').append(...CUPS.map(([who, n]) => el('div', '', el('dt', '', who), el('dd', '', cup(n)))));
  $('.x').onclick = close;
  $('.b').onclick = () => { const go = !Account.signedIn(); close(); if (go) Account.open(tab || undefined); };
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
}
function close() { box.hidden = true; cancelAnimationFrame(raf); back?.focus?.(); }
export function open(game = '') {
  build(); back = document.activeElement; box.hidden = false; $('.x').focus({ preventScroll: true });
  load(Account.games().some((g) => g.id === game) ? game : '');
  cancelAnimationFrame(raf); draw(0);
}
export function badge(place) {
  const b = el('button', 'btn mini', '랭킹'); b.type = 'button'; b.onclick = () => open(); place.replaceChildren(b);
}

async function load(id) {
  tab = id; paint();
  try { got[id] = await Account.ask('playroom_rank', { game: id }); } catch (e) {
    if (tab === id && !box.hidden) $('.say').textContent = e?.code ? '랭킹을 못 가져왔어요. 조금 뒤에 다시 열어 주세요.' : '인터넷 연결을 확인해 주세요.';
    return;
  }
  if (tab === id) paint();
}
const rate = (p) => `${p.wins}승 · ${Math.round((p.wins / Math.max(p.games, 1)) * 100)}%`;
function paint() {
  for (const b of box.querySelectorAll('[data-tab]')) b.setAttribute('aria-checked', b.dataset.tab === tab);
  const r = got[tab], list = r?.list || [], me = list.find((p) => p.me), inn = Account.signedIn();
  stars = [];
  $('.pod').replaceChildren(...[0, 1, 2].map((i) => {
    const p = list[i], cv = el('canvas'); cv.setAttribute('aria-hidden', 'true');
    if (!p) return el('li', 'none', el('div', '', r ? '빈자리' : '…'));
    stars.push({ cv, p, i });
    return el('li', p.me ? 'me' : '', cv, el('div', '', el('span', 'no', `${p.no}등`), el('span', 'nm', el('span', 'name', p.name)), cup(p.cups), el('small', '', rate(p))));
  }));
  $('.pod').classList.toggle('long', list.slice(0, 3).some((p) => p.name.length > 6)); // 긴 닉네임이 있어도 1등이 제일 높게
  $('.rest').hidden = list.length < 4;
  $('.rest').replaceChildren(...list.slice(3).map((p) => el('li', p.me ? 'me' : '', el('span', 'no', p.no), el('span', 'name', p.name), el('small', '', rate(p)), cup(p.cups))));
  $('.say').textContent = !r ? '랭킹을 가져오는 중…' : me ? `나는 ${r.total}명 중 ${me.no}등이에요` : !inn ? '로그인하고 이기면 내 이름도 올라가요' : list.length ? '한 판 이기면 내 이름이 올라가요' : '아직 아무도 없어요. 첫 1등이 되어 보세요!';
  $('.b').textContent = inn ? '좋아요' : '로그인하기';
}

// ───────────── 시상대 그림: 많이 한 캐릭터가 골라 둔 옷을 입고 서요 ─────────────
const still = matchMedia('(prefers-reduced-motion: reduce)');
function crown(g, y) {
  g.beginPath(); g.moveTo(-11, y); g.lineTo(-13, y - 13); g.lineTo(-5.5, y - 7); g.lineTo(0, y - 16); g.lineTo(5.5, y - 7); g.lineTo(13, y - 13); g.lineTo(11, y); g.closePath();
  g.fillStyle = '#ffd34d'; g.strokeStyle = '#5a3436'; g.lineWidth = 2.4; g.fill(); g.stroke();
}
function draw(now) {
  if (box.hidden) return;
  const t = still.matches ? 0.5 : now / 1000, d = Math.min(devicePixelRatio || 1, 2.5);
  for (const { cv, p, i } of stars) {
    const r = cv.getBoundingClientRect(), w = Math.round(r.width * d), h = Math.round(r.height * d);
    if (!w) continue;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    const g = cv.getContext('2d'), s = r.height / 138, man = p.who === 'man', [wk, hair] = (p.wear || '').split('+'), wear = wearOf(p.who, wk).k; // 'crop+long'처럼 옷 뒤에 머리 모양이 붙어 와요
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(d, d); g.lineCap = g.lineJoin = 'round';
    g.translate(r.width / 2, r.height - 8 * s); g.scale(s, s); shadow(g, 0, 0, 17);
    if (i === 0) g.translate(0, -Math.abs(Math.sin(t * 4)) * 5);
    (man ? drawMan : drawCrew)(g, { t, wear, props: hair ? [`hair-${hair}`] : [], mood: i === 0 ? (man ? 'win' : 'happy') : '', fx: [0, 0.35, -0.35][i], puff: 0.3, blink: (t + i) % 3 < 0.12 });
    if (i === 0) crown(g, man ? -92 : -98);
  }
  raf = requestAnimationFrame(draw);
}
