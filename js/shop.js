// 아이템 샵. 포인트와 산 물건은 모든 게임이 같이 쓰고, 차림은 게임마다 따로 골라요 (사용자 결정).
// 첫 화면의 샵은 구경하고 사고, 고른 차림을 '모든 게임에 입기'로 한 번에 입히는 곳 (사용자 요청),
// 게임 시작 전의 샵은 그 게임의 효과를 보면서 그 게임의 차림만 고르는 곳이에요.
// 물건 목록과 규칙은 goods.js, 포인트와 산 물건은 서버(supabase/playroom-shop.sql)에 있어요.
//
//   import * as Shop from './shop.js';
//   Shop.mount(자리, { game: 'fart', who: () => 'man' })   시작 카드나 대기실에 넣는 차림 고르기 줄. 역할이 바뀌면 돌려받은 함수를 불러요.
//                                 이 페이지의 게임도 여기서 정해져서, 아래 kit은 그 게임의 차림이에요
//                                 역할마다 효과가 다른 게임은 role: () => 지금 역할 도 같이 넘겨요 (goods.js TIPS의 roles). effect: true면 옷의 효과도 한 줄 보여요
//   Shop.watch(() => …)           차림이나 포인트가 바뀔 때마다 불러 줘요 (상대에게 새 차림을 보낼 때)
//   Shop.kit('man')               이 게임에서 입으려고 골라 둔 차림 { wear: 'lion', props: ['shoes'] }. 늘 가진 것만, 예산 안에서
//   Shop.check('man', 받은 차림)   상대가 보낸 차림을 규칙에 맞게 고쳐요
//   Shop.randomKit('man')         컴퓨터 상대의 차림
//   Shop.badge(자리)              첫 화면의 샵 버튼 (포인트 표시)
//   Shop.open({ game, who, role })      샵 창 열기. game이 없으면 첫 화면의 샵, who가 없으면 두 옷장 모두
//                                 step: { title, label, go, back } 를 넘기면 시작 순서의 한 단계가 돼요. 아래 버튼이 늘 label이고, ✕는 back (방구 피하기: 옷 고르기, 그다음 음식)
//   Shop.shut()                   샵 창 닫기 (친구가 나가거나 판이 시작될 때)
//   Shop.guide()                  포인트가 언제 얼마나 쌓이는지 설명표 열기
import * as Account from './account.js';
import { drawMan, drawCrew, shadow, manHead, crewHead } from './art.js';
import { propIcon } from './props.js';
import { BUDGET, EARN, HAIRS, PROPS, TIPS, barefoot, hairOf, side, wears, wearOf, propOf, wearId, costOf, check, randomKit, tipOf } from './goods.js';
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
export const purse = () => wallet; // 내 지갑 { points, today, owned, kit, can(지금 선물할 수 있는 포인트), gifts(아직 못 본 선물) }
export function take(w) { wallet = w; ls.set('wallet', w); Account.keep(w); changed(); } // 서버가 돌려준 새 지갑
const gift = () => import('./gift.js').then((m) => m.open()), giving = () => wallet?.can != null; // 서버에 선물 기능이 아직 없으면 버튼을 숨겨요
// 물건 하나로 모아 보기. id는 서버에 남는 이름
const goodsOf = (who) => [
  ...wears(who).map((o) => ({ ...o, id: wearId(who, o.k), type: 'wear' })),
  ...PROPS.map((p) => ({ ...p, id: p.k, type: 'prop' })),
];
const priceOf = Object.fromEntries(['man', 'girl'].flatMap(goodsOf).map((x) => [x.id, x.was ?? x.price]));
const own = (id) => !priceOf[id] || (wallet?.owned?.[id] || 0) >= priceOf[id]; // 가격표보다 덜 낸 영수증은 치지 않아요. 값이 오른 옷은 예전 값(was)만 냈어도 가진 거예요

