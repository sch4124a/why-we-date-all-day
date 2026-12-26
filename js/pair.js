// 둘이 할 때의 "준비 완료"와, 다음 판에 누가 무엇을 맡는지 크게 보여 주기예요. 둘이 하는 게임이 모두 같이 써요 (사용자 요청).
// - 대기실과 결과 화면에서 두 사람이 모두 "준비 완료"를 눌러야 판이 시작돼요. 역할, 캐릭터, 맵이 바뀌면 다시 눌러요.
// - 결과 화면 아래에는 다음 판의 나와 상대가 늘 보이고, 역할이 바뀌면 큰 카드로 한 번 더 알려 줘요. 혼자 할 때도 같아요.
//
//   const pair = pairUp({
//     duo: () => duo,                방 { room, peer }. 혼자 하면 null
//     screen: () => screen, busy,    busy()는 판이 돌아가는 동안 true
//     role: () => …,                 다음 판에 내가 맡을 역할. other(역할)은 상대가 맡아요
//     other, name: (역할) => '뽀글이', job: (역할) => '볼을 깨물러 가요',
//     who: (역할) => '승무원',        역할과 캐릭터를 따로 고르는 게임만
//     key: () => …,                  이번 자리(역할, 맵)를 적은 글자. 두 휴대폰에서 똑같아야 해요
//     begin,                         방장 휴대폰에서 둘 다 준비했을 때 불러요
//     tell, last: () => 시작 메시지,  방장이 지금 자리와 시작 신호를 다시 보낼 때
//     pack: () => ({…}), got: (m) => …  준비할 때 같이 보낼 것 (방구 피하기의 음식)
//     draw: (canvas, 역할, 나인지, t) => …
//   });
//   syncLobby() 끝과 결과 화면을 열 때 pair.sync(), 판을 시작할 때 pair.clear(), onMsg 맨 앞에 if (pair.msg(m)) return;, frame에 pair.frame(t)
//   대기실의 #lobby-start와 결과 화면의 #again은 pair.toggle()을 불러요. 글자는 여기서 바꿔요.
import { sfx } from './audio.js';

