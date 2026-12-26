// 캐릭터와 소품 그림. 전부 코드로 그리는 벡터라서 어떤 크기에서도 또렷해요.
// 캐릭터 좌표계: 원점은 발밑, 위쪽이 -y, 키는 약 86.

import { hoodBack, hoodFront, manSuit, crewHat, hasHat, crewSuit } from './outfits.js';
import { dayHat, sandal } from './closet.js';
import { onFoot, onWrist, onBody, onHead, handOf, fist, shod } from './props.js';
import { hairBehind, permFront, hairPin } from './hair.js';
import { hairOf } from './goods.js';

const TAU = Math.PI * 2;

export const C = {
  line: '#5a3436',
  skin: '#ffe3cf',
  skinShade: '#fbcdb4',
  blush: '#ff9d9b',
  hairM: '#4a2f2a',
  hairMSide: '#6a4a40',
  hairMLight: '#7a5145',
  hairW: '#3d2b33',
  hairWLight: '#6b4f5c',
  crimson: '#a5142f',
  crimsonDark: '#7f0d23',
  cream: '#fff4dc',
  creamShade: '#ecdcb8',
  red: '#e0403f',
  redDark: '#b92c33',
  jade: '#1f7f78',
  jadeLight: '#59b5a8',
  white: '#ffffff',
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

function ell(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU);
}
function fs(g, fill, stroke = C.line, w = 2) {
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.stroke(); }
}
export function rr(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}
function line(g, pts, w = 2, color = C.line) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]);
  else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = color;
  g.lineWidth = w;
  g.stroke();
}
export function heart(g, x, y, s) {
  g.beginPath();
  g.moveTo(x, y + s * 0.9);
  g.bezierCurveTo(x - s * 1.5, y - s * 0.1, x - s * 0.75, y - s * 1.1, x, y - s * 0.35);
  g.bezierCurveTo(x + s * 0.75, y - s * 1.1, x + s * 1.5, y - s * 0.1, x, y + s * 0.9);
  g.closePath();
}
function star(g, x, y, r, rot = 0) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 ? r * 0.48 : r;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  g.closePath();
}
export { ell, fs, line, star, eyes, mouth, blushMark };

// ───────────────────────── 얼굴 부품 ─────────────────────────

function eyes(g, kind, x, y, gap, s, blink, look) {
  const lx = x - gap, rx = x + gap;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (kind === 'normal' && blink) kind = 'closed';
  if (kind === 'normal' || kind === 'scared' || kind === 'sparkle') {
    for (const ex of [lx, rx]) {
      const rX = s * (kind === 'scared' ? 0.78 : 0.86), rY = s * (kind === 'scared' ? 0.95 : 1.16);
      ell(g, ex, y, rX, rY);
      fs(g, '#3a2226', null);
      g.fillStyle = kind === 'sparkle' ? '#8a3b3f' : '#7a4a4a';
      ell(g, ex, y + rY * 0.42, rX * 0.68, rY * 0.42);
      g.fill();
      g.fillStyle = '#fff';
      ell(g, ex - s * 0.26 + look * 0.4, y - s * 0.42, s * 0.36, s * 0.42);
      g.fill();
      ell(g, ex + s * 0.3 + look * 0.4, y + s * 0.4, s * 0.17, s * 0.17);
      g.fill();
    }
  } else if (kind === 'closed') {
    for (const ex of [lx, rx]) line(g, [ex - s * 0.8, y, ex, y + s * 0.75, ex + s * 0.8, y], s * 0.36);
  } else if (kind === 'happy') {
    for (const ex of [lx, rx]) line(g, [ex - s * 0.85, y + s * 0.4, ex, y - s * 1.1, ex + s * 0.85, y + s * 0.4], s * 0.4);
  } else if (kind === 'squeeze') {
    line(g, [lx - s * 0.7, y - s * 0.8, lx + s * 0.75, y, lx - s * 0.7, y + s * 0.8], 0.01);
    g.lineWidth = s * 0.4;
    g.beginPath();
    g.moveTo(lx - s * 0.75, y - s * 0.75); g.lineTo(lx + s * 0.7, y); g.lineTo(lx - s * 0.75, y + s * 0.75);
    g.moveTo(rx + s * 0.75, y - s * 0.75); g.lineTo(rx - s * 0.7, y); g.lineTo(rx + s * 0.75, y + s * 0.75);
    g.stroke();
  } else if (kind === 'dizzy') {
    g.lineWidth = s * 0.3;
    g.strokeStyle = C.line;
    for (const ex of [lx, rx]) {
      g.beginPath();
      for (let a = 0; a < 14; a++) {
        const rad = (a / 14) * s * 1.05, an = a * 0.85;
        g[a ? 'lineTo' : 'moveTo'](ex + Math.cos(an) * rad, y + Math.sin(an) * rad);
      }
      g.stroke();
    }
  } else if (kind === 'cry') {
    for (const ex of [lx, rx]) {
      line(g, [ex - s * 0.8, y, ex, y + s * 0.75, ex + s * 0.8, y], s * 0.36);
      g.fillStyle = '#8fd3f5';
      g.beginPath();
      g.moveTo(ex - s * 0.5, y + s * 0.5);
      g.quadraticCurveTo(ex - s * 0.7, y + s * 2.6, ex, y + s * 2.8);
      g.quadraticCurveTo(ex + s * 0.7, y + s * 2.6, ex + s * 0.5, y + s * 0.5);
      g.fill();
    }
  }
}

