// 방 안의 물건 그림: 노란 벽(백룸), 달밤 창문, 좁은 침대와 이불, 그리고 진 사람이 갇히는 백룸
import { C, ell, fs, line, rr, heart, star, cloud } from '../../js/art.js';

export const W = 400, H = 420, WALLX = 42, BED = { x0: 44, x1: 302, y0: 92, y1: 404 }, MID = 172;
const YEL = '#f0dc84', YEL2 = '#e2c964', YEL3 = '#c9ab48';

// 백룸 벽지: 노란 바탕에 갈매기 무늬
function paper(g, x, y, w, h, s = 1) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = YEL; g.fillRect(x, y, w, h);
  for (let a = x - 10 * s; a < x + w + 20 * s; a += 20 * s) for (let b = y - 10 * s; b < y + h + 20 * s; b += 18 * s) line(g, [a, b + 6 * s, a + 7 * s, b, a + 14 * s, b + 6 * s], 2 * s, YEL2);
  g.restore();
}

// 움직이지 않는 것들 (한 번만 그려 둬요)
export function bake(g) {
  // 뒤쪽 벽: 달밤
  g.fillStyle = '#b3aee6'; g.fillRect(0, 0, W, 90);
  for (let y = 0; y < 4; y++) for (let x = 0; x < 11; x++) { g.fillStyle = 'rgba(255,255,255,.42)'; if ((x + y) % 2) { star(g, x * 38 + 12, 12 + y * 23, 4.2, 0.3); g.fill(); } else { ell(g, x * 38 + 12, 12 + y * 23, 1.8, 1.8); g.fill(); } }
  // 바닥
  g.fillStyle = '#d9b592'; g.fillRect(0, 84, W, H);
  for (let y = 84, r = 0; y < H; y += 30, r++) { if (r % 2) { g.fillStyle = 'rgba(255,240,220,.3)'; g.fillRect(0, y, W, 30); } g.fillStyle = 'rgba(120,76,60,.24)'; g.fillRect(0, y, W, 1.4); for (let x = (r % 3) * 41 + 22; x < W; x += 118) g.fillRect(x, y, 1.4, 30); }
  g.fillStyle = '#f7f0ff'; g.fillRect(0, 76, W, 10); line(g, [0, 76, W, 76], 2.2); line(g, [0, 86, W, 86], 2.2);
  // 창문과 달
  const x = 292, y = 8, w = 84, h = 58; g.save(); rr(g, x, y, w, h, 12); g.clip(); const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, '#3f4591'); sky.addColorStop(1, '#8b7fd0'); g.fillStyle = sky; g.fillRect(x, y, w, h);
  ell(g, x + 56, y + 24, 14, 14); fs(g, '#ffe89a', C.line, 2); ell(g, x + 52, y + 21, 2.6, 2); fs(g, '#f2cf6a', null); ell(g, x + 61, y + 29, 1.9, 1.6); fs(g, '#f2cf6a', null); for (const [a, b, r] of [[14, 14, 3.6], [30, 30, 2.6], [22, 45, 3], [74, 48, 3]]) { star(g, x + a, y + b, r, 0.3); fs(g, '#fff', null); } cloud(g, x + 20, y + 52, 0.34, 'rgba(255,255,255,.75)'); g.restore();
  rr(g, x, y, w, h, 12); fs(g, null, C.line, 2.8); line(g, [x + w / 2, y, x + w / 2, y + h], 2.2);
  // 침대 옆 바닥: 폭신해 보이지만 떨어지면 아픈 러그와 슬리퍼
  ell(g, 352, 236, 42, 74); fs(g, '#c9ebdf', C.line, 2.4); ell(g, 352, 236, 33, 63); g.setLineDash([8, 8]); fs(g, null, '#84c7b4', 2.2); g.setLineDash([]);
  for (const [a, b, r] of [[338, 372, -0.2], [364, 378, 0.14]]) { g.save(); g.translate(a, b); g.rotate(r); for (const s of [-1, 1]) { ell(g, s * 4.4, -20, 3.4, 9, s * 0.18); fs(g, '#fff', C.line, 1.8); } ell(g, 0, 0, 10.5, 17); fs(g, '#fff', C.line, 2.2); ell(g, 0, -5, 10, 9.5); fs(g, '#ffd3dc', C.line, 1.8); for (const s of [-1, 1]) { ell(g, s * 3.6, -7, 1.2, 1.5); fs(g, C.line, null); } heart(g, 0, -2.6, 1.6); fs(g, '#ff7d8c', null); g.restore(); }
  // 침대
  const { x0, x1, y0, y1 } = BED;
  g.fillStyle = 'rgba(70,40,60,.2)'; rr(g, x0 - 6, y0 + 14, x1 - x0 + 20, y1 - y0, 20); g.fill();
  rr(g, x0 - 8, 48, x1 - x0 + 14, 78, 26); fs(g, '#c98a55', C.line, 3); rr(g, x0 + 6, 59, x1 - x0 - 14, 50, 18); fs(g, '#e0a56c', C.line, 2); star(g, MID, 74, 9, 0.2); fs(g, '#ffd98a', C.line, 1.8);
  rr(g, x0, y0, x1 - x0, y1 - y0, 16); fs(g, '#fffdf7', C.line, 3);
  g.save(); rr(g, x0 + 1.5, y0 + 1.5, x1 - x0 - 3, y1 - y0 - 3, 15); g.clip(); g.fillStyle = 'rgba(196,186,240,.28)'; for (let b = 206; b < y1; b += 26) g.fillRect(x0, b, x1 - x0, 11); g.fillStyle = 'rgba(120,96,160,.18)'; g.fillRect(x1 - 9, y0, 9, y1 - y0); g.restore(); // 침대 끝은 살짝 어둡게
  // 긴 베개 하나를 둘이 같이 베요
  g.beginPath(); g.moveTo(x0 + 16, 112); g.quadraticCurveTo(MID, 98, x1 - 16, 112); g.quadraticCurveTo(x1 - 4, 150, x1 - 16, 192); g.quadraticCurveTo(MID, 206, x0 + 16, 192); g.quadraticCurveTo(x0 + 4, 150, x0 + 16, 112); g.closePath(); fs(g, '#ffe1e8', C.line, 2.6);
  for (const [a, b] of [[x0 + 26, 124], [x1 - 26, 124], [x0 + 28, 182], [x1 - 28, 182]]) { heart(g, a, b, 4.4); fs(g, '#fff', null); }
  g.setLineDash([7, 9]); line(g, [MID, 214, MID, y1 - 8], 2.4, 'rgba(255,125,140,.42)'); g.setLineDash([]); // 여기가 딱 반반
  paper(g, 0, 0, WALLX, H, 0.8); g.fillStyle = 'rgba(160,120,40,.2)'; g.fillRect(WALLX - 8, 0, 8, H); line(g, [WALLX, 0, WALLX, H], 3.2);
}

