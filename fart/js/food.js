// 음식, 아이템, 방구 구름 그림. 모두 원점 가운데, 크기는 대략 ±17.
import { C, rr, heart, drawCoffee, drawMochi } from '../../js/art.js';
import { ell, fs, ln, clothespin } from './chars.js';

const TAU = Math.PI * 2;
const L = C.line;
// 음식에 달린 쪼꼬만 얼굴
function face(g, x, y, s = 1, col = L) {
  for (const d of [-1, 1]) { ell(g, x + d * 3.6 * s, y, 1.1 * s, 1.4 * s); fs(g, col, null); ell(g, x + d * 6.2 * s, y + 2.2 * s, 1.7 * s, 1.1 * s); fs(g, 'rgba(255,120,120,.6)', null); }
  ln(g, [x - 1.4 * s, y + 1.8 * s, x, y + 3.2 * s, x + 1.4 * s, y + 1.8 * s], 1 * s, col);
}
function poly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }
function steam(g, t, y = -14, col = '#d9b9a4') { g.save(); g.globalAlpha *= 0.75; for (const d of [-4, 4]) ln(g, [d, y, d + Math.sin(t * 4 + d) * 3, y - 3.4, d, y - 7], 1.5, col); g.restore(); }

export const PIC = {
  // ── 뀌는 쪽 ──
  potato(g) {
    g.save(); g.rotate(-0.3); ell(g, 0, 0, 17, 11.5); fs(g, '#b0567a', L, 2);
    ell(g, 5, -1, 9.6, 7.6); fs(g, '#ffd35c', L, 1.6); ell(g, 7, -3.4, 3, 1.5); fs(g, '#fff0b8', null); g.restore(); face(g, 3.6, -0.6, 0.95);
  },
  beans(g) {
    g.save(); g.rotate(-0.42); g.beginPath(); g.moveTo(-18, 0); g.quadraticCurveTo(0, -15, 18, -2); g.quadraticCurveTo(2, 15, -18, 0); g.closePath(); fs(g, '#7fc24f', L, 2);
    for (const [i, x] of [-9, 0, 9].entries()) { ell(g, x, -0.4, 5, 5); fs(g, '#c9ea8e', L, 1.4); if (i === 1) face(g, x, -1, 0.52); }
    ln(g, [18, -2, 20, -6, 17, -8], 2); g.restore();
  },
  egg(g) { ell(g, 0, 0, 13.4, 16.4); fs(g, '#fffdf6', L, 2); ell(g, 0, 3, 8.4, 8.4); fs(g, '#ffc53d', L, 1.4); ell(g, -5, -9, 3, 1.8, -0.5); fs(g, '#fff', null); face(g, 0, 2, 0.82); },
  soda(g) {
    rr(g, -9.5, -14, 19, 29, 4.5); fs(g, '#63c76d', L, 2); rr(g, -8, -17, 16, 5, 2); fs(g, '#e4eaee', L, 1.6); g.fillStyle = '#fff'; g.fillRect(-8.5, -5, 17, 12); face(g, 0, 0, 0.88);
    for (const [x, y, r] of [[-5, -8.6, 1.2], [4, -9.5, 1.6], [0, 11, 1.4], [5.4, 10, 1]]) { ell(g, x, y, r, r); fs(g, '#d9f7dc', null); }
  },
  tteok(g, t = 0) {
    for (const [x, y, r] of [[-7, -5, -0.5], [6, -6, 0.5], [0, -8, 0.1]]) { g.save(); g.translate(x, y); g.rotate(r); rr(g, -8, -3.6, 16, 7.2, 3.6); fs(g, '#ff6a45', L, 1.6); rr(g, -5, -2.4, 7, 1.8, 0.9); fs(g, '#ffb59c', null); g.restore(); }
    g.beginPath(); g.moveTo(-16, -3); g.quadraticCurveTo(-14, 14, 0, 14); g.quadraticCurveTo(14, 14, 16, -3); g.quadraticCurveTo(0, 2, -16, -3); g.closePath(); fs(g, '#fff', L, 2); face(g, 0, 5, 0.9); steam(g, t, -13, '#ffb59c');
  },
  milk(g) { poly(g, [-10, -5, 0, -15, 10, -5, 10, 15, -10, 15]); fs(g, '#fff', L, 2); rr(g, -8, -18, 16, 5, 1.6); fs(g, '#9ad0f2', L, 1.7); g.fillStyle = '#9ad0f2'; g.fillRect(-9, 8, 18, 6); ln(g, [-10, -5, 10, -5], 1.4); face(g, 0, 0.6, 0.92); },
  pizza(g) {
    g.save(); g.rotate(0.12); poly(g, [-15, -8, 15, -8, 0, 17]); fs(g, '#ffcf5c', L, 2); for (const [x, y] of [[-7, -3], [7, -2.5], [0, 8.5]]) { ell(g, x, y, 3, 3); fs(g, '#e5573f', L, 1.1); }
    rr(g, -17, -14, 34, 8, 4); fs(g, '#e0a04e', L, 2); face(g, 0, 0.4, 0.8); g.restore();
  },
  stew(g, t = 0) {
    ell(g, 0, -4, 15, 5.4); fs(g, '#c98a4b', L, 1.8); for (const [x, y] of [[-6, -5], [2, -3], [7, -5.6]]) { rr(g, x - 2.4, y - 2, 4.8, 4, 1); fs(g, '#fff3da', L, 0.9); }
    g.beginPath(); g.moveTo(-15, -3); g.quadraticCurveTo(-15, 13, 0, 13.4); g.quadraticCurveTo(15, 13, 15, -3); g.quadraticCurveTo(0, 5, -15, -3); g.closePath(); fs(g, '#5b4a4d', L, 2);
    for (const d of [-1, 1]) { ell(g, d * 17, 0, 3, 2.4); fs(g, '#5b4a4d', L, 1.6); } face(g, 0, 5.4, 0.92, '#fff'); steam(g, t, -11);
  },
  // ── 피하는 쪽 ──
  coffee(g, t = 0) { g.save(); g.translate(0, 1); drawCoffee(g, 1.12, t); g.restore(); },
  mochi(g, t = 0) { drawMochi(g, 1.3, t); },
  mint(g) { for (const d of [-1, 1]) { poly(g, [d * 8, 0, d * 18, -7, d * 16, 0, d * 18, 7]); fs(g, '#bdf0df', L, 1.7); } ell(g, 0, 0, 10.6, 10.6); fs(g, '#fff', L, 2); g.save(); ell(g, 0, 0, 9.6, 9.6); g.clip(); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + 0.4; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 11, a, a + 0.7); g.closePath(); fs(g, '#7fdcc0', null); } g.restore(); face(g, 0, -0.6, 0.86); },
  yogurt(g) { g.beginPath(); g.moveTo(-6, -13); g.lineTo(6, -13); g.quadraticCurveTo(5, -7, 9, -3); g.quadraticCurveTo(11, 6, 8, 15); g.lineTo(-8, 15); g.quadraticCurveTo(-11, 6, -9, -3); g.quadraticCurveTo(-5, -7, -6, -13); g.closePath(); fs(g, '#ffe3cc', L, 2); rr(g, -7.6, -17, 15.2, 5, 1.8); fs(g, '#ff7d8c', L, 1.7); face(g, 0, 4, 0.95); },
  salad(g) {
    for (const [x, y, c] of [[-9, -6, '#7fc24f'], [0, -10, '#a5dc6b'], [9, -6, '#7fc24f'], [4, -5, '#a5dc6b']]) { ell(g, x, y, 6.6, 5.6); fs(g, c, L, 1.5); } for (const [x, y] of [[-4, -6.6], [8, -9]]) { ell(g, x, y, 3.3, 3.3); fs(g, '#ff6b5c', L, 1.2); }
    g.beginPath(); g.moveTo(-17, -3); g.quadraticCurveTo(-14, 14, 0, 14); g.quadraticCurveTo(14, 14, 17, -3); g.quadraticCurveTo(0, 1, -17, -3); g.closePath(); fs(g, '#fff', L, 2); face(g, 0, 5, 0.9);
  },
  plum(g) { poly(g, [-10, -10, 10, -10, 8, 15, -8, 15]); fs(g, 'rgba(255,255,255,.9)', L, 2); poly(g, [-9, -3, 9, -3, 7.4, 14, -7.4, 14]); fs(g, '#cfe28a', null); ell(g, 2, -5, 5.4, 5.4); fs(g, '#8fc04a', L, 1.5); ln(g, [2, -10, 5, -15, 9, -15], 1.7, '#4f8a35'); face(g, 0, 5, 0.86); },
  cotton(g) { poly(g, [-3, 4, 3, 4, 1.4, 19, -1.4, 19]); fs(g, '#ffe9c4', L, 1.6); puffy(g, 0, -4, 11.5, '#ffb9d2', 0, 7, L, 2); ell(g, -4, -9, 4, 2.4, -0.5); fs(g, 'rgba(255,255,255,.7)', null); face(g, 0, -4, 0.95); },
  bungeo(g) {
    g.save(); g.rotate(-0.12); poly(g, [9, 0, 18, -10, 19, -2, 16.6, 1, 19, 4, 17, 12]); fs(g, '#d98f3f', L, 1.8);
    g.beginPath(); g.moveTo(-17, 2); g.bezierCurveTo(-15, -13, 4, -15, 12, -2); g.quadraticCurveTo(13.4, 1, 12, 4); g.bezierCurveTo(4, 15, -14, 14, -17, 2); g.closePath(); fs(g, '#f3b45e', L, 2);
    for (const [x, y] of [[0, -5], [0, 1], [0, 7], [5, -2], [5, 4]]) { g.beginPath(); g.arc(x, y, 3.2, -1.25, 1.25); g.strokeStyle = '#c27f35'; g.lineWidth = 1.4; g.stroke(); }
    poly(g, [-2, 8, 5, 8, 3, 14]); fs(g, '#d98f3f', L, 1.3); ell(g, -10, -2, 1.6, 1.9); fs(g, L, null); ell(g, -8, 3, 2.4, 1.4); fs(g, 'rgba(255,110,110,.65)', null); ln(g, [-15.4, 3.4, -13.6, 5.2, -11.8, 4], 1.2); g.restore();
  },
  // ── 떨어지는 아이템 ──
  pin(g) { clothespin(g, 0, 0, 1.45, 0.3); },
  fan(g, t = 0) {
    rr(g, -3, 4, 6, 14, 3); fs(g, '#ffb3c0', L, 1.8); ell(g, 0, -4, 13, 13); fs(g, '#eafaff', L, 2.2);
    g.save(); g.translate(0, -4); g.rotate(t * 14); for (let i = 0; i < 3; i++) { g.rotate(TAU / 3); ell(g, 0, -5.4, 3, 5.4, 0.35); fs(g, '#7fcbe8', null); } g.restore(); ell(g, 0, -4, 2.8, 2.8); fs(g, '#ff8a98', L, 1.3);
  },
  gogu(g, t = 0) { PIC.potato(g); steam(g, t, -12, '#e08a5a'); },
  chili(g, t = 0) { g.save(); g.rotate(Math.sin(t * 6) * 0.08); g.beginPath(); g.moveTo(-7, -9); g.quadraticCurveTo(12, -12, 9, 3); g.quadraticCurveTo(6, 13, -9, 16); g.quadraticCurveTo(1, 6, -7, -9); g.closePath(); fs(g, '#ef4a3c', L, 2); g.beginPath(); g.moveTo(-9, -8); g.quadraticCurveTo(-1, -15, 9, -8); g.quadraticCurveTo(0, -6, -9, -8); fs(g, '#5fae4a', L, 1.6); ln(g, [0, -11, 1, -17], 2.4, '#4d8f3c'); face(g, 2.6, -1, 0.72); g.restore(); },
};
export function pic(g, k, x, y, s = 1, t = 0) { g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round'; PIC[k]?.(g, t); g.restore(); }

// 뭉게뭉게 덩어리
export function puffy(g, x, y, r, col, t = 0, n = 7, line = L, lw = 2) {
  const P = Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU + t * 0.25, q = 1 + Math.sin(t * 5 + i * 2.1) * 0.05; return [x + Math.cos(a) * r * 0.62 * q, y + Math.sin(a) * r * 0.56 * q, r * (0.42 + (i % 2) * 0.05)]; });
  for (const pass of [0, 1]) { g.fillStyle = pass ? col : line; for (const [a, b, c] of P) { g.beginPath(); g.arc(a, b, c + (pass ? 0 : lw), 0, TAU); g.fill(); } if (pass) { g.beginPath(); g.arc(x, y, r * 0.66, 0, TAU); g.fill(); } }
}