function mouth(g, kind, x, y, s) {
  g.lineCap = 'round';
  g.lineJoin = 'round';
  if (kind === 'smile') line(g, [x - s * 0.7, y, x, y + s * 0.9, x + s * 0.7, y], s * 0.3);
  else if (kind === 'cat') {
    g.beginPath();
    g.moveTo(x - s, y - s * 0.1);
    g.quadraticCurveTo(x - s * 0.5, y + s * 0.8, x, y);
    g.quadraticCurveTo(x + s * 0.5, y + s * 0.8, x + s, y - s * 0.1);
    g.strokeStyle = C.line; g.lineWidth = s * 0.3; g.stroke();
  } else if (kind === 'open') {
    // 앙! 벌린 입과 쪼꼬만 송곳니 두 개
    g.beginPath();
    g.moveTo(x - s * 1.15, y - s * 0.35);
    g.quadraticCurveTo(x, y - s * 0.75, x + s * 1.15, y - s * 0.35);
    g.quadraticCurveTo(x + s * 1.15, y + s * 1.5, x, y + s * 1.55);
    g.quadraticCurveTo(x - s * 1.15, y + s * 1.5, x - s * 1.15, y - s * 0.35);
    g.closePath();
    fs(g, '#8d2436', C.line, s * 0.28);
    g.save(); g.clip();
    ell(g, x, y + s * 1.4, s * 0.75, s * 0.6); fs(g, '#ff8a92', null);
    g.fillStyle = '#fff';
    for (const d of [-0.55, 0.55]) {
      g.beginPath();
      g.moveTo(x + s * (d - 0.24), y - s * 0.7);
      g.lineTo(x + s * (d + 0.24), y - s * 0.7);
      g.lineTo(x + s * d, y + s * 0.18);
      g.fill();
    }
    g.restore();
  } else if (kind === 'eek') {
    // 물결 입
    g.beginPath();
    g.moveTo(x - s, y);
    g.quadraticCurveTo(x - s * 0.66, y - s * 0.6, x - s * 0.33, y);
    g.quadraticCurveTo(x, y + s * 0.6, x + s * 0.33, y);
    g.quadraticCurveTo(x + s * 0.66, y - s * 0.6, x + s, y);
    g.strokeStyle = C.line; g.lineWidth = s * 0.3; g.stroke();
  } else if (kind === 'o') {
    ell(g, x, y + s * 0.2, s * 0.42, s * 0.52); fs(g, '#8d2436', C.line, s * 0.24);
  } else if (kind === 'tongue') {
    line(g, [x - s * 0.9, y, x, y + s * 0.7, x + s * 0.9, y], s * 0.3);
    g.beginPath();
    g.moveTo(x - s * 0.1, y + s * 0.4);
    g.lineTo(x + s * 0.65, y + s * 0.28);
    g.quadraticCurveTo(x + s * 0.8, y + s * 1.5, x + s * 0.32, y + s * 1.5);
    g.quadraticCurveTo(x - s * 0.15, y + s * 1.5, x - s * 0.1, y + s * 0.4);
    fs(g, '#ff8a92', C.line, s * 0.24);
  } else if (kind === 'chew') {
    ell(g, x, y + s * 0.15, s * 0.8, s * 0.3); fs(g, null, C.line, s * 0.3);
  } else if (kind === 'sad') line(g, [x - s * 0.7, y + s * 0.5, x, y - s * 0.4, x + s * 0.7, y + s * 0.5], s * 0.3);
}

function blushMark(g, x, y, s, a = 0.75) {
  g.save();
  g.globalAlpha *= a;
  ell(g, x, y, s * 1.35, s * 0.9);
  g.fillStyle = C.blush;
  g.fill();
  g.restore();
  g.strokeStyle = 'rgba(224,92,100,.55)';
  g.lineWidth = s * 0.18;
  g.lineCap = 'round';
  g.beginPath();
  for (const d of [-0.5, 0, 0.5]) {
    g.moveTo(x + d * s + s * 0.14, y - s * 0.28);
    g.lineTo(x + d * s - s * 0.14, y + s * 0.28);
  }
  g.stroke();
}

// ───────────────────────── 뽀글이 ─────────────────────────

// 뽀글머리 덩어리 배치 (머리 반지름 1 기준)
const CURLS = [
  [-0.76, -0.62, 0.27], [0.76, -0.62, 0.27], [-0.56, -0.86, 0.32], [0.56, -0.86, 0.32], [-0.2, -1.0, 0.33], [0.2, -1.01, 0.33],
];
const BANGS = [
  [-0.7, -0.5, 0.24], [-0.37, -0.6, 0.28], [0.02, -0.65, 0.29], [0.4, -0.6, 0.28], [0.71, -0.49, 0.24],
];

function curl(g, x, y, r, a) {
  g.beginPath();
  for (let i = 0; i <= 11; i++) {
    const t = i / 11, rad = r * (0.72 - t * 0.55), an = a + t * 4.6;
    g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rad, y + Math.sin(an) * rad);
  }
  g.strokeStyle = C.hairMLight;
  g.lineWidth = r * 0.17;
  g.lineCap = 'round';
  g.stroke();
}

// 동그란 안경
function glasses(g, x, y, R, fx) {
  const r = R * 0.31, gap = R * 0.41, col = '#3a2a2c';
  g.lineCap = 'round';
  for (const s of [-1, 1]) line(g, [x + s * (gap + r), y - R * 0.04, s * R * 0.93 - fx * R * 0.06, y - R * 0.07], R * 0.065, col); // 다리
  line(g, [x - gap + r * 0.95, y - R * 0.05, x, y - R * 0.13, x + gap - r * 0.95, y - R * 0.05], R * 0.075, col);
  for (const s of [-1, 1]) {
    ell(g, x + s * gap, y, r, r);
    fs(g, 'rgba(255,255,255,.07)', col, R * 0.075);
    g.beginPath(); // 유리 반짝
    g.arc(x + s * gap, y, r * 0.72, -Math.PI * 0.42, -Math.PI * 0.16);
    g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = R * 0.055; g.stroke();
  }
}

