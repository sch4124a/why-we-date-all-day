// 소품 그림. icon은 가운데가 원점이고 폭 26쯤, 나머지는 캐릭터가 몸에 지닌 모습이에요 (art.js가 불러요).
import { C, ell, fs, rr, line, heart } from './art.js';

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

const ICON = {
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
export function onFoot(g, x, y, s) {
  ell(g, x + s * 0.8, y, 6.6, 4.5); fs(g, '#ffd84d', C.line, 1.8);
  g.beginPath(); g.ellipse(x + s * 0.8, y + 1, 6.2, 3.4, 0, 0.15, Math.PI - 0.15); fs(g, '#fff', C.line, 1);
}
export function onWrist(g, y) { // 팔 안쪽 좌표: 손목 자리
  rr(g, -5, y - 2, 10, 3.6, 1.6); fs(g, '#ff9fb2', C.line, 1.2);
  ell(g, 0, y - 0.2, 3, 3); fs(g, '#fff', C.line, 1.2);
}
export function onHip(g) { pack(g, 11.5, -17, 0.62); }
export function onHead(g, R, props, who, fx = 0) { // 얼굴 가운데가 원점
  if (props.includes('band')) strip(g, fx * R * 0.2 + (who === 'man' ? R * 0.5 : 0), who === 'man' ? R * 0.66 : R * 0.33, R * 0.42, R * 0.17, who === 'man' ? -0.5 : 0, R * 0.045);
  if (props.includes('clover')) clover(g, R * 0.86 - fx * R * 0.06, -R * 0.72, R * 0.2, R * 0.05);
}
