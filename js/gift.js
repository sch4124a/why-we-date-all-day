// 친구에게 포인트 선물하기. 샵이나 내 기록에서 열어요. 서버는 supabase/playroom-gift.sql이고, 막는 규칙은 모두 서버가 봐요.
//   Gift.open()     선물하기 창 (로그인 전이면 로그인 창)
//   Gift.arrive()   아직 못 본 선물이 있으면 "선물이 왔어요!" 창. 첫 화면에서만 불러요
// 닉네임은 다른 사람이 지은 글자라 늘 textContent로 넣어요
import * as Account from './account.js';
import * as Shop from './shop.js';
import { GIFT } from './goods.js';

const CSS = `
#gf { position: fixed; inset: 0; z-index: 9; display: flex; justify-content: center; align-items: center; overflow: hidden; background: rgba(90, 52, 54, .42); color: #5a3436; padding: calc(12px + env(safe-area-inset-top, 0px)) 16px calc(16px + env(safe-area-inset-bottom, 0px)); font: 17px/1.4 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#gf[hidden], #gf [hidden] { display: none !important; } #gf * { box-sizing: border-box; margin: 0; }
body:has(#gf:not([hidden])) :is(#sh .c, #ac .c, #pg .win) { visibility: hidden; }
#gf .win { outline: none; width: min(100%, 360px); margin: auto; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); }
#gf h2 { font-size: 24px; font-weight: 400; line-height: 1.2; } #gf h3 { font-size: 16px; font-weight: 400; }
#gf :where(button:not(.x)) { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; touch-action: manipulation; } #gf button:focus-visible, #gf input:focus-visible { outline: 3px solid #2f6fd6; outline-offset: 2px; }
#gf .bd { text-align: center; grid-auto-rows: max-content; } #gf :is(.have, .big, .sub, .say) { text-wrap: balance; } #gf .pop svg { margin-top: 12px; }
#gf svg { display: block; width: 104px; height: 98px; margin: 0 auto -4px; overflow: visible; } #gf .ask svg { width: 74px; height: 70px; }
#gf .have b, #gf .big { font-weight: 400; } #gf .have b { font-size: 21px; color: #a3223a; } #gf .big { font-size: 22px; line-height: 1.35; overflow-wrap: anywhere; } #gf .big em { font-style: normal; color: #a3223a; }
#gf .ask, #gf .form, #gf .pane { display: grid; gap: 10px; }
#gf input { width: 100%; min-width: 0; font: 20px Jua, sans-serif; color: #5a3436; background: #fff; border: 3px solid #5a3436; border-radius: 18px; padding: 10px 14px; text-align: center; user-select: text; -webkit-user-select: text; } #gf input::placeholder { color: #a08a7c; }
#gf .pal { background: #dff3f0; border-radius: 20px; padding: 10px 12px 13px; display: grid; gap: 9px; }
#gf .pal p { font-size: 22px; overflow-wrap: anywhere; line-height: 1.25; } #gf .pal p small { display: block; font-size: 14px; }
#gf .step { display: grid; grid-template-columns: 48px 1fr 48px; align-items: center; gap: 8px; } #gf .step output { font-size: 25px; }
#gf .step button { width: 48px; height: 48px; border: 3px solid #5a3436; border-radius: 50%; background: #fff; box-shadow: 0 3px 0 #5a3436; display: grid; place-items: center; } #gf .step button:active { transform: translateY(2px); box-shadow: 0 1px 0 #5a3436; } #gf .step button:disabled { opacity: .4; }
#gf .step i { width: 18px; height: 18px; background: linear-gradient(#5a3436, #5a3436) center / 100% 4px no-repeat; } #gf .step .up i { background: linear-gradient(#5a3436, #5a3436) center / 100% 4px no-repeat, linear-gradient(#5a3436, #5a3436) center / 4px 100% no-repeat; }
#gf .quick { display: flex; justify-content: center; gap: 6px; } #gf .quick button { flex: 1 1 0; min-height: 42px; padding: 3px 4px; font-size: 16px; border: 3px solid #5a3436; border-radius: 15px; background: #fff; } #gf .quick [aria-pressed=true] { background: #ffe27a; }
#gf .log { background: #fff; border: 3px solid #f3dcc0; border-radius: 18px; padding: 8px 12px 9px; text-align: left; display: grid; gap: 4px; }
#gf .log ul { list-style: none; padding: 0; display: grid; gap: 3px; font-size: 15px; } #gf .log li { display: grid; grid-template-columns: 1fr auto auto; gap: 10px; } #gf .log li span { overflow-wrap: anywhere; } #gf .log li b { font-weight: 400; color: #2b7d73; } #gf .log li b.out { color: #a3223a; } #gf .log li small { font-size: 13px; line-height: 21px; }
#gf .rule { text-align: left; padding: 0 4px 0 1.35em; display: grid; gap: 4px; font-size: 15px; } #gf .rule b { font-weight: 400; background: #ffe27a; border-radius: 7px; padding: 0 6px; user-select: text; -webkit-user-select: text; }
#gf .say:empty { display: none; } #gf .say { text-align: center; } #gf .say.bad { color: #b3283f; }
#gf .pair { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 10px; }
#gf .b { width: 100%; font-size: 20px; line-height: 1.2; padding: 8px 10px 11px; min-height: 50px; color: #fff; border: 3.5px solid #5a3436; border-radius: 20px; background: #ff7d8c; box-shadow: inset 0 -5px 0 #e25a6d, 0 3px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); overflow-wrap: anywhere; } #gf .b:active { transform: translateY(2px); } #gf .b:disabled { opacity: .55; }
#gf .b.no { color: #5a3436; background: #fff; box-shadow: inset 0 -5px 0 #f1e2cf, 0 3px 0 #5a3436; text-shadow: none; }
#gf .lid { transform-origin: 20px 44px; } #gf .heart { opacity: 0; transform-origin: 60px 50px; }
#gf .hop svg { animation: gfhop 1.3s ease-in-out infinite; } @keyframes gfhop { 0%, 60%, 100% { transform: none; } 15%, 45% { transform: rotate(-4deg); } 30% { transform: rotate(4deg) translateY(-4px); } }
#gf .pop .lid { animation: gflid .5s .25s ease-out forwards; } @keyframes gflid { to { transform: rotate(-24deg) translate(-7px, -11px); } }
#gf .pop .heart { animation: gfheart 1.5s calc(.4s + var(--d)) ease-out infinite; } @keyframes gfheart { 0% { opacity: 0; transform: translateY(12px) scale(.4); } 25% { opacity: 1; } 100% { opacity: 0; transform: translate(var(--x), -46px) scale(1.1); } }
@media (max-height: 540px) { #gf svg { width: 74px; height: 70px; } #gf .ask svg { display: none; } #gf .b { font-size: 18px; min-height: 44px; } }
@media (prefers-reduced-motion: reduce) { #gf .hop svg, #gf .pop .heart { animation: none; } }
`;
const HEART = 'M0 5C-9-2-6-9-2.6-9-1-9 0-7.6 0-6.6 0-7.6 1-9 2.6-9 6-9 9-2 0 5z';
const BOX = `<svg viewBox="0 0 120 113" aria-hidden="true" stroke="#5a3436" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
  ${[[-22, 0], [4, .35], [24, .7]].map(([x, d]) => `<g class="heart" style="--x:${x}px;--d:${d}s"><path transform="translate(${60 + x / 2} 46) scale(1.5)" d="${HEART}" fill="#ff7d8c" stroke-width="2.4"/></g>`).join('')}
  <path d="M20 52h80v46a9 9 0 0 1-9 9H29a9 9 0 0 1-9-9z" fill="#ffb3c0"/><path d="M52 54h16v52H52z" fill="#ffe27a"/>
  <g class="lid"><path d="M60 30C48 8 28 10 31 22c2 8 18 9 29 8zM60 30c12-22 32-20 29-8-2 8-18 9-29 8z" fill="#ffe27a"/><rect x="12" y="32" width="96" height="22" rx="8" fill="#ff8fa0"/><path d="M51 33h18v20H51z" fill="#ffe27a"/></g>
</svg>`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const uuid = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16));