// 물린 볼: 왼쪽 볼이 쭈욱 늘어난 윤곽, 늘어난 볼터치, 콩콩 이빨 자국. 뽀글이와 승무원이 같이 써요
function pulled(g, R, st, chin) {
  g.bezierCurveTo(-R * 0.95, R * 0.15, -R * 1.0 - st * 0.55, R * 0.2, -R * 1.0 - st, R * 0.3);
  g.quadraticCurveTo(-R * 1.16 - st, R * 0.46, -R * 1.0 - st, R * 0.62);
  g.bezierCurveTo(-R * 0.9 - st * 0.5, R * 0.74, -R * 0.6, R * (chin + 0.02), 0, R * chin);
}
function pulledBlush(g, R, st) { ell(g, -R * 0.8 - st * 0.62, R * 0.46, R * 0.26 + st * 0.3, R * 0.15); g.fillStyle = 'rgba(255,140,140,.75)'; g.fill(); }
function biteMarks(g, R, X, Y, bitten, st) {
  for (let i = 0; i < Math.min(bitten, 2); i++) {
    const s = i ? 1 : -1;
    if (st > 0 && s < 0) continue;
    g.strokeStyle = '#e2606b'; g.lineWidth = R * 0.05; g.lineCap = 'round';
    g.setLineDash([R * 0.045, R * 0.1]);
    ell(g, X + s * R * 0.66, Y + R * 0.46, R * 0.2, R * 0.16); g.stroke();
    g.setLineDash([]);
  }
}
export function manHead(g, R, o = {}) {
  const { eye = 'normal', mo = 'cat', fx = 0, fy = 0, blink = false, t = 0, chew = 0, drool = false, puff = 0, bitten = 0, stretch = 0, wear = '' } = o;
  const lw = R * 0.085;
  const bob = (i) => Math.sin(t * 9 + i * 1.7) * R * 0.022;
  g.lineJoin = 'round';
  hoodBack(g, R, wear, fx, t);
  // 옆머리는 짧게 밀고 윗머리만 뽀글뽀글
  ell(g, -fx * R * 0.04, -R * 0.34, R * 0.97, R * 0.62); fs(g, C.hairMSide, C.line, lw);
  for (const pass of [0, 1]) {
    CURLS.forEach(([x, y, r], i) => {
      ell(g, x * R - fx * R * 0.08, y * R + bob(i), r * R + (pass ? 0 : lw), r * R + (pass ? 0 : lw));
      g.fillStyle = pass ? C.hairM : C.line;
      g.fill();
    });
  }
  ell(g, -fx * R * 0.05, -R * 0.72, R * 0.74, R * 0.4); fs(g, C.hairM, null);
  CURLS.forEach(([x, y, r], i) => curl(g, x * R - fx * R * 0.08, y * R + bob(i), r * R, i * 1.3));
  // 귀
  for (const s of [-1, 1]) { ell(g, s * R * 0.95 - fx * R * 0.1, R * 0.12, R * 0.17, R * 0.2); fs(g, C.skin, C.line, lw); }
  // 볼 가득 우물우물: 양 볼이 번갈아 볼록해져요. 선은 얼굴 뒤에만 그려서 얼굴 윤곽과 하나로 이어져요
  const puffs = (st) => { for (const k of [-1, 1]) { const r = R * (0.3 + 0.035 * Math.sin(t * 14 + k * 1.57)); ell(g, k * R * 0.66 + fx * R * 0.04, R * 0.38, r, r * 0.95); fs(g, C.skin, st, lw); } };
  if (chew) puffs(C.line);
  // 얼굴
  g.beginPath();
  const cw = R * (0.98 + puff * 0.16), st = stretch * R; // 볼이 부푼 만큼, 왼쪽 볼이 쭈욱 늘어난 만큼
  g.moveTo(-R * 0.93, -R * 0.12);
  if (st > 0) pulled(g, R, st, 0.88); else g.bezierCurveTo(-cw, R * 0.62, -R * 0.55, R * 0.88, 0, R * 0.88);
  g.bezierCurveTo(R * 0.55, R * 0.88, cw, R * 0.62, R * 0.93, -R * 0.12);
  g.bezierCurveTo(R * 0.9, -R * 0.85, -R * 0.9, -R * 0.85, -R * 0.93, -R * 0.12);
  g.closePath();
  fs(g, C.skin, C.line, lw);
  if (chew) puffs(null);
  const X = fx * R * 0.2, Y = fy * R * 0.07;
  if (st > 0) pulledBlush(g, R, st); else blushMark(g, X - R * 0.58, Y + R * 0.42, R * 0.16);
  blushMark(g, X + R * 0.58, Y + R * 0.42, R * 0.16);
  biteMarks(g, R, X, Y, bitten, st);
  eyes(g, eye, X, Y + R * 0.12, R * 0.42, R * 0.175, blink, fx * R * 0.05);
  // 눈썹
  if (eye !== 'dizzy') {
    const eb = eye === 'cry' ? -1 : eye === 'sparkle' ? 0.8 : -0.35;
    line(g, [X - R * 0.58, Y - R * 0.17 - eb * R * 0.07, X - R * 0.28, Y - R * 0.17 + eb * R * 0.05], lw * 1.05, C.hairM);
    line(g, [X + R * 0.58, Y - R * 0.17 - eb * R * 0.07, X + R * 0.28, Y - R * 0.17 + eb * R * 0.05], lw * 1.05, C.hairM);
  }
  glasses(g, X, Y + R * 0.13, R, fx);
  mouth(g, mo, X, Y + R * (mo === 'open' ? 0.52 : 0.54), R * (mo === 'open' ? 0.2 : 0.17));
  if (drool) {
    g.fillStyle = '#a7dcf7';
    ell(g, X + R * 0.24, Y + R * (0.7 + 0.05 * Math.sin(t * 6)), R * 0.06, R * 0.1); g.fill();
  }
  // 앞머리 뽀글뽀글
  for (const pass of [0, 1]) {
    BANGS.forEach(([x, y, r], i) => {
      ell(g, x * R + fx * R * 0.05, y * R + bob(i + 5), r * R + (pass ? 0 : lw * 0.55), r * R + (pass ? 0 : lw * 0.55));
      g.fillStyle = pass ? C.hairM : C.line;
      g.fill();
    });
  }
  ell(g, fx * R * 0.03, -R * 0.8, R * 0.66, R * 0.24); fs(g, C.hairM, null);
  BANGS.forEach(([x, y, r], i) => curl(g, x * R + fx * R * 0.05, y * R + bob(i + 5), r * R, 2 + i * 1.1));
  curl(g, -R * 0.24, -R * 0.94, R * 0.27, 1);
  curl(g, R * 0.27, -R * 0.92, R * 0.26, 3);
  hoodFront(g, R, wear, fx, t);
}

// ───────────────────────── 승무원 ─────────────────────────

