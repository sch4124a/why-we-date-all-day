// 옷 카드 그림. 숫자는 옷을 갈아입은 횟수, 옷마다 얼굴이 있어요. 전부 코드로 그려요
import { C, ell, fs, rr, line, heart, star } from '../../js/art.js';

const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif', TAU = Math.PI * 2;
// bg 바탕, eg 테두리, ink 숫자
export const LOOK = {
  '-1': { name: '도로 걸기', bg: '#ffffff', eg: '#ff9fb0', ink: '#e2536a' },
  1: { name: '양말', bg: '#d9f3ea', eg: '#59c3b5', ink: '#2b8d80' }, 2: { name: '털모자', bg: '#fff0bd', eg: '#eeb32f', ink: '#b07a08' }, 3: { name: '티셔츠', bg: '#d8edfc', eg: '#5aa6e0', ink: '#2f78b6' },
  4: { name: '반바지', bg: '#e2f3d0', eg: '#86bd55', ink: '#558a26' }, 5: { name: '후드티', bg: '#eadffb', eg: '#a586de', ink: '#7a55bd' }, 6: { name: '점퍼', bg: '#ffe2cf', eg: '#ee8c4c', ink: '#c55f1e' }, 7: { name: '왕코트', bg: '#ffd8df', eg: '#e5566e', ink: '#c22e48' },
};
function face(g, x, y, s, happy) { // 옷에 붙은 작은 얼굴
  for (const d of [-1, 1]) { if (happy) line(g, [x + d * 4 * s - 1.7 * s, y + 0.6 * s, x + d * 4 * s, y - 2 * s, x + d * 4 * s + 1.7 * s, y + 0.6 * s], 1.3 * s); else { ell(g, x + d * 4 * s, y, 1.5 * s, 1.9 * s); fs(g, C.line, null); ell(g, x + d * 4 * s - 0.4 * s, y - 0.7 * s, 0.6 * s, 0.6 * s); fs(g, '#fff', null); } ell(g, x + d * 7 * s, y + 3.1 * s, 2 * s, 1.3 * s); fs(g, 'rgba(255,125,140,.75)', null); }
  line(g, [x - 1.7 * s, y + 2.4 * s, x, y + 4.4 * s, x + 1.7 * s, y + 2.4 * s], 1.2 * s);
}
const poly = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const both = (p) => [...p, ...p.map(([x, y]) => [-x, y]).reverse()];
const ITEM = {
  '-1'(g) { // 옷걸이에 도로 걸어요
    g.beginPath(); g.moveTo(0, -8); g.lineTo(0, -11); g.bezierCurveTo(9, -13, 5, -22, -2, -19); g.strokeStyle = C.line; g.lineWidth = 3.4; g.stroke();
    g.beginPath(); g.moveTo(0, -8); g.lineTo(20, 8); g.quadraticCurveTo(23, 14, 16, 14); g.lineTo(-16, 14); g.quadraticCurveTo(-23, 14, -20, 8); g.closePath(); fs(g, '#ffc2cc', C.line, 2.4); face(g, 0, 5, 0.95);
  },
  1(g) {
    for (const [x, y, a, c] of [[7, -2, 0.16, '#8fdcca'], [-7, 0, -0.1, '#b5ecdd']]) { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-7, -17); g.lineTo(6, -17); g.lineTo(6, 2); g.quadraticCurveTo(16, 4, 15, 11); g.quadraticCurveTo(13, 17, 3, 15); g.quadraticCurveTo(-8, 14, -7, 2); g.closePath(); fs(g, c, C.line, 2.4); line(g, [-6, -11, 5, -11], 3, '#fff'); g.restore(); }
    g.save(); g.translate(-6, 1); g.rotate(-0.1); face(g, 0, 0, 0.72); g.restore();
  },
  2(g) {
    g.beginPath(); g.moveTo(-17, 8); g.bezierCurveTo(-18, -18, 18, -18, 17, 8); g.closePath(); fs(g, '#ffd35c', C.line, 2.4); for (const x of [-8, 0, 8]) line(g, [x, 6, x * 1.05, -4, x * 0.7, -10], 1.6, '#f0b52e');
    rr(g, -20, 3, 40, 13, 6); fs(g, '#fff6df', C.line, 2.4); ell(g, 0, -16, 6.5, 6); fs(g, '#fff6df', C.line, 2.4); face(g, 0, 8.4, 0.85);
  },
  3(g) { poly(g, both([[5, -15], [12, -14], [22, -4], [15, 3], [12, 0], [12, 16]])); g.lineJoin = 'round'; fs(g, '#8fcaf3', C.line, 2.4); g.beginPath(); g.arc(0, -15.4, 5.4, 0, Math.PI); fs(g, '#fff', C.line, 2); face(g, 0, 1, 1); },
  4(g) { poly(g, [[-15, -13], [15, -13], [19, 14], [3, 14], [0, 2], [-3, 14], [-19, 14]]); fs(g, '#a9d77b', C.line, 2.4); rr(g, -16, -16, 32, 7, 3); fs(g, '#7fb84c', C.line, 2.2); line(g, [-2, -10, -5, -4], 1.8, '#fff'); line(g, [2, -10, 5, -4], 1.8, '#fff'); g.save(); g.translate(0, -0.8); face(g, 0, 0, 0.8); g.restore(); },
  5(g) {
    ell(g, 0, -13, 11, 8.5); fs(g, '#a98be0', C.line, 2.4); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 9, -11); g.quadraticCurveTo(s * 20, -8, s * 21, 10); g.lineTo(s * 14, 12); g.lineTo(s * 11, 0); g.closePath(); fs(g, '#c3a9ef', C.line, 2.4); }
    rr(g, -13, -11, 26, 28, 6); fs(g, '#c3a9ef', C.line, 2.4); g.beginPath(); g.moveTo(-8, 16); g.lineTo(-5, 8.5); g.lineTo(5, 8.5); g.lineTo(8, 16); g.strokeStyle = C.line; g.lineWidth = 1.7; g.stroke(); line(g, [-3, -10, -3.5, -5], 1.8, '#fff'); line(g, [3, -10, 3.5, -5], 1.8, '#fff'); face(g, 0, -0.5, 0.95);
  },
  6(g) {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 10, -13); g.quadraticCurveTo(s * 21, -10, s * 22, 10); g.lineTo(s * 14, 12); g.lineTo(s * 11, 0); g.closePath(); fs(g, '#fff4dc', C.line, 2.4); line(g, [s * 14.6, 8.6, s * 21.4, 7], 2, '#ee8c4c'); }
    rr(g, -13, -14, 26, 30, 6); fs(g, '#f79a5b', C.line, 2.4); line(g, [-12, 12, 12, 12], 2.6, '#fff4dc'); poly(g, [[-7, -14], [7, -14], [0, -7]]); fs(g, '#fff4dc', C.line, 2); line(g, [0, -7, 0, 15], 1.6); for (const y of [7]) { ell(g, 3.4, y, 1.3, 1.3); fs(g, '#fff', C.line, 1); } face(g, 0, -0.6, 0.95);
  },
  7(g, t) {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 8, -16); g.quadraticCurveTo(s * 19, -13, s * 20, 6); g.lineTo(s * 13, 8); g.lineTo(s * 9, -4); g.closePath(); fs(g, '#f0728a', C.line, 2.4); }
    g.beginPath(); g.moveTo(-10, -17); g.lineTo(10, -17); g.lineTo(17, 19); g.lineTo(-17, 19); g.closePath(); fs(g, '#ff8fa3', C.line, 2.4); poly(g, [[-10, -17], [0, -7], [10, -17], [5, -20], [-5, -20]]); fs(g, '#fff0dc', C.line, 2.2); line(g, [-13.4, 8, 13.4, 8], 4.6, '#c93f57'); rr(g, -3.4, 4.8, 6.8, 6.4, 2); fs(g, '#ffd84d', C.line, 1.6); face(g, 0, -1.6, 0.95);
    for (const [x, y, r] of [[-21, -14, 3.6], [22, -17, 3]]) { star(g, x, y, r + Math.sin(t * 4 + x) * 0.6, t); fs(g, '#ffd84d', C.line, 1.1); }
  },
};
export function drawWear(g, v, t = 0) { g.lineCap = g.lineJoin = 'round'; ITEM[v]?.(g, t); }

