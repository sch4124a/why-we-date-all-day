// 인터넷이 없어도 게임이 열리게 해요 (사용자 요청: 비행기에서도 하고 싶어요). update.js의 watchUpdates가 불러서 모든 게임에 저절로 들어가요.
// 파일을 저장하고 꺼내 주는 일은 sw.js가 하고, 여기는 그 일꾼을 켜고 첫 화면에 준비가 됐는지 보여 줘요.
//   keepOffline()   일꾼 켜기. 첫 화면이면 #fly-go 버튼과 #fly 창도 채워요
//   renew()         새 버전이 나온 것을 알았을 때, 저장해 둔 파일도 새것으로 바꿔 둬요
//   offline()       지금 인터넷이 없는지 (비행기 모드). 연결은 됐는데 인터넷이 안 되는 와이파이는 몰라요
const ROOT = new URL('../', import.meta.url), sw = navigator.serviceWorker;
const $ = (s) => document.querySelector(s);
export const offline = () => navigator.onLine === false;

const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); // 개발할 때는 저장본이 방해되니 ?sw 를 붙였을 때만 켜요
const can = !!sw && !!window.caches && (!local || /[?&]sw\b/.test(location.search) || !!sw.controller);
const UA = navigator.userAgent, android = /Android/.test(UA);
const apple = /iPhone|iPad|iPod/.test(UA) || (/Mac/.test(UA) && navigator.maxTouchPoints > 1);
const home = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches; // 홈 화면 아이콘으로 열었는지
const inapp = android && !home && /; wv\)|KAKAOTALK|NAVER\(inapp|Instagram|FBA[NV]\//.test(UA); // 안드로이드의 카카오톡 같은 앱 안의 창: 저장은 되지만 크롬에서는 그 저장본을 못 써요
const tab = can && !home && !inapp && (android || (apple && /CriOS/.test(UA))); // 안드로이드 브라우저와 아이폰 크롬 탭: 자기 저장 공간에 저장해서 그 탭에서 바로 돼요 (사용자 요청)
const away = inapp || (apple && !home && !tab); // 아이폰 사파리나 다른 앱 안의 창: 저장 공간이 따로라서, 아이콘이나 진짜 브라우저로 열어야 진짜 준비예요

let state = !can ? 'no' : offline() && sw.controller ? 'ok' : 'wait'; // 인터넷 없이 열렸다면 이미 저장된 거예요. // wait: 저장하는 중, ok: 다 저장했어요, fail: 아직 다 못 받았어요, no: 저장할 수 없는 브라우저
const set = (s) => { state = s; paint(); };
async function mine() { const r = await sw.getRegistration(ROOT.href); return r?.scope === ROOT.href ? r : null; } // 같은 주소의 다른 앱 것과 헷갈리지 않게
const until = (w) => new Promise((ok, no) => { // 다 저장하면 activated, 하나라도 못 받으면 redundant
  const look = () => { if (w.state === 'activated') ok(); else if (w.state === 'redundant') no(new Error('install')); };
  w.addEventListener('statechange', look); look();
});
const ask = (w) => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data === true); setTimeout(ok, 60000, false); w.postMessage('ready?', [c.port2]); });