// o.props에 머리 모양(goods.js의 HAIRS)이 있으면 묶은 머리 대신 푼 머리로 그려요. 얼굴만 따로 그릴 때도 wear와 함께 props를 넘겨요
export function crewHead(g, R, o = {}) {
  const { eye = 'normal', mo = 'smile', fx = 0, fy = 0, blink = false, t = 0, chew = 0, drool = false, bitten = 0, stretch = 0, wear = '' } = o;
  const puff = chew ? 1.1 + Math.sin(t * 14) * 0.25 : o.puff || 0, jig = chew ? Math.sin(t * 14 + 1) * 1.4 : o.jig || 0; // 우물우물할 때는 양 볼이 번갈아 볼록해져요
  const lw = R * 0.085, hair = hairOf(o.props);
  g.lineJoin = 'round';
  // 똥머리 (빨간 리본)
  const bx = -fx * R * 0.18, by = -R * 1.2 + Math.sin(t * 9) * R * 0.03;
  if (!hair && !hasHat(wear)) {
    ell(g, bx, by, R * 0.46, R * 0.4); fs(g, C.hairW, C.line, lw);
    line(g, [bx - R * 0.2, by - R * 0.1, bx, by - R * 0.3, bx + R * 0.22, by - R * 0.08], lw * 0.8, C.hairWLight);
  }
  // 뒷머리
  if (hair) hairBehind(g, R, hair, fx, t); else { ell(g, -fx * R * 0.05, -R * 0.12, R * 1.04, R * 0.98); fs(g, C.hairW, C.line, lw); }
  // 귀 + 진주 귀걸이 (머리를 풀면 가려져요)
  if (!hair) for (const s of [-1, 1]) {
    ell(g, s * R * 0.97 - fx * R * 0.1, R * 0.1, R * 0.14, R * 0.17); fs(g, C.skin, C.line, lw);
    ell(g, s * R * 1.0 - fx * R * 0.1, R * 0.3, R * 0.07, R * 0.07); fs(g, '#fffdf6', C.line, lw * 0.5);
  }
  // 얼굴: 아래로 갈수록 볼이 빵빵한 찹쌀떡 모양
  const p = 1 + puff * 0.1 + jig * 0.05;
  const cl = R * 1.04 * p, cr = R * 1.04 * (1 + puff * 0.1 - jig * 0.05);
  const st = stretch * R; // 왼쪽 볼이 쭈욱 늘어나는 길이
  g.beginPath();
  g.moveTo(-R * 0.86, -R * 0.2);
  if (st > 0) {
    pulled(g, R, st, 0.9);
  } else {
    g.bezierCurveTo(-R * 0.92, R * 0.05, -cl * 1.04, R * 0.2, -cl, R * 0.47);
    g.bezierCurveTo(-cl * 0.94, R * 0.84, -R * 0.45, R * 0.93, 0, R * 0.9);
  }
  g.bezierCurveTo(R * 0.45, R * 0.93, cr * 0.94, R * 0.84, cr, R * 0.47);
  g.bezierCurveTo(cr * 1.04, R * 0.2, R * 0.92, R * 0.05, R * 0.86, -R * 0.2);
  g.bezierCurveTo(R * 0.8, -R * 0.85, -R * 0.8, -R * 0.85, -R * 0.86, -R * 0.2);
  g.closePath();
  fs(g, C.skin, C.line, lw);
  const X = fx * R * 0.18, Y = fy * R * 0.07;
  // 볼터치: 게임의 주인공
  const bs = R * (0.2 + puff * 0.02);
  if (st > 0) {
    pulledBlush(g, R, st);
  } else blushMark(g, X - R * 0.68, Y + R * 0.52, bs);
  blushMark(g, X + R * 0.68, Y + R * 0.52, bs);
  g.fillStyle = 'rgba(255,255,255,.8)';
  if (st <= 0) { ell(g, X - R * 0.78, Y + R * 0.3, R * 0.07, R * 0.045, -0.5); g.fill(); }
  ell(g, X + R * 0.78, Y + R * 0.3, R * 0.07, R * 0.045, 0.5); g.fill();
  biteMarks(g, R, X, Y, bitten, st);
  eyes(g, eye, X, Y + R * 0.16, R * 0.43, R * 0.205, blink, fx * R * 0.05);
  // 속눈썹
  if (eye === 'normal' || eye === 'scared' || eye === 'sparkle') {
    if (!blink) for (const s of [-1, 1]) {
      line(g, [X + s * R * 0.57, Y + R * 0.02, X + s * R * 0.71, Y - R * 0.05], lw * 0.75);
      line(g, [X + s * R * 0.61, Y + R * 0.11, X + s * R * 0.75, Y + R * 0.09], lw * 0.65);
    }
  }
  mouth(g, mo, X, Y + R * (mo === 'open' ? 0.48 : 0.52), R * (mo === 'open' ? 0.19 : 0.135));
  if (drool) { g.fillStyle = '#a7dcf7'; ell(g, X + R * 0.22, Y + R * (0.68 + 0.05 * Math.sin(t * 6)), R * 0.06, R * 0.1); g.fill(); }
  // 옆으로 단정하게 넘긴 앞머리와 애교머리
  if (hair !== 'hair-curl') for (const k of [-1, 1]) {
    g.beginPath();
    g.moveTo(k * R * 0.98, -R * 0.3);
    g.quadraticCurveTo(k * R * 1.06, R * 0.06, k * R * 0.9, R * 0.24);
    g.quadraticCurveTo(k * R * 0.86, R * 0.02, k * R * 0.78, -R * 0.3);
    g.closePath();
    fs(g, C.hairW, C.line, lw * 0.7);
  }
  const px = R * 0.42 + fx * R * 0.1;
  if (hair === 'hair-curl') permFront(g, R, fx); else {
  g.beginPath();
  g.moveTo(-R * 1.0, -R * 0.08);
  g.bezierCurveTo(-R * 1.12, -R * 0.95, -R * 0.45, -R * 1.13, 0, -R * 1.11);
  g.bezierCurveTo(R * 0.45, -R * 1.13, R * 1.12, -R * 0.95, R * 1.0, -R * 0.08);
  g.bezierCurveTo(R * 0.92, -R * 0.24, R * 0.66, -R * 0.34, px, -R * 0.7);
  g.bezierCurveTo(R * 0.2, -R * 0.3, -R * 0.55, -R * 0.12, -R * 1.0, -R * 0.08);
  g.closePath();
  fs(g, C.hairW, C.line, lw * 0.8);
  line(g, [-R * 0.66, -R * 0.62, -R * 0.4, -R * 0.88, -R * 0.02, -R * 0.93], lw * 1.2, C.hairWLight);
  line(g, [-R * 0.5, -R * 0.36, -R * 0.05, -R * 0.42, px - R * 0.12, -R * 0.68], lw * 0.7, C.hairWLight);
  line(g, [R * 0.62, -R * 0.78, R * 0.74, -R * 0.68, R * 0.8, -R * 0.52], lw * 0.9, C.hairWLight);
  }
  if (hasHat(wear)) { crewHat(g, R, wear, fx); return; }
  if (hair && wear !== 'bear' && wear !== 'coat') hairPin(g, R);
  dayHat(g, R, wear);
  if (hair) return;
  // 빨간 리본
  g.save();
  g.translate(bx, -R * 1.0);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(0, 0);
    g.quadraticCurveTo(s * R * 0.28, -R * 0.3, s * R * 0.42, -R * 0.08);
    g.quadraticCurveTo(s * R * 0.42, R * 0.18, 0, 0);
    fs(g, C.red, C.line, lw * 0.75);
  }
  ell(g, 0, 0, R * 0.09, R * 0.09); fs(g, C.redDark, C.line, lw * 0.75);
  g.restore();
}

// ───────────────────────── 몸 ─────────────────────────