const FIRST = { man: { wear: 'bunny', props: ['clover', 'band'] }, girl: { wear: 'bowler', props: ['clover', 'band'] } }, SIDES = ['man', 'girl'];
// 차림은 게임마다 따로 적어 둬요: { man, girl, 게임 id: ['뽀글이 옷 소품 소품', '여자친구 옷 소품'], … } (서버가 1000자까지만 받아서 짧게 적어요)
// man과 girl은 마지막으로 고른 차림이에요. 랭킹 시상대에 보이고, 한 번도 고른 적 없는 게임(새 게임)의 처음 차림이 돼요
// hair는 여자친구 머리 모양이에요. 힘이 없는 꾸미기라 게임마다 고르지 않고 한 번에 모두 바뀌어요. kit()으로 받을 때 props에 같이 담겨요
let kits = { ...FIRST, ...ls.get('kit') }, here = '', sendT = 0;
const bare = (k) => ({ wear: k.wear, props: k.props.filter(propOf) }), pack = (k) => [k.wear, ...bare(k).props].join(' '), unpack = (t) => { const [wear, ...props] = t.split(' '); return { wear, props }; };
const chosen = (who, g) => { const t = kits[g]?.[SIDES.indexOf(side(who))]; return typeof t === 'string' ? unpack(t) : kits[side(who)]; };
export const kit = (who, g = here) => { const k = chosen(who, g); return check(who, { ...k, props: [...(k?.props || []), kits.hair] }, own); };
function setKit(who, k, g) {
  const all = Object.fromEntries(Object.keys(TIPS).map((x) => [x, SIDES.map((w) => pack(x === g && w === side(who) ? k : check(w, chosen(w, x))))])); // 다른 게임의 차림은 지금 그대로 붙잡아 둬요
  kits = { ...kits, ...all, [side(who)]: bare(k) }; keepKits();
}
// 첫 화면 샵: 고른 차림 k를 모든 게임에 한 번에 입혀요. 다른 옷장은 게임마다 고른 그대로 둬요
const sig = (k) => [k.wear, ...bare(k).props.sort()].join(' '), GAMES = Object.keys(TIPS);
const everywhere = (w, k) => ['', ...GAMES].every((g) => sig(kit(w, g)) === sig(k));
function setAll(w, k) {
  kits = { ...kits, ...Object.fromEntries(GAMES.map((g) => [g, SIDES.map((x) => pack(x === w ? k : check(x, chosen(x, g))))])), [w]: bare(k) }; keepKits();
}
export const hair = () => (kits.hair ? [kits.hair] : []); // 첫 화면과 게임 제목 그림에서 drawCrew의 props로 넘겨요
function setHair(k) { kits = { ...kits, hair: k }; keepKits(); }
function keepKits() { ls.set('kit', kits); ls.set('kit-new', 1); sendKit(); changed(); }
// 랭킹은 서버가 옷 이름만 내보내서, 머리 모양을 옷 이름 뒤에 붙여 보내요 ('crop+long'). 받을 때는 떼요 (rank.js도 같이 읽어요)
// 마지막으로 고른 차림과 같은 게임은 0으로 줄여 보내요 (읽을 때는 chosen이 그 차림으로 봐요). 모든 게임에 같은 옷을 입혀도 1000자를 넘지 않아요
const brief = (k) => Object.fromEntries(Object.entries(k).map(([g, v]) => [g, Array.isArray(v) ? v.map((t, i) => (t === pack(k[SIDES[i]]) ? 0 : t)) : v]));
const toServer = (k) => ({ ...brief(k), girl: { ...k.girl, wear: (k.girl?.wear || '') + (k.hair ? k.hair.replace('hair-', '+') : '') } });
const fromServer = (k) => ({ ...k, ...(k.girl && { girl: { ...k.girl, wear: String(k.girl.wear || '').split('+')[0] } }) });
function sendKit() {
  clearTimeout(sendT);
  if (wallet && Account.signedIn()) sendT = setTimeout(() => { const k = kits; Account.call('playroom_dress', { kit: toServer(k) }).then(() => { if (k === kits) ls.set('kit-new', null); }).catch(() => {}); }, 1000);
}

