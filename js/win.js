// 모든 창(시작 카드, 대기실, 결과, 게임 방법, 로그인, 기록, 샵)의 공통 틀이에요. account.js가 불러서 모든 게임에 들어가요.
// 오른쪽 위의 ✕(닫기)와 아래쪽의 큰 버튼은 늘 보이고, 가운데 내용만 스크롤돼요 (사용자 요청).
//
//   <section class="screen sheet"><div class="card win">
//     <header><h2>제목</h2><button class="x" data-go="title" aria-label="닫기"></button></header>
//     <div class="bd">길어질 수 있는 내용</div>
//     <footer>시작!이나 알겠어요 같은 버튼 (없으면 빼요)</footer>
//   </div></section>
//
// ✕가 다른 버튼과 같은 일을 하면 data-click="#그_버튼"으로 적어요. 예: 대기실의 ✕는 나가기와 같아요
const CSS = `
.win { display: flex !important; flex-direction: column; gap: 0 !important; padding: 0 !important; max-height: 100%; overflow: hidden; }
.win > header { position: relative; flex: none; display: grid; align-content: center; min-height: 62px; padding: 9px 62px 5px; text-align: center; }
.win > .bd { flex: 0 1 auto; min-height: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; display: grid; grid-auto-rows: max-content; gap: 13px; align-content: start; padding: 7px 18px 9px;
  background: linear-gradient(#fff8ec 35%, rgba(255, 248, 236, 0)) top / 100% 34px, linear-gradient(rgba(255, 248, 236, 0), #fff8ec 65%) bottom / 100% 34px, linear-gradient(rgba(90, 52, 54, .2), rgba(90, 52, 54, 0)) top / 100% 9px, linear-gradient(rgba(90, 52, 54, 0), rgba(90, 52, 54, .2)) bottom / 100% 9px;
  background-repeat: no-repeat; background-attachment: local, local, scroll, scroll; }
.win > .bd:last-child { padding-bottom: 20px; }
.win > footer { flex: none; display: grid; gap: 10px; padding: 7px 18px 17px; }
.win > header .x, #sh .x { width: 44px; height: 44px; padding: 0; display: grid; place-items: center; background: #fff; border: 3px solid #5a3436; border-radius: 50%; box-shadow: 0 3px 0 #5a3436; cursor: pointer; }
.win > header .x { position: absolute; top: 9px; right: 10px; }
.win > header .x::after, #sh .x::after { content: ''; width: 18px; height: 18px; background: linear-gradient(#5a3436, #5a3436) center / 100% 4px no-repeat, linear-gradient(#5a3436, #5a3436) center / 4px 100% no-repeat; rotate: 45deg; border-radius: 2px; }
.win > header .x:active, #sh .x:active { translate: 0 2px; box-shadow: 0 1px 0 #5a3436; }
.sheet { overflow: hidden !important; }
@media (max-width: 420px), (max-height: 700px) { .sheet, #ac, #gf { padding: calc(10px + env(safe-area-inset-top, 0px)) 12px calc(16px + env(safe-area-inset-bottom, 0px)) !important; } }
@media (max-height: 700px) { .win > header { min-height: 56px; padding-block: 5px 3px; } .win > header .x { top: 6px; } .win > .bd { gap: 10px; padding-block: 5px 6px; } .win > footer { gap: 8px; padding-block: 6px 13px; } }
@media (max-height: 440px) { .win > header { min-height: 50px; } .win > header .x { top: 3px; } }
@media (orientation: landscape) and (max-height: 480px) { /* 가로 화면에서는 내용 옆에 버튼을 둬요 */
  .win:has(> .bd + footer) { display: grid !important; width: min(100%, 720px) !important; grid-template: auto minmax(0, 1fr) / 1.5fr 1fr; }
  .win:has(> .bd + footer) > header { grid-column: 1 / -1; } .win > .bd + footer { align-self: center; padding-left: 0; }
}
/* 글자를 적는 동안: 키보드 위에 남은 자리에 창 전체를 맞춰요 */
.typing .sheet, .typing #ac, .typing #gf { top: var(--vt) !important; bottom: auto !important; height: var(--vh) !important; padding-block: 6px 10px !important; }
`;
document.head.append(Object.assign(document.createElement('style'), { textContent: CSS }));

const vv = window.visualViewport, root = document.documentElement;
let typing = false;
function place() {
  root.classList.toggle('typing', typing && !!vv);
  if (!typing || !vv) return;
  root.style.setProperty('--vt', vv.offsetTop + 'px'); root.style.setProperty('--vh', vv.height + 'px');
}
const isField = (e) => /^(INPUT|TEXTAREA)$/.test(e?.tagName || '') && !/^(checkbox|radio|button|submit)$/.test(e.type) && !!e.closest('.win');
addEventListener('focusin', (e) => { typing = isField(e.target); place(); });
addEventListener('focusout', () => setTimeout(() => { typing = isField(document.activeElement); place(); if (!typing && scrollY) scrollTo(0, 0); }, 60)); // 칸을 옮겨 가는 동안에는 그대로 둬요
vv?.addEventListener('resize', () => { place(); if (typing) document.activeElement?.scrollIntoView?.({ block: 'nearest' }); });
vv?.addEventListener('scroll', place);

document.addEventListener('click', (e) => { const b = e.target.closest?.('[data-click]'); if (b) document.querySelector(b.dataset.click)?.click(); });
addEventListener('keydown', (e) => { // Esc는 ✕와 같아요
  if (e.key !== 'Escape' || e.defaultPrevented) return;
  for (const x of document.querySelectorAll('.sheet .win > header .x')) if (x.offsetParent) { e.stopImmediatePropagation(); x.click(); return; } // 게임의 Esc(메뉴 열기)와 겹치지 않게
});
