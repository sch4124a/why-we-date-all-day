// 소품 그림. icon은 가운데가 원점이고 폭 26쯤, 나머지는 캐릭터가 몸에 지닌 모습이에요 (art.js가 불러요).
import { C, ell, fs, rr, line, heart } from './art.js';
import { SHOES } from './goods.js';

function bolt(g, x, y, s, col = '#ffd84d', lw = 1.2) {
  g.beginPath(); g.moveTo(x + s * 0.3, y - s); g.lineTo(x - s * 0.6, y + s * 0.15); g.lineTo(x - s * 0.05, y + s * 0.15); g.lineTo(x - s * 0.3, y + s); g.lineTo(x + s * 0.6, y - s * 0.2); g.lineTo(x + s * 0.05, y - s * 0.2); g.closePath();
  fs(g, col, C.line, lw);
}
function clover(g, x, y, s, lw) {
  line(g, [x, y, x + s * 0.3, y + s * 1.1, x + s * 0.9, y + s * 1.7], lw * 1.2, '#2f8c50');
  for (let i = 0; i < 4; i++) { g.save(); g.translate(x, y); g.rotate((i * Math.PI) / 2 + Math.PI / 4); heart(g, 0, -s * 0.72, s * 0.62); fs(g, i % 2 ? '#5cbf5f' : '#6fcf6a', C.line, lw); g.restore(); }
}
function strip(g, x, y, w, h, a, lw) { // 반창고
  g.save(); g.translate(x, y); g.rotate(a);
  rr(g, -w / 2, -h / 2, w, h, h / 2); fs(g, '#ffc78f', C.line, lw);
  rr(g, -w * 0.18, -h / 2 + lw / 2, w * 0.36, h - lw, 1); fs(g, '#fff1dc', null);
  heart(g, 0, 0, h * 0.24); fs(g, '#ff7d8c', null);
  g.restore();
}
function pack(g, x, y, s) { // 보조배터리
  rr(g, x - 5 * s, y - 8 * s, 10 * s, 16 * s, 3 * s); fs(g, '#8fdccf', C.line, 1.8 * s);
  rr(g, x - 2 * s, y - 10 * s, 4 * s, 2.4 * s, 0.8 * s); fs(g, '#fff', C.line, 1.2 * s);
  bolt(g, x, y, 4.4 * s, '#ffd84d', 1.1 * s);
}

