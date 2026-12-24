// 음식 16가지와 아이템 그림. 원점이 가운데, 반지름 24 안에 들어오게 그려요.
import { C, rr, heart } from '../../js/art.js';

const TAU = Math.PI * 2;
const ell = (g, x, y, rx, ry, a = 0, s = 0, e = TAU) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, s, e); };
const fs = (g, fill, st = C.line, w = 1.8) => { if (fill) { g.fillStyle = fill; g.fill(); } if (st) { g.strokeStyle = st; g.lineWidth = w; g.stroke(); } };
const dot = (g, x, y, r, c) => { ell(g, x, y, r, r); g.fillStyle = c; g.fill(); };
const curve = (g, p, w, c) => { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };

// 음식에 붙는 작은 얼굴
export function face(g, x, y, s = 1, mood = '', col = C.line) {
  g.lineCap = 'round';
  for (const d of [-1, 1]) {
    if (mood === 'happy') curve(g, [x + d * 5 * s - 1.7 * s, y + 0.6 * s, x + d * 5 * s, y - 2.2 * s, x + d * 5 * s + 1.7 * s, y + 0.6 * s], 1.3 * s, col);
    else if (mood === 'sad') curve(g, [x + d * 5 * s - 1.6 * s, y - 0.4 * s, x + d * 5 * s, y + 1.6 * s, x + d * 5 * s + 1.6 * s, y - 0.4 * s], 1.3 * s, col);
    else { dot(g, x + d * 5 * s, y, 1.55 * s, col === C.line ? '#3a2226' : col); if (col === C.line) dot(g, x + d * 5 * s - 0.5 * s, y - 0.55 * s, 0.55 * s, '#fff'); }
    ell(g, x + d * 8.6 * s, y + 2.4 * s, 2 * s, 1.2 * s); fs(g, 'rgba(255,130,135,.75)', null);
  }
  if (mood === 'sad') curve(g, [x - 1.8 * s, y + 3.8 * s, x, y + 2 * s, x + 1.8 * s, y + 3.8 * s], 1.2 * s, col);
  else curve(g, [x - 1.9 * s, y + 1.8 * s, x, y + 4 * s, x + 1.9 * s, y + 1.8 * s], 1.2 * s, col);
}
function steam(g, t, y = -18) {
  g.save(); g.lineCap = 'round';
  for (const d of [-7, 1, 9]) {
    const q = (t * 0.55 + d * 0.13 + 1) % 1;
    g.globalAlpha = Math.sin(q * Math.PI) * 0.75;
    g.beginPath(); g.moveTo(d, y - q * 7); g.quadraticCurveTo(d + 3, y - 3 - q * 7, d, y - 6 - q * 7); g.quadraticCurveTo(d - 3, y - 9 - q * 7, d, y - 12 - q * 7);
    g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.stroke();
  }
  g.restore();
}
// 그릇: 앞쪽 몸통, 국물이나 소스가 보이는 윗면
function bowl(g, col, inside, o = {}) {
  const { rx = 22, ry = 7.5, y = -3, h = 19, foot = 9, band } = o;
  g.beginPath(); g.moveTo(-foot, y + h); g.lineTo(-foot + 1, y + h + 2.6); g.lineTo(foot - 1, y + h + 2.6); g.lineTo(foot, y + h); fs(g, col);
  g.beginPath(); g.moveTo(-rx, y); g.bezierCurveTo(-rx + 1, y + h * 0.75, -foot - 5, y + h, 0, y + h); g.bezierCurveTo(foot + 5, y + h, rx - 1, y + h * 0.75, rx, y); g.closePath(); fs(g, col);
  if (band) { g.save(); g.clip(); ell(g, 0, y + 2.4, rx, ry + 1.6); g.strokeStyle = band; g.lineWidth = 2.2; g.stroke(); g.restore(); }
  ell(g, 0, y, rx, ry); fs(g, col);
  ell(g, 0, y + 0.4, rx - 2.6, ry - 1.9); fs(g, inside, C.line, 1.1);
}
const POT = (g, soup) => {
  for (const s of [-1, 1]) { rr(g, s * 21 - 4, -1, 8, 5.4, 2.4); fs(g, '#4d3b3c'); }
  bowl(g, '#5b4747', soup, { rx: 20.5, foot: 11, band: '#7a6262' });
};
function noodles(g, c, dark, o = {}) { // 윗면에 소복한 면
  const { y = -5, rx = 14.5, h = 8, wave = false } = o;
  g.beginPath(); g.moveTo(-rx, y + 2); g.bezierCurveTo(-rx, y - h, -rx * 0.5, y - h - 2, 0, y - h - 2); g.bezierCurveTo(rx * 0.5, y - h - 2, rx, y - h, rx, y + 2); g.quadraticCurveTo(0, y + 7, -rx, y + 2); g.closePath(); fs(g, c, C.line, 1.4);
  g.save(); g.clip(); g.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const yy = y - h + 1 + i * 3;
    g.beginPath();
    for (let x = -rx; x <= rx; x += 2) g[x === -rx ? 'moveTo' : 'lineTo'](x, yy + (wave ? Math.sin(x * 1.1 + i * 2) * 1.2 : Math.sin(x * 0.22 + i * 1.3) * 1.8));
    g.strokeStyle = dark; g.lineWidth = 0.95; g.stroke();
  }
  g.restore();
}
const egg = (g, x, y, r = 5) => { ell(g, x, y, r, r * 0.78); fs(g, '#fff', C.line, 1.2); ell(g, x, y, r * 0.52, r * 0.42); fs(g, '#ffb52e', null); };
const leek = (g, pts) => { for (const [x, y] of pts) { ell(g, x, y, 1.7, 1.15); g.strokeStyle = '#5fae4b'; g.lineWidth = 1.1; g.stroke(); } };
const sticks = (g, c, pts, w = 1.7) => { g.lineCap = 'round'; for (const [x, y, a] of pts) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); g.strokeStyle = C.line; g.lineWidth = w + 1.4; g.stroke(); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } };
function plate(g, y = 13) { ell(g, 0, y, 23.5, 7); fs(g, '#fff'); ell(g, 0, y - 0.6, 17.5, 4.4); fs(g, '#f3ece4', null); }
const bubbles = (g, t, c) => { for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i * 0.27) % 1; g.globalAlpha = 1 - q; ell(g, [-11, 9, -2, 13][i], [-2, -1.5, 0.4, -3.4][i], 1 + q * 1.8, 0.7 + q * 1.3); g.strokeStyle = c; g.lineWidth = 0.9; g.stroke(); } g.globalAlpha = 1; };