let busy = false, tries = 0;
async function save() {
  if (!can || busy) return;
  busy = true; if (state !== 'ok') set('wait');
  try {
    let r = await mine();
    if (!r?.active) {
      r = await sw.register(new URL('sw.js', ROOT).href, { scope: ROOT.href, updateViaCache: 'none' });
      if (!r.active) await until(r.installing || r.waiting);
    }
    set((await ask(r.active)) ? 'ok' : 'fail');
    if (state === 'ok' && !/Firefox\//.test(UA)) navigator.storage?.persist?.().catch(() => {}); // 저장한 것을 브라우저가 지우지 않게 부탁해요 (파이어폭스는 허락 창이 떠서 빼요)
  } catch { set('fail'); }
  busy = false;
  if (state === 'fail' && !offline() && ++tries < 5) setTimeout(save, 20000 * tries); // 막 새로 올린 직후이거나 연결이 느릴 때
}
export function renew() { if (can) mine().then((r) => r?.update()).catch(() => {}); }

// ───────────── 첫 화면의 비행기 버튼과 안내 창 ─────────────
const PLANE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.5 13.6v-2.1L14 6.9V3.4a2 2 0 0 0-4 0v3.5l-7.5 4.6v2.1L10 11.4v5.3l-2.3 1.7V20l4.3-1.2 4.3 1.2v-1.6L14 16.7v-5.3z"/></svg>';
const ADD = "공유 버튼에서 '홈 화면에 추가'를 눌러요";
const samsung = /SamsungBrowser/.test(UA), other = android && /Firefox|EdgA|OPR|Whale/.test(UA);
const BY = samsung ? '삼성 인터넷으로' : other ? '이 브라우저로' : '크롬으로';
const MENU = apple ? '주소창 옆 ' + ADD : samsung ? "메뉴(≡)의 '현재 페이지 추가'에서 '홈 화면'을 눌러요" : (other ? '브라우저' : '크롬') + " 메뉴(⋮)에서 '홈 화면에 추가'를 눌러요";
const SAY = { wait: '저장하는 중이에요. 잠깐만 그대로 두세요', ok: '다 했어요! 비행기 모드에서도 열려요', fail: '아직 다 못 받았어요. 인터넷이 될 때 다시 열어 주세요', no: `이 브라우저는 저장할 수 없어요. ${apple ? '사파리나 크롬' : '크롬'}으로 열어 주세요` };
let install = null, added = false; // 안드로이드 브라우저가 홈 화면에 추가할 수 있다고 알려 주면, 메뉴를 찾지 않게 버튼으로 보여 줘요
function paint() {
  const b = $('#fly-go'); if (!b) return;
  const ok = state === 'ok' && !away;
  b.classList.toggle('ok', ok || offline());
  b.lastChild.textContent = offline() ? '오프라인 놀이 중' : ok ? '비행기 준비 끝!' : !away && state === 'wait' ? '비행기 준비 중…' : '비행기에서 하기';
  const li = [$('#fly-home'), $('#fly-open'), $('#fly-save')], tell = (i, small, big) => { li[i].querySelector('small').textContent = small; if (big) li[i].querySelector('b').textContent = big; };
  li[0].hidden = !(tab || inapp || apple); li[1].hidden = !apple || tab;
  if (tab) { // 저장이 먼저, 홈 화면은 원하는 사람만
    li[0].before(li[2]); li[0].classList.toggle('more', !added); $('#fly-add').hidden = !install;
    tell(0, added ? '추가했어요! 미리 한 번 열어 봐요' : install ? '추가한 뒤에 미리 한 번 열어 봐요' : MENU.replace('눌러요', apple ? '누르고, 새 아이콘으로 미리 한 번 열어요' : '누르고 미리 한 번 열어 봐요'), '홈 화면 아이콘으로 하려면');
  } else if (inapp) tell(0, "카카오톡이면 메뉴(⋮)에서 '다른 브라우저로 열기'를 눌러요", '크롬이나 삼성 인터넷으로 열기');
  else tell(0, home ? ADD : (can ? '사파리의 ' : '사파리로 열고 ') + ADD);
  li[0].classList.toggle('done', home || added); li[1].classList.toggle('done', home); li[2].classList.toggle('done', ok);
  tell(2, inapp ? '거기서 열면 저절로 저장돼요' : away ? '아이콘으로 열면 저절로 저장돼요' : tab && ok ? `다 했어요! 비행기 모드에서도 ${BY} 열면 돼요` : SAY[state]);
}

let toastT = 0;
function say(msg) { const t = $('#toast'); if (!t) return; t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 3200); }
export function keepOffline() {
  if ($('#fly-go')) {
    $('#fly-go').innerHTML = PLANE + '<span></span>';
    addEventListener('beforeinstallprompt', (e) => { if (!tab) return; e.preventDefault(); install = e; paint(); });
    addEventListener('appinstalled', () => { install = null; added = true; paint(); });
    $('#fly-add').onclick = () => { const e = install; install = null; e?.prompt(); paint(); }; // 한 번만 쓸 수 있어요. 그만두면 메뉴로 하는 방법을 보여 줘요
  }
  paint();
  // 둘이 하기는 인터넷이 있어야 해서, 끊겨 있으면 들어가서 기다리지 않게 바로 알려 줘요
  document.addEventListener('click', (e) => {
    if (!offline() || !e.target.closest?.('[data-go=duo], #duo-make, #duo-join button')) return;
    e.preventDefault(); e.stopPropagation(); say('둘이 하기는 인터넷이 필요해요. 지금은 혼자 하기로 놀아요!');
  }, true);
  addEventListener('online', () => { paint(); if (state === 'fail') { tries = 0; save(); } });
  addEventListener('offline', paint);
  if (can) setTimeout(save, document.readyState === 'complete' ? 0 : 1200); // 첫 화면이 먼저 뜨고 나서
}