// 카드 한 장. v가 null이면 뒷면(옷장 문). 작은 카드는 숫자만 크게 보여요
export function drawCard(g, w, h, v, t = 0) {
  const lw = Math.max(1.6, w * 0.045), r = w * 0.19; g.lineCap = g.lineJoin = 'round'; rr(g, lw / 2, lw / 2, w - lw, h - lw, r);
  if (v == null) {
    fs(g, '#ff9fb0', C.line, lw); const p = lw + w * 0.07; for (const s of [0, 1]) { rr(g, s ? w / 2 + w * 0.02 : p, p, w / 2 - p - w * 0.02, h - p * 2, w * 0.08); fs(g, '#ffb9c5', '#fff', lw * 0.7); }
    heart(g, w / 2, h / 2, w * 0.15); fs(g, '#fff', C.line, lw * 0.75); if (w > 40) for (const s of [-1, 1]) { ell(g, w / 2 + s * w * 0.08, h * 0.72, w * 0.028, w * 0.028); fs(g, '#ffd84d', C.line, lw * 0.4); } return;
  }
  const L = LOOK[v], text = String(v), num = (x, y, s) => { g.font = `${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = s * 0.2; g.strokeStyle = '#fff'; g.strokeText(text, x, y); g.fillStyle = L.ink; g.fillText(text, x, y); };
  fs(g, L.bg, C.line, lw); rr(g, lw * 1.6, lw * 1.6, w - lw * 3.2, h - lw * 3.2, r * 0.7); fs(g, null, L.eg, lw * 0.9);
  if (w < 40) { g.save(); g.translate(w / 2, h * 0.73); g.scale(w / 66, w / 66); drawWear(g, v, t); g.restore(); num(w / 2, h * 0.34, w * 0.66); return; }
  g.save(); g.translate(w / 2, h * 0.63); g.scale(w / 60, w / 60); drawWear(g, v, t); g.restore(); num(w * (v < 0 ? 0.33 : 0.27), h * 0.215, w * 0.42);
}
// 화면 속 카드 칸에 한 번 그리기
export function paintCard(cv, v) {
  const w = cv.clientWidth, h = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 3); if (!w) return false;
  cv.width = Math.round(w * d); cv.height = Math.round(h * d); const g = cv.getContext('2d'); g.scale(d, d); drawCard(g, w, h, v, 0.4); return true;
}
// 하트가 새겨진 코인
export function drawCoin(g, x, y, r) { ell(g, x, y + r * 0.12, r, r); fs(g, '#e0a41f', C.line, r * 0.2); ell(g, x, y - r * 0.04, r * 0.94, r * 0.94); fs(g, '#ffd84d', C.line, r * 0.18); heart(g, x, y, r * 0.42); fs(g, '#fff3b8', '#d99a14', r * 0.12); }
export { TAU, FONT };