let box = null, back = null, step = 'find', busy = false, news = [];
let id = '', friend = '', amount = 0, key = ''; // 받는 사람 아이디와 닉네임, 보낼 포인트, 이 선물의 번호(다시 눌러도 같은 번호라 한 번만 가요)
const $ = (q) => box.querySelector(q);
const can = () => Math.floor((Shop.purse()?.can || 0) / GIFT.unit) * GIFT.unit;

function build() {
  if (box) return;
  document.head.append(el('style', '', CSS));
  box = el('section'); box.id = 'gf'; box.hidden = true;
  box.innerHTML = `<div class="win" tabindex="-1" role="dialog" aria-modal="true" aria-labelledby="gf-t">
    <header><h2 id="gf-t"></h2><button type="button" class="x" aria-label="닫기"></button></header>
    <div class="bd">
      <div class="ask">
        ${BOX}
        <p class="have"></p>
        <form class="form" id="gf-f"><input name="friend" aria-label="친구 아이디" placeholder="친구 아이디" maxlength="16" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search"></form>
        <div class="pal"><p><span></span><small></small></p>
          <div class="step"><button type="button" class="down" aria-label="줄이기"><i></i></button><output></output><button type="button" class="up" aria-label="늘리기"><i></i></button></div>
          <div class="quick"></div></div>
        <div class="log"><h3>주고받은 선물</h3><ul></ul></div>
        <ul class="rule"><li class="my">내 아이디: <b></b><br>친구에게 알려 주면 선물을 받을 수 있어요.</li><li>게임해서 모은 포인트만 보낼 수 있어요. 가입 선물과 받은 선물은 다시 보낼 수 없어요.</li><li>하루에 ${GIFT.day}포인트까지 보내고, ${GIFT.day}포인트까지 받을 수 있어요.</li></ul>
      </div>
      <div class="pane">${BOX}<p class="big"></p><p class="sub"></p></div>
    </div>
    <footer><p class="say" role="status" aria-live="polite"></p><div class="pair"><button type="button" class="b no">다시 고르기</button><button type="button" class="b yes"></button></div></footer>
  </div>`;
  document.body.append(box);
  $('.x').onclick = close; $('.yes').onclick = next; $('.no').onclick = () => { step = 'pick'; paint(); };
  $('form').onsubmit = (e) => { e.preventDefault(); if (step === 'find') next(); };
  $('input').oninput = () => { if (step === 'pick') { step = 'find'; paint(); } say(''); };
  $('.down').onclick = () => set(amount - GIFT.unit); $('.up').onclick = () => set(amount + GIFT.unit);
  box.addEventListener('pointerdown', (e) => { if (e.target === box) close(); });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  Shop.watch(() => { if (!box.hidden && step !== 'done' && step !== 'news') paint(); });
}
function show(s) { build(); if (box.hidden) back = document.activeElement; step = s; busy = false; say(''); box.hidden = false; paint(); $('.bd').scrollTop = 0; $(s === 'news' ? '.win' : '.x').focus({ preventScroll: true }); } // 저절로 뜬 창은 ✕에 테두리가 보이지 않게
function close() { if (busy) return; if (step === 'news') seen(); box.hidden = true; back?.focus?.({ preventScroll: true }); }
function say(t, bad) { $('.say').textContent = t; $('.say').classList.toggle('bad', !!bad); }
function set(n) { amount = Math.max(GIFT.unit, Math.min(n, can())); key = uuid(); say(''); paint(); }

