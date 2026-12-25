// 이 게임에만 나오는 그림: 쓰레기, 빨래, 봉투, 아이템, 로봇청소기, 고양이와 강아지, 가구. 모두 코드로 그려요.
import { C, ell, fs, line, rr, heart, star, drawCoffee, drawPet, shadow } from '../../js/art.js';

const TAU = Math.PI * 2;
const poly = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); };
// 콩알 눈과 볼터치. 물건마다 작은 얼굴을 달아 줘요
export function dots(g, x, y, s, sleep) {
  for (const d of [-1, 1]) {
    if (sleep) line(g, [x + d * s * 2.2 - s, y, x + d * s * 2.2, y + s, x + d * s * 2.2 + s, y], s * 0.55); else { ell(g, x + d * s * 2.2, y, s * 0.62, s * 0.8); fs(g, C.line, null); }
    ell(g, x + d * s * 3.7, y + s * 1.3, s * 0.95, s * 0.6); fs(g, 'rgba(255,125,140,.6)', null);
  }
  line(g, [x - s * 0.7, y + s * 0.9, x, y + s * 1.6, x + s * 0.7, y + s * 0.9], s * 0.5);
}

// ───────────── 쓰레기 여덟 가지 (원점은 가운데, 폭 28쯤) ─────────────
const TRASH = [
  (g) => { // 과자 봉지
    poly(g, [-11, -11, -6, -9, 0, -11, 6, -9, 11, -11, 10, 0, 12, 11, 6, 9, 0, 11, -6, 9, -12, 11, -10, 0]); fs(g, '#ff9f5a', C.line, 2);
    ell(g, 0, 0, 7.5, 6); fs(g, '#fff3cf', null); dots(g, 0, -1, 1.5);
  },
  (g) => { // 구긴 종이
    poly(g, [-9, -6, -3, -11, 4, -9, 10, -5, 9, 4, 5, 9, -3, 10, -10, 5]); fs(g, '#fffdf4', C.line, 2); line(g, [-5, -5, -1, -8], 1.2, '#d9c9b2'); line(g, [3, 6, 7, 1], 1.2, '#d9c9b2'); line(g, [-6, 5, -2, 7], 1.2, '#d9c9b2'); dots(g, 0, -0.5, 1.4);
  },
  (g) => { // 찌그러진 캔
    g.save(); g.rotate(-0.5); rr(g, -7, -11, 14, 22, 4); fs(g, '#7cc7e8', C.line, 2); rr(g, -7, -4.5, 14, 9, 1); fs(g, '#fff', null); ell(g, 0, -10.5, 6, 2.2); fs(g, '#dfe9ee', C.line, 1.5); dots(g, 0, -1, 1.2); g.restore();
  },
  (g) => { // 바나나 껍질
    for (const a of [-1.15, 0, 1.15]) { g.save(); g.translate(0, -5); g.rotate(a); g.beginPath(); g.moveTo(-4, 0); g.quadraticCurveTo(-6, 11, 0, 16); g.quadraticCurveTo(6, 11, 4, 0); g.closePath(); fs(g, '#ffd84d', C.line, 1.9); g.restore(); }
    rr(g, -2.5, -11, 5, 7, 2); fs(g, '#b98a3e', C.line, 1.6); dots(g, 0, 2, 1.1);
  },
  (g) => { // 컵라면
    poly(g, [-10, -7, 10, -7, 7, 11, -7, 11]); fs(g, '#fff', C.line, 2); poly(g, [-9, -2, 9, -2, 7.8, 5, -7.8, 5]); fs(g, '#ff7468', null); ell(g, 0, -7.5, 10.5, 3.4); fs(g, '#ffe7b0', C.line, 1.8);
    line(g, [-5, -8, -8, -15, -12, -14], 1.8, '#f0b954'); line(g, [2, -8, 4, -13, 8, -12], 1.8, '#f0b954'); dots(g, 0, 0.5, 1.2);
  },
  (g) => { // 휴지 뭉치
    ell(g, -5, 2, 7, 6.4); fs(g, '#fff', C.line, 1.9); ell(g, 5, 2, 7, 6.4); fs(g, '#fff', C.line, 1.9); ell(g, 0, -4, 8, 6.8); fs(g, '#fff', C.line, 1.9); ell(g, 0, 2, 9, 6); fs(g, '#fff', null); dots(g, 0, 0, 1.4);
  },
  (g) => { // 양말 한 짝
    g.beginPath(); g.moveTo(-5, -12); g.lineTo(5, -12); g.lineTo(5, 0); g.quadraticCurveTo(13, 2, 12, 8); g.quadraticCurveTo(10, 12, 2, 11); g.quadraticCurveTo(-6, 10, -5, 0); g.closePath(); fs(g, '#9fd6c0', C.line, 2);
    line(g, [-4.6, -8, 4.6, -8], 2.6, '#fff'); line(g, [-4.8, -3, 4.8, -3], 2.2, '#fff'); dots(g, 2, 4, 1.1);
    g.globalAlpha = 0.6; for (const d of [-1, 1]) line(g, [d * 4 - 8, -16, d * 4 - 6, -19, d * 4 - 8, -22], 1.4, '#a9b77a'); g.globalAlpha = 1;
  },
  (g) => { // 피자 상자
    poly(g, [-13, -3, 0, -9, 13, -3, 0, 5]); fs(g, '#f3d2a0', C.line, 1.8); poly(g, [-13, -3, 0, 5, 0, 11, -13, 3]); fs(g, '#e4b77c', C.line, 1.8); poly(g, [13, -3, 0, 5, 0, 11, 13, 3]); fs(g, '#d9a869', C.line, 1.8);
    heart(g, 0, -2.6, 3.4); fs(g, '#e2525c', null);
  },
];
export function trash(g, k, s = 1) { g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; TRASH[k % TRASH.length](g); g.restore(); }