function legs(g, walk, moving, shoe, leg, y0, w, sneak, sock, strap) {
  const a = moving ? Math.sin(walk) : 0;
  for (const s of [-1, 1]) {
    const lift = moving ? Math.max(0, s * a) * 6 : 0;
    const x = s * w;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x, -3 - lift);
    g.lineCap = 'round';
    g.strokeStyle = C.line; g.lineWidth = 9; g.stroke();
    g.strokeStyle = leg; g.lineWidth = 6; g.stroke();
    if (sock) { g.beginPath(); g.moveTo(x, -6.4 - lift); g.lineTo(x, -3 - lift); g.strokeStyle = sock; g.stroke(); }
    if (sneak) onFoot(g, x, -2.5 - lift, s, sneak); else { ell(g, x + s * 0.8, -2.5 - lift, 6, 4); fs(g, shoe, C.line, 1.8); if (strap) sandal(g, x, -2.5 - lift, s, strap); }
  }
}
function arm(g, x, y, ang, len, sleeve, hand, watch, short) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len);
  g.lineCap = 'round';
  g.strokeStyle = C.line; g.lineWidth = 11; g.stroke();
  g.strokeStyle = short ? C.skin : sleeve; g.lineWidth = 7.6; g.stroke();
  if (short) { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len * 0.4); g.strokeStyle = sleeve; g.stroke(); if (typeof short === 'string') { g.beginPath(); g.moveTo(-3.2, len * 0.4 + 3.4); g.lineTo(3.2, len * 0.4 + 3.4); g.strokeStyle = short; g.lineWidth = 2.2; g.stroke(); } } // short에 색이 있으면 소매 끝단
  fist(g, 0, len + 3, 4.2, hand, 1.7);
  if (watch) onWrist(g, len - 0.6);
  g.restore();
}

// 크림슨 과잠
function varsity(g) {
  g.beginPath();
  g.moveTo(-12, -36);
  g.quadraticCurveTo(-17, -22, -15, -13);
  g.quadraticCurveTo(0, -9, 15, -13);
  g.quadraticCurveTo(17, -22, 12, -36);
  g.closePath();
  fs(g, C.crimson, C.line, 2.2);
  g.beginPath(); g.moveTo(-4, -36); g.lineTo(0, -28); g.lineTo(4, -36); g.closePath(); fs(g, C.white, null);
  line(g, [0, -28, 0, -12], 1.4, C.crimsonDark);
  // 밑단 줄무늬
  g.save();
  g.beginPath(); g.moveTo(-15.2, -17); g.quadraticCurveTo(0, -13, 15.2, -17); g.lineTo(14.9, -13); g.quadraticCurveTo(0, -9, -14.9, -13); g.closePath();
  fs(g, C.cream, C.line, 1.4);
  line(g, [-14.8, -15, 0, -11, 14.8, -15], 1.3, C.crimson);
  g.restore();
  // 가슴 글자 패치 + 단추
  g.fillStyle = C.cream;
  g.font = '900 9px "Arial Rounded MT Bold", Jua, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('K', -7.4, -25);
  for (const y of [-25, -20]) { ell(g, 2.6, y, 1.1, 1.1); fs(g, C.cream, null); }
}

// p: {walk, moving, fx, fy, mood, t, dash, stun, puff, wear, props, la, ra, ...}
// props: 몸에 지닌 소품 이름들 (goods.js의 PROPS). 예: ['shoes', 'clover']
// face: 표정을 직접 정하고 싶을 때만 { eye, mo } (자는 얼굴처럼 mood에 없는 것)
// wear: wardrobe.js의 옷 이름(k). la, ra: 왼팔과 오른팔 각도(라디안)를 직접 정하고 싶을 때만 넘겨요
const hands = (g, c) => { for (const s of [-1, 1]) { ell(g, s * 20, 14, 5, 5.6); fs(g, c, C.line, 1.8); } }; // 두 손으로 볼 감싸기
export function drawMan(g, p) {
  const t = p.t || 0, mv = p.moving, w = p.walk || 0, has = (k) => !!p.props?.includes(k);
  const hop = mv ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 3) * 0.8;
  const tilt = p.stun ? Math.sin(t * 9) * 0.1 : mv ? Math.sin(w) * 0.05 : 0;
  const sq = p.dash ? 1.1 : 1;
  g.save();
  g.rotate((p.dash ? (p.fx || 0) * 0.28 : 0) + tilt);
  g.scale(sq, 2 - sq);
  const suit = manSuit(p.wear), sleeve = suit?.sleeve || C.cream, hand = handOf(p.props, suit?.hand || C.skin);
  legs(g, w, mv, suit?.shoe || C.white, suit?.leg || '#4b5a7a', -14, 7, shod(p.props), suit?.sock);
  g.translate(0, -hop);
  // 팔: 쫓을 때는 앞으로 만세
  const cover = p.mood === 'cover', flail = p.mood === 'scared' && mv, grab = p.mood === 'hunt' || (p.dash && !flail), yay = p.mood === 'win' || p.mood === 'yay', up = grab || flail || yay || p.la !== undefined || p.ra !== undefined;
  const la = p.la ?? (flail ? 2.0 + Math.sin(t * 20) * 0.35 : grab ? 1.95 + Math.sin(t * 16) * 0.2 : yay ? 2.0 : mv ? Math.sin(w) * 0.7 + 0.35 : 0.35);
  const ra = p.ra ?? (flail ? -2.0 - Math.sin(t * 20 + 1.4) * 0.35 : grab ? -1.95 - Math.sin(t * 16 + 1) * 0.2 : yay ? -2.0 : mv ? Math.sin(w) * 0.7 - 0.35 : -0.35);
  const arms = () => { for (const [x, a] of [[-13, la], [13, ra]]) { suit?.wing?.(g, x, up ? -30 : -31, a, up ? 13 : 9); arm(g, x, up ? -30 : -31, a, up ? 13 : 9, sleeve, hand, x > 0 && has('watch'), suit?.short); } };
  if (!up && !cover) arms();
  if (suit) suit.body(g, t, p.fx || 0); else varsity(g);
  onBody(g, p.props);
  if (up) arms();
  // 머리
  const m = p.mood;
  const face = p.face || (p.stun ? { eye: 'dizzy', mo: 'eek' }
    : p.dash && !['scared', 'cover'].includes(m) ? { eye: 'sparkle', mo: 'open' }
    : m === 'hunt' ? { eye: 'sparkle', mo: 'open', drool: true }
    : m === 'win' ? { eye: 'happy', mo: 'chew', chew: 1 }
    : m === 'sad' ? { eye: 'cry', mo: 'sad' }
    : m === 'chew' ? { eye: 'happy', mo: 'chew', chew: 1 }
    : m === 'scared' ? { eye: 'scared', mo: 'eek' } // 여기부터는 볼깨물기에서 피할 때
    : m === 'ouch' ? { eye: 'squeeze', mo: 'eek' }
    : m === 'cover' ? { eye: 'cry', mo: 'sad' }
    : m === 'yay' || m === 'taunt' ? { eye: 'happy', mo: 'tongue' }
    : m === 'happy' ? { eye: 'happy', mo: 'cat' }
    : { eye: 'normal', mo: 'cat' });
  g.translate((p.fx || 0) * 1.5, -56);
  g.rotate(-tilt * 1.4);
  manHead(g, 23, { ...face, wear: p.wear, fx: p.fx || 0, fy: p.fy || 0, blink: p.blink, t: mv || p.stun ? t : t * 0.3, bitten: p.bitten || 0, puff: p.bitten ? p.puff || 0 : 0 });
  if (p.props?.length) onHead(g, 23, p.props, 'man', p.fx || 0);
  if (cover) hands(g, hand);
  g.restore();
}