// 벽이 눌린 자국과 새어 나오는 백룸 불빛. q: 찌부 눈금 0~1, near: 벽에 붙은 정도 0~1
export function dent(g, q, near, y, t) {
  if (q > 0.02) {
    const r = 50 + q * 70, gl = g.createRadialGradient(WALLX - 4, y, 4, WALLX - 4, y, r); gl.addColorStop(0, `rgba(255,250,190,${0.35 + q * 0.6})`); gl.addColorStop(1, 'rgba(255,240,140,0)');
    g.save(); g.beginPath(); g.rect(0, y - r, WALLX, r * 2); g.clip(); g.fillStyle = gl; g.fillRect(0, y - r, WALLX, r * 2);
    const n = Math.ceil(q * 5); for (let i = 0; i < n; i++) { const a = Math.PI + (i - 2) * 0.42, l = 14 + q * 22; line(g, [WALLX, y + (i - 2) * 9, WALLX + Math.cos(a) * l * 0.5, y + (i - 2) * 9 + Math.sin(a) * l * 0.5 + 3, WALLX + Math.cos(a) * l, y + (i - 2) * 9 + Math.sin(a) * l].slice(0, 6), 1.8, YEL3); }
    g.restore();
  }
  if (near > 0) { const b = near * 9 + Math.sin(t * 30) * near * 0.8; g.beginPath(); g.moveTo(WALLX + 1, y - 74); g.quadraticCurveTo(WALLX - b * 2, y, WALLX + 1, y + 84); g.closePath(); fs(g, '#fffdf7', C.line, 2.4); }
}