function patch(g, x, y, w, a) { // 이마에 붙이는 열 내리는 시트 (감기약 먹은 표시)
  g.save(); g.translate(x, y); g.rotate(a); rr(g, -w / 2, -w * 0.21, w, w * 0.42, w * 0.13); fs(g, '#bfe6f7', C.line, w * 0.085);
  line(g, [-w * 0.3, -w * 0.05, w * 0.3, -w * 0.05], w * 0.05, '#fff'); line(g, [-w * 0.3, w * 0.08, w * 0.12, w * 0.08], w * 0.05, '#fff'); g.restore();
}
function plate(g, x, y, s, a, col) { // 군번줄 인식표 한 장. 원점은 구멍
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); rr(g, -3.4, -1.8, 6.8, 11, 3.1); fs(g, col, C.line, 1.5); ell(g, 0, 0.6, 0.9, 0.9); fs(g, C.line, null);
  line(g, [-1.7, 3.6, 1.7, 3.6], 0.8, '#8c96a8'); line(g, [-1.7, 5.4, 0.9, 5.4], 0.8, '#8c96a8'); line(g, [-2.2, 0.6, -2.3, 3], 0.8, '#fff'); g.restore();
}
function dogtag(g, w, h, y, s, lw) { // 목에 거는 구슬 줄과 인식표 두 장. w: 목 너비의 반, h: 늘어진 길이
  const chain = [-w, y, -w * 0.72, y + h * 0.62, 0, y + h, w * 0.72, y + h * 0.62, w, y];
  line(g, chain, lw * 1.9); g.save(); g.setLineDash([lw * 0.2, lw * 1.25]); line(g, chain, lw * 1.15, '#e6ebf3'); g.restore();
  plate(g, -s * 0.8, y + h + s * 0.6, s, 0.26, '#b9c2d0'); plate(g, s * 0.8, y + h + s * 0.6, s, -0.16, '#dfe5ee');
}
function warmer(g, x, y, s) { // 핫팩
  for (const d of [-1, 0, 1]) line(g, [x + d * 4 * s, y - 8 * s, x + d * 4 * s + 1.4 * s, y - 10 * s, x + d * 4 * s - 0.6 * s, y - 12.4 * s], 1.5 * s, '#ff9a76');
  rr(g, x - 7.4 * s, y - 6.4 * s, 14.8 * s, 13.4 * s, 3.2 * s); fs(g, '#fff6e4', C.line, 1.8 * s);
  rr(g, x - 7.4 * s, y - 6.4 * s, 14.8 * s, 4 * s, 2 * s); fs(g, '#ff8a5c', C.line, 1.4 * s); heart(g, x, y + 2.2 * s, 3.1 * s); fs(g, '#ff7d5c', null);
}
function sack(g, x, y, s) { // 보부상 가방: 이것저것 삐져나온 엄청 큰 가방
  line(g, [x + 5 * s, y - 6 * s, x + 7 * s, y - 14 * s], 4.4 * s); line(g, [x + 5 * s, y - 6 * s, x + 7 * s, y - 14 * s], 2.2 * s, '#7fb2ea'); ell(g, x + 7.2 * s, y - 14.6 * s, 2 * s, 2 * s); fs(g, '#7fb2ea', C.line, 1.2 * s); // 우산 손잡이
  g.save(); g.translate(x - 4.6 * s, y - 9 * s); g.rotate(-0.28); rr(g, -2.4 * s, -6 * s, 4.8 * s, 12 * s, 2.4 * s); fs(g, '#eebb74', C.line, 1.4 * s); line(g, [-1 * s, -3 * s, 1.2 * s, -3.8 * s], 1 * s, '#c98f4b'); line(g, [-1 * s, -0.4 * s, 1.2 * s, -1.2 * s], 1 * s, '#c98f4b'); g.restore(); // 바게트
  g.beginPath(); g.moveTo(x - 9.4 * s, y - 6 * s); g.quadraticCurveTo(x, y - 8.4 * s, x + 9.4 * s, y - 6 * s); g.quadraticCurveTo(x + 13.6 * s, y + 4 * s, x + 10.4 * s, y + 8.6 * s); g.quadraticCurveTo(x, y + 11.6 * s, x - 10.4 * s, y + 8.6 * s); g.quadraticCurveTo(x - 13.6 * s, y + 4 * s, x - 9.4 * s, y - 6 * s); g.closePath(); fs(g, '#b9784e', C.line, 1.9 * s);
  rr(g, x - 5.6 * s, y - 0.6 * s, 11.2 * s, 7 * s, 2.2 * s); fs(g, '#d39a6b', C.line, 1.4 * s); ell(g, x, y + 2 * s, 1.2 * s, 1.2 * s); fs(g, '#ffd66b', C.line, 0.8 * s); line(g, [x - 8.8 * s, y - 3.4 * s, x, y - 5 * s, x + 8.8 * s, y - 3.4 * s], 1.2 * s, '#e0b184');
}