// ───────────── 빨래 여덟 가지 (원점은 빨랫줄에 닿는 가운데 위) ─────────────
const WEAR = [
  (g) => { poly(g, [-6, 0, 6, 0, 13, 6, 10, 13, 7, 11, 7, 27, -7, 27, -7, 11, -10, 13, -13, 6]); fs(g, '#ff9fb2', C.line, 2); heart(g, 0, 15, 4); fs(g, '#fff', null); }, // 분홍 티
  (g) => { poly(g, [-9, 0, 9, 0, 10, 29, 2.5, 29, 0, 12, -2.5, 29, -10, 29]); fs(g, '#7ea6dc', C.line, 2); line(g, [-9, 4, 9, 4], 1.4, '#fff'); }, // 청바지
  (g) => { for (const d of [-6, 6]) { g.beginPath(); g.moveTo(d - 4, 0); g.lineTo(d + 4, 0); g.lineTo(d + 4, 14); g.quadraticCurveTo(d + 8, 17, d + 5, 21); g.lineTo(d - 2, 21); g.quadraticCurveTo(d - 5, 17, d - 4, 12); g.closePath(); fs(g, '#ffe27a', C.line, 1.8); line(g, [d - 3.6, 4.5, d + 3.6, 4.5], 2.4, '#ff9f5a'); } }, // 양말 두 짝
  (g) => { rr(g, -12, 0, 24, 29, 3); fs(g, '#a9e2d6', C.line, 2); for (const y of [8, 21]) { g.fillStyle = '#fff'; g.fillRect(-10.8, y, 21.6, 3); } }, // 수건
  (g) => { poly(g, [-6, 0, 6, 0, 13, 7, 9.5, 12, 7, 10, 7, 27, -7, 27, -7, 10, -9.5, 12, -13, 7]); fs(g, '#a5142f', C.line, 2); line(g, [0, 1, 0, 26], 1.4, '#7f0d23'); g.fillStyle = '#fff4dc'; g.font = '900 8px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', -3.6, 11); g.fillRect(-6, 22.5, 12, 2.6); }, // 과잠
  (g) => { poly(g, [-9, 0, 9, 0, 11, 17, 2, 17, 0, 9, -2, 17, -11, 17]); fs(g, '#fff', C.line, 2); for (const [x, y] of [[-6, 6], [5, 5], [-7, 12.5], [7, 12.5]]) { heart(g, x, y, 1.9); fs(g, '#ff7d8c', null); } }, // 하트 반바지
  (g) => { g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, 0); g.quadraticCurveTo(7, 9, 12, 27); g.quadraticCurveTo(0, 31, -12, 27); g.quadraticCurveTo(-7, 9, -6, 0); g.closePath(); fs(g, '#e0403f', C.line, 2); line(g, [-6, 8, 6, 8], 2.2, '#ffd84d'); }, // 빨간 치마
  (g) => { rr(g, -11, 2, 22, 25, 8); fs(g, '#c9b3ea', C.line, 2); ell(g, -7.5, 2, 3.6, 3.6); fs(g, '#c9b3ea', C.line, 1.8); ell(g, 7.5, 2, 3.6, 3.6); fs(g, '#c9b3ea', C.line, 1.8); dots(g, 0, 12, 1.7, true); }, // 곰돌이 담요
];
export const CLOTH = ['#ff9fb2', '#7ea6dc', '#ffe27a', '#a9e2d6', '#a5142f', '#ffffff', '#e0403f', '#c9b3ea'];
export function cloth(g, k, t = 0, wet = 0) {
  g.save(); g.lineCap = g.lineJoin = 'round'; g.rotate(Math.sin(t * 1.7 + k) * (wet > 0 ? 0.025 : 0.07)); WEAR[k % 8](g);
  for (const d of [-5, 5]) { rr(g, d - 1.7, -4.4, 3.4, 8, 1.3); fs(g, '#ffd84d', C.line, 1.1); } // 집게
  g.restore();
}
export function drop(g, x, y, s, a = 1) { g.save(); g.globalAlpha *= a; g.beginPath(); g.moveTo(x, y - s * 1.7); g.quadraticCurveTo(x + s * 1.3, y, x, y + s * 0.6); g.quadraticCurveTo(x - s * 1.3, y, x, y - s * 1.7); fs(g, '#8fd3f5', C.line, s * 0.28); g.restore(); }
// 차곡차곡 갠 빨래 (아래 가운데가 원점)
export function stack(g, n, t = 0) {
  const two = n > 3, w = two ? 17 : 24; // 많으면 두 줄로 나눠서 얼굴을 가리지 않아요
  for (let i = 0; i < n; i++) { const j = two ? i >> 1 : i, x = (two ? (i % 2 ? 9 : -9) : 0) + Math.sin(t * 3 + j * 0.5) * j * 0.22, y = -6 - j * 5; rr(g, x - w / 2, y, w, 6.2, 2.8); fs(g, CLOTH[(i * 3) % 8], C.line, 1.6); line(g, [x + 1, y + 3, x + w / 2 - 3, y + 3], 1, 'rgba(90,52,54,.4)'); }
}
// 한 아름 젖은 빨래
export function heap(g, n, t = 0) {
  const P = [[-7, 0], [7, 0], [0, -5], [-12, -5], [12, -5], [-5, -10], [6, -10]];
  for (let i = 0; i < Math.min(n, P.length); i++) { const [x, y] = P[i]; ell(g, x, y, 8, 6.4, i * 0.7); fs(g, CLOTH[(i * 5 + 1) % 8], C.line, 1.7); line(g, [x - 4, y + 1, x, y - 2, x + 4, y + 1], 1.1, 'rgba(90,52,54,.45)'); }
  if (n > 0) for (let i = 0; i < 2; i++) { const q = (t * 1.3 + i * 0.5) % 1; drop(g, i ? 8 : -8, 8 + q * 14, 2.4, 1 - q); }
}
// 쓰레기봉투. f: 0~1 얼마나 찼는지 (아래 가운데가 원점)
export function bag(g, f, t = 0) {
  const w = 7 + f * 9, h = 13 + f * 14, j = Math.sin(t * 9) * f * 0.8;
  g.beginPath(); g.moveTo(-3, -h); g.quadraticCurveTo(-w * 1.35 - j, -h * 0.55, -w, -2); g.quadraticCurveTo(0, 3, w, -2); g.quadraticCurveTo(w * 1.35 + j, -h * 0.55, 3, -h); g.closePath(); fs(g, '#bfe6a3', C.line, 2);
  poly(g, [-3, -h, -7, -h - 6, 0, -h - 3, 7, -h - 6, 3, -h]); fs(g, '#a6d684', C.line, 1.7); dots(g, 0, -h * 0.42, 1 + f * 0.8);
}

