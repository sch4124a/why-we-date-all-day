// 아이템 샵. 모든 게임이 같이 써요. 로그인하고 게임하면 쌓이는 포인트로 옷과 소품을 사고, 한 판은 모두 같은 예산 안에서 차려입어요.
// 물건 목록과 규칙은 goods.js, 포인트와 산 물건은 서버(supabase/playroom-shop.sql)에 있어요.
//
//   import * as Shop from './shop.js';
//   Shop.mount(자리, { game: 'fart', who: () => 'man' })   시작 카드나 대기실에 넣는 차림 고르기 줄. 역할이 바뀌면 돌려받은 함수를 불러요
//   Shop.watch(() => …)           차림이나 포인트가 바뀔 때마다 불러 줘요 (상대에게 새 차림을 보낼 때)
//   Shop.kit('man')               내가 골라 둔 차림 { wear: 'lion', props: ['shoes'] }. 늘 가진 것만, 예산 안에서
//   Shop.check('man', 받은 차림)   상대가 보낸 차림을 규칙에 맞게 고쳐요
//   Shop.randomKit('man')         컴퓨터 상대의 차림
//   Shop.badge(자리)              첫 화면의 샵 버튼 (포인트 표시)
//   Shop.open({ game, who })      샵 창 열기. 둘 다 없어도 돼요
import * as Account from './account.js';
import { drawMan, drawCrew, shadow, manHead, crewHead } from './art.js';
import { propIcon } from './props.js';
import { BUDGET, PROPS, TIPS, side, wears, wearOf, propOf, wearId, costOf, check, randomKit, tipOf } from './goods.js';
export { check, randomKit };

const ls = {
  get(k) { try { return JSON.parse(localStorage.getItem('playroom:' + k)); } catch { return null; } },
  set(k, v) { try { v == null ? localStorage.removeItem('playroom:' + k) : localStorage.setItem('playroom:' + k, JSON.stringify(v)); } catch { /* 저장 못 해도 괜찮아요 */ } },
};
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const NAME = { man: '뽀글이', girl: '여자친구' };

// ───────────── 지갑과 차림 ─────────────
let wallet = ls.get('wallet'); // { points, today, owned: { 물건: 낸 값 } }. 인터넷이 없어도 산 옷을 입게 기억해 둬요
const watchers = new Set();
const changed = () => { for (const f of watchers) f(); };
export const watch = (f) => { watchers.add(f); };
// 물건 하나로 모아 보기. id는 서버에 남는 이름
const goodsOf = (who) => [
  ...wears(who).map((o) => ({ ...o, id: wearId(who, o.k), type: 'wear' })),
  ...PROPS.map((p) => ({ ...p, id: p.k, type: 'prop' })),
];
const priceOf = Object.fromEntries(['man', 'girl'].flatMap(goodsOf).map((x) => [x.id, x.price]));
const own = (id) => !priceOf[id] || (wallet?.owned?.[id] || 0) >= priceOf[id]; // 가격표보다 덜 낸 영수증은 치지 않아요

const FIRST = { man: { wear: 'bunny', props: ['clover', 'band'] }, girl: { wear: 'bowler', props: ['clover', 'band'] } };
let kits = { ...FIRST, ...ls.get('kit') }, sendT = 0;
export const kit = (who) => check(who, kits[side(who)], own);
function setKit(who, k) { kits = { ...kits, [side(who)]: k }; ls.set('kit', kits); ls.set('kit-new', 1); sendKit(); changed(); }
function sendKit() {
  clearTimeout(sendT);
  if (wallet && Account.signedIn()) sendT = setTimeout(() => { const k = kits; Account.call('playroom_dress', { kit: k }).then(() => { if (k === kits) ls.set('kit-new', null); }).catch(() => {}); }, 1000);
}

Account.on((me) => {
  if (me?.wallet) {
    const first = !wallet; wallet = me.wallet; ls.set('wallet', wallet);
    // 차림은 계정에도 적어 둬요. 이 휴대폰에서 방금 바꾼 것이 없으면 계정에 적힌 차림을 입어요
    if (wallet.kit?.man && (first || !ls.get('kit-new'))) { kits = { ...kits, ...wallet.kit }; ls.set('kit', kits); ls.set('kit-new', null); } else if (ls.get('kit-new')) sendKit();
  }
  else if (!Account.signedIn()) { wallet = null; ls.set('wallet', null); }
  changed();
});