function tablet(g, x, y, s, a) { // 아이패드: 화면에 하트가 떠 있어요
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  rr(g, -7.4, -10, 14.8, 20, 2.8); fs(g, '#4d4a5c', C.line, 1.8); rr(g, -5.6, -8, 11.2, 16, 1.4); fs(g, '#a9e2f2', null);
  g.save(); rr(g, -5.6, -8, 11.2, 16, 1.4); g.clip(); ell(g, -3, 9, 7, 4.6); fs(g, '#8fdc9c', null); ell(g, 5, 9.6, 6, 4.4); fs(g, '#74c987', null); g.restore();
  heart(g, 0, -1.6, 3); fs(g, '#ff7d8c', '#fff', 1); line(g, [-3.8, -6.2, -1.6, -6.2], 1.1, '#fff'); g.restore();
}
// 골키퍼 장갑 한 짝. 원점은 손바닥 가운데, 손끝은 아래쪽
function mitt(g, s) {
  g.save(); g.scale(s, s);
  for (const [x, y, a] of [[-4.6, 0.4, 0.9], [-3.9, 5, 0.12], [-1.3, 6.2, 0.04], [1.4, 6.2, -0.04], [4, 5, -0.12]]) { g.save(); g.translate(x, y); g.rotate(a); rr(g, -1.55, -4, 3.1, 7, 1.5); fs(g, MITT, C.line, 1.2); g.restore(); }
  rr(g, -5.4, -4.4, 10.8, 8.2, 3); fs(g, MITT, C.line, 1.4); rr(g, -4.4, 0.6, 8.8, 2.6, 1); fs(g, MITT, null); ell(g, 0, -0.2, 3.2, 2.5); fs(g, '#fff', null); rr(g, -5, -6.8, 10, 3.6, 1.4); fs(g, '#ff8a4c', C.line, 1.2);
  g.restore();
}
export const MITT = '#9be36e';
export const handOf = (props, col) => (props?.includes('gloves') ? MITT : col); // 골키퍼 장갑을 끼면 손 색이 MITT가 되고, fist가 장갑을 그려요
export function fist(g, x, y, r, col, lw) { // 동그란 손
  if (col === MITT) { g.save(); g.translate(x, y); mitt(g, r / 4.2); g.restore(); } else { ell(g, x, y, r, r); fs(g, col, C.line, lw); }
}
export const shod = (props) => SHOES.find((k) => props?.includes(k)) || ''; // 신고 있는 샵 신발