// 빨간 재킷과 청록 스카프
function redJacket(g) {
  // 치마
  g.beginPath();
  g.moveTo(-10, -22);
  g.quadraticCurveTo(-15, -15, -14, -10);
  g.quadraticCurveTo(0, -6.5, 14, -10);
  g.quadraticCurveTo(15, -15, 10, -22);
  g.closePath();
  fs(g, C.redDark, C.line, 2.2);
  // 빨간 재킷 + 흰 블라우스
  g.beginPath();
  g.moveTo(-10.5, -35);
  g.quadraticCurveTo(-14, -26, -12.5, -18);
  g.quadraticCurveTo(0, -14.5, 12.5, -18);
  g.quadraticCurveTo(14, -26, 10.5, -35);
  g.closePath();
  fs(g, C.red, C.line, 2.2);
  g.beginPath(); g.moveTo(-6, -35.5); g.lineTo(0, -23.5); g.lineTo(6, -35.5); g.closePath(); fs(g, C.white, C.line, 1.3);
  // 청록 스카프
  g.beginPath(); g.moveTo(-7, -36); g.quadraticCurveTo(0, -31, 7, -36); g.quadraticCurveTo(0, -28.5, -7, -36); fs(g, C.jade, C.line, 1.3);
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(3.5, -32); g.quadraticCurveTo(3.5 + s * 5, -31 + 2, 3.5 + s * 4.5 + 1, -25); g.quadraticCurveTo(3.5 + s, -27, 3.5, -32);
    fs(g, s > 0 ? C.jadeLight : C.jade, C.line, 1.2);
  }
  // 날개 배지
  ell(g, -7.6, -27, 1.5, 1.5); fs(g, '#ffd66b', null);
  line(g, [-10.2, -28, -7.6, -27, -5.2, -28], 1.2, '#ffd66b');
  ell(g, 0, -20, 1.1, 1.1); fs(g, '#ffd66b', null);
}

export function drawCrew(g, p) {
  const t = p.t || 0, mv = p.moving, w = p.walk || 0, has = (k) => !!p.props?.includes(k);
  const hop = mv ? Math.abs(Math.sin(w)) * 3.2 : Math.sin(t * 3 + 1) * 0.8;
  const tilt = mv ? Math.sin(w) * 0.05 : 0;
  g.save();
  if (p.dash) g.rotate((p.fx || 0.6) * 0.3);
  g.rotate(p.stun ? Math.sin(t * 9) * 0.1 : tilt);
  const suit = crewSuit(p.wear), sleeve = suit?.sleeve || C.red, hand = handOf(p.props, suit?.hand || C.skin);
  legs(g, w, mv, suit?.shoe || C.red, suit?.leg || '#f6cdb6', -13, 5.5, shod(p.props), suit?.sock, suit?.strap);
  g.translate(0, -hop);
  const m = p.mood;
  const flail = m === 'scared' && mv, grab = m === 'hunt', feast = m === 'feast'; // hunt, chew, feast, sad와 stun은 볼깨물기에서 깨물 때
  const cover = m === 'cover';
  const la = p.la ?? (flail ? 2.0 + Math.sin(t * 20) * 0.35 : grab ? 1.95 + Math.sin(t * 16) * 0.2 : m === 'win' || feast ? 2.1 : mv ? Math.sin(w) * 0.7 + 0.4 : 0.4);
  const ra = p.ra ?? (flail ? -2.0 - Math.sin(t * 20 + 1.4) * 0.35 : grab ? -1.95 - Math.sin(t * 16 + 1) * 0.2 : feast ? -2.1 : m === 'win' ? -0.6 : mv ? Math.sin(w) * 0.7 - 0.4 : -0.4);
  const up = flail || grab || feast || m === 'win' || p.la !== undefined || p.ra !== undefined;
  if (!up && !cover) { arm(g, -11.5, -30, la, 8, sleeve, hand, false, suit?.short); arm(g, 11.5, -30, ra, 8, sleeve, hand, has('watch'), suit?.short); }
  if (suit) suit.body(g, t, p.belly ? Math.sin(p.belly * 40) * 3.2 * p.belly * 2 : mv ? Math.sin(w * 2) : 0); else redJacket(g);
  onBody(g, p.props);
  if (up) { arm(g, -11.5, -29, la, 13, sleeve, hand, false, suit?.short); arm(g, 11.5, -29, ra, m === 'win' ? 8 : 13, sleeve, hand, has('watch'), suit?.short); }
  const face = p.face || (p.stun ? { eye: 'dizzy', mo: 'eek' }
    : grab ? { eye: 'sparkle', mo: 'open', drool: true }
    : m === 'chew' || feast ? { eye: 'happy', mo: 'chew', chew: 1 }
    : m === 'sad' ? { eye: 'cry', mo: 'sad' }
    : m === 'scared' ? { eye: 'scared', mo: 'eek' }
    : m === 'ouch' ? { eye: 'squeeze', mo: 'eek' }
    : m === 'cover' ? { eye: 'cry', mo: 'sad' }
    : m === 'win' ? { eye: 'happy', mo: 'tongue' }
    : m === 'happy' ? { eye: 'happy', mo: 'smile' }
    : m === 'taunt' ? { eye: 'happy', mo: 'tongue' }
    : { eye: 'normal', mo: 'smile' });
  g.translate((p.fx || 0) * 1.5, -54);
  g.rotate(-tilt * 1.4);
  crewHead(g, 23, {
    ...face, wear: p.wear, fx: p.fx || 0, fy: p.fy || 0, blink: p.blink, t: mv || p.stun || face.chew ? t : t * 0.3,
    puff: p.puff || 0, bitten: p.bitten || 0, jig: mv ? Math.sin(w * 2) : 0, props: p.props,
  });
  if (p.props?.length) onHead(g, 23, p.props, 'girl', p.fx || 0);
  if (cover) hands(g, hand);
  g.restore();
}

export { legs, arm, varsity, redJacket }; // 자세를 직접 정하는 게임(lunch)에서 써요

export function shadow(g, x, y, r) {
  g.fillStyle = 'rgba(90,52,54,.18)';
  ell(g, x, y, r, r * 0.38);
  g.fill();
}

export function dizzyStars(g, t, R = 22) {
  for (let i = 0; i < 4; i++) {
    const a = t * 4 + (i * TAU) / 4;
    star(g, Math.cos(a) * R, Math.sin(a) * R * 0.32, 4.6, a);
    fs(g, '#ffd84d', C.line, 1.4);
  }
}

// ───────────────────────── 아이템 ─────────────────────────

