// 바닥에 떨어진 아이템 그림. 가운데가 원점이고 폭은 24쯤이에요.
import { C, ell, fs, rr, line, heart, star, drawMochi, drawCoffee } from './art.js';

const TAU = Math.PI * 2;
function face(g, y, gap = 3.6, s = 1) { // 쪼꼬만 얼굴
  for (const k of [-1, 1]) { ell(g, k * gap, y, 1.15 * s, 1.45 * s); fs(g, C.line, null); ell(g, k * (gap + 2.8 * s), y + 2.2 * s, 1.7 * s, 1 * s); fs(g, C.blush, null); }
  line(g, [-1.4 * s, y + 1.5 * s, 0, y + 3 * s, 1.4 * s, y + 1.5 * s], 1.15);
}

const DRAW = {
  coffee: (g, t) => drawCoffee(g, 0.92, t),
  mochi: (g, t) => drawMochi(g, 1, t),
  tart(g, t) { // 에그타르트
    g.beginPath(); g.moveTo(-11.5, -4); g.lineTo(-7.5, 8.5); g.quadraticCurveTo(0, 11, 7.5, 8.5); g.lineTo(11.5, -4); g.closePath(); fs(g, '#f2b45e', C.line, 2);
    for (const x of [-7, -2.4, 2.4, 7]) line(g, [x, 0.5, x * 0.76, 8.4], 1.1, '#d98f3c');
    ell(g, 0, -4.5, 12.4, 5.6); fs(g, '#ffd694', C.line, 2);
    ell(g, 0, -5, 9.4, 3.7); fs(g, '#ffdf3f', '#e8a03c', 1.2);
    ell(g, 3.4, -5.8, 2.2, 0.9); fs(g, '#d98f3c', null); ell(g, -3.2, -4, 1.5, 0.6); fs(g, '#d98f3c', null);
    ell(g, -5, -6.4, 2, 0.7); fs(g, 'rgba(255,255,255,.9)', null);
    face(g, 3.2, 3.2, 0.9);
    g.globalAlpha *= 0.6; for (const d of [-4, 4]) line(g, [d, -12, d + Math.sin(t * 4 + d) * 2.5, -15, d, -18], 1.4, '#e8b98a'); g.globalAlpha /= 0.6;
  },
  candy(g, t) { // 요술 사탕
    g.save(); g.rotate(Math.sin(t * 3) * 0.14 - 0.2);
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(s * 7, 0); g.lineTo(s * 15.5, -6.5); g.lineTo(s * 13.4, -1.4); g.lineTo(s * 16.4, 2.2); g.lineTo(s * 14, 7); g.closePath(); fs(g, '#c9a4f0', C.line, 1.8);
    }
    ell(g, 0, 0, 9.4, 9.4); fs(g, '#ff9ec4', C.line, 2);
    g.save(); ell(g, 0, 0, 8.4, 8.4); g.clip();
    g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 7, Math.sin(a) * 7, Math.cos(a + 0.9) * 13, Math.sin(a + 0.9) * 13); g.lineTo(Math.cos(a + 1.5) * 13, Math.sin(a + 1.5) * 13); g.quadraticCurveTo(Math.cos(a + 0.6) * 6, Math.sin(a + 0.6) * 6, 0, 0); g.fill(); }
    g.restore();
    face(g, -0.6, 3.2, 0.95);
    g.restore();
    const q = (t * 0.9) % 1; g.save(); g.globalAlpha *= 1 - q; star(g, 11, -11 - q * 5, 4, t * 2); fs(g, '#ffd84d', C.line, 1.1); g.restore();
  },
  bubble(g, t) { // 비눗방울
    for (const [x, y, r, k] of [[-8, -9, 4.2, 1], [9, -10, 3, 2], [0, 0, 11, 0]]) {
      const b = Math.sin(t * 3 + k * 2) * 1.2;
      ell(g, x, y + b, r, r); fs(g, 'rgba(176,226,255,.62)', '#5b8fb9', k ? 1.4 : 2);
      g.beginPath(); g.arc(x, y + b, r * 0.7, Math.PI * 1.05, Math.PI * 1.5); g.strokeStyle = '#fff'; g.lineWidth = r * 0.2; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.arc(x, y + b, r * 0.72, 0.1, 0.9); g.strokeStyle = 'rgba(255,150,200,.8)'; g.lineWidth = r * 0.13; g.stroke();
      if (!k) { g.save(); g.translate(0, b); face(g, 0.4, 3.6); g.restore(); }
    }
  },
  banana(g, t) {
    g.save(); g.rotate(Math.sin(t * 3.2) * 0.1);
    g.beginPath(); g.moveTo(-10, -7.5); g.quadraticCurveTo(-7, 5.5, 8.5, 2.5); g.quadraticCurveTo(12.4, 1.8, 12.2, 5); g.quadraticCurveTo(8, 11.5, -2, 9.4); g.quadraticCurveTo(-12.6, 6.4, -13.4, -6); g.closePath(); fs(g, '#ffdc4a', C.line, 2);
    line(g, [-10.4, -2, -6, 6.6, 6, 6.2], 1.3, '#e9b52c');
    rr(g, -14.6, -11.6, 5.4, 5.4, 1.6); fs(g, '#a97a3d', C.line, 1.7);
    g.save(); g.translate(-3, 4.4); g.rotate(0.2); face(g, 0, 2.7, 0.85); g.restore();
    g.restore();
  },
  peel(g) { // 바닥에 철퍼덕
    for (const a of [-2.75, 0.2, 1.05, 2.1]) {
      g.save(); g.scale(1, 0.62); g.rotate(a);
      g.beginPath(); g.moveTo(0, -3.6); g.quadraticCurveTo(10, -6, 14.5, 0.6); g.quadraticCurveTo(9, 5.6, 0, 3.6); g.closePath(); fs(g, '#ffdc4a', C.line, 2);
      line(g, [3, 0, 8, -0.8, 11.5, 0.4], 1.2, '#fff3b0');
      g.restore();
    }
    ell(g, 0, -1.5, 5, 4); fs(g, '#ffdc4a', C.line, 1.8);
    line(g, [0, -4.6, 1, -8.4], 4.4); line(g, [0, -4.6, 1, -8.4], 1.9, '#a97a3d');
  },
  box(g, t) { // 옷 상자
    const j = Math.max(0, Math.sin(t * 3.4)) * 2.2;
    rr(g, -11.5, -4, 23, 14, 3.5); fs(g, '#ffb3c4', C.line, 2);
    g.fillStyle = '#fff'; g.fillRect(-2.2, -3, 4.4, 12);
    for (const s of [-1, 1]) { heart(g, s * 7, 3, 2.1); fs(g, '#ff7d8c', null); }
    g.save(); g.translate(0, -j); g.rotate(Math.sin(t * 3.4) * 0.05);
    if (j > 0.3) { g.save(); g.globalAlpha *= Math.min(1, j); star(g, -8, -9 - j, 2.6, t); fs(g, '#ffd84d', C.line, 0.9); g.restore(); }
    rr(g, -13, -9, 26, 7.4, 3); fs(g, '#ff8fa3', C.line, 2);
    g.fillStyle = '#fff'; g.fillRect(-2.2, -8, 4.4, 5.6);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(s * 4, -17, s * 9, -14); g.quadraticCurveTo(s * 9.5, -9.4, 0, -9); g.closePath(); fs(g, '#59c3b5', C.line, 1.6); }
    ell(g, 0, -9.6, 2.1, 2.1); fs(g, '#8fe0d4', C.line, 1.4);
    g.restore();
  },
};
export function drawItem(g, k, t = 0, s = 1) {
  g.save(); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  DRAW[k]?.(g, t);
  g.restore();
}
