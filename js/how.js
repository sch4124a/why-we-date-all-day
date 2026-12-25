// 그림으로 보는 게임 방법. 모든 게임이 같은 모양이에요 (사용자 요청: 쉽고 귀엽게, 설명은 짧게).
// 그림은 네 장까지, 말은 한 장에 한 줄(열 글자 안팎)만 써요. 더 길어지면 규칙을 줄여요.
//
//   import { how, finger, button } from '../../js/how.js';
//   how($('#help .bd'), [['끌면 움직여요', (g, t) => { … }], …]);   그림 자리는 가로 200, 세로 130이고 왼쪽 위가 원점이에요
import { C, ell, fs, rr, line, star, drawMan, drawCrew, shadow } from './art.js';

const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const CSS = `
.hows { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.hows figure { margin: 0; border: 3px solid #f3dcc0; border-radius: 22px; overflow: hidden; background: #fff; display: grid; align-content: start; }
.hows canvas { width: 100%; aspect-ratio: 200 / 130; display: block; background: #ffe9ec; }
.hows figure:nth-child(2) canvas { background: #dff3f0; } .hows figure:nth-child(3) canvas { background: #fff1c9; } .hows figure:nth-child(4) canvas { background: #e8e6fb; }
.hows figcaption { padding: 6px 4px 8px; font-size: 17px; line-height: 1.25; text-align: center; text-wrap: balance; white-space: pre-line; }
@media (max-width: 350px) { .hows { gap: 7px; } .hows figcaption { font-size: 15px; } }
@media (orientation: landscape) and (max-height: 480px) { .hows figcaption { font-size: 15px; padding: 4px 4px 6px; } }
`;
let styled = false;
export function how(box, list) {
  if (!styled) { styled = true; document.head.append(Object.assign(document.createElement('style'), { textContent: CSS })); }
  const wrap = document.createElement('div'); wrap.className = 'hows';
  const pics = list.map(([text, draw]) => {
    const f = document.createElement('figure'), cv = document.createElement('canvas'), c = document.createElement('figcaption');
    c.textContent = text; cv.setAttribute('aria-hidden', 'true'); f.append(cv, c); wrap.append(f); return [cv, draw];
  });
  box.replaceChildren(wrap);
  const frame = (now) => {
    if (!wrap.isConnected) return; // 다른 그림으로 바뀌었어요
    requestAnimationFrame(frame); if (!wrap.offsetParent) return; // 보이는 동안만 움직여요
    for (const [cv, draw] of pics) {
      const w = cv.clientWidth, d = Math.min(devicePixelRatio || 1, 2.5), W = Math.round(w * d), H = Math.round(cv.clientHeight * d); if (!W) continue;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H); g.scale(W / 200, W / 200); g.lineCap = g.lineJoin = 'round';
      g.save(); draw(g, now / 1000); g.restore();
    }
  };
  requestAnimationFrame(frame);
}

// ───────────── 그림에 자주 쓰는 것 ─────────────
// 사람 하나. who: 'man' | 'girl'. o는 drawMan, drawCrew에 그대로 가요
export function man(g, x, y, s, o) { g.save(); g.translate(x, y); shadow(g, 0, 0, 17 * s); g.scale(s, s); drawMan(g, o); g.restore(); }
export function girl(g, x, y, s, o) { g.save(); g.translate(x, y); shadow(g, 0, 0, 16 * s); g.scale(s, s); drawCrew(g, o); g.restore(); }
// 화면을 짚는 손가락 끝이 (x, y)
export function finger(g, x, y, s = 1, press = 0) {
  g.save(); g.translate(x, y); g.scale(s, s);
  if (press > 0) { g.globalAlpha = press * 0.7; ell(g, 0, 0, 9 + (1 - press) * 13, 9 + (1 - press) * 13); g.lineWidth = 3; g.strokeStyle = '#ff7d8c'; g.stroke(); g.globalAlpha = 1; }
  g.rotate(-0.35);
  const hand = () => { g.beginPath(); g.moveTo(-5, 4); g.quadraticCurveTo(-5, -3, 0, -3); g.quadraticCurveTo(5, -3, 5, 4); g.lineTo(5, 16); g.quadraticCurveTo(20, 15, 21, 24); g.lineTo(20, 36); g.quadraticCurveTo(18, 44, 6, 44); g.quadraticCurveTo(-6, 44, -10, 34); g.lineTo(-15, 26); g.quadraticCurveTo(-15, 20, -9, 22); g.lineTo(-5, 26); g.closePath(); };
  hand(); fs(g, '#fff', C.line, 3); line(g, [5, 17, 5, 25], 2); line(g, [12, 18, 12, 25], 2); g.restore();
}
// 게임 속 동그란 버튼
export function button(g, x, y, text, col = '#ff7d8c', r = 25, down = 0) {
  ell(g, x, y + 4, r, r); fs(g, C.line, C.line, 3); ell(g, x, y + down * 3, r, r); fs(g, col, C.line, 3);
  g.font = `${r * (text.length > 3 ? 0.56 : 0.74)}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = 'rgba(90,52,54,.45)'; g.strokeText(text, x, y + 1 + down * 3); g.fillStyle = '#fff'; g.fillText(text, x, y + 1 + down * 3);
}
export function word(g, text, x, y, size = 24, col = '#ff5f74') {
  g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = '#fff'; g.lineWidth = size * 0.4; g.strokeText(text, x, y); g.strokeStyle = C.line; g.lineWidth = size * 0.2; g.strokeText(text, x, y); g.fillStyle = col; g.fillText(text, x, y);
}
export function bubble(g, text, x, y, size = 17, col = '#fff') {
  g.font = `${size}px ${FONT}`; const w = g.measureText(text).width + size * 1.2, h = size + 11, tail = () => { g.beginPath(); g.moveTo(x - 5, y + h / 2 - 3); g.lineTo(x + 6, y + h / 2 - 3); g.lineTo(x + 1, y + h / 2 + 7); g.closePath(); };
  tail(); fs(g, col, C.line, 2.4); rr(g, x - w / 2, y - h / 2, w, h, h / 2); fs(g, col, C.line, 2.4); g.save(); tail(); g.translate(0, -2.4); fs(g, col, null); g.restore();
  g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, x, y + 1);
}
export function arrow(g, x, y, a, s = 1, col = '#ff7d8c') {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.beginPath(); g.moveTo(14, 0); g.lineTo(1, -11); g.lineTo(1, -4.5); g.lineTo(-13, -4.5); g.lineTo(-13, 4.5); g.lineTo(1, 4.5); g.lineTo(1, 11); g.closePath(); fs(g, col, C.line, 2.4); g.restore();
}
export const spark = (g, x, y, s, t, col = '#ffd84d') => { star(g, x, y, s, t * 2); fs(g, col, C.line, 1.4); };