const FOOD = {
  kimbap(g, t, m) {
    plate(g, 14);
    const roll = (x, y, r, f) => {
      ell(g, x, y, r, r); fs(g, '#3c4a3f'); ell(g, x, y, r - 2, r - 2); fs(g, '#fffdf6', null);
      if (!f) { rr(g, x - r * 0.42, y - r * 0.42, r * 0.4, r * 0.84, 1); fs(g, '#ffcf4d', null); rr(g, x + r * 0.02, y - r * 0.42, r * 0.36, r * 0.42, 1); fs(g, '#ff8a5c', null); rr(g, x + r * 0.02, y + r * 0.04, r * 0.36, r * 0.4, 1); fs(g, '#7cb95c', null); } else {
        for (const [a, c] of [[-2.2, '#ffcf4d'], [-1.57, '#ff8a5c'], [-0.94, '#7cb95c']]) { ell(g, x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5, 2.7, 2.7); fs(g, c, null); }
        face(g, x, y + 2.4, 0.95, m);
      }
    };
    roll(-12, 0, 10.5, 0); roll(12.5, -1, 10.5, 0); roll(0, 4, 13, 1);
  },
  omurice(g, t, m) {
    plate(g, 12);
    g.beginPath(); g.moveTo(-19, 10); g.bezierCurveTo(-20, -10, -8, -15, 0, -15); g.bezierCurveTo(8, -15, 20, -10, 19, 10); g.quadraticCurveTo(0, 16.5, -19, 10); g.closePath(); fs(g, '#ffd65c');
    curve(g, [-13, -4, -9, -11, -2, -12], 2, 'rgba(255,255,255,.75)');
    heart(g, 1.5, -5.5, 5.2); fs(g, '#e8483f', C.line, 1.3);
    face(g, 0, 5, 1.1, m);
    for (const [x, y] of [[17, 11], [20.5, 9]]) dot(g, x, y, 1.6, '#7cb95c');
  },
  jjajang(g, t, m) {
    bowl(g, '#fff', '#5a3a2c', { band: '#59b5a8' }); noodles(g, '#6a4434', '#3e271f', { h: 7 });
    sticks(g, '#a8d66e', [[-5, -13, 0.5], [-1, -15, 0.9], [3, -14, 0.2]], 1.5);
    for (const [x, y] of [[-9, -5], [8, -6], [2, -4]]) { rr(g, x - 1.6, y - 1.6, 3.2, 3.2, 1); fs(g, '#c98a5b', C.line, 0.8); }
    face(g, 0, 7, 1.05, m);
  },
  pasta(g, t, m) {
    plate(g, 12);
    g.beginPath(); g.moveTo(-18, 9); g.bezierCurveTo(-18, -6, -8, -13, 1, -13); g.bezierCurveTo(9, -13, 18, -6, 18, 9); g.quadraticCurveTo(0, 16, -18, 9); g.closePath(); fs(g, '#fff0c4');
    g.save(); g.clip(); for (let i = 0; i < 5; i++) { ell(g, 0, 8, 6 + i * 3.6, 5 + i * 3.7, 0, Math.PI, TAU); g.strokeStyle = '#ecc983'; g.lineWidth = 1.2; g.stroke(); } g.restore();
    ell(g, 0, -11, 5, 2.6, -0.4); fs(g, '#6fb457', C.line, 1.2); ell(g, 5, -9.5, 4, 2.2, 0.5); fs(g, '#8ccb6e', C.line, 1.2);
    for (const [x, y] of [[-12, 1], [12, 0]]) { g.beginPath(); g.arc(x, y, 3.6, Math.PI, 0); g.lineTo(x + 1.3, y); g.lineTo(x + 1.3, y + 3); g.lineTo(x - 1.3, y + 3); g.lineTo(x - 1.3, y); g.closePath(); fs(g, '#d9ae85', C.line, 1.1); }
    face(g, 0, 5, 1.05, m);
  },
  seolleong(g, t, m) {
    POT(g, '#fffaf0');
    ell(g, -6, -3.6, 5, 2.4, 0.2); fs(g, '#d8a98e', C.line, 1); ell(g, 5.5, -4.6, 5, 2.2, -0.2); fs(g, '#cf9c80', C.line, 1);
    leek(g, [[-1, -1.2], [2, -2.6], [10, -2], [-11, -1.6], [0, -5.6], [7, -0.6]]);
    face(g, 0, 7.5, 1.05, m, '#fff4e6'); steam(g, t, -12);
  },
  samgye(g, t, m) {
    POT(g, '#fff3cf');
    for (const s of [-1, 1]) { g.save(); g.translate(s * 9, -7); g.rotate(s * 0.6); rr(g, -1.6, -11, 3.2, 8, 1.4); fs(g, '#fff', C.line, 1.2); dot(g, -1.4, -11, 1.7, '#fff'); dot(g, 1.4, -11, 1.7, '#fff'); ell(g, 0, 0, 4.6, 5.6); fs(g, '#ffe2bd', C.line, 1.4); g.restore(); }
    g.beginPath(); g.moveTo(-10.5, -3); g.bezierCurveTo(-10, -14, 10, -14, 10.5, -3); g.quadraticCurveTo(0, 0.6, -10.5, -3); g.closePath(); fs(g, '#ffe9cb', C.line, 1.5);
    leek(g, [[-13, -2], [13, -2]]); ell(g, 0, -1.6, 2.2, 1.6); fs(g, '#c04a3c', C.line, 0.9);
    face(g, 0, 7.5, 1.05, m, '#fff4e6'); steam(g, t, -17);
  },
  kalguksu(g, t, m) {
    bowl(g, '#a9dccf', '#fff1cf', { band: '#fff' }); noodles(g, '#fffaea', '#e6d3a5', { h: 5, rx: 13 });
    sticks(g, '#a3d16c', [[-6, -11, 0.4], [1, -12, 0.15]]); sticks(g, '#ff9d5c', [[-1, -9, 0.6]]);
    for (const [x, y] of [[-14, -3], [14, -3.4]]) { g.beginPath(); g.arc(x, y, 3.8, Math.PI, 0); g.closePath(); fs(g, '#e2c9a8', C.line, 1.1); curve(g, [x, y, x, y - 2, x, y - 3.2], 0.8, C.line); }
    face(g, 0, 7, 1.05, m); steam(g, t, -15);
  },
  udon(g, t, m) {
    bowl(g, '#5b83b8', '#e9b56a', { band: '#fff' }); noodles(g, '#fffdf5', '#e2d6bd', { h: 5, rx: 13 });
    ell(g, 7.5, -7.5, 5, 4); fs(g, '#fff', C.line, 1.2); g.beginPath(); for (let i = 0; i < 12; i++) { const a = i * 0.75, r = 0.25 * i; g[i ? 'lineTo' : 'moveTo'](7.5 + Math.cos(a) * r, -7.5 + Math.sin(a) * r * 0.8); } g.strokeStyle = '#ff7d9c'; g.lineWidth = 1.2; g.stroke();
    g.save(); g.translate(-7, -8); g.rotate(-0.3); rr(g, -5, -3, 10, 6, 1.6); fs(g, '#e9a659', C.line, 1.2); g.restore();
    leek(g, [[0, -4], [2, -11]]); face(g, 0, 7, 1.05, m); steam(g, t, -14);
  },
  bibimbap(g, t, m) {
    bowl(g, '#e6b84f', '#fff', { band: '#f7dc8c' });
    const cols = ['#ff9d5c', '#7cb95c', '#fff3c9', '#a9744f', '#d8e8a0', '#f7d35c'];
    g.save(); ell(g, 0, -5.5, 17, 6.6); fs(g, '#fff', C.line, 1.4); g.clip();
    cols.forEach((c, i) => { g.beginPath(); g.moveTo(0, -5.5); g.ellipse(0, -5.5, 20, 9, 0, (i / 6) * TAU, ((i + 1) / 6) * TAU); g.closePath(); fs(g, c, C.line, 0.8); }); g.restore();
    ell(g, 0, -7.4, 7.4, 4.4); fs(g, '#fff', C.line, 1.2); ell(g, 0, -8.2, 3.8, 2.7); fs(g, '#ffb52e', C.line, 0.9); ell(g, 6.5, -5, 3, 1.6); fs(g, '#d9342e', C.line, 0.8);
    face(g, 0, 7, 1.05, m);
  },
  jeyuk(g, t, m) {
    plate(g, 12);
    g.beginPath(); g.moveTo(-20, 9.5); g.bezierCurveTo(-21, -6, -12, -12, -5, -11); g.bezierCurveTo(3, -10, 6, 0, 5, 12); g.quadraticCurveTo(-10, 14.6, -20, 9.5); g.closePath(); fs(g, '#fffdf6');
    g.beginPath(); g.moveTo(1, 12.5); g.bezierCurveTo(-3, 2, 2, -8, 10, -7); g.bezierCurveTo(18, -7, 22, 2, 20, 9); g.quadraticCurveTo(12, 14, 1, 12.5); g.closePath(); fs(g, '#d9502f');
    for (const [x, y, a] of [[6, 0, 0.3], [13, -2, -0.4], [15, 5, 0.2], [7, 7, -0.2]]) { ell(g, x, y, 4, 2, a); fs(g, '#f08a55', C.line, 0.9); }
    sticks(g, '#8ccb6e', [[8, -7, 0.4]], 1.4); for (const [x, y] of [[-14, -4], [-10, -7], [11, 2], [16, 1]]) dot(g, x, y, 0.7, x < 0 ? '#5a3436' : '#fff3c9');
    face(g, -8, 3.5, 1, m);
  },
  naengmyeon(g, t, m) {
    bowl(g, '#d5dde3', '#c8352c', { band: '#fff', rx: 23 }); noodles(g, '#a7765c', '#7a4e3c', { h: 7, rx: 13.5 });
    ell(g, 0, -10.5, 8.6, 4); fs(g, '#d9382e', C.line, 1.3); egg(g, 3, -14, 5);
    sticks(g, '#a8d66e', [[-10, -10, -0.2], [-9, -7.6, 0]], 1.5); face(g, 0, 7, 1.05, m);
  },
  jjolmyeon(g, t, m) {
    bowl(g, '#ffb3bd', '#d84a30', { band: '#fff' }); noodles(g, '#ff9c57', '#e06a2c', { h: 8, rx: 14 });
    sticks(g, '#c8e59a', [[-10, -11, 0.7], [-7, -14, 0.5], [-4, -15, 0.8]], 1.5); sticks(g, '#c7a1dd', [[2, -15, 0.4], [5, -13, 0.6]], 1.5); egg(g, 8.5, -8, 4.6);
    face(g, 0, 7, 1.05, m);
  },
  kimchi(g, t, m) {
    POT(g, '#d4442f'); bubbles(g, t, '#ff9a7c');
    for (const [x, y, a] of [[-8, -6, -0.1], [7, -6.6, 0.12]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -4.4, -3, 8.8, 6, 1.4); fs(g, '#fffaf0', C.line, 1.2); g.restore(); }
    g.beginPath(); g.moveTo(-3, -3); g.quadraticCurveTo(-3, -11, 1, -11); g.quadraticCurveTo(4, -10, 3, -3); g.closePath(); fs(g, '#f08a55', C.line, 1.2); leek(g, [[11, -1.6], [-12, -1.8], [0, -1]]);
    face(g, 0, 7.5, 1.05, m, '#fff4e6'); steam(g, t, -13);
  },
  sundubu(g, t, m) {
    POT(g, '#e2563a'); bubbles(g, t, '#ffb79c');
    for (const [x, y, r] of [[-9, -4.4, 5], [-1, -6.4, 5.4], [8.5, -4.6, 5]]) { ell(g, x, y, r, r * 0.72); fs(g, '#fffdf8', C.line, 1.2); }
    ell(g, 0.5, -4, 4, 2.9); fs(g, '#ffb52e', C.line, 1); leek(g, [[-13, -2], [13, -1.6]]);
    face(g, 0, 7.5, 1.05, m, '#fff4e6'); steam(g, t, -13);
  },
  jjamppong(g, t, m) {
    bowl(g, '#fff', '#d63a2a', { band: '#e0403f', rx: 23 }); noodles(g, '#ffe3a8', '#e2ab58', { h: 4.6, rx: 12 });
    g.beginPath(); g.arc(-8, -9, 5, Math.PI * 0.75, Math.PI * 1.95); g.strokeStyle = C.line; g.lineWidth = 5.4; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#ff9d7c'; g.lineWidth = 3; g.stroke();
    for (const [x, y, a] of [[9, -8, 0.5], [13.5, -4, 0.2]]) { ell(g, x, y, 4.6, 2.8, a); fs(g, '#4b4766', C.line, 1.1); ell(g, x, y, 2.6, 1.3, a); fs(g, '#ffb35c', null); }
    leek(g, [[0, -10], [-2, -3], [3, -3]]); face(g, 0, 7, 1.05, m); steam(g, t, -14);
  },
  ramyeon(g, t, m) { // 양은냄비 라면
    for (const s of [-1, 1]) { ell(g, s * 21.5, 1, 4.4, 3.2); g.strokeStyle = C.line; g.lineWidth = 4.2; g.stroke(); g.strokeStyle = '#e9b93f'; g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.moveTo(-20, -3); g.lineTo(-18, 14); g.quadraticCurveTo(0, 19.5, 18, 14); g.lineTo(20, -3); g.closePath(); fs(g, '#ffd75e');
    ell(g, 0, -3, 20, 7); fs(g, '#ffe48c'); ell(g, 0, -2.6, 17.4, 5.2); fs(g, '#e8622f', C.line, 1.1);
    noodles(g, '#ffe08a', '#e0a63a', { y: -5, h: 6, rx: 13, wave: true }); egg(g, 5, -9, 5.4); leek(g, [[-7, -10], [-3, -5], [-10, -6]]);
    face(g, 0, 7, 1.05, m); steam(g, t, -15);
  },
  samgak(g, t, m) { // 편의점 삼각김밥
    g.beginPath(); g.moveTo(0, -17); g.quadraticCurveTo(4, -17, 6, -13); g.lineTo(19, 9); g.quadraticCurveTo(21, 15, 15, 15); g.lineTo(-15, 15); g.quadraticCurveTo(-21, 15, -19, 9); g.lineTo(-6, -13); g.quadraticCurveTo(-4, -17, 0, -17); g.closePath(); fs(g, '#fffdf6');
    g.save(); g.clip(); rr(g, -10, 6, 20, 12, 1.5); fs(g, '#3c4a3f'); g.restore();
    face(g, 0, -2, 1.05, m);
  },
};
export function drawFood(g, kind, R = 24, o = {}) {
  g.save(); g.scale(R / 24, R / 24); g.lineJoin = 'round'; g.lineCap = 'round';
  (FOOD[kind] || FOOD.samgak)(g, o.t || 0, o.mood || '');
  g.restore();
}

// ───────── 아이템 ─────────
const ITEM = {
  candy(g, t) {
    g.beginPath(); g.moveTo(2, 4); g.lineTo(9, 20); g.strokeStyle = C.line; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2.2; g.stroke();
    ell(g, -2, -4, 14, 14); fs(g, '#ff8fa3', C.line, 2.2);
    g.beginPath(); for (let i = 0; i < 26; i++) { const a = i * 0.5 + t, r = i * 0.47; g[i ? 'lineTo' : 'moveTo'](-2 + Math.cos(a) * r, -4 + Math.sin(a) * r); } g.strokeStyle = '#fff'; g.lineWidth = 2.8; g.stroke();
  },
  lens(g) {
    g.beginPath(); g.moveTo(6, 6); g.lineTo(16, 17); g.strokeStyle = C.line; g.lineWidth = 9; g.stroke(); g.strokeStyle = '#e0a45c'; g.lineWidth = 5; g.stroke();
    ell(g, -3, -4, 13, 13); fs(g, '#d8f2fb', C.line, 4.6); ell(g, -3, -4, 13, 13); g.strokeStyle = '#ffd84d'; g.lineWidth = 1.8; g.stroke();
    face(g, -3, -4, 1);
  },
  snack(g) {
    g.beginPath(); g.moveTo(-16, 17); g.lineTo(15, -17); g.strokeStyle = C.line; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = '#e9c48f'; g.lineWidth = 2; g.stroke();
    for (const [x, y, c] of [[-9, 9.5, '#e8744a'], [0, 0, '#ffd65c'], [9, -9.5, '#e8744a']]) { ell(g, x, y, 7.6, 6.6, -0.8); fs(g, c, C.line, 2); }
    face(g, 0, 0, 0.72);
  },
  shade(g) {
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 1.5, -6); g.lineTo(s * 20, -7.5); g.quadraticCurveTo(s * 21, 9, s * 11, 9); g.quadraticCurveTo(s * 2.4, 8, s * 1.5, -6); g.closePath(); fs(g, '#3a3340', C.line, 2.2); curve(g, [s * 11 - 5, 3, s * 11 - 4, -2, s * 11 + 1, -4], 2, 'rgba(255,255,255,.7)'); }
    curve(g, [-3, -5, 0, -8, 3, -5], 3, C.line);
  },
  shut(g) {
    curve(g, [-12, -6, 0, -26, 12, -6], 2, C.line); g.save(); g.rotate(-0.06); rr(g, -20, -7, 40, 22, 5); fs(g, '#fff8ec', C.line, 2.4);
    g.fillStyle = '#d8455d'; g.font = '9.5px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('재료 소진', 0, 4.6); g.restore();
  },
  gift(g, t) {
    const w = Math.sin(t * 7) * 0.06; g.save(); g.rotate(w);
    rr(g, -15, -4, 30, 20, 4); fs(g, '#ff9db0', C.line, 2.2); rr(g, -17, -10, 34, 9, 4); fs(g, '#ffb9c6', C.line, 2.2); g.fillStyle = '#fff3c9'; g.fillRect(-3, -9, 6, 24);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -10); g.quadraticCurveTo(s * 6, -22, s * 13, -17); g.quadraticCurveTo(s * 14, -10, 0, -10); fs(g, '#fff3c9', C.line, 2); }
    face(g, 0, 5, 1.05); g.restore();
  },
  whim(g, t) { // 변덕 회오리
    ell(g, 0, 0, 18, 18); fs(g, '#d9c2f2', C.line, 2.4);
    g.beginPath(); for (let i = 0; i < 34; i++) { const a = i * 0.42 + t * 3, r = i * 0.46; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } g.strokeStyle = '#8b62bd'; g.lineWidth = 3; g.stroke();
  },
};
export function drawItem(g, kind, R = 20, t = 0) {
  g.save(); g.scale(R / 20, R / 20); g.lineJoin = 'round'; g.lineCap = 'round'; ITEM[kind]?.(g, t); g.restore();
}