// ───────────── 그림 ─────────────
function fit(cv) {
  const r = cv.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2.5), w = Math.round(r.width * d), h = Math.round(r.height * d);
  if (!w) return null;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(d, d); g.lineCap = g.lineJoin = 'round';
  return [g, r.width, r.height];
}
function person(cv, who, k, t, happy) {
  const f = fit(cv); if (!f) return;
  const [g, w, h] = f, s = h / 122;
  g.translate(w / 2, h - 10 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  (side(who) === 'man' ? drawMan : drawCrew)(g, { t, wear: k.wear, props: k.props, mood: happy ? (side(who) === 'man' ? 'win' : 'happy') : '', fx: Math.sin(t * 1.2) * 0.35, puff: 0.3, blink: t % 3 < 0.12 });
}
function face(cv, who, k) {
  const f = fit(cv); if (!f) return;
  const [g, w, h] = f;
  g.translate(w / 2, h * (k === 'bunny' ? 0.7 : 0.63)); (side(who) === 'man' ? manHead : crewHead)(g, h * (k === 'bunny' ? 0.23 : 0.27), { wear: k, t: 0 });
}
function icon(cv, k) { const f = fit(cv); if (f) { f[0].translate(f[1] / 2, f[2] / 2); f[0].scale(f[2] / 34, f[2] / 34); propIcon(f[0], k); } }
function outfit(cv, who, k) { // 옷이 잘 보이게 몸까지
  const f = fit(cv); if (!f) return;
  const [g, w, h] = f, s = h / 121; g.translate(w / 2, h - 4 * s); g.scale(s, s);
  (side(who) === 'man' ? drawMan : drawCrew)(g, { t: 0, wear: k, fx: 0.15 });
}

// ───────────── 샵 창 ─────────────
const CSS = `
#sh { position: fixed; inset: 0; z-index: 6; display: flex; justify-content: center; align-items: center; background: rgba(90, 52, 54, .36); color: #5a3436;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px)); font: 17px/1.4 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#sh[hidden], #sh [hidden], .shrow [hidden] { display: none !important; }
#sh *, .shrow * { box-sizing: border-box; margin: 0; }
#sh .c { width: min(100%, 400px); height: min(100%, 700px); padding: 14px 14px 12px; display: grid; grid-template-rows: auto auto auto 1fr auto; gap: 10px; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); overflow: hidden; }
#sh h2 { font-size: 24px; font-weight: 400; line-height: 1.2; }
#sh button, .shrow button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; touch-action: manipulation; }
#sh button:focus-visible, .shrow button:focus-visible { outline: 3px solid #2f6fd6; outline-offset: 2px; }
#sh .hd { display: grid; grid-template-columns: 1fr auto 44px; align-items: center; gap: 8px; padding-left: 6px; }
#sh .pt, .shbadge b { font-weight: 400; background: #ffe27a; border: 3px solid #5a3436; border-radius: 16px; padding: 2px 11px; font-variant-numeric: tabular-nums; }
#sh .x { grid-column: 3; width: 44px; height: 44px; border-radius: 50%; font-size: 22px; }
#sh .top { display: grid; grid-template-columns: 116px 1fr; gap: 12px; align-items: center; background: #dff3f0; border-radius: 22px; padding: 6px 12px 6px 6px; }
#sh .me { width: 116px; height: 124px; display: block; }
#sh .bud { display: grid; gap: 5px; }
#sh .pips { display: grid; grid-template-columns: repeat(${BUDGET}, 1fr); gap: 3px; }
#sh .pips i { height: 13px; border: 2px solid #5a3436; border-radius: 5px; background: #fff; }
#sh .pips i.on { background: #ff7d8c; } #sh .pips i.try { background: #ffd0d6; }
#sh .bud p { font-size: 15px; min-height: 2.8em; }
#sh .seg { display: grid; grid-template-columns: 1fr 1fr; border: 3px solid #5a3436; border-radius: 16px; overflow: hidden; background: #fff; }
#sh .seg button { min-height: 40px; } #sh .seg [aria-checked=true] { background: #ffe27a; }
#sh .list { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; min-height: 0; padding: 3px 3px 6px; touch-action: pan-y; }
#sh h3 { font-size: 16px; font-weight: 400; padding: 2px 4px 6px; } #sh .g + h3 { padding-top: 12px; }
#sh .g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
#sh .g button { position: relative; min-width: 0; padding: 4px 2px 6px; display: grid; justify-items: center; align-content: start; gap: 1px; background: #fff; border: 3px solid #f3dcc0; border-radius: 17px; font-size: 13.5px; line-height: 1.2; }
#sh .g canvas { width: 100%; height: 66px; display: block; } #sh .p { grid-template-columns: repeat(5, 1fr); gap: 5px; } #sh .p canvas { height: 44px; } #sh .p button { font-size: 12.5px; }
#sh .g small { font-size: 13px; white-space: nowrap; padding: 1px 6px; border-radius: 9px; background: #f6e7d3; }
#sh .g .no small { background: #ffe27a; } #sh .g .no canvas { opacity: .62; }
#sh .g .on { border-color: #ff7d8c; background: #fff0f1; } #sh .g .on::after { content: '✓'; position: absolute; top: -5px; right: -4px; width: 22px; height: 22px; border-radius: 50%; background: #ff7d8c; color: #fff; border: 2px solid #5a3436; font: 13px/18px sans-serif; }
#sh .g .sel { box-shadow: 0 0 0 3px #59c3b5; }
#sh .info { display: grid; gap: 7px; background: #fff; border: 3px solid #f3dcc0; border-radius: 20px; padding: 8px 12px 10px; }
#sh .info p { font-size: 15px; min-height: 1.4em; white-space: pre-line; max-height: 5.6em; overflow-y: auto; } #sh .info b { font-weight: 400; font-size: 19px; }
#sh .b { width: 100%; font-size: 20px; padding: 8px 14px; min-height: 46px; border: 3.5px solid #5a3436; border-radius: 20px; background: #ff7d8c; color: #fff; box-shadow: inset 0 -5px 0 #e25a6d, 0 3px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); }
#sh .b.go { background: #59c3b5; box-shadow: inset 0 -5px 0 #3a9d92, 0 3px 0 #5a3436; }
#sh .b:active { transform: translateY(2px); } #sh .b:disabled { opacity: .55; }
.shrow { width: 100%; } .shrow > button { width: 100%; display: grid; grid-template-columns: 48px 1fr auto; align-items: center; gap: 9px; text-align: left; padding: 3px 10px 3px 4px; background: #fff; border: 3px solid #5a3436; border-radius: 18px; box-shadow: inset 0 -4px 0 #f1e2cf; }
.shrow > button:active { transform: translateY(2px); } .shrow > button:disabled { opacity: .6; }
.shrow canvas { width: 48px; height: 48px; display: block; } .shrow span { font-size: 16px; line-height: 1.25; } .shrow small { display: block; font-size: 13.5px; } .shrow em { font-style: normal; font-size: 15px; padding: 5px 11px; border-radius: 13px; background: #ffe27a; }
.shbadge b { margin-left: 7px; padding: 0 8px; border-width: 2px; border-radius: 11px; font-size: 15px; }
@media (max-height: 720px) { #sh .c { gap: 7px; padding: 9px 11px; } #sh .top { grid-template-columns: 78px 1fr; padding: 3px 10px 3px 4px; } #sh .me { width: 78px; height: 82px; } #sh .info { padding: 6px 10px 8px; } #sh .b { min-height: 42px; font-size: 18px; } }
@media (orientation: landscape) and (max-height: 480px) { #sh .c { width: min(100%, 760px); grid-template: auto auto 1fr / 1fr 1.25fr; } #sh .hd { grid-column: 1 / -1; } #sh .top { grid-column: 1; } #sh .seg { grid-column: 2; grid-row: 2; align-self: start; } #sh .list { grid-column: 2; grid-row: 2 / 4; margin-top: 54px; } #sh .c.one .list { margin-top: 0; } #sh .info { grid-column: 1; grid-row: 3; align-content: start; overflow-y: auto; } }
`;
let styled = false;
function style() { if (!styled) { styled = true; document.head.append(el('style', '', CSS)); } }
let box = null, who = 'man', game = '', pick = null, busy = false, back = null, trying = null, raf = 0;
const $ = (s) => box.querySelector(s);
function build() {
  if (box) return;
  style();
  box = el('section'); box.id = 'sh'; box.hidden = true;
  box.innerHTML = `<div class="c" role="dialog" aria-modal="true" aria-labelledby="sh-t">
    <div class="hd"><h2 id="sh-t"></h2><span class="pt" role="status"></span><button type="button" class="x" aria-label="닫기">✕</button></div>
    <div class="top"><canvas class="me" aria-hidden="true"></canvas><div class="bud"><b style="font-weight:400"></b><div class="pips" aria-hidden="true">${'<i></i>'.repeat(BUDGET)}</div><p aria-live="polite"></p></div></div>
    <div class="seg" role="radiogroup" aria-label="누구 옷장"></div>
    <div class="list"><h3>옷 한 벌</h3><div class="g w"></div><h3>소품 여러 개</h3><div class="g p"></div></div>
    <div class="info"><b></b><p></p><button type="button" class="b"></button></div>
  </div>`;
  document.body.append(box);
  for (const w of ['man', 'girl']) { const b = el('button', '', NAME[w]); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.w = w; b.onclick = () => { who = w; choose(null); tiles(); }; $('.seg').append(b); }
  $('.x').onclick = close; $('.info .b').onclick = act;
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  watchers.add(() => { if (!box.hidden) paint(); });
}
export function open(o = {}) {
  build(); back = document.activeElement;
  game = o.game || ''; who = side(o.who || who); pick = trying = null;
  $('.seg').hidden = !!o.who; $('.c').classList.toggle('one', !!o.who); // 게임 안에서는 지금 맡은 역할만
  $('#sh-t').textContent = o.who ? '차려입기' : '아이템 샵';
  box.hidden = false; tiles(); $('.x').focus({ preventScroll: true });
  if (Account.signedIn()) Account.refresh(game || undefined).catch(() => {});
  cancelAnimationFrame(raf); loop();
}
function close() { if (busy) return; box.hidden = true; cancelAnimationFrame(raf); back?.focus?.({ preventScroll: true }); }
function loop() { raf = requestAnimationFrame(loop); person($('.me'), who, trying || kit(who), performance.now() / 1000, !!pick); }

function tiles() { // 물건 칸 만들기
  for (const [cls, type] of [['.w', 'wear'], ['.p', 'prop']]) $('.g' + cls).replaceChildren(...goodsOf(who).filter((x) => x.type === type).map((x) => {
    const b = el('button'), cv = el('canvas'); b.type = 'button'; b.dataset.id = x.id;
    b.append(cv, el('span', '', x.name), el('small')); b.onclick = () => tap(x);
    return b;
  }));
  $('.list').scrollTop = 0; paint();
  requestAnimationFrame(() => { for (const x of goodsOf(who)) { const cv = box.querySelector(`[data-id="${x.id}"] canvas`); if (cv) x.type === 'wear' ? outfit(cv, who, x.k) : icon(cv, x.k); } });
}
const wearing = (x, k = kit(who)) => (x.type === 'wear' ? k.wear === x.k : k.props.includes(x.k));
const put = (x, k = kit(who)) => (x.type === 'wear' ? { ...k, wear: x.k } : { ...k, props: k.props.includes(x.k) ? k.props.filter((p) => p !== x.k) : [...k.props, x.k] });
function choose(x) { pick = x; trying = x && !wearing(x) ? put(x) : null; }
function tap(x) {
  choose(x);
  if (own(x.id)) {
    const next = x.type === 'wear' && wearing(x) ? put(goodsOf(who)[0]) : put(x); // 입은 옷을 다시 누르면 벗어요
    if (costOf(who, next) <= BUDGET) { setKit(who, next); trying = null; }
  }
  paint();
}
function tips(x) {
  if (!x && !Account.signedIn()) return '로그인하면 100포인트를 선물로 드려요. 게임할 때마다 더 쌓여요.';
  if (!x) return game && TIPS[game]?.note ? TIPS[game].note : '눌러서 입어 보세요. 산 옷은 모든 게임에서 입을 수 있어요.';
  if (game) return tipOf(game, who, x.id) || (x.k ? '이 게임에서는 모양만 바뀌어요' : '처음부터 있는 옷이에요');
  const L = Object.keys(TIPS).map((g) => [TIPS[g].name, tipOf(g, who, x.id)]).filter(([, t]) => t);
  return L.length ? L.map(([n, t]) => `${n}: ${t}`).join('\n') : '처음부터 있는 옷이에요';
}
function paint() {
  const k = kit(who), used = costOf(who, k), want = trying ? costOf(who, trying) : used, inn = Account.signedIn(), open_ = !inn || !!wallet; // 서버에 샵이 아직 없으면 wallet이 비어요
  $('.pt').hidden = !wallet; $('.pt').textContent = `${wallet?.points}포인트`;
  $('.bud b').textContent = `예산 ${BUDGET} 중 ${used} 썼어요`;
  [...$('.pips').children].forEach((i, n) => { i.className = n < used ? 'on' : n < want ? 'try' : ''; });
  $('.bud p').textContent = [wearOf(who, k.wear).name, ...k.props.map((p) => propOf(p).name)].join(', ');
  for (const b of $('.seg').children) b.setAttribute('aria-checked', b.dataset.w === who);
  for (const x of goodsOf(who)) {
    const b = box.querySelector(`[data-id="${x.id}"]`); if (!b) continue;
    const has = own(x.id); b.className = [has ? '' : 'no', wearing(x, k) ? 'on' : '', pick?.id === x.id ? 'sel' : ''].join(' ').trim();
    b.setAttribute('aria-pressed', wearing(x, k)); b.lastChild.textContent = has ? `예산 ${x.cost}` : `${x.price}P`;
  }
  const b = $('.info .b'), x = pick; b.classList.remove('go'); b.disabled = busy;
  $('.info b').hidden = !x; $('.info b').textContent = x ? `${x.name} (예산 ${x.cost})` : ''; $('.info p').textContent = tips(x);
  if (!x || own(x.id)) {
    if (x && trying && want > BUDGET) { $('.info p').textContent = `예산이 ${want - BUDGET} 모자라요. 다른 것을 눌러서 빼 주세요.`; }
    b.textContent = '다 골랐어요'; b.classList.add('go'); b.onclick = close;
  } else {
    b.onclick = act;
    if (!inn) b.textContent = '로그인하고 포인트 모으기';
    else if (!open_) { b.textContent = '샵을 준비하고 있어요'; b.disabled = true; }
    else { const lack = x.price - wallet.points; b.textContent = lack > 0 ? `${lack}포인트 더 모으면 살 수 있어요` : `${x.price}포인트로 사기`; b.disabled = busy || lack > 0; }
  }
}
async function act() {
  const x = pick;
  if (!x || busy) return;
  if (!Account.signedIn()) return Account.open(game || undefined);
  busy = true; paint(); $('.info .b').textContent = '사는 중…';
  let msg = '';
  try {
    wallet = await Account.call('playroom_buy', { item: x.id, price: x.price }); ls.set('wallet', wallet);
    const next = put(x); // 예산이 되면 바로 입어요
    if (!wearing(x) && costOf(who, next) <= BUDGET) { setKit(who, next); trying = null; }
    msg = `${x.name} 샀어요!`;
  } catch (e) { msg = e.message === 'login' ? '다시 로그인해 주세요.' : e.message === 'not enough points' ? '포인트가 모자라요.' : '잘 안 됐어요. 잠시 뒤에 다시 해 주세요.'; }
  busy = false; changed(); $('.info p').textContent = msg;
}

// ───────────── 게임에 붙이는 조각 ─────────────
export function mount(place, o) {
  style(); place.classList.add('shrow');
  const b = el('button'), cv = el('canvas'), txt = el('span'), go = el('em', '', '바꾸기'); b.type = 'button'; b.append(cv, txt, go); place.replaceChildren(b);
  const now = () => side(o.who());
  b.onclick = () => open({ game: o.game, who: now() });
  const sync = () => {
    const w = now(), k = kit(w);
    txt.replaceChildren(wearOf(w, k.wear).name, el('small', '', k.props.map((p) => propOf(p).name).join(', ') || '소품 없음'));
    b.setAttribute('aria-label', `차림 바꾸기. 지금은 ${txt.textContent}`);
    if (cv.getBoundingClientRect().width) face(cv, w, k.wear);
  };
  watchers.add(sync); new ResizeObserver(sync).observe(place); sync();
  return sync;
}
export function badge(place) {
  style();
  const b = el('button', place.dataset.button || 'btn mini'), txt = el('span'), p = el('b'); b.type = 'button'; b.classList.add('shbadge'); b.append(txt, p);
  b.onclick = () => open(); place.replaceChildren(b);
  const sync = () => { txt.textContent = wallet ? '샵' : '아이템 샵'; p.hidden = !wallet; p.textContent = `${wallet?.points ?? 0}P`; };
  watchers.add(sync); sync();
}
// 로그인해 둔 휴대폰이면 조용히 지갑을 받아 와요
if (Account.signedIn()) setTimeout(() => Account.refresh().catch(() => {}), 1800);
