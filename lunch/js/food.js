// 카드에 그리는 음식 18가지와 꽝, 카드 뒷면 그림. 원점이 가운데, 반지름 24 안에 들어오게 그려요.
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
  samgye(g, t, m) {
    POT(g, '#fff3cf');
    for (const s of [-1, 1]) { g.save(); g.translate(s * 9, -7); g.rotate(s * 0.6); rr(g, -1.6, -11, 3.2, 8, 1.4); fs(g, '#fff', C.line, 1.2); dot(g, -1.4, -11, 1.7, '#fff'); dot(g, 1.4, -11, 1.7, '#fff'); ell(g, 0, 0, 4.6, 5.6); fs(g, '#ffe2bd', C.line, 1.4); g.restore(); }
    g.beginPath(); g.moveTo(-10.5, -3); g.bezierCurveTo(-10, -14, 10, -14, 10.5, -3); g.quadraticCurveTo(0, 0.6, -10.5, -3); g.closePath(); fs(g, '#ffe9cb', C.line, 1.5);
    leek(g, [[-13, -2], [13, -2]]); ell(g, 0, -1.6, 2.2, 1.6); fs(g, '#c04a3c', C.line, 0.9);
    face(g, 0, 7.5, 1.05, m, '#fff4e6'); steam(g, t, -17);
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
  kimchi(g, t, m) {
    POT(g, '#d4442f'); bubbles(g, t, '#ff9a7c');
    for (const [x, y, a] of [[-8, -6, -0.1], [7, -6.6, 0.12]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -4.4, -3, 8.8, 6, 1.4); fs(g, '#fffaf0', C.line, 1.2); g.restore(); }
    g.beginPath(); g.moveTo(-3, -3); g.quadraticCurveTo(-3, -11, 1, -11); g.quadraticCurveTo(4, -10, 3, -3); g.closePath(); fs(g, '#f08a55', C.line, 1.2); leek(g, [[11, -1.6], [-12, -1.8], [0, -1]]);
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
  tangsu(g, t, m) { // 탕수육: 소스는 부어서
    plate(g, 12);
    for (const [x, y, a, r] of [[-12, 4, -0.4, 6.6], [12, 4, 0.5, 6.6], [-6, -4, 0.3, 6.4], [6.5, -4.6, -0.3, 6.4], [0, -11, 0.1, 6]]) { ell(g, x, y, r * 1.2, r * 0.86, a); fs(g, '#f0b25c', C.line, 1.5); curve(g, [x - r * 0.6, y - r * 0.2, x - r * 0.2, y - r * 0.65, x + r * 0.4, y - r * 0.45], 1.2, '#ffdca0'); }
    g.beginPath(); g.moveTo(-15, 6); g.bezierCurveTo(-13, -5, -6, -10, 0, -8); g.bezierCurveTo(8, -9, 14, -3, 15, 6); g.quadraticCurveTo(10, 13, 5, 9.5); g.quadraticCurveTo(0, 15, -5, 10); g.quadraticCurveTo(-11, 13, -15, 6); g.closePath(); fs(g, '#e8782f', C.line, 1.4);
    ell(g, -9, -1.5, 3, 1.4, -0.6); fs(g, 'rgba(255,255,255,.55)', null); rr(g, 5.6, -7, 5, 3.4, 1.2); fs(g, '#7cb95c', C.line, 1); rr(g, -4.6, -8.6, 4.6, 3.2, 1.2); fs(g, '#ff9d3c', C.line, 1);
    face(g, 0, 3, 1.05, m);
  },
  mandu(g, t, m) { // 군만두 셋
    plate(g, 13);
    const one = (x, y, k, f) => {
      g.save(); g.translate(x, y); g.scale(k, k);
      g.beginPath(); g.moveTo(-14, 6); g.quadraticCurveTo(-13, -11, 0, -11.5); g.quadraticCurveTo(13, -11, 14, 6); g.quadraticCurveTo(0, 11, -14, 6); g.closePath(); fs(g, '#ffe3ad', C.line, 1.7 / k);
      g.save(); g.clip(); ell(g, 0, 10, 15, 5.4); fs(g, '#e09a45', null); g.restore();
      for (const a of [-1.05, -0.55, 0, 0.55, 1.05]) curve(g, [Math.sin(a) * 12.4, -Math.cos(a) * 9.6 - 1, Math.sin(a) * 10.4, -Math.cos(a) * 7 - 0.4, Math.sin(a) * 9.6, -Math.cos(a) * 5], 1.3 / k, C.line);
      if (f) face(g, 0, 1, 1.05 / k * 0.96, m); g.restore();
    };
    one(-10.5, -3, 0.72, 0); one(10.5, -3, 0.72, 0); one(0, 5, 1, 1);
  },
  mala(g, t, m) { // 마라탕
    bowl(g, '#3f3a4a', '#c8321f', { band: '#e2b13f', rx: 23 });
    noodles(g, '#fff0c2', '#dcb867', { h: 3.4, rx: 11 });
    ell(g, -10, -6.4, 5.4, 3, -0.3); fs(g, '#8ccb6e', C.line, 1.2); curve(g, [-14, -5.6, -10, -7, -6.4, -8], 1, '#5fae4b');
    g.save(); g.translate(9, -8); g.rotate(0.35); rr(g, -5.6, -3, 11.2, 6, 3); fs(g, '#ffb3a6', C.line, 1.2); rr(g, -3.4, -1.9, 4, 1.4, 0.7); fs(g, '#ffd9d1', null); g.restore();
    g.beginPath(); g.arc(-0.5, -11, 4.4, Math.PI, 0); g.lineTo(1.4, -11); g.lineTo(1.4, -6.6); g.lineTo(-2.4, -6.6); g.lineTo(-2.4, -11); g.closePath(); fs(g, '#e2c9a8', C.line, 1.2);
    for (const [x, y, a] of [[14.5, -3, -0.4], [-15.5, -2.6, 0.5]]) { ell(g, x, y, 3, 1.4, a); fs(g, '#ff5a3c', C.line, 0.9); } for (const [x, y] of [[4, -1], [-5, -0.6], [0.6, 0.2]]) dot(g, x, y, 0.8, '#5a1d14');
    face(g, 0, 7.4, 1.05, m, '#fff4e6'); steam(g, t, -15);
  },
  bokkeum(g, t, m) { // 볶음밥: 둥근 밥과 짜장 소스
    plate(g, 12);
    g.beginPath(); g.moveTo(-18, 10); g.bezierCurveTo(-19, -8, -9, -15, 0, -15); g.bezierCurveTo(9, -15, 19, -8, 18, 10); g.quadraticCurveTo(0, 16, -18, 10); g.closePath(); fs(g, '#ffe39a');
    g.save(); g.clip(); g.beginPath(); g.moveTo(6, -18); g.quadraticCurveTo(6, 2, 13, 5); g.quadraticCurveTo(16, 18, 26, 14); g.lineTo(24, -16); g.closePath(); fs(g, '#5a3a2c', C.line, 1.2);
    for (const [x, y, c] of [[-12, -1, '#ff8a5c'], [-7, -8, '#7cb95c'], [0, -11, '#ff8a5c'], [-14, 6, '#7cb95c'], [2, -5, '#7cb95c'], [-3, 10.6, '#ff8a5c'], [8, 10, '#7cb95c']]) { rr(g, x - 1.5, y - 1.5, 3, 3, 0.8); fs(g, c, null); }
    for (const [x, y, a] of [[-9, -5, 0.5], [-3, -8, -0.4], [-13, 3, 0.9], [4, 11, 0.2]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -1.7, -0.8, 3.4, 1.6, 0.8); fs(g, '#fffaf0', null); g.restore(); } g.restore();
    face(g, -3, 3.6, 1.05, m);
  },
  sushi(g, t, m) { // 연어 초밥
    rr(g, -23, 11, 46, 6, 2.4); fs(g, '#d99a5b'); for (const d of [-13, 13]) { rr(g, d - 3, 16.4, 6, 4, 1); fs(g, '#c98549', C.line, 1.4); }
    rr(g, -18, -3, 36, 15, 7); fs(g, '#fffdf6'); for (const [x, y] of [[-12, 8.6], [-3, 9.6], [8, 9.2], [14, 6]]) { rr(g, x, y, 3, 1.4, 0.7); fs(g, '#e9e0d0', null); }
    g.beginPath(); g.moveTo(-21, 1); g.bezierCurveTo(-20, -13, -8, -15, 2, -14); g.bezierCurveTo(14, -14, 22, -8, 21.4, 2); g.bezierCurveTo(15, -2.6, 8, -3, 0, -3); g.bezierCurveTo(-9, -3, -16, -2, -21, 1); g.closePath(); fs(g, '#ff9468');
    for (const x of [-12, -4, 4, 12]) curve(g, [x + 2, -12.6, x - 1, -8, x - 2.4, -4.4], 1.6, '#ffc9ad');
    face(g, 0, 3.6, 1.05, m);
  },
  donkatsu(g, t, m) { // 돈가스와 양배추
    plate(g, 12);
    for (const [x, y, r] of [[13, -3, 7], [17, 3, 5.6], [9, 0, 6]]) { ell(g, x, y, r, r * 0.86); fs(g, '#cfe89a', C.line, 1.4); } sticks(g, '#eaf6c8', [[10, -5, 0.4], [14, 0, 0.8], [8, 1, 0.2]], 1.2);
    g.save(); g.rotate(-0.06); g.beginPath(); g.moveTo(-20, 8); g.bezierCurveTo(-22, -9, -10, -13, -1, -11); g.bezierCurveTo(8, -10, 11, -1, 9, 10); g.quadraticCurveTo(-6, 15, -20, 8); g.closePath(); fs(g, '#e2a04a');
    g.save(); g.clip(); g.beginPath(); g.moveTo(-9, -16); g.quadraticCurveTo(-13, -5, -8, -3.4); g.quadraticCurveTo(-3, -1, 0, -4); g.quadraticCurveTo(5, -3, 4, -16); g.closePath(); fs(g, '#8a4b2c', C.line, 1.2); for (const [x, y] of [[-16, 0], [-14, 7], [-3, 10], [5, 7], [6, 0], [-17, -5]]) dot(g, x, y, 1, '#f7cd84'); g.restore();
    face(g, -5.5, 4, 1.05, m); g.restore();
  },
  pizza(g, t, m) {
    g.save(); g.translate(0, 1); g.beginPath(); g.moveTo(-19, -9); g.lineTo(19, -9); g.quadraticCurveTo(9, 9, 2, 20); g.quadraticCurveTo(0, 22.5, -2, 20); g.quadraticCurveTo(-9, 9, -19, -9); g.closePath(); fs(g, '#ffcf5c');
    for (const [x, y, r] of [[-10, -3.6, 3.6], [10.4, -3.4, 3.6], [0.6, 13, 3.2]]) { ell(g, x, y, r, r); fs(g, '#e5573f', C.line, 1.2); }
    ell(g, 5, 10, 2.4, 1.3, 0.5); fs(g, '#7cb95c', C.line, 0.9);
    rr(g, -22, -17, 44, 10.4, 5.2); fs(g, '#e8a955'); curve(g, [-16, -13.4, 0, -15, 14, -13.4], 1.8, '#ffd79a'); face(g, 0, 1.6, 1.05, m); g.restore();
  },
  burger(g, t, m) {
    rr(g, -18, 10.4, 36, 9.4, 4.6); fs(g, '#f0ae58');
    g.beginPath(); g.moveTo(-21.5, 5.4); for (let i = 0; i < 6; i++) g.quadraticCurveTo(-21.5 + i * 7.17 + 3.6, 17 + (i % 2) * 2, -21.5 + (i + 1) * 7.17, 5.4); g.closePath(); fs(g, '#8ccb6e', C.line, 1.5);
    rr(g, -19, 1.4, 38, 7, 3.4); fs(g, '#8a5138', C.line, 1.6); g.beginPath(); g.moveTo(-19, 1.4); g.lineTo(19, 1.4); g.lineTo(9, 6.4); g.lineTo(2, 1.8); g.closePath(); fs(g, '#ffd04a', C.line, 1.3);
    g.beginPath(); g.moveTo(-20, 1.6); g.bezierCurveTo(-20, -19, 20, -19, 20, 1.6); g.quadraticCurveTo(0, 4, -20, 1.6); g.closePath(); fs(g, '#f4b862');
    for (const [x, y, a] of [[-9, -10.4, 0.5], [0, -13, 0], [9, -10.6, -0.5]]) { ell(g, x, y, 1.9, 1.1, a); fs(g, '#fff4d6', null); } face(g, 0, -4, 1.05, m);
  },
  tteok(g, t, m) { // 떡볶이 컵
    for (const [x, y, a] of [[-10, -7, -1.1], [10, -7.6, -2], [-2.6, -11, -1.4], [5, -9, -1.75]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -9, -3.7, 18, 7.4, 3.7); fs(g, '#ff6a45', C.line, 1.6); rr(g, -4, -2.4, 9, 1.8, 0.9); fs(g, '#ffb59c', null); g.restore(); }
    egg(g, -1.4, -5.4, 5.2);
    bowl(g, '#fff', '#e5492b', { band: '#ff8a98', rx: 21, ry: 5.4, y: -1, h: 17 }); for (const [x, a] of [[-9, 0.1], [2, -0.15], [11, 0.2]]) { g.save(); g.translate(x, -2); g.rotate(a); rr(g, -5.6, -2.6, 11.2, 5.2, 2.6); fs(g, '#ff6a45', C.line, 1.2); g.restore(); } leek(g, [[-3, -1], [6.4, -0.6]]);
    face(g, 0, 8, 1.05, m); steam(g, t, -17);
  },
  boom(g, t) { // 꽝: 새까맣게 탄 냄비
    g.save(); for (const [d, k] of [[-7, 0], [6, 0.45]]) { const q = (t * 0.4 + k) % 1; g.globalAlpha = (1 - q) * 0.85; ell(g, d + Math.sin(q * 6) * 2, -12 - q * 8, 3.4 + q * 3, 3 + q * 2.6); fs(g, '#aaa7ac', null); } g.restore();
    for (const s of [-1, 1]) { ell(g, s * 20.6, 1, 4.2, 3.2); g.strokeStyle = C.line; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = '#a19ea4'; g.lineWidth = 1.8; g.stroke(); }
    g.beginPath(); g.moveTo(-19, -4); g.lineTo(-17, 13); g.quadraticCurveTo(0, 19, 17, 13); g.lineTo(19, -4); g.closePath(); fs(g, '#7a777d'); ell(g, 0, -4, 19, 6); fs(g, '#97949a'); ell(g, 0, -3.6, 15.6, 4.2); fs(g, '#2b292d', C.line, 1.1);
    for (const [x, y, r] of [[-7, -5, 4], [1, -6.4, 4.8], [8, -4.8, 3.8]]) { ell(g, x, y, r, r * 0.8); fs(g, '#3b383d', C.line, 1.1); }
    g.lineCap = 'round'; for (const d of [-6, 6]) for (const a of [-1, 1]) { g.beginPath(); g.moveTo(d - 2.2, 5.4 - a * 2.2); g.lineTo(d + 2.2, 5.4 + a * 2.2); g.strokeStyle = '#fff'; g.lineWidth = 1.7; g.stroke(); }
    curve(g, [-3, 11.6, 0, 8.4, 3, 11.6], 1.6, '#fff');
  },
};
export function drawFood(g, kind, R = 24, o = {}) {
  g.save(); g.scale(R / 24, R / 24); g.lineJoin = 'round'; g.lineCap = 'round';
  (FOOD[kind] || FOOD.boom)(g, o.t || 0, o.mood || '');
  g.restore();
}
// 카드 뒷면: 뭐가 들었는지 모르는 음식 뚜껑
export function drawLid(g, R = 24) {
  g.save(); g.scale(R / 24, R / 24); g.lineJoin = 'round'; g.lineCap = 'round';
  rr(g, -22, 11, 44, 6.4, 3.2); fs(g, '#fff'); g.beginPath(); g.moveTo(-18.6, 11); g.bezierCurveTo(-18.6, -15, 18.6, -15, 18.6, 11); g.closePath(); fs(g, '#fff6e4');
  curve(g, [-13, 2, -11, -5, -5, -7], 2.4, '#fff'); ell(g, 0, -11, 3.6, 3.6); fs(g, '#ffd84d'); face(g, 0, 3.4, 1.15);
  g.restore();
}