// ───────────── 아이템 (가운데가 원점, 폭 30쯤) ─────────────
export function robot(g, t = 0, a = 0) {
  ell(g, 0, 2, 15, 10.5); fs(g, '#8e97a8', C.line, 2); ell(g, 0, -1.5, 15, 10.5); fs(g, '#fff', C.line, 2.2); ell(g, 0, -2.5, 9.4, 6); fs(g, '#d8f3ee', C.line, 1.4); dots(g, 0, -3.6, 1.3);
  for (const s of [-1, 1]) line(g, [s * 13 + Math.cos(t * 16) * 2, 6, s * 18 + Math.cos(t * 16) * 3, 8 + Math.sin(t * 16) * 2], 1.7);
}
const ITEM = {
  coffee: (g, t) => drawCoffee(g, 1, t),
  buds(g) { for (const s of [-1, 1]) { g.save(); g.translate(s * 6.5, 0); g.rotate(s * -0.2); rr(g, -2.4, -2, 4.8, 13, 2.4); fs(g, '#fff', C.line, 1.8); ell(g, s * 1, -5, 5.6, 5.4); fs(g, '#fff', C.line, 1.9); ell(g, s * 2.6, -5, 1.9, 2.4); fs(g, '#8d97a8', null); g.restore(); } g.fillStyle = '#ff7d8c'; g.font = '11px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('♪', 0, -12); },
  party(g, t) { g.save(); g.rotate(Math.sin(t * 5) * 0.08); poly(g, [-10, -4, 10, -4, 8, 13, -8, 13]); fs(g, '#ff7d8c', C.line, 2); for (const x of [-4.6, 2]) { g.fillStyle = '#fff'; g.fillRect(x, -3, 3, 15); } for (const [x, y] of [[-7, -6], [0, -9], [7, -6], [-3, -5], [4, -5]]) { ell(g, x, y, 4.4, 4); fs(g, '#fff3cf', C.line, 1.5); } g.restore(); }, // 팝콘
  mega(g, t) { g.save(); g.rotate(-0.25 + Math.sin(t * 6) * 0.05); poly(g, [-8, -4, 8, -11, 8, 9, -8, 3]); fs(g, '#ff7d8c', C.line, 2); ell(g, 8.5, -1, 3.6, 10.4); fs(g, '#ffd9df', C.line, 2); rr(g, -12, -4.4, 5, 8, 2); fs(g, '#fff', C.line, 1.8); rr(g, -5, 3, 4.6, 8, 2); fs(g, '#fff', C.line, 1.7); g.restore(); },
  robot: (g, t) => robot(g, t),
  sun(g, t) { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + t * 0.7; line(g, [Math.cos(a) * 12, Math.sin(a) * 12, Math.cos(a) * 16, Math.sin(a) * 16], 3.4, '#ff9f43'); } ell(g, 0, 0, 10.4, 10.4); fs(g, '#ffd84d', C.line, 2); dots(g, 0, -1, 1.7); },
  pile(g, t) { rr(g, -13, -1, 26, 13, 5); fs(g, '#ffd9a8', C.line, 2); g.save(); g.translate(0, -3); g.scale(0.82, 0.82); heap(g, 5, t); g.restore(); rr(g, -13, 2, 26, 10, 4); fs(g, '#ffc98a', C.line, 2); dots(g, 0, 5.5, 1.3); },
};
export function item(g, k, t = 0, s = 1) { g.save(); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; ITEM[k](g, t); g.restore(); }
export const ITEM_SAY = { coffee: '커피다! 슝슝', buds: '이어폰 끼면 안 들려~', party: '팝콘 파티!', mega: '다음 "치웠어?"는 온 집에!', robot: '로봇청소기 출동!', sun: '햇살에 몽땅 보송보송', pile: '빨래 한 아름 더!' };