const ICON = {
  cleats(g) { // 축구화
    for (const [x, y] of [[-3, -5], [2, 3]]) {
      g.save(); g.translate(x, y); for (const q of [-6, -1, 4, 8]) { rr(g, q - 1.4, 4, 2.8, 4.6, 1); fs(g, '#fff', C.line, 1.2); }
      g.beginPath(); g.moveTo(-9, -6); g.lineTo(-2.6, -6); g.quadraticCurveTo(-1, -1.4, 8, -0.4); g.quadraticCurveTo(11.6, 1.4, 10.4, 5); g.lineTo(-9, 5); g.quadraticCurveTo(-10, 0, -9, -6); g.closePath(); fs(g, '#ff6b5e', C.line, 1.8);
      for (const q of [-0.6, 2, 4.6]) line(g, [q - 1, -3.2 + q * 0.4, q + 0.8, -0.6 + q * 0.3], 1.2, '#fff'); line(g, [-8, 1.4, -4, -1.8], 2, '#fff'); g.restore();
    }
  },
  gloves(g) { for (const s of [-1, 1]) { g.save(); g.translate(s * 6, s > 0 ? 1.6 : -0.6); g.rotate(Math.PI + s * 0.22); g.scale(-s, 1); mitt(g, 1.24); g.restore(); } },
  flats(g) { // 단화: 굽이 낮은 갈색 구두
    for (const [x, y] of [[-3, -5], [2, 3.4]]) {
      g.save(); g.translate(x, y); g.beginPath(); g.moveTo(-9.4, -3.6); g.quadraticCurveTo(-5, -1.4, -0.6, -4.6); g.quadraticCurveTo(3, -3.6, 8.4, -1); g.quadraticCurveTo(11.4, 1.2, 10, 4); g.lineTo(-9.4, 4); g.quadraticCurveTo(-10.8, 0, -9.4, -3.6); g.closePath(); fs(g, '#b9784a', C.line, 1.8);
      rr(g, -10, 3.2, 20.6, 2.8, 1.2); fs(g, '#f3dcb8', C.line, 1.3); line(g, [-0.4, -4, 1.6, -0.6, 0.6, 2.4], 2.2, '#8f5632'); ell(g, 1.4, -0.6, 1.2, 1.2); fs(g, '#ffd66b', C.line, 0.8); line(g, [5, -0.8, 7.6, 0.6], 1.2, '#dba77c'); g.restore();
    }
  },
  tag(g) { dogtag(g, 9.6, 11, -13, 1.36, 1.9); },
  pad(g) { tablet(g, -1.6, 0, 1.14, -0.1); g.save(); g.translate(9.4, 1); g.rotate(0.22); rr(g, -1.7, -10, 3.4, 18, 1.5); fs(g, '#fff', C.line, 1.4); g.beginPath(); g.moveTo(-1.7, 8); g.lineTo(0, 12); g.lineTo(1.7, 8); g.closePath(); fs(g, '#ffd66b', C.line, 1.1); g.restore(); },
  pill(g) { // 약봉지와 알약
    g.save(); g.rotate(-0.1); rr(g, -10, -11.5, 17, 22, 3); fs(g, '#fff', C.line, 1.8); rr(g, -10, -11.5, 17, 6, 2.4); fs(g, '#8ecdf0', C.line, 1.5); line(g, [-6.6, -1.6, 3.6, -1.6], 1.5, '#c9d6e4'); line(g, [-6.6, 2.2, 0.6, 2.2], 1.5, '#c9d6e4'); g.restore();
    g.save(); g.translate(5.6, 6); g.rotate(-0.6); const cap = () => rr(g, -8, -3.9, 16, 7.8, 3.9); g.save(); cap(); g.clip(); g.fillStyle = '#ffe27a'; g.fillRect(-9, -5, 9, 10); g.fillStyle = '#ff7d8c'; g.fillRect(0, -5, 9, 10); g.restore(); cap(); fs(g, null, C.line, 1.7); line(g, [-5, -1.6, -1.6, -1.6], 1.2, '#fff'); g.restore();
  },
  sun(g) { // 선크림
    g.save(); g.rotate(0.16); g.beginPath(); g.moveTo(-7.6, -12); g.lineTo(7.6, -12); g.lineTo(5, 6.4); g.lineTo(-5, 6.4); g.closePath(); fs(g, '#fff2b8', C.line, 1.8); line(g, [-7.4, -10, 7.4, -10], 1.3, '#e8cf7a'); rr(g, -4.6, 6, 9.2, 6, 1.8); fs(g, '#ffb347', C.line, 1.6);
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; line(g, [Math.cos(a) * 4.2, -3.4 + Math.sin(a) * 4.2, Math.cos(a) * 5.6, -3.4 + Math.sin(a) * 5.6], 1.3, '#ff9a3c'); } ell(g, 0, -3.4, 2.9, 2.9); fs(g, '#ffb347', C.line, 1.1); g.restore();
  },
  hotpack: (g) => warmer(g, 0, 3, 1.35),
  bag(g) { g.beginPath(); g.arc(0, -3, 8.4, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = C.line; g.lineWidth = 4; g.stroke(); g.strokeStyle = '#8f5a3a'; g.lineWidth = 1.9; g.stroke(); sack(g, 0, 3.4, 0.98); },
  shoes(g) {
    for (const [x, y] of [[-4, -4], [2, 3]]) {
      g.save(); g.translate(x, y);
      g.beginPath(); g.moveTo(-8, -7); g.lineTo(-1, -7); g.quadraticCurveTo(0, -1, 9, 0); g.quadraticCurveTo(11, 4, 9, 5); g.lineTo(-8, 5); g.closePath(); fs(g, '#ffd84d', C.line, 1.8);
      rr(g, -9, 4, 19.5, 3.6, 1.8); fs(g, '#fff', C.line, 1.5);
      line(g, [-1.6, -3.6, 1, -5], 1.3); line(g, [0.6, -1.6, 3, -3], 1.3);
      bolt(g, -4.8, 0, 3.4, '#ff7d8c', 0.9);
      g.restore();
    }
  },
  battery: (g) => pack(g, 0, 1, 1.25),
  clover: (g) => clover(g, 0, -2, 8.4, 1.7),
  band(g) { strip(g, 0, 0, 25, 9.5, 0.7, 1.7); strip(g, 0, 0, 25, 9.5, -0.7, 1.7); },
  watch(g) {
    for (const s of [-1, 1]) { g.save(); g.translate(s * 5.2, s * 2); g.rotate(s * 0.22);
      rr(g, -3.4, -12, 6.8, 24, 2); fs(g, s < 0 ? '#86b0d3' : '#ff9fb2', C.line, 1.6);
      ell(g, 0, 0, 6.4, 6.4); fs(g, '#fff', C.line, 1.8); line(g, [0, -3.4, 0, 0], 1.2); line(g, [0, 0, 2.4, 1.2], 1.2);
      g.restore(); }
  },
};
export function propIcon(g, k) { g.lineCap = g.lineJoin = 'round'; ICON[k]?.(g); }

