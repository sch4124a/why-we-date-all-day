// 새 버전이 올라와도 하던 게임은 절대 끊지 않아요. 안내만 띄우고, 새로고침은 사람이 직접 눌러요.
import { keepOffline, renew } from './offline.js';
export const BUILD = window.BUILD || { v: 'dev', rules: 1 };

const u = new URL(location.href);
if (u.searchParams.has('u')) { // 새로고침 때 붙인 꼬리표 정리
  u.searchParams.delete('u');
  try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* 무시 */ }
}

// 오른쪽 아래의 새로고침 버튼 (사용자 요청). 첫 화면과 게임 시작 화면에 늘 흐리게 있다가 새 버전이 올라오면 노랗게 켜져요.
// 켜진 뒤에는 결과 창처럼 쉬는 창에서도 보이고, 게임 중에는 숨어요. 모양은 여기서만 고쳐요 (모든 게임이 같이 써요).
// 페이지마다 <div id="update" role="status"><span>새 버전이 나왔어요!</span><button>새로고침</button></div> 한 줄이 필요해요
const CSS = `
#update { position: fixed; z-index: 5; right: calc(10px + env(safe-area-inset-right, 0px)); bottom: calc(9px + env(safe-area-inset-bottom, 0px)); display: none; align-items: center; gap: 7px; color: #5a3436; pointer-events: none; }
[data-screen=hub] #update, [data-screen=title] #update, [data-update] #update { display: flex; }
[data-screen=play] #update, [data-screen=menu] #update, [data-screen=pick] #update, [data-screen=dress] #update, .typing #update { display: none; }
#update span { display: none; padding: 3px 11px 4px; font-size: 14px; line-height: 1.3; background: #fff; border-radius: 14px; box-shadow: 0 2px 0 rgba(90, 52, 54, .25); }
[data-update] #update span { display: block; }
#update button { position: relative; pointer-events: auto; display: flex; align-items: center; gap: 5px; height: 34px; padding: 0 11px 2px 9px; font-size: 14px; line-height: 1; white-space: nowrap; background: #fff8ec; border: 3px solid #5a3436; border-radius: 17px; opacity: .55; }
#update button::after { content: ''; position: absolute; inset: -8px -10px -11px; } /* 작아도 누르기 쉽게 */
#update svg { width: 15px; height: 15px; fill: none; stroke: currentColor; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
#update .busy svg { animation: upspin .7s linear infinite; }
[data-update] #update button { opacity: 1; background: #ffe27a; box-shadow: inset 0 -4px 0 #f0c44c, 0 3px 0 #5a3436; animation: uppop .8s infinite alternate ease-in-out; }
[data-update] #update button:active { translate: 0 2px; box-shadow: inset 0 -2px 0 #f0c44c, 0 1px 0 #5a3436; }
@keyframes upspin { to { transform: rotate(360deg); } }
@keyframes uppop { to { scale: 1.06; } }
@media (max-width: 620px) { #hub, #title { padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px)) !important; } } /* 카드와 겹치지 않게 자리를 비워요 */
html:not(.typing) [data-update]:not([data-screen=menu], [data-screen=pick]) .sheet { padding-bottom: calc(56px + env(safe-area-inset-bottom, 0px)) !important; }
@media (orientation: landscape) and (max-height: 520px) { #hub { padding-bottom: calc(52px + env(safe-area-inset-bottom, 0px)) !important; } #hub .stack { max-height: 100% !important; } }
@media (max-width: 620px) and (max-height: 600px) { #hub .many.stack { max-height: calc(56dvh - 36px); } }
@media (prefers-reduced-motion: reduce) { #update button, #update svg { animation: none !important; } }
`;

let found = null, last = 0, btn = null, label = null, sayT = 0;
// 오래된 저장본 대신 새 페이지를 받아 오고, 방 번호(#)는 그대로 지켜요
export function refresh() {
  btn?.classList.add('busy');
  const n = new URL(location.href);
  n.searchParams.set('u', Date.now().toString(36));
  location.replace(n.href);
}
// 새 버전이 있으면 true, 없으면 false, 인터넷이 끊겼으면 null
async function look() {
  if (found) return true;
  last = Date.now();
  try {
    const r = await fetch(new URL(`../version.json?t=${last}`, import.meta.url), { cache: 'no-store', signal: AbortSignal.timeout?.(10000) }); // 연결만 되고 인터넷은 안 되는 와이파이에서 한없이 기다리지 않게
    const j = r.ok ? await r.json() : null;
    if (!j?.v) return null;
    if (j.v === BUILD.v || BUILD.v === 'dev') return false;
    if (!found) { found = j; renew(); clearTimeout(sayT); label.textContent = '새로고침'; document.body.dataset.update = '1'; onNew?.(); }
    return true;
  } catch { return null; } // 인터넷이 잠깐 끊긴 경우: 다음에 다시
}
const check = () => { if (!found && !document.hidden && Date.now() - last >= 20000) look(); };
// 켜지기 전에 누르면 새 버전이 있는지 바로 확인만 해요
async function tap() {
  if (found) return refresh();
  if (btn.classList.contains('busy')) return;
  btn.classList.add('busy');
  const [yes] = await Promise.all([look(), new Promise((r) => setTimeout(r, 500))]);
  btn.classList.remove('busy');
  if (yes) return;
  label.textContent = yes === null ? '연결을 확인해 주세요' : '지금이 최신이에요';
  clearTimeout(sayT); sayT = setTimeout(() => { label.textContent = '새로고침'; }, 2000);
}
let onNew = null;
export function watchUpdates(cb) {
  onNew = cb;
  document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));
  btn = document.querySelector('#update button');
  btn.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M16.5 10a6.5 6.5 0 1 1-2-4.7M15 1.6v4h-4"/></svg><b style="font-weight:400">새로고침</b>';
  label = btn.lastChild;
  btn.onclick = tap;
  keepOffline(); // 인터넷이 없어도 열리게 파일을 저장해 둬요
  if (BUILD.v === 'dev') return;
  setTimeout(check, 1500);
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', check);
  addEventListener('pageshow', (e) => { if (e.persisted) check(); }); // 뒤로 가기로 돌아온 경우
}