export function open() {
  if (!Account.signedIn()) return Account.open();
  id = friend = ''; build(); $('input').value = ''; $('.log').hidden = true; show('find');
  Account.refresh().catch(() => {}); // 보낼 수 있는 포인트를 새로
  history();
}
function history() {
  Account.call('playroom_gift_box', { seen: null }).then((list) => {
    $('.log').hidden = !list?.length;
    $('.log ul').replaceChildren(...(list || []).slice(0, 5).map((g) => {
      const li = el('li'), d = new Date(g.at); li.append(el('span', '', g.out ? `${g.name}에게` : `${g.name}에게서`), el('b', g.out ? 'out' : '', `${g.out ? '-' : '+'}${g.points}`), el('small', '', `${d.getMonth() + 1}/${d.getDate()}`)); return li;
    }));
  }).catch(() => {});
}
function paint() {
  const n = can(), none = n < GIFT.unit, asking = step === 'find' || step === 'pick', me = Account.login();
  $('#gf-t').textContent = step === 'news' ? '선물이 왔어요!' : '포인트 선물하기';
  $('.ask').hidden = !asking; $('.pane').hidden = asking; $('.no').hidden = step !== 'sure';
  $('.have').replaceChildren(...(none ? ['지금은 보낼 수 있는 포인트가 없어요. 게임하면 쌓여요!'] : [el('b', '', `${n}포인트`), '까지 보낼 수 있어요']));
  $('.form').hidden = none; $('.my').hidden = !me; $('.my b').textContent = me;
  $('.pal').hidden = step !== 'pick' || none;
  $('.pal span').textContent = `${friend}에게`; $('.pal small').textContent = `아이디 ${id}`;
  if (step === 'pick') amount = Math.max(GIFT.unit, Math.min(amount, n));
  $('output').textContent = `${amount}포인트`; $('.down').disabled = amount <= GIFT.unit; $('.up').disabled = amount >= n;
  $('.quick').replaceChildren(...[...new Set([10, 50, 100, n])].filter((x) => x <= n).sort((a, b) => a - b).map((x) => { const b = el('button', '', x === n ? '최대' : x); b.type = 'button'; b.setAttribute('aria-pressed', x === amount); b.onclick = () => set(x); return b; }));
  const p = $('.pane'); p.classList.toggle('hop', step === 'sure'); p.classList.toggle('pop', step === 'done' || step === 'news');
  const big = (...a) => $('.big').replaceChildren(...a), em = (t) => el('em', '', t);
  if (step === 'sure') { big(em(friend), '에게 ', em(`${amount}포인트`), '를 보낼까요?'); $('.sub').textContent = `아이디 ${id}. 보낸 포인트는 되돌릴 수 없어요.`; }
  if (step === 'done') { big(em(friend), '에게 ', em(`${amount}포인트`), '를 보냈어요!'); $('.sub').textContent = `내 포인트는 ${Shop.purse()?.points ?? 0}포인트 남았어요.`; }
  if (step === 'news') {
    big(...news.slice(-4).flatMap((g, i) => [...(i ? [el('br')] : []), em(g.name), '에게서 ', em(`${g.points}포인트`), '를 받았어요!']));
    $('.sub').textContent = `${news.length > 1 ? `모두 ${news.length}번, ${news.reduce((s, g) => s + g.points, 0)}포인트예요. ` : ''}이제 ${Shop.purse()?.points ?? 0}포인트가 있어요.`;
  }
  const y = $('.yes'); y.disabled = busy;
  y.textContent = busy ? (step === 'find' ? '찾는 중…' : '보내는 중…') : asking && none ? '알겠어요' : { find: '친구 찾기', pick: `${amount}포인트 선물하기`, sure: '보내기', done: '좋아요', news: '고마워요!' }[step];
  $('.no').disabled = busy;
}
const WHY = {
  none: '그런 아이디가 없어요. 똑같이 적었는지 봐 주세요.', self: '내 아이디예요. 친구 아이디를 적어 주세요.', slow: '오늘은 너무 여러 번 찾았어요. 내일 다시 해 주세요.',
  short: '보낼 수 있는 포인트보다 많아요.', full: `친구가 오늘 받을 수 있는 ${GIFT.day}포인트가 거의 찼어요. 줄이거나 내일 보내 주세요.`, bad: `${GIFT.unit}포인트씩 보낼 수 있어요.`, login: '다시 로그인해 주세요.',
};
async function next() {
  if (busy) return;
  if (step === 'done' || step === 'news' || can() < GIFT.unit) return close();
  if (step === 'pick') { step = 'sure'; say(''); paint(); $('.bd').scrollTop = 0; return; }
  const typed = $('input').value.normalize('NFC').trim().toLowerCase(), finding = step === 'find';
  if (finding && !/^[a-z0-9_]{4,16}$/.test(typed)) return say('친구 아이디를 적어 주세요. 영어와 숫자로 4~16자예요.', true);
  busy = true; say(''); paint();
  let err = '';
  try {
    const r = await Account.call(...(finding ? ['playroom_friend', { login: typed }] : ['playroom_gift', { id: key, login: id, amount }]));
    if (r.err) { err = WHY[r.err] || WHY.bad; if (r.err === 'short') Account.refresh().catch(() => {}); }
    else if (finding) { document.activeElement?.blur?.(); id = typed; friend = r.name; step = 'pick'; amount = Math.min(50, can()); key = uuid(); } else { Shop.take(r); step = 'done'; }
  } catch (e) {
    err = WHY[e.message] || (finding ? '인터넷 연결을 확인해 주세요.' : '연결이 끊겼어요. 다시 눌러도 두 번 보내지지 않아요.');
  }
  busy = false; paint(); say(err, true);
  if (step === 'pick') $('.pal').scrollIntoView({ block: 'nearest' });
}

// ───────────── 받은 선물 ─────────────
export function arrive() {
  const w = Shop.purse();
  if (!w?.gifts?.length || (box && !box.hidden)) return;
  news = w.gifts; show('news');
}
function seen() {
  const last = news.at(-1).at, w = Shop.purse();
  if (w) Shop.take({ ...w, gifts: [] });
  Account.call('playroom_gift_box', { seen: last }).catch(() => {}); // 못 적었으면 다음에 한 번 더 알려 줘요
}