export function drawMochi(g, s = 1, t = 0) {
  g.save();
  g.scale(s * (1 + Math.sin(t * 4) * 0.04), s * (1 - Math.sin(t * 4) * 0.04));
  ell(g, 0, 0, 12, 9.5); fs(g, '#ffd9df', C.line, 2);
  ell(g, -3.5, -4, 4, 2, -0.4); fs(g, 'rgba(255,255,255,.85)', null);
  ell(g, -4, 1, 1.2, 1.5); fs(g, C.line, null);
  ell(g, 4, 1, 1.2, 1.5); fs(g, C.line, null);
  ell(g, -7, 3.6, 2, 1.2); fs(g, C.blush, null);
  ell(g, 7, 3.6, 2, 1.2); fs(g, C.blush, null);
  line(g, [-1.6, 2.6, 0, 4.2, 1.6, 2.6], 1.2);
  g.restore();
}
export function drawCoffee(g, s = 1, t = 0) {
  g.save();
  g.scale(s, s);
  g.beginPath(); g.moveTo(-8, -7); g.lineTo(8, -7); g.lineTo(6, 10); g.quadraticCurveTo(0, 12, -6, 10); g.closePath();
  fs(g, '#fffaf0', C.line, 2);
  g.beginPath(); g.moveTo(-7.4, -2); g.lineTo(7.4, -2); g.lineTo(6.6, 5); g.lineTo(-6.6, 5); g.closePath(); fs(g, C.jadeLight, C.line, 1.2);
  rr(g, -9.5, -11, 19, 5, 2.4); fs(g, '#8a5a44', C.line, 2);
  heart(g, 0, 1.4, 2.4); fs(g, '#fff', null);
  g.globalAlpha = 0.7;
  for (const d of [-3, 3]) line(g, [d, -14, d + Math.sin(t * 4 + d) * 3, -17, d, -21], 1.5, '#c9a690');
  g.restore();
}

// ───────────────────────── 승객들과 좌석 ─────────────────────────

const PETS = {
  tiger: { f: '#ffb65c', in: '#fff0d8', ear: 'round' },
  bear: { f: '#b98563', in: '#f3d9bd', ear: 'round' },
  bunny: { f: '#fff3f0', in: '#ffd0d4', ear: 'long' },
  cat: { f: '#d9d2de', in: '#ffd0d4', ear: 'tri' },
  penguin: { f: '#5b6f8f', in: '#fff', ear: 'none' },
  shiba: { f: '#eeb06e', in: '#fff5e6', ear: 'tri' },
  chick: { f: '#ffe07a', in: '#ffe07a', ear: 'none' },
  panda: { f: '#fff', in: '#4d4450', ear: 'round' },
};
export const PET_KINDS = Object.keys(PETS);

export function drawPet(g, kind, R, o = {}) {
  const { eye = 'dot', t = 0 } = o;
  const p = PETS[kind];
  const lw = R * 0.15;
  const earF = kind === 'panda' ? p.in : p.f;
  for (const s of [-1, 1]) {
    if (p.ear === 'round') { ell(g, s * R * 0.72, -R * 0.72, R * 0.34, R * 0.34); fs(g, earF, C.line, lw); }
    if (p.ear === 'long') {
      ell(g, s * R * 0.42, -R * 1.25, R * 0.25, R * 0.62, s * (0.14 + Math.sin(t * 3) * 0.05)); fs(g, p.f, C.line, lw);
      ell(g, s * R * 0.42, -R * 1.2, R * 0.1, R * 0.38, s * 0.14); fs(g, p.in, null);
    }
    if (p.ear === 'tri') {
      g.beginPath(); g.moveTo(s * R * 0.25, -R * 0.8); g.lineTo(s * R * 0.85, -R * 1.25); g.lineTo(s * R * 0.95, -R * 0.4); g.closePath(); fs(g, p.f, C.line, lw);
    }
  }
  ell(g, 0, 0, R * 1.08, R * 0.95); fs(g, p.f, C.line, lw);
  if (kind === 'penguin') { ell(g, 0, R * 0.18, R * 0.78, R * 0.68); fs(g, p.in, null); }
  if (kind === 'shiba' || kind === 'tiger' || kind === 'bear') { ell(g, 0, R * 0.42, R * 0.5, R * 0.36); fs(g, p.in, null); }
  if (kind === 'panda') for (const s of [-1, 1]) { ell(g, s * R * 0.42, 0, R * 0.26, R * 0.32, s * 0.4); fs(g, p.in, null); }
  if (kind === 'tiger') {
    line(g, [0, -R * 0.85, 0, -R * 0.45], lw * 1.1);
    for (const s of [-1, 1]) {
      line(g, [s * R * 0.32, -R * 0.8, s * R * 0.26, -R * 0.5], lw);
      line(g, [s * R * 1.0, -R * 0.02, s * R * 0.76, R * 0.05], lw);
      line(g, [s * R * 0.98, R * 0.28, s * R * 0.76, R * 0.28], lw);
    }
  }
  if (kind === 'chick') { line(g, [-R * 0.12, -R * 1.2, 0, -R * 0.92, R * 0.14, -R * 1.22], lw); }
  const ec = kind === 'panda' ? '#fff' : C.line;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    if (eye === 'sleep') line(g, [s * R * 0.42 - R * 0.17, 0, s * R * 0.42, R * 0.16, s * R * 0.42 + R * 0.17, 0], lw * 0.8, ec);
    else if (eye === 'wow') { heart(g, s * R * 0.42, 0, R * 0.2); fs(g, '#ff5f74', null); }
    else { ell(g, s * R * 0.42, 0, R * 0.12, R * 0.15); fs(g, ec, null); }
    ell(g, s * R * 0.7, R * 0.34, R * 0.17, R * 0.1); fs(g, 'rgba(255,140,140,.6)', null);
  }
  if (kind === 'penguin' || kind === 'chick') {
    g.beginPath(); g.moveTo(-R * 0.17, R * 0.2); g.lineTo(R * 0.17, R * 0.2); g.lineTo(0, R * 0.44); g.closePath(); fs(g, '#ff9f43', C.line, lw * 0.6);
  } else {
    ell(g, 0, R * 0.22, R * 0.12, R * 0.08); fs(g, C.line, null);
    line(g, [-R * 0.16, R * 0.4, 0, R * 0.54, R * 0.16, R * 0.4], lw * 0.6);
  }
}