const CSS = `
.who .mine small { width: max-content; max-width: 100%; padding: 1px 13px 2px; background: #ff7d8c; color: #fff; border-radius: 99px; font-size: 16px; text-shadow: 0 1px 0 rgba(90, 52, 54, .4); }
.who > div { position: relative; }
.who .ok::after { content: '준비 완료!'; position: absolute; top: -9px; right: -5px; padding: 1px 9px 2px; background: #59c3b5; color: #fff; border: 2.5px solid #5a3436; border-radius: 99px; font-size: 15px; line-height: 1.35; rotate: 4deg; animation: pn-ok .3s cubic-bezier(.3, 1.7, .5, 1); z-index: 1; }
@keyframes pn-ok { from { scale: .3; opacity: 0; } }
.btn.wait { background: #fff; color: #5a3436; text-shadow: none; box-shadow: inset 0 -5px 0 #f1e2cf, 0 4px 0 #5a3436; }
.btn.now { animation: pn-now 1s ease-in-out infinite; }
@keyframes pn-now { 50% { translate: 0 -3px; filter: brightness(1.07); } }
.nx { display: grid; grid-template-columns: 1fr 1fr; gap: 9px 8px; }
.nx p { grid-column: 1 / -1; margin: 0; text-align: center; font-size: 15px; line-height: 1.3; min-height: 1.3em; }
.nx > div { display: grid; grid-template-columns: 44px minmax(0, 1fr); align-items: center; gap: 7px; padding: 4px 6px 4px 5px; background: #fff; border: 3px solid #f1e2cf; border-radius: 18px; text-align: left; }
.nx .me { background: #fff0f1; border-color: #ff7d8c; }
.nx i { display: block; width: 44px; height: 44px; overflow: hidden; border-radius: 13px; background: #fdeed9; } .nx .me i { background: #ffdfe2; }
.nx canvas { width: 88px; height: 88px; display: block; margin: -14px 0 0 -22px; }
.nx small { display: block; font-size: 13.5px; line-height: 1.2; white-space: nowrap; } .nx b { display: block; font-weight: 400; font-size: 18px; line-height: 1.2; white-space: nowrap; }
.nx .me small { color: #c94a5c; }
.nx .ok small { width: max-content; padding: 0 8px 1px; background: #59c3b5; color: #fff; border-radius: 99px; animation: pn-ok .3s cubic-bezier(.3, 1.7, .5, 1); }
.nx.flip .me { animation: pn-l .42s cubic-bezier(.3, 1.4, .5, 1); } .nx.flip .you { animation: pn-r .42s cubic-bezier(.3, 1.4, .5, 1); }
@keyframes pn-l { from { translate: calc(100% + 8px) 0; } } @keyframes pn-r { from { translate: calc(-100% - 8px) 0; } }
#result footer .row .btn { white-space: nowrap; padding-inline: 3px; font-size: min(16px, 4vw); }
#pn { position: fixed; inset: 0; z-index: 10; display: grid; place-items: center; padding-bottom: 12vh; pointer-events: none; transition: opacity .25s; } #pn[hidden] { display: none; } #pn.off { opacity: 0; }
#pn > div { display: grid; justify-items: center; min-width: 236px; max-width: calc(100vw - 40px); padding: 14px 22px 17px; background: #fff8ec; color: #5a3436; border: 5px solid #ff7d8c; outline: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 14px 34px rgba(90, 52, 54, .4); text-align: center; animation: pn-in .45s cubic-bezier(.25, 1.6, .45, 1); }
@keyframes pn-in { from { translate: 0 44px; opacity: 0; } }
#pn canvas { width: 190px; height: 142px; display: block; }
#pn small { font-size: 18px; line-height: 1.25; } #pn b { font-weight: 400; font-size: 37px; line-height: 1.2; color: #f05f72; } #pn span { font-size: 18px; line-height: 1.3; }
@media (max-width: 350px) { .nx > div { grid-template-columns: 36px minmax(0, 1fr); gap: 5px; padding: 3px 4px; } .nx i { width: 36px; height: 40px; } .nx canvas { margin-left: -26px; } .nx b { font-size: 16.5px; } }
@media (max-height: 480px) { #pn { padding-bottom: 0; } #pn canvas { height: 108px; } #pn b { font-size: 31px; } }
@media (prefers-reduced-motion: reduce) { .who .ok::after, .nx .ok small, .btn.now, .nx.flip > div, #pn > div { animation: none !important; } }
`;
const el = (tag, cls = '', ...kids) => { const e = document.createElement(tag); e.className = cls; e.append(...kids); return e; };