// 방구 구름: 음식마다 색과 표정이 달라요
export const GAS = {
  potato: { c: '#ffd873', d: '#e0a93a', l: '#8a6420', eye: 'sleepy', n: 8 },
  beans: { c: '#c4e88a', d: '#8fbf4d', l: '#567a2c', eye: 'dot', n: 6 },
  egg: { c: '#e8e07a', d: '#bfb23a', l: '#77701f', eye: 'grr', n: 7 },
  soda: { c: '#c3f3ee', d: '#6fcfc9', l: '#34807d', eye: 'grr', n: 6 },
  tteok: { c: '#ffb08c', d: '#f0683f', l: '#93391c', eye: 'grr', n: 7 },
  milk: { c: '#fffaf0', d: '#d9cdb8', l: '#83735c', eye: 'happy', n: 7 },
  pizza: { c: '#ffc487', d: '#e58a3c', l: '#8a4d18', eye: 'dot', n: 7 },
  stew: { c: '#cfb3d9', d: '#9b74ad', l: '#5c3d6b', eye: 'sneaky', n: 7 },
};
// f: {k, x, y, r, age, on, out, vx, vy}
export function drawGas(g, f, t, look = 0) {
  const G = GAS[f.k], out = f.out ? Math.min(1, f.out / 0.32) : 0, born = Math.min(1, f.age / 0.16), r = f.r * (0.35 + 0.65 * born) * (1 + out * 0.25) * Math.sqrt(1 - out);
  if (r < 1) return;
  g.save(); g.translate(f.x, f.y);
  if (f.on) { // 바닥에 남은 방구: 납작하게 깔려서 흔들흔들
    g.scale(1.06 + Math.sin(t * 3) * 0.03, 0.9 - Math.sin(t * 3) * 0.03);
    if (f.on > 2.5) { const q = 1 - (f.on - 2.5) * 0.35; g.scale(q, q); } // 곧 사라져요
  } else if (f.boing && f.age - f.boing < 0.18) g.scale(0.78, 1.16);
  // 꼬리 구름
  if (!f.on && !out) for (const i of [1, 2, 3]) { const q = i * r * 0.5, a = Math.hypot(f.vx, f.vy) || 1; g.save(); g.globalAlpha *= 0.55 - i * 0.12; ell(g, (-f.vx / a) * (r * 0.6 + q) + Math.sin(t * 9 + i * 2) * 3, (-f.vy / a) * (r * 0.6 + q), r * (0.42 - i * 0.09), r * (0.38 - i * 0.08)); g.fillStyle = G.c; g.fill(); g.restore(); }
  puffy(g, 0, 0, r, G.c, t * 2 + f.id, G.n, G.l, Math.max(1.6, r * 0.075));
  g.save(); g.globalAlpha *= 0.6; ell(g, -r * 0.38, -r * 0.42, r * 0.24, r * 0.13, -0.5); g.fillStyle = '#fff'; g.fill(); ell(g, r * 0.1, r * 0.5, r * 0.5, r * 0.17); g.fillStyle = G.d; g.globalAlpha *= 0.55; g.fill(); g.restore();
  // 얼굴
  const s = Math.max(5, r * 0.36), ey = -r * 0.04; g.lineCap = 'round';
  for (const d of [-1, 1]) {
    const x = d * s * 0.72;
    if (G.eye === 'sleepy') ln(g, [x - s * 0.3, ey, x, ey + s * 0.26, x + s * 0.3, ey], s * 0.17, G.l);
    else if (G.eye === 'happy') ln(g, [x - s * 0.3, ey + s * 0.1, x, ey - s * 0.3, x + s * 0.3, ey + s * 0.1], s * 0.17, G.l);
    else { ell(g, x + (G.eye === 'sneaky' ? look * s * 0.18 : 0), ey, s * 0.17, s * 0.23); fs(g, G.l, null); if (G.eye === 'grr') ln(g, [x + d * s * 0.34, ey - s * 0.55, x - d * s * 0.2, ey - s * 0.32], s * 0.16, G.l); if (G.eye === 'sneaky') ln(g, [x - s * 0.32, ey - s * 0.28, x + s * 0.32, ey - s * 0.28], s * 0.16, G.l); }
    ell(g, x + d * s * 0.42, ey + s * 0.42, s * 0.24, s * 0.15); fs(g, 'rgba(255,110,110,.45)', null);
  }
  if (G.eye === 'grr') ln(g, [-s * 0.24, ey + s * 0.62, 0, ey + s * 0.36, s * 0.24, ey + s * 0.62], s * 0.16, G.l); else ln(g, [-s * 0.24, ey + s * 0.38, 0, ey + s * 0.66, s * 0.24, ey + s * 0.38], s * 0.16, G.l);
  if (f.k === 'tteok' && !out) for (const d of [-0.5, 0, 0.5]) { const h = r * (0.34 + Math.sin(t * 14 + d * 9) * 0.08); g.beginPath(); g.moveTo(d * r - r * 0.12, -r * 0.9); g.quadraticCurveTo(d * r - r * 0.1, -r * 0.9 - h * 0.5, d * r, -r * 0.9 - h); g.quadraticCurveTo(d * r + r * 0.18, -r * 0.9 - h * 0.4, d * r + r * 0.12, -r * 0.9); fs(g, '#ff7a45', G.l, 1.4); }
  if (f.k === 'soda' && !out) for (let i = 0; i < 4; i++) { const q = (t * 2 + i / 4) % 1; ell(g, Math.sin(i * 2.3) * r * 0.7, -r * (0.9 + q * 1.6), 2.6 * (1 - q) + 0.6, 2.6 * (1 - q) + 0.6); fs(g, '#e9fffd', G.l, 1); }
  if (f.on) for (const d of [-0.55, 0.05, 0.6]) { g.save(); g.globalAlpha *= 0.7; const y = -r * 0.95 - ((t * 12 + d * 20) % 8); ln(g, [d * r, y, d * r + Math.sin(t * 5 + d) * 4, y - 5, d * r, y - 10], 2, G.d); g.restore(); }
  g.restore();
}