// 좌석: (x,y)는 충돌 상자의 왼쪽 위. h는 바닥 면적 높이, 등받이는 위로 솟아요.
export function drawSeat(g, x, y, w, h) {
  g.fillStyle = 'rgba(90,52,54,.14)';
  g.beginPath(); g.roundRect(x - 2, y + h - 8, w + 4, 13, 7); g.fill();
  // 팔걸이
  rr(g, x - 1, y + 4, w + 2, h - 4, 8); fs(g, '#176962', C.line, 2.2);
  // 등받이
  rr(g, x + 3, y - 16, w - 6, h + 10, 11); fs(g, C.jade, C.line, 2.2);
  rr(g, x + 7, y - 12, w - 14, h - 2, 8); fs(g, '#2f958c', null);
  // 헤드레스트 커버
  rr(g, x + 8, y - 17, w - 16, 12, 5); fs(g, C.cream, C.line, 1.8);
}
export function drawSeatFront(g, x, y, w, h) {
  // 담요 덮은 무릎
  rr(g, x + 5, y + h - 15, w - 10, 14, 6); fs(g, '#f7b7b0', C.line, 2);
  line(g, [x + 9, y + h - 9, x + w - 9, y + h - 9], 1.4, '#fff');
}

// ───────────────────────── 물기 컷신 ─────────────────────────

// k: 0→1 진행도. 볼이 찹쌀떡처럼 쭈우욱 늘어났다가 뿅 돌아와요. eater와 prey: 깨무는 쪽과 피하는 쪽 { who, wear, props }
export function drawBiteScene(g, w, h, k, t, bitten, last, { eater, prey }) {
  const head = (c, R, o) => (c.who === 'man' ? manHead : crewHead)(g, R, { wear: c.wear, props: c.props, t, ...o });
  const s = Math.min(w / 390, h / 300);
  const enter = clamp(k / 0.16, 0, 1), out = clamp((k - 0.88) / 0.12, 0, 1);
  const ease = 1 - Math.pow(1 - enter, 3);
  g.save();
  g.translate(w / 2, h / 2);
  g.globalAlpha = 1 - out;
  // 사선 띠 배경
  const bh = 230 * s * ease;
  g.save();
  g.rotate(-0.06);
  g.beginPath(); g.rect(-w, -bh / 2, w * 2, bh); g.clip();
  g.fillStyle = '#ffd3d6'; g.fillRect(-w, -bh, w * 2, bh * 2);
  g.translate(0, 0);
  for (let i = 0; i < 28; i++) { // 집중선
    const a = (i / 28) * TAU + Math.sin(t * 20 + i) * 0.02;
    g.fillStyle = i % 2 ? '#ffe6e6' : '#ffc4ca';
    g.beginPath(); g.moveTo(0, 0);
    g.lineTo(Math.cos(a) * w * 1.5, Math.sin(a) * w * 1.5);
    g.lineTo(Math.cos(a + 0.13) * w * 1.5, Math.sin(a + 0.13) * w * 1.5);
    g.fill();
  }
  g.restore();
  g.save(); g.rotate(-0.06); g.fillStyle = C.line; g.fillRect(-w, -bh / 2 - 4 * s, w * 2, 6 * s); g.fillRect(-w, bh / 2 - 2 * s, w * 2, 6 * s); g.restore();

  // 늘어남 곡선: 앙 → 쭈욱 → 뿅
  let st = 0;
  if (k > 0.2 && k < 0.7) { const q = (k - 0.2) / 0.5; st = 0.18 + Math.sin(q * Math.PI * 0.5) * 0.85 + Math.sin(t * 38) * 0.03; }
  else if (k >= 0.7) { const q = (k - 0.7) / 0.18; st = Math.max(0, Math.cos(q * 9) * 0.25 * (1 - q)); }
  const snap = k >= 0.7;
  const R = 62 * s;
  const gx = 74 * s, gy = 18 * s;
  const pull = snap ? 0 : st;
  g.lineJoin = 'round';
  // 물리는 쪽
  g.save();
  g.translate(gx + (1 - ease) * w * 0.6 + (snap ? Math.sin(t * 40) * 2 * s : 0), gy);
  g.rotate(-pull * 0.08);
  head(prey, R, { eye: snap ? 'cry' : 'squeeze', mo: snap ? 'sad' : 'eek', stretch: st, bitten: snap ? bitten : bitten - 1, puff: 0.6 });
  g.restore();
  // 깨무는 쪽
  const mouthX = gx - R * (1.0 + st) - R * 0.1;
  g.save();
  g.translate(mouthX - R * 0.62 - (1 - ease) * w * 0.7 - (snap ? 14 * s : 0), gy - R * 0.02 + (snap ? Math.sin(t * 15) * 3 * s : 0));
  g.rotate(snap ? -0.05 : 0.1 - pull * 0.16);
  head(eater, R, snap ? { eye: 'happy', mo: 'chew', chew: 1, fx: 0.4 } : { eye: k < 0.2 ? 'sparkle' : 'happy', mo: 'open', fx: 1, fy: 0.3 });
  g.restore();
  if (!snap && k > 0.18) { // 입에 물린 볼 끝
    g.save();
    ell(g, mouthX + R * 0.06, gy + R * 0.46, R * 0.2, R * 0.17); fs(g, '#ffc3bb', C.line, R * 0.07);
    g.restore();
  }
  // 글자
  const txt = k < 0.2 ? '' : snap ? (last ? '냠냠냠!' : '뾱!') : '앙!';
  if (txt) {
    const pop = snap ? clamp((k - 0.7) / 0.06, 0, 1) : clamp((k - 0.2) / 0.06, 0, 1);
    g.save();
    g.translate(snap ? 6 * s : 10 * s, -96 * s);
    g.rotate(-0.12 + Math.sin(t * 30) * 0.015);
    g.scale(pop * (1.25 - 0.25 * pop) || 0.01, pop || 0.01);
    g.font = `${58 * s}px Jua, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.strokeStyle = '#fff'; g.lineWidth = 18 * s; g.strokeText(txt, 0, 0);
    g.strokeStyle = C.line; g.lineWidth = 9 * s; g.strokeText(txt, 0, 0);
    g.fillStyle = '#ff5f74'; g.fillText(txt, 0, 0);
    g.restore();
  }
  if (snap) for (let i = 0; i < 5; i++) {
    const q = clamp((k - 0.7) / 0.3, 0, 1), a = -Math.PI / 2 + (i - 2) * 0.5;
    heart(g, -10 * s + Math.cos(a) * q * 120 * s, Math.sin(a) * q * 90 * s, 9 * s);
    fs(g, '#ff8a98', C.line, 2 * s);
  }
  g.restore();
}

export function cloud(g, x, y, s, color = '#fff') {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, 34 * s, 15 * s, 0, 0, TAU);
  g.ellipse(x - 15 * s, y - 9 * s, 15 * s, 13 * s, 0, 0, TAU);
  g.ellipse(x + 8 * s, y - 14 * s, 19 * s, 17 * s, 0, 0, TAU);
  g.ellipse(x + 24 * s, y - 4 * s, 13 * s, 11 * s, 0, 0, TAU);
  g.fill();
}