// ───────────── 고양이와 강아지 ─────────────
export function runner(g, kind, t, dir, carry) { // 발밑이 원점, dir: 1이면 오른쪽
  const col = kind === 'cat' ? '#d9d2de' : '#eeb06e', w = t * 16;
  g.save(); g.scale(dir, 1); shadow(g, 0, 0, 17); g.translate(0, -Math.abs(Math.sin(w)) * 5);
  for (const [x, p] of [[-10, 0], [-5, 2], [6, 1], [11, 3]]) { line(g, [x, -9, x + Math.sin(w + p) * 5, -1], 7); line(g, [x, -9, x + Math.sin(w + p) * 5, -1], 4, col); }
  line(g, [-14, -14, -24, -20, -22, -30 + Math.sin(w) * 3], 7); line(g, [-14, -14, -24, -20, -22, -30 + Math.sin(w) * 3], 4, col);
  ell(g, 0, -13, 16, 8.6); fs(g, col, C.line, 2);
  g.translate(15, -23); g.scale(dir, 1); drawPet(g, kind, 11.5, { eye: 'dot', t });
  if (carry) { g.translate(dir * 9, 8); carry(g); }
  g.restore();
}

// ───────────── 가구 ─────────────
export function bin(g, f, t = 0) { // 쓰레기통 (발밑이 원점). f: 방금 비웠을 때 통통
  shadow(g, 0, 0, 21); g.save(); g.scale(1 + f * 0.1, 1 - f * 0.12);
  poly(g, [-17, -32, 17, -32, 14, 1, -14, 1]); fs(g, '#7fcfc0', C.line, 2.6); line(g, [-9, -28, -7.6, -3], 1.6, '#5fb3a4'); line(g, [9, -28, 7.6, -3], 1.6, '#5fb3a4'); dots(g, 0, -17, 2.3);
  g.save(); g.translate(0, -34); g.rotate(-f * 0.5); rr(g, -20, -5, 40, 9, 4); fs(g, '#a5e2d6', C.line, 2.4); rr(g, -6, -10, 12, 6, 3); fs(g, '#a5e2d6', C.line, 2); g.restore(); g.restore();
}
export function table(g, [x, y, w, h], t) { // 낮은 상과 게임기
  g.save(); g.fillStyle = 'rgba(90,52,54,.16)'; rr(g, x - 3, y + 6, w + 6, h, 16); g.fill();
  for (const a of [10, w - 16]) { rr(g, x + a, y + h - 14, 7, 14, 3); fs(g, '#c98a55', C.line, 2); }
  rr(g, x, y - 12, w, h - 2, 15); fs(g, '#eab278', C.line, 2.6); rr(g, x + 5, y - 8, w - 10, h - 11, 11); fs(g, '#f6cd98', null);
  rr(g, x + 14, y - 1, 30, 15, 7); fs(g, '#fff', C.line, 2); ell(g, x + 21, y + 6.5, 2.4, 2.4); fs(g, '#59b5a8', null); ell(g, x + 37, y + 6.5, 2.4, 2.4); fs(g, '#ff7d8c', null);
  g.translate(x + w - 24, y + 1); g.scale(0.82, 0.82); drawCoffee(g, 1, t); g.restore();
}
export function rackBack(g, r) { // 빨래대 다리와 줄
  const x0 = r.x, x1 = r.x + r.w, y = r.y;
  g.fillStyle = 'rgba(90,52,54,.13)'; g.beginPath(); g.ellipse((x0 + x1) / 2, y + 2, r.w / 2 + 6, 8, 0, 0, TAU); g.fill();
  for (const x of [x0, x1]) { line(g, [x - 7, y + 4, x, y - 54, x + 7, y + 4], 0.01); for (const [c, w] of [[C.line, 6.4], ['#eaf4f6', 3]]) { g.beginPath(); g.moveTo(x - 8, y + 4); g.lineTo(x, y - 56); g.lineTo(x + 8, y + 4); g.strokeStyle = c; g.lineWidth = w; g.stroke(); } }
  line(g, [x0, y - 55, x1, y - 55], 6.4); line(g, [x0, y - 55, x1, y - 55], 3, '#eaf4f6');
}
export function washer(g, x, y, t, on) { // 세탁기 (x, y는 바닥 왼쪽 아래)
  g.save(); g.translate(x + (on ? Math.sin(t * 50) * 0.8 : 0), y); rr(g, 0, -78, 76, 80, 10); fs(g, '#fff', C.line, 2.8); rr(g, 5, -73, 66, 15, 5); fs(g, '#d8f0ec', C.line, 1.8);
  for (const d of [14, 24]) { ell(g, d, -65.5, 3, 3); fs(g, d === 14 ? '#ff7d8c' : '#ffd84d', C.line, 1.4); } rr(g, 42, -70, 23, 9, 3); fs(g, '#5a6b86', null);
  ell(g, 38, -29, 24, 24); fs(g, '#cfd8df', C.line, 2.4); ell(g, 38, -29, 18, 18); fs(g, '#8fd3f5', C.line, 2);
  g.save(); ell(g, 38, -29, 17, 17); g.clip(); for (let i = 0; i < 4; i++) { const a = t * 2.4 + i * 1.57; ell(g, 38 + Math.cos(a) * 9, -29 + Math.sin(a) * 9, 8, 5.4, a); fs(g, CLOTH[i * 2], null); } ell(g, 32, -38, 5, 3, -0.6); fs(g, 'rgba(255,255,255,.75)', null); g.restore(); g.restore();
}
export function drawer(g, x, y, open) { // 서랍장
  g.save(); g.translate(x, y); rr(g, 0, -72, 76, 74, 9); fs(g, '#f2bd86', C.line, 2.8);
  for (let i = 0; i < 3; i++) { const o = i === 1 ? open * 7 : 0; rr(g, 6, -66 + i * 22 + o, 64, 19, 5); fs(g, '#ffdcae', C.line, 2); heart(g, 38, -57 + i * 22 + o, 3.6); fs(g, '#ff7d8c', C.line, 1.2); }
  rr(g, 46, -92, 20, 18, 5); fs(g, '#fff', C.line, 2); ell(g, 56, -96, 9, 8); fs(g, '#86c96a', C.line, 2); g.restore();
}
export { star };