// 이불. x: 가운데가 끌려간 정도, bumps: [가운데 x, 폭, 들썩임] 두 사람의 무릎
export function quilt(g, x, bumps, t) {
  const a = BED.x0 + 1 + Math.min(0, x), b = BED.x1 + 7 + Math.max(0, x), y0 = 296, y1 = BED.y1 + 5, top = (X) => { let y = y0 + Math.sin(X * 0.05 + t * 1.3) * 1.2; for (const [c, w, up] of bumps) y -= Math.exp(-(((X - c) / w) ** 2)) * (9 + up); return y; };
  const path = () => { g.beginPath(); g.moveTo(a, y0 + 14); g.quadraticCurveTo(a, top(a + 8), a + 12, top(a + 12)); for (let X = a + 20; X < b - 12; X += 8) g.lineTo(X, top(X)); g.quadraticCurveTo(b, top(b - 6), b, y0 + 14); g.quadraticCurveTo(b + 4, (y0 + y1) / 2, b, y1 - 14); g.quadraticCurveTo(b, y1, b - 16, y1); g.quadraticCurveTo((a + b) / 2 + 40, y1 + 8, (a + b) / 2, y1); g.quadraticCurveTo((a + b) / 2 - 40, y1 + 8, a + 16, y1); g.quadraticCurveTo(a, y1, a, y1 - 14); g.closePath(); };
  g.fillStyle = 'rgba(70,40,60,.14)'; rr(g, a + 4, y0 + 8, b - a, y1 - y0, 20); g.fill();
  path(); fs(g, '#bcd9fb', null); g.save(); path(); g.clip();
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const X = a + 18 + i * 44 + (r % 2) * 22 + x * 0.3, Y = y0 + 38 + r * 33; if ((i + r) % 2) cloud(g, X, Y, 0.3, '#fff'); else { star(g, X, Y, 6, 0.3 + i); fs(g, '#ffe9a0', null); } }
  g.beginPath(); g.moveTo(a - 6, y0 - 30); g.lineTo(b + 6, y0 - 30); for (let X = b + 6; X > a - 14; X -= 8) g.lineTo(X, top(X) + 15); g.closePath(); fs(g, '#fffaf2', C.line, 2); g.restore(); path(); fs(g, null, C.line, 2.8);
}

// 진 사람이 갇히는 백룸. (0, 0)~(w, h)를 채워요
export function backroom(g, w, h, t) {
  const cx = w * 0.5, hy = h * 0.34, bw = w * 0.22, bh = h * 0.2; // 안쪽 벽
  g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
  const face = (p, c) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = c; g.fill(); };
  const L = cx - bw, R = cx + bw, T = hy - bh, B = hy + bh;
  paper(g, 0, 0, w, h, h / 170);
  face([[0, -h * 0.16], [L, T], [R, T], [w, -h * 0.16], [w, -h], [0, -h]], '#f7efc4'); face([[0, h * 1.02], [L, B], [R, B], [w, h * 1.02], [w, h * 2], [0, h * 2]], '#d8bd62');
  face([[0, 0], [L, T], [L, B], [0, h * 1.02]], 'rgba(150,112,30,.16)'); face([[R, T], [w, 0], [w, h * 1.02], [R, B]], 'rgba(150,112,30,.09)');
  g.save(); g.beginPath(); g.rect(L, T, bw * 2, bh * 2); g.fillStyle = 'rgba(255,250,200,.35)'; g.fill(); rr(g, cx - bw * 0.36, B - bh * 1.35, bw * 0.72, bh * 1.35, 2); g.fillStyle = '#8f7630'; g.fill(); g.restore(); // 끝없이 이어지는 문
  const lw = Math.max(1.4, h / 90); for (const p of [[0, -h * 0.16, L, T], [w, -h * 0.16, R, T], [0, h * 1.02, L, B], [w, h * 1.02, R, B], [L, T, R, T], [L, B, R, B], [L, T, L, B], [R, T, R, B]]) line(g, p, lw, 'rgba(120,88,24,.6)');
  const on = Math.sin(t * 23) + Math.sin(t * 7.3) > -1.5 ? 1 : 0.4; for (const [y, k] of [[T * 0.62, 0.6], [T * 0.1, 1]]) { g.globalAlpha = on; g.beginPath(); g.moveTo(cx - w * 0.1 * k, y); g.lineTo(cx + w * 0.1 * k, y); g.lineTo(cx + w * 0.13 * k, y + h * 0.035 * k); g.lineTo(cx - w * 0.13 * k, y + h * 0.035 * k); g.closePath(); fs(g, '#fffef0', 'rgba(120,88,24,.6)', lw * 0.8); g.globalAlpha = 1; } // 깜빡이는 형광등
  g.restore();
}