// 신은 신발: legs가 발마다 불러요
export function onFoot(g, x, y, s, k = 'shoes') {
  if (k === 'cleats') { for (const q of [-3.6, 0, 3.6]) { ell(g, x + s * 0.8 + q, y + 3.6, 1.3, 1.5); fs(g, '#fff', C.line, 0.9); } ell(g, x + s * 0.8, y, 6.3, 4.1); fs(g, '#ff6b5e', C.line, 1.8); line(g, [x + s * 0.8 - 2.4, y - 1, x + s * 0.8 + 2.4, y - 1], 1.3, '#fff'); return; }
  if (k === 'flats') { ell(g, x + s * 0.8, y, 6.2, 3.9); fs(g, '#b9784a', C.line, 1.8); g.beginPath(); g.ellipse(x + s * 0.8, y + 0.8, 5.6, 2.8, 0, 0.2, Math.PI - 0.2); g.strokeStyle = '#f3dcb8'; g.lineWidth = 1.3; g.stroke(); ell(g, x + s * 0.8, y - 1.6, 1, 0.9); fs(g, '#ffd66b', null); return; }
  ell(g, x + s * 0.8, y, 6.6, 4.5); fs(g, '#ffd84d', C.line, 1.8);
  g.beginPath(); g.ellipse(x + s * 0.8, y + 1, 6.2, 3.4, 0, 0.15, Math.PI - 0.15); fs(g, '#fff', C.line, 1);
}
export function onWrist(g, y) { // 팔 안쪽 좌표: 손목 자리
  rr(g, -5, y - 2, 10, 3.6, 1.6); fs(g, '#ff9fb2', C.line, 1.2);
  ell(g, 0, y - 0.2, 3, 3); fs(g, '#fff', C.line, 1.2);
}
export function onBody(g, props) { // 몸에 지닌 것. 발밑이 원점
  if (!props?.length) return;
  if (props.includes('tag')) dogtag(g, 7, 10, -36.4, 0.86, 1.3); // 가방끈과 다른 소품보다 먼저 그려요
  if (props.includes('pad')) tablet(g, -15, -12.6, 0.66, 0.16);
  if (props.includes('hotpack')) warmer(g, -5.4, -18.4, 0.6);
  if (props.includes('bag')) { line(g, [-8.4, -35.4, 2, -27.6, 12, -19.6], 4.6); line(g, [-8.4, -35.4, 2, -27.6, 12, -19.6], 2.5, '#8f5a3a'); sack(g, 17, -13.4, 1.04); }
  if (props.includes('battery')) pack(g, props.includes('bag') ? 8 : 11.5, props.includes('bag') ? -9 : -17, 0.62); // 가방을 메면 가방에 매달아요
}
export function onHead(g, R, props, who, fx = 0) { // 얼굴 가운데가 원점
  if (props.includes('pill')) patch(g, fx * R * 0.2, -R * (who === 'man' ? 0.5 : 0.46), R * 0.62, 0.06);
  if (props.includes('sun')) { g.save(); const m = who === 'man'; g.translate(fx * R * 0.24, R * (m ? 0.24 : 0.13)); for (const [y, w] of m ? [[0, 0.07], [R * 0.08, 0.1]] : [[0, 0.17], [R * 0.085, 0.12]]) line(g, [-R * w, y, R * w, y - R * 0.02], R * 0.085, '#fff'); g.restore(); } // 콧등에 덜 문지른 선크림
  if (props.includes('band')) strip(g, fx * R * 0.2 + (who === 'man' ? R * 0.5 : 0), who === 'man' ? R * 0.66 : R * 0.33, R * 0.42, R * 0.17, who === 'man' ? -0.5 : 0, R * 0.045);
  if (props.includes('clover')) clover(g, R * 0.86 - fx * R * 0.06, -R * 0.72, R * 0.2, R * 0.05);
}