Account.on((me) => {
  if (me?.wallet) {
    const first = !wallet; wallet = me.wallet; ls.set('wallet', wallet);
    // 차림은 계정에도 적어 둬요. 이 휴대폰에서 방금 바꾼 것이 없으면 계정에 적힌 차림을 입어요
    if (wallet.kit?.man && (first || !ls.get('kit-new'))) { kits = { ...(first ? FIRST : kits), ...fromServer(wallet.kit) }; ls.set('kit', kits); ls.set('kit-new', null); } else if (ls.get('kit-new')) sendKit();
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
function face(cv, who, { wear: k, props }) {
  const f = fit(cv); if (!f) return;
  const [g, w, h] = f;
  g.translate(w / 2, h * (k === 'bunny' ? 0.7 : 0.63)); (side(who) === 'man' ? manHead : crewHead)(g, h * (k === 'bunny' ? 0.23 : hairOf(props) ? 0.24 : 0.27), { wear: k, props, t: 0 });
}
function hairdo(cv, k) { const f = fit(cv); if (f) { f[0].translate(f[1] / 2, f[2] * 0.42); crewHead(f[0], f[2] * 0.26, { props: [k], t: 0, puff: 0.2 }); } }
function icon(cv, k) { const f = fit(cv); if (f) { f[0].translate(f[1] / 2, f[2] / 2); f[0].scale(f[2] / 34, f[2] / 34); propIcon(f[0], k); } }
function outfit(cv, who, k) { // 옷이 잘 보이게 몸까지
  const f = fit(cv); if (!f) return;
  const [g, w, h] = f, s = h / 121; g.translate(w / 2, h - 4 * s); g.scale(s, s);
  (side(who) === 'man' ? drawMan : drawCrew)(g, { t: 0, wear: k, props: [kits.hair], fx: 0.15 });
}

// ───────────── 샵 창 ─────────────
const CSS = `
#sh { position: fixed; inset: 0; z-index: 6; display: flex; justify-content: center; align-items: center; background: rgba(90, 52, 54, .36); color: #5a3436;
  padding: calc(10px + env(safe-area-inset-top, 0px)) 12px calc(12px + env(safe-area-inset-bottom, 0px)); font: 17px/1.4 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#sh[hidden], #sh [hidden], .shrow [hidden] { display: none !important; }
#sh *, .shrow * { box-sizing: border-box; margin: 0; }
#sh .c { width: min(100%, 400px); height: min(100%, 700px); padding: 14px 14px 12px; display: grid; grid-template-rows: auto auto auto 1fr auto; gap: 10px; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); overflow: hidden; }
#sh h2 { font-size: 24px; font-weight: 400; line-height: 1.2; } #sh .hd h2 { white-space: nowrap; }
#sh button, .shrow button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; touch-action: manipulation; }
#sh button:focus-visible, .shrow button:focus-visible { outline: 3px solid #2f6fd6; outline-offset: 2px; }
#sh .st .hd h2 { white-space: normal; font-size: 21px; line-height: 1.15; } #sh .hd { display: grid; grid-template-columns: minmax(0, 1fr) auto 44px; align-items: center; gap: 8px; padding-left: 6px; } @media (max-width: 350px) { #sh .hd h2 { font-size: 21px; } #sh .hd { padding-left: 2px; } }
#sh .pt { display: flex; align-items: center; gap: 7px; min-height: 40px; } #sh .pt b { font-weight: 400; } #sh .pt span { font-size: 15px; line-height: 1.2; color: #fff; background: #ff7d8c; border: 2px solid #5a3436; border-radius: 11px; padding: 2px 8px 3px; margin-right: -5px; } #sh .pt:active { translate: 0 2px; } #sh .pt:disabled { pointer-events: none; }
#sh .pt, .shbadge b { font-weight: 400; background: #ffe27a; border: 3px solid #5a3436; border-radius: 16px; padding: 2px 11px; font-variant-numeric: tabular-nums; }
#sh .x { grid-column: 3; } /* 모양은 win.js */
#sh .top { display: grid; grid-template-columns: 116px 1fr; gap: 12px; align-items: center; background: #dff3f0; border-radius: 22px; padding: 6px 12px 6px 6px; }
#sh .me { width: 116px; height: 124px; display: block; }
#sh .bud { display: grid; gap: 5px; }
#sh .pips { display: grid; grid-template-columns: repeat(${BUDGET}, 1fr); gap: 3px; }
#sh .pips i { height: 13px; border: 2px solid #5a3436; border-radius: 5px; background: #fff; }
#sh .pips i.on { background: #ff7d8c; } #sh .pips i.try { background: #ffd0d6; }
#sh .bud p { font-size: 15px; min-height: 2.8em; }
#sh .all { min-height: 42px; margin-top: 4px; padding: 3px 8px 6px; font-size: 18px; color: #fff; background: #ff7d8c; border: 3px solid #5a3436; border-radius: 17px; box-shadow: inset 0 -4px 0 #e25a6d, 0 3px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); white-space: nowrap; } #sh .all:active { transform: translateY(2px); }
#sh .all:disabled { color: inherit; font-size: 16px; background: #fff; border-color: #9fcfc8; box-shadow: none; text-shadow: none; transform: none; }
#sh .seg { display: grid; grid-template-columns: 1fr 1fr; border: 3px solid #5a3436; border-radius: 16px; overflow: hidden; background: #fff; }
#sh .seg button { min-height: 40px; } #sh .seg [aria-checked=true] { background: #ffe27a; }
#sh .list { overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; min-height: 0; padding: 3px 3px 0; touch-action: pan-y; }
#sh .mine button { scroll-margin-bottom: 46px; }
#sh .list section { border-radius: 20px; padding: 8px 8px 10px; background: #dff3f0; } #sh .list .buy { background: #ffefb4; border-top-left-radius: 0; border-top-right-radius: 0; padding-top: 2px; }
#sh .to { position: sticky; bottom: 0; z-index: 1; margin-top: 10px; padding: 0; } #sh .to button { width: 100%; text-align: left; padding: 6px 12px 5px; background: #ffefb4; border-radius: 20px 20px 0 0; } /* 살 것이 아래에 더 있는 줄 알게 늘 보여요. 누르면 내려가요 */
#sh h3 { font-size: 18px; font-weight: 400; padding: 0 4px; line-height: 1.3; } #sh h3 small { font-size: 14px; margin-left: 4px; opacity: .85; }
#sh h3 + .g { margin-top: 6px; } #sh .g + .g { margin-top: 9px; }
#sh .g .new { animation: shnew .7s ease-out; } @keyframes shnew { 0% { transform: scale(.7); } 45% { transform: scale(1.1); } 100% { transform: none; } }
#sh .g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; }
#sh .g button { position: relative; min-width: 0; padding: 4px 2px 6px; display: grid; justify-items: center; align-content: start; gap: 1px; background: #fff; border: 3px solid #f3dcc0; border-radius: 17px; font-size: 13.5px; line-height: 1.2; }
#sh .g canvas { width: 100%; height: 66px; display: block; } #sh .p { grid-template-columns: repeat(5, 1fr); gap: 5px; } #sh .p canvas { height: 44px; } #sh .p button { font-size: 12.5px; }
#sh .g small { font-size: 13px; white-space: nowrap; padding: 1px 6px; border-radius: 9px; background: #f6e7d3; }
#sh .g .no small { background: #ffe27a; } #sh .g .no canvas { opacity: .62; }
#sh .g .on { border-color: #ff7d8c; background: #fff0f1; } #sh .g .on::after { content: ''; position: absolute; top: -5px; right: -4px; width: 22px; height: 22px; border-radius: 50%; border: 2px solid #5a3436; background: #ff7d8c url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 18 18'%3E%3Cpath d='M4.6 9.4l3 3 5.8-6.6' fill='none' stroke='%23fff' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center / 18px no-repeat; } /* 글자 ✓는 휴대폰마다 높이가 달라서 그림으로 */
#sh .g .sel { box-shadow: 0 0 0 3px #59c3b5; }
#sh .g em { display: none; font-style: normal; font-size: 14.5px; line-height: 1.25; color: #8a4a50; }
#sh .in .g { grid-template-columns: 1fr; gap: 6px; } #sh .in .g button { grid-template-columns: 46px 1fr auto; align-items: center; justify-items: start; gap: 9px; min-height: 58px; padding: 3px 9px 3px 6px; text-align: left; font-size: 16.5px; } /* 게임 안에서는 효과가 늘 보이게 한 줄에 하나씩 */
#sh .in .g canvas { width: 46px; height: 50px; } #sh .in .p canvas { height: 40px; } #sh .in .g em { display: block; } #sh .in .g small { font-size: 14px; } #sh .in .g:not(.h) .on small { margin-right: 9px; } #sh .in h3 small { display: block; margin: 0; } #sh .in .to small { display: inline; margin-left: 4px; }
#sh .list .hair { background: #ffe3e6; margin-bottom: 10px; } #sh .hair .h { grid-template-columns: repeat(3, 1fr); } #sh .hair .h button { display: grid; grid-template-columns: 1fr; justify-items: center; gap: 1px; padding: 3px 2px 6px; text-align: center; font-size: 15px; } #sh .hair .h canvas { width: 100%; height: 74px; }
#sh .in .hair h3 small { display: inline; margin-left: 4px; }
#sh .info p:empty { display: none; }
#sh .info { display: grid; gap: 7px; background: #fff; border: 3px solid #f3dcc0; border-radius: 20px; padding: 8px 12px 10px; }
#sh .info p { font-size: 15px; min-height: 1.4em; white-space: pre-line; max-height: 6.3em; overflow-y: auto; } /* 반 줄이 잘려 보여야 더 있는 줄 알아요 */ #sh .info b { font-weight: 400; font-size: 19px; }
#sh .b { width: 100%; font-size: 20px; padding: 8px 14px; min-height: 46px; border: 3.5px solid #5a3436; border-radius: 20px; background: #ff7d8c; color: #fff; box-shadow: inset 0 -5px 0 #e25a6d, 0 3px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); }
#sh .act { display: flex; gap: 9px; } #sh .act > * { flex: 1 1 0; min-width: 0; } #sh .act .how { flex: none; padding-inline: 9px; } #sh .act .b { padding-inline: 6px; white-space: nowrap; } #sh .how { display: flex; align-items: center; justify-content: center; line-height: 1.2; font-size: 16px; min-height: 46px; padding: 0 2px 3px; letter-spacing: -.3px; white-space: nowrap; background: #ffe27a; border: 3.5px solid #5a3436; border-radius: 20px; box-shadow: inset 0 -5px 0 #f0c94f, 0 3px 0 #5a3436; } #sh .how:active { transform: translateY(2px); }
#sh .b.go { background: #59c3b5; box-shadow: inset 0 -5px 0 #3a9d92, 0 3px 0 #5a3436; }
#sh .b:active { transform: translateY(2px); } #sh .b:disabled { opacity: .55; }
.shrow { width: 100%; } .shrow > button { width: 100%; display: grid; grid-template-columns: 48px 1fr auto; align-items: center; gap: 9px; text-align: left; padding: 3px 10px 3px 4px; background: #fff; border: 3px solid #5a3436; border-radius: 18px; box-shadow: inset 0 -4px 0 #f1e2cf; }
.shrow > button:active { transform: translateY(2px); } .shrow > button:disabled { opacity: .6; }
.shrow canvas { width: 48px; height: 48px; display: block; } .shrow span { font-size: 16px; line-height: 1.25; } .shrow small { display: block; font-size: 13.5px; } .shrow .fx { color: #c94a5c; } .shrow em { font-style: normal; font-size: 15px; padding: 5px 11px; border-radius: 13px; background: #ffe27a; }
.shbadge b { margin-left: 7px; padding: 0 8px; border-width: 2px; border-radius: 11px; font-size: 15px; }
#pg { position: fixed; inset: 0; z-index: 8; display: flex; justify-content: center; align-items: center; background: rgba(90, 52, 54, .42); color: #5a3436; padding: calc(12px + env(safe-area-inset-top, 0px)) 16px calc(16px + env(safe-area-inset-bottom, 0px)); font: 17px/1.4 Jua, "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; word-break: keep-all; }
#pg[hidden] { display: none; } #pg * { box-sizing: border-box; margin: 0; }
#pg .win { width: min(100%, 360px); margin: auto; background: #fff8ec; border: 4px solid #5a3436; border-radius: 30px; box-shadow: 0 7px 0 rgba(90, 52, 54, .35); }
#pg .bd { grid-auto-rows: max-content; } #pg h2 { font-size: 24px; font-weight: 400; line-height: 1.2; }
#pg h3 { font-size: 18px; font-weight: 400; line-height: 1.25; text-align: center; margin: 3px 0 -5px; }
#pg .tb { border: 3px solid #5a3436; border-radius: 20px; background: #fff; overflow: hidden; } /* 아이폰은 표 자체의 둥근 모서리를 자르지 못해서 바깥 상자가 잘라요 */
#pg table { width: 100%; border-collapse: separate; border-spacing: 0; } #pg thead th:first-child { border-top-left-radius: 16px; } #pg thead th:last-child { border-top-right-radius: 16px; }
#pg th, #pg td { padding: 7px 15px; font-weight: 400; text-align: left; } #pg thead th { background: #ffe27a; font-size: 15px; padding-block: 6px; } #pg tr + tr > *, #pg tbody > tr > * { border-top: 2px solid #f3dcc0; }
#pg td { text-align: right; white-space: nowrap; font-size: 19px; color: #a3223a; } #pg thead th + th { text-align: right; } #pg .ex table { table-layout: fixed; } #pg .ex td, #pg .ex thead th + th { text-align: center; padding-inline: 4px; } #pg small { display: block; font-size: 14px; }
#pg .day { background: #dff3f0; border-radius: 18px; padding: 9px 13px 11px; display: grid; gap: 6px; } #pg .bar { height: 14px; border: 2.5px solid #5a3436; border-radius: 9px; background: #fff; overflow: hidden; } #pg .bar i { display: block; height: 100%; background: #59c3b5; }
#pg ul { padding: 0 4px 0 1.35em; display: grid; gap: 4px; font-size: 15px; }
body:has(#pg:not([hidden])) #sh .c, body:has(#ac:not([hidden])) #sh .c { visibility: hidden; } /* 위에 창이 뜨면 테두리가 겹쳐 보이지 않게 샵은 잠깐 숨겨요 */
#pg .b { font: inherit; width: 100%; font-size: 20px; padding: 8px 14px; min-height: 48px; color: #fff; border: 3.5px solid #5a3436; border-radius: 20px; background: #ff7d8c; box-shadow: inset 0 -5px 0 #e25a6d, 0 3px 0 #5a3436; text-shadow: 0 2px 0 rgba(90, 52, 54, .45); cursor: pointer; touch-action: manipulation; } #pg .b:active { transform: translateY(2px); } #pg [hidden] { display: none; } #pg .two { display: flex; gap: 9px; } #pg .two > * { flex: 1 1 0; } #pg .give { color: #5a3436; background: #ffe27a; box-shadow: inset 0 -5px 0 #f0c94f, 0 3px 0 #5a3436; text-shadow: none; padding-inline: 6px; white-space: nowrap; }
@media (max-height: 720px) { #sh .c { gap: 7px; padding: 9px 11px; } #sh .top { grid-template-columns: 78px 1fr; padding: 3px 10px 3px 4px; } #sh .me { width: 78px; height: 82px; } #sh .info { padding: 6px 10px 8px; } #sh .b { min-height: 42px; font-size: 18px; } #sh .how { min-height: 42px; } }
@media (max-height: 540px) and (orientation: portrait) { #sh .to { position: static; } #sh .in .info .def, #sh .c:not(.in) .bud b { display: none; } #sh .all { min-height: 36px; margin-top: 1px; font-size: 16px; } #sh .c:not(.in) .top { grid-template-columns: 58px 1fr; } #sh .c:not(.in) .me { width: 58px; height: 60px; } #sh .info { gap: 4px; } #sh .info b { font-size: 17px; } #sh .info p { max-height: 3.3em; } }
@media (orientation: landscape) and (max-height: 480px) { #sh .c { width: min(100%, 760px); grid-template: auto auto 1fr / 1fr 1.25fr; } #sh .hd { grid-column: 1 / -1; } #sh .top { grid-column: 1; } #sh .seg { grid-column: 2; grid-row: 2; align-self: start; } #sh .list { grid-column: 2; grid-row: 2 / 4; margin-top: 54px; } #sh .c.one .list { margin-top: 0; } #sh .info { grid-column: 1; grid-row: 3; align-content: start; overflow-y: auto; } }
`;
let styled = false;
function style() { if (!styled) { styled = true; document.head.append(el('style', '', CSS)); } }
let box = null, who = 'man', game = '', role = '', pick = null, look = {}, before = null, busy = false, back = null, trying = null, raf = 0, step = null;
const $ = (s) => box.querySelector(s);
function build() {
  if (box) return;
  style();
  box = el('section'); box.id = 'sh'; box.hidden = true;
  box.innerHTML = `<div class="c" role="dialog" aria-modal="true" aria-labelledby="sh-t">
    <div class="hd"><h2 id="sh-t"></h2><button type="button" class="pt" aria-label=""><b></b><span>선물</span></button><button type="button" class="x" aria-label="닫기"></button></div>
    <div class="top"><canvas class="me" aria-hidden="true"></canvas><div class="bud"><b style="font-weight:400"></b><div class="pips" aria-hidden="true">${'<i></i>'.repeat(BUDGET)}</div><p aria-live="polite"></p><button type="button" class="all"></button></div></div>
    <div class="seg" role="radiogroup" aria-label="누구 옷장"></div>
    <div class="list">
      <section class="hair"><h3>머리 모양 <small>모든 게임에서 같이 바뀌어요</small></h3><div class="g h"></div></section>
      <section class="mine"><h3>내 옷장 <small></small></h3><div class="g w"></div><div class="g p"></div></section>
      <h3 class="to"><button type="button">포인트로 사기 <small>사면 내 옷장에 들어와요</small></button></h3>
      <section class="buy"><div class="g w"></div><div class="g p"></div></section>
    </div>
    <div class="info"><b></b><p></p><div class="act"><button type="button" class="how">포인트 모으는 법</button><button type="button" class="b"></button></div></div>
  </div>`;
  document.body.append(box);
  for (const w of ['man', 'girl']) { const b = el('button', '', NAME[w]); b.type = 'button'; b.setAttribute('role', 'radio'); b.dataset.w = w; b.onclick = () => { who = w; pick = trying = null; tiles(); }; $('.seg').append(b); }
  $('.x').onclick = close; $('.pt').onclick = gift; $('.all').onclick = dressAll; $('.to button').onclick = () => { const l = $('.list'), top = l.scrollTop + $('.buy').getBoundingClientRect().top - l.getBoundingClientRect().top - 44; l.scrollTo({ top, behavior: 'smooth' }); };
  box.addEventListener('pointerdown', (e) => { if (e.target === box && !step) close(); });
  box.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') close(); });
  watchers.add(() => { if (!box.hidden) paint(); });
}
export function open(o = {}) {
  if (box && !box.hidden && !o.game && !o.who) return; // 샵에서 가입하고 돌아왔으면 보던 그대로
  build(); back = document.activeElement;
  look = {}; before = null; game = o.game || ''; role = o.role; step = o.step || null; who = side(o.who || who); pick = trying = null;
  $('.seg').hidden = !!o.who; $('.c').classList.toggle('one', !!o.who); // 게임 안에서는 지금 맡은 역할만
  $('.c').classList.toggle('in', !!game); $('.c').classList.toggle('st', !!step); $('#sh-t').textContent = step ? step.title : game ? '차려입기' : '아이템 샵';
  $('.bud p').hidden = !game; $('.all').hidden = !!game; $('.mine small').textContent = game ? TIPS[game]?.note || '' : '모든 게임에서 입을 수 있어요';
  box.hidden = false; tiles(); $('.x').focus({ preventScroll: true });
  if (Account.signedIn()) Account.refresh(game || undefined).catch(() => {});
  cancelAnimationFrame(raf); loop();
}
export function shut() { if (!box) return; box.hidden = true; step = null; cancelAnimationFrame(raf); }
function close() { if (busy) return; const s = step; shut(); s ? s.back() : back?.focus?.({ preventScroll: true }); }
function next() { if (busy) return; const s = step; shut(); s.go(); }
function loop() { raf = requestAnimationFrame(loop); person($('.me'), who, trying || cur(), performance.now() / 1000, !!pick); }

// 가진 것은 '내 옷장'에, 아직 없는 것은 '포인트로 사기'에. 산 것은 산 차례대로 내 옷장 맨 뒤에 와요.
// 보이는 순서만 바꿔요. wardrobe.js의 순서는 통신에서 번호로 쓰니 그대로 둬요
let shown = '';
function arrange() {
  const got = ls.get('got') || [], when = (x) => (x.price ? 1 + got.indexOf(x.id) + 0.5 : 0), all = goodsOf(who), mine = all.filter((x) => own(x.id)).sort((a, b) => when(a) - when(b)), rest = all.filter((x) => !own(x.id)), sig = who + mine.map((x) => x.id);
  if (sig === shown) return;
  shown = sig;
  for (const [place, list] of [['.mine', mine], ['.buy', rest]]) for (const [cls, type] of [['.w', 'wear'], ['.p', 'prop']]) {
    const g = $(`${place} ${cls}`), some = list.filter((x) => x.type === type);
    g.append(...some.map((x) => box.querySelector(`[data-id="${x.id}"]`))); g.hidden = !some.length;
  }
  $('.buy').hidden = $('.to').hidden = !rest.length;
}
function tiles() { // 물건 칸 만들기
  for (const g of box.querySelectorAll('.g')) g.replaceChildren();
  shown = ''; $('.mine .w').append(...goodsOf(who).map((x) => {
    const b = el('button'), cv = el('canvas'); b.type = 'button'; b.dataset.id = x.id;
    const name = el('span', '', x.name); if (game) name.append(el('em', '', effect(x)));
    b.append(cv, name, el('small')); b.onclick = () => tap(x);
    return b;
  }));
  $('.hair').hidden = !!game && who !== 'girl'; $('.hair h3').firstChild.textContent = game ? '머리 모양 ' : '여자친구 머리 모양 '; // 첫 화면 샵에서는 뽀글이 쪽을 보고 있어도 맨 위에 보여요
  $('.h').append(...HAIRS.map((h) => { const b = el('button'), cv = el('canvas'); b.type = 'button'; b.dataset.hair = h.k; b.append(cv, el('span', '', h.name)); b.onclick = () => { if (who !== 'girl') { who = 'girl'; pick = trying = null; tiles(); } setHair(h.k); if (trying) trying = { ...trying, props: [...trying.props.filter(propOf), h.k] }; draw(); }; return b; }));
  paint(); $('.list').scrollTop = 0; draw();
}
function draw() {
  requestAnimationFrame(() => { for (const b of $('.h').children) hairdo(b.firstChild, b.dataset.hair); for (const x of goodsOf(who)) { const cv = box.querySelector(`[data-id="${x.id}"] canvas`); if (cv) x.type === 'wear' ? outfit(cv, who, x.k) : icon(cv, x.k); } });
}
const effect = (x) => tipOf(game, who, x.id, role) || (x.k ? '모양만 바뀌어요' : '기본 옷이에요');
// look: 첫 화면 샵에서 맞춰 보는 차림 { man, girl }. '모든 게임에 입기'를 누르기 전에는 어느 게임에도 남지 않아요
const cur = (w = who) => (game || !look[w] ? kit(w, game) : check(w, { ...look[w], props: [...look[w].props, kits.hair] }, own));
const left = () => SIDES.some((w) => look[w] && !everywhere(w, cur(w))); // 맞춰 보기만 하고 아직 안 입힌 차림이 있는지
const wear = (k) => { game ? setKit(who, k, game) : look[who] = bare(k); trying = null; };
const wearing = (x, k = cur()) => (x.type === 'wear' ? k.wear === x.k : k.props.includes(x.k));
const put = (x, k = cur()) => (x.type === 'wear' ? { ...k, wear: x.k } : { ...k, props: k.props.includes(x.k) ? k.props.filter((p) => p !== x.k) : [...barefoot(k.props, x.k), x.k] }); // 신발은 바꿔 신어요
const PILL = PROPS.find((p) => p.cost < 0); // 감기약
const show = (x) => requestAnimationFrame(() => box.querySelector(`[data-id="${x.id}"]`)?.scrollIntoView({ block: 'nearest' })); // 설명이 길어지거나 자리를 옮겨도 고른 것이 보이게
function tap(x) {
  pick = x; trying = wearing(x) ? null : put(x); before = null; show(x);
  if (own(x.id)) {
    const next = x.type === 'wear' && wearing(x) ? put(goodsOf(who)[0]) : put(x); // 입은 옷을 다시 누르면 벗어요
    if (costOf(who, next) <= BUDGET) wear(next); else trying = next; // 감기약은 빼면 오히려 모자랄 수 있어요
  }
  paint();
}
function dressAll() {
  before = kits; pick = null; const k = cur(); trying = null; setAll(who, k); // 다시 그리는 것은 watchers가 해요
  say(`${NAME[who]}가 모든 게임에서 이렇게 입어요! 게임마다 시작 전에 따로 바꿔도 돼요.`);
}
function undo() {
  look[who] = null; kits = { ...before, hair: kits.hair }; before = null; keepKits();
  say('게임마다 입던 차림으로 되돌렸어요.');
}
const say = (t) => { $('.info p').className = ''; $('.info p').textContent = t; };
function tips(x) { // 아래 칸의 글. 게임 안에서는 효과가 물건마다 이미 보이니 짧게
  if (!x && !Account.signedIn()) return `가입하면 ${EARN.gift}포인트를 선물로 드려요. 게임할 때마다 더 쌓여요.`;
  const pill = x?.k === PILL.k ? `먹으면 예산이 ${-PILL.cost} 늘어요. 대신 조금 졸려요.` : '';
  if (game) return pill || (x && !own(x.id)) ? pill : '여기서 고른 차림은 이 게임에서만 입어요.';
  if (!x) return '눌러 보면 게임마다 어떤 힘이 나는지 보여요.';
  const L = Object.keys(TIPS).map((g) => [TIPS[g].name, tipOf(g, who, x.id)]).filter(([, t]) => t);
  return L.length ? (pill && `${pill}\n`) + L.map(([n, t]) => `${n}: ${t}`).join('\n') : '기본 옷이에요';
}
function short(x, n) { // 예산이 모자랄 때의 말. 딱 감기약만큼 모자라면 알려 줘요
  if (x.k === PILL.k) return `${PILL.name}을 빼면 예산이 ${n} 모자라요. 다른 것을 먼저 눌러서 빼 주세요.`;
  return `예산이 ${n} 모자라요. ${n <= -PILL.cost && !trying.props.includes(PILL.k) ? `${PILL.name}을 ${own(PILL.k) ? '먹으면' : '사서 먹으면'} 낄 수 있어요.` : '다른 것을 눌러서 빼 주세요.'}`;
}
function paint() {
  const k = cur(), used = Math.max(0, costOf(who, k)), want = trying ? costOf(who, trying) : used, inn = Account.signedIn(), open_ = !inn || !!wallet; // 서버에 샵이 아직 없으면 wallet이 비어요
  $('.pt').hidden = !wallet; $('.pt b').textContent = `${wallet?.points}${giving() ? 'P' : '포인트'}`; $('.pt span').hidden = $('.pt').disabled = !giving(); $('.pt').setAttribute('aria-label', `${wallet?.points}포인트${giving() ? '. 친구에게 선물하기' : ''}`);
  $('.bud b').textContent = `예산 ${BUDGET} 중 ${used} 썼어요`;
  [...$('.pips').children].forEach((i, n) => { i.className = n < used ? 'on' : n < want ? 'try' : ''; });
  const all = !game && everywhere(who, k); $('.all').disabled = busy || all; $('.all').textContent = all ? '모든 게임에 입었어요' : '모든 게임에 입기';
  $('.bud p').textContent = [wearOf(who, k.wear).name, ...k.props.map((p) => propOf(p)?.name).filter(Boolean)].join(', ');
  arrange();
  for (const b of $('.seg').children) b.setAttribute('aria-checked', b.dataset.w === who);
  for (const b of $('.h').children) { const on = b.dataset.hair === (kits.hair || ''); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  for (const x of goodsOf(who)) {
    const b = box.querySelector(`[data-id="${x.id}"]`); if (!b) continue;
    const has = own(x.id); b.className = [has ? '' : 'no', wearing(x, k) ? 'on' : '', pick?.id === x.id ? 'sel' : ''].join(' ').trim();
    b.setAttribute('aria-pressed', wearing(x, k)); b.lastChild.textContent = has ? `예산 ${x.cost}` : `${x.price}P`;
  }
  const b = $('.info .b'), how = $('.how'), x = pick, got = !x || own(x.id), buy = step ? how : b; // 시작 순서의 한 단계일 때는 다음 버튼이 늘 같은 자리에 있고, 사기는 왼쪽 버튼이 맡아요
  const set = (e, text, f, off = busy) => { e.textContent = text; e.onclick = f; e.disabled = off; };
  const named = x && (!game || !own(x.id)); $('.info b').hidden = !named; $('.info b').textContent = named ? `${x.name} (예산 ${x.cost})` : ''; $('.info p').textContent = tips(x); $('.info p').className = x?.k === PILL.k ? '' : 'def';
  b.classList.toggle('go', got || !!step); how.hidden = !!x && !step; before ? set(how, '되돌리기', undo) : set(how, '포인트 모으는 법', guide);
  set(b, step ? step.label : game ? '다 골랐어요' : left() ? '안 입고 닫기' : '다 봤어요', step ? next : close);
  if (got) { if (x && trying && want > BUDGET) say(short(x, want - BUDGET) + (game ? '' : `\n${tips(x)}`)); }
  else if (!inn) set(buy, step ? '로그인하고 모으기' : '로그인하고 포인트 모으기', act);
  else if (!open_) set(buy, '샵을 준비하고 있어요', act, true);
  else { const lack = x.price - wallet.points; set(buy, lack > 0 ? `${lack}포인트 더${step ? '!' : ' 모으면 돼요'}` : `${x.price}포인트로 사기`, lack > 0 ? guide : act); } // 모자라면 모으는 법을 보여 줘요
}
async function act() {
  const x = pick;
  if (!x || busy) return;
  if (!Account.signedIn()) return Account.open(game || undefined);
  busy = true; paint(); $(step ? '.how' : '.info .b').textContent = '사는 중…';
  let msg = '', bought = false;
  try {
    take(await Account.call('playroom_buy', { item: x.id, price: x.price })); ls.set('got', [...(ls.get('got') || []).filter((k) => k !== x.id), x.id]);
    const next = put(x), over = costOf(who, next) - BUDGET; // 예산이 되면 바로 입어요
    if (!wearing(x) && over <= 0) wear(next);
    msg = !game && over <= 0 ? `${x.name} 샀어요! 위의 버튼을 누르면 모든 게임에 바로 ${x.type === 'wear' ? '입어요' : '챙겨요'}.` : over > 0 ? `${x.name} 샀어요! 내 옷장에 넣었어요. 쓰려면 예산이 ${over} 모자라니 다른 것을 눌러서 빼 주세요.` : `${x.name} 샀어요! 내 옷장에 넣고 바로 ${x.type === 'wear' ? '입었어요' : '챙겼어요'}.`; bought = true;
  } catch (e) { msg = e.message === 'login' ? '다시 로그인해 주세요.' : e.message === 'not enough points' ? '포인트가 모자라요.' : e.message === 'load' ? '인터넷이 있을 때 살 수 있어요.' : '잘 안 됐어요. 잠시 뒤에 다시 해 주세요.'; }
  busy = false; changed(); say(msg);
  if (bought) { box.querySelector(`[data-id="${x.id}"]`)?.classList.add('new'); show(x); }
}

// ───────────── 포인트 설명표 ─────────────
let info = null;
export function guide() {
  style();
  if (!info) {
    info = el('section'); info.id = 'pg'; info.hidden = true;
    const E = EARN, row = (t, s, n) => `<tr><th scope="row">${t}${s ? `<small>${s}</small>` : ''}</th><td>${n}</td></tr>`;
    info.innerHTML = `<div class="win" role="dialog" aria-modal="true" aria-labelledby="pg-t">
      <header><h2 id="pg-t">포인트 모으는 법</h2><button type="button" class="x" aria-label="닫기"></button></header>
      <div class="bd">
        <div class="day"><span></span><div class="bar" aria-hidden="true"><i></i></div></div>
        <h3 id="pg-a">언제 쌓여요?</h3>
        <div class="tb"><table aria-labelledby="pg-a"><thead><tr><th scope="col">이럴 때</th><th scope="col">포인트</th></tr></thead><tbody>
          ${row('처음 가입할 때', '한 번만 드려요', E.gift)}${row('한 판을 끝까지 하면', '', `+${E.play}`)}${row('그 판을 이기면', '', `+${E.win} 더`)}${row('친구와 둘이 하면', '', `+${E.duo} 더`)}
        </tbody></table></div>
        <h3 id="pg-b">한 판에 얼마나 쌓여요?</h3>
        <div class="tb ex"><table aria-labelledby="pg-b"><thead><tr><th scope="col">누구와</th><th scope="col">졌을 때</th><th scope="col">이겼을 때</th></tr></thead><tbody>
          <tr><th scope="row">컴퓨터와</th><td>${E.play}</td><td>${E.play + E.win}</td></tr><tr><th scope="row">친구와</th><td>${E.play + E.duo}</td><td>${E.play + E.win + E.duo}</td></tr>
        </tbody></table></div>
        <ul><li>모든 게임에서 똑같이 쌓여요.</li><li>하루에 ${E.day}포인트까지 쌓이고, 밤 12시에 새로 시작해요.</li><li>로그인해야 쌓여요. 로그인 전에 끝낸 판도 이 휴대폰에 적어 뒀다가 로그인하면 넣어 드려요.</li><li>중간에 그만둔 판은 안 쌓여요.</li><li class="gv">모은 포인트는 친구에게 선물할 수 있어요.</li></ul>
      </div>
      <footer><div class="two"><button type="button" class="b give">친구에게 선물</button><button type="button" class="b ok"></button></div></footer>
    </div>`;
    document.body.append(info);
    const shut = () => { info.hidden = true; if (box && !box.hidden) $('.x').focus({ preventScroll: true }); };
    info.querySelector('.x').onclick = shut;
    info.querySelector('.give').onclick = () => { shut(); gift(); };
    info.querySelector('.ok').onclick = () => { shut(); if (!Account.signedIn()) Account.open(game || undefined); };
    info.addEventListener('pointerdown', (e) => { if (e.target === info) shut(); });
    info.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') shut(); });
    watchers.add(() => { if (!info.hidden) fill(); });
  }
  const fill = () => {
    info.querySelector('.day').hidden = !wallet; info.querySelector('.gv').hidden = !giving();
    info.querySelector('.day').style.display = wallet ? '' : 'none';
    info.querySelector('.day span').textContent = `오늘 모은 포인트 ${wallet?.today || 0} / ${EARN.day}`;
    info.querySelector('.bar i').style.width = `${Math.min(100, ((wallet?.today || 0) / EARN.day) * 100)}%`;
    info.querySelector('.give').hidden = !giving();
    info.querySelector('.ok').textContent = Account.signedIn() ? '알겠어요' : `가입하고 ${EARN.gift}포인트 받기`;
  };
  fill(); info.hidden = false; info.querySelector('.bd').scrollTop = 0; info.querySelector('.x').focus({ preventScroll: true });
}

// ───────────── 게임에 붙이는 조각 ─────────────
export function mount(place, o) {
  style(); place.classList.add('shrow'); here = o.game;
  const b = el('button'), cv = el('canvas'), txt = el('span'), go = el('em', '', '바꾸기'); b.type = 'button'; b.append(cv, txt, go); place.replaceChildren(b);
  const now = () => side(o.who());
  b.onclick = () => open({ game: o.game, who: now(), role: o.role?.() });
  const sync = () => {
    const w = now(), k = kit(w, o.game);
    txt.replaceChildren(wearOf(w, k.wear).name, ...(o.effect ? [el('small', 'fx', tipOf(o.game, w, wearId(w, k.wear), o.role?.()))] : []), el('small', '', k.props.map((p) => propOf(p)?.name).filter(Boolean).join(', ') || '소품 없음'));
    b.setAttribute('aria-label', `차림 바꾸기. 지금은 ${txt.textContent}`);
    if (cv.getBoundingClientRect().width) face(cv, w, k);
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
  // 받은 선물은 첫 화면에서만 알려 줘요. 게임하는 중이나 다른 창이 떠 있을 때는 기다려요
  const calm = () => document.body.dataset.screen === 'hub' && !document.querySelector(':is(#sh, #ac, #pg, #rk, #gf):not([hidden])');
  const news = () => { if (wallet?.gifts?.length && calm()) import('./gift.js').then((m) => calm() && m.arrive()).catch(() => {}); };
  watchers.add(news); new MutationObserver(news).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['data-screen', 'hidden'] }); // 다른 창을 닫았을 때도
  let last = Date.now(); // 켜 둔 채로 돌아왔을 때도 새 선물이 있는지 봐요
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Account.signedIn() && document.body.dataset.screen === 'hub' && Date.now() - last > 30000) { last = Date.now(); Account.refresh().catch(() => {}); } });
}
// 로그인해 둔 휴대폰이면 조용히 지갑을 받아 와요
if (Account.signedIn()) setTimeout(() => Account.refresh().catch(() => {}), 1800);
