// 새 버전이 올라와도 하던 게임은 절대 끊지 않아요. 안내만 띄우고, 새로고침은 사람이 직접 눌러요.
export const BUILD = window.BUILD || { v: 'dev', rules: 1 };

const u = new URL(location.href);
if (u.searchParams.has('u')) { // 새로고침 때 붙인 꼬리표 정리
  u.searchParams.delete('u');
  try { history.replaceState(null, '', u.pathname + u.search + u.hash); } catch { /* 무시 */ }
}

let found = null, last = 0;
// 오래된 저장본 대신 새 페이지를 받아 오고, 방 번호(#)는 그대로 지켜요
export function refresh() {
  const n = new URL(location.href);
  n.searchParams.set('u', Date.now().toString(36));
  location.replace(n.href);
}
async function check() {
  if (found || document.hidden || Date.now() - last < 20000) return;
  last = Date.now();
  try {
    const r = await fetch(new URL(`../version.json?t=${last}`, import.meta.url), { cache: 'no-store' });
    const j = r.ok ? await r.json() : null;
    if (j?.v && j.v !== BUILD.v) { found = j; document.body.dataset.update = '1'; onNew?.(); }
  } catch { /* 인터넷이 잠깐 끊긴 경우: 다음에 다시 */ }
}
let onNew = null;
export function watchUpdates(cb) {
  onNew = cb;
  document.querySelector('#update button').onclick = refresh;
  if (BUILD.v === 'dev') return;
  setTimeout(check, 4000);
  setInterval(check, 60000);
  document.addEventListener('visibilitychange', check);
}