export function pairUp(o) {
  document.head.append(el('style', '', CSS));
  const $ = (q) => document.querySelector(q), foe = o.foe || '친구';
  let me = false, you = false, was = { duo: null, key: '', role: '', who: '' }, met = 0;

  // 결과 화면의 다음 판 칸: 왼쪽이 늘 나
  const cell = (cls) => { const c = el('div', cls, el('i', '', el('canvas')), el('span', '', el('small'), el('b'))); return { box: c, cv: c.querySelector('canvas'), tag: c.querySelector('small'), name: c.querySelector('b') }; };
  const word = el('p'), mine = cell('me'), them = cell('you'), next = el('div', 'nx', word, mine.box, them.box);
  word.setAttribute('aria-live', 'polite'); $('#result footer').prepend(next);
  // 역할이 바뀌었을 때 잠깐 뜨는 큰 카드. 누르는 것을 막지 않아요
  const big = { cv: el('canvas'), top: el('small'), name: el('b'), job: el('span') }, card = el('div', '', el('div', '', big.cv, big.top, big.name, big.job));
  card.id = 'pn'; card.hidden = true; card.setAttribute('role', 'status'); document.body.append(card);
  let timers = [];
  function news(face) { // face: 역할은 그대로이고 캐릭터만 바뀌었을 때
    const r = o.role(), who = o.who?.(r); timers.forEach(clearTimeout);
    big.top.textContent = '이번에는 내가'; big.name.textContent = `${face ? who : o.name(r)}!`; big.job.textContent = face ? `${o.name(r)}, ${o.job(r)}` : who ? `${who}, ${o.job(r)}` : o.job(r);
    card.classList.remove('off'); card.hidden = true; void card.offsetWidth; card.hidden = false; sfx.dress();
    timers = [setTimeout(() => card.classList.add('off'), 1900), setTimeout(shut, 2150)];
  }
  function shut() { timers.forEach(clearTimeout); card.hidden = true; }

  const open = () => ['lobby', 'result', ...(o.screens || [])].includes(o.screen()) && !o.busy(); // 준비를 누를 수 있는 화면
  const here = () => !!o.duo()?.peer;
  const seat = () => { const duo = o.duo(), role = o.role(); return { duo, key: duo?.peer ? o.key() : '', role, who: o.who?.(role) || '' }; };
  function sync() { // 사람, 역할, 맵이 바뀌면 준비를 처음부터 다시 해요
    const now = seat(), { duo, key, role, who } = now, same = was.duo === duo;
    if (!same || key !== was.key) me = you = false;
    if (key && !(same && was.key)) met = performance.now();
    const turned = role !== was.role, moved = same && was.role && (turned || who !== was.who) && (!duo || (key && was.key && performance.now() - met > 1000)); // 처음 만나서 자리를 정한 것은 빼요
    was = now;
    if (moved && open()) { next.classList.remove('flip'); void next.offsetWidth; if (turned) next.classList.add('flip'); news(!turned); }
    paint();
  }
  function paint() {
    const duo = o.duo(), on = here(), r = o.role(), go = $('#lobby-start'), again = $('#again');
    const say = me ? `${foe}를 기다려요…` : you ? `${foe}는 준비 끝! ${o.turn || '나만 누르면 시작해요'}` : o.ask || '둘 다 준비 완료를 누르면 시작해요';
    if (on) $('#lobby-msg').textContent = say;
    word.textContent = !duo ? '다음 판은 이렇게 해요' : on ? say : `${foe}가 나갔어요`;
    for (const [c, role, tag, ok] of [[mine, r, '나', me], [them, o.other(r), duo ? foe : '컴퓨터', you]]) { c.tag.textContent = on && ok ? '준비 완료!' : o.who ? `${tag} (${o.who(role)})` : tag; c.name.textContent = o.name(role); }
    mine.box.classList.toggle('ok', on && me); them.box.classList.toggle('ok', on && you);
    for (const role of [r, o.other(r)]) $('#seat-' + role).classList.toggle('ok', on && (role === r ? me : you));
    for (const b of [go, again]) { b.classList.toggle('wait', on && me); b.classList.toggle('now', on && you && !me); }
    const press = me ? '준비 취소' : o.press || '준비 완료';
    go.textContent = press; again.textContent = !duo ? '한 판 더!' : on ? press : '방에서 기다리기';
  }
  const tell = () => o.duo().room.send({ t: 'rdy', on: +me, k: o.key(), ...(me ? o.pack?.() : null) });
  function set(v) { if (!here() || me === v) return; me = v; tell(); paint(); check(); }
  function check() { if (me && you && here() && o.duo().room.lead && !o.busy()) o.begin(); }
  function msg(m) { // 상대가 준비했는지. 지난 자리에서 누른 것은 치지 않아요
    if (m.t !== 'rdy') return false;
    const lead = o.duo().room.lead, on = !!m.on;
    if (o.busy()) { if (on && lead && m.k === o.key() && o.last()) o.duo().room.send(o.last()); return true; } // 시작 신호를 놓친 상대에게 한 번 더
    if (m.k !== o.key()) { if (lead) o.tell(); return true; }
    if (on) o.got?.(m);
    if (you !== on) { you = on; if (on && open()) sfx.item(); paint(); }
    check(); return true;
  }
  setInterval(() => { if (here() && open()) tell(); }, 1500); // 중간에 사라졌을까 봐 가끔 다시 말해 줘요
  document.addEventListener('click', (e) => { if (me && e.target.closest('.fit, [data-shop], #res-fit')) set(false); }, true); // 옷을 갈아입는 동안에는 준비를 풀어요

  return {
    sync, msg, set, shut, toggle: () => set(!me), ready: () => me, friend: () => you,
    clear() { me = you = false; was = seat(); shut(); paint(); },
    frame(t) {
      if (o.screen() === 'result') { const r = o.role(); o.draw(mine.cv, r, true, t); o.draw(them.cv, o.other(r), false, t); }
      if (!card.hidden) o.draw(big.cv, o.role(), true, t);
    },
  };
}
