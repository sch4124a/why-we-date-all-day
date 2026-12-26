// 방: 밤의 작업실. 위쪽 벽에 책상과 큰 모니터, 가운데 의자, 왼쪽 아래 문에서 오른쪽으로 빙 돌아 의자까지 가는 길이에요.
import { C, ell, fs, rr, line, star } from '../../js/art.js';

export const W = 400, H = 560, WALL = 178; // WALL: 벽과 바닥이 만나는 높이
export const CHAIR = { x: 200, y: 368, k: 1.75 }, SCREEN = { x: 94, y: 20, w: 212, h: 126 };
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif', TAU = Math.PI * 2;

// ───────────── 문에서 의자까지 가는 길 ─────────────
const PTS = [[58, 498], [140, 530], [240, 526], [330, 486], [330, 424], [280, 398]], ROAD = [];
{
  const at = (i) => PTS[Math.max(0, Math.min(PTS.length - 1, i))];
  let len = 0, last = null;
  for (let i = 0; i < PTS.length - 1; i++) for (let k = 0; k <= 20; k++) {
    if (k === 20 && i < PTS.length - 2) continue;
    const q = k / 20, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], f = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * q + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * q * q + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * q * q * q), p = { x: f(0), y: f(1) };
    if (last) len += Math.hypot(p.x - last.x, p.y - last.y); ROAD.push({ ...p, len }); last = p;
  }
}
const FAR = ROAD.at(-1).len;
// q: 0(문) ~ 1(의자 뒤). 자리와 가는 방향을 돌려줘요
export function road(q) {
  const l = Math.max(0, Math.min(1, q)) * FAR; let i = 1; while (i < ROAD.length - 1 && ROAD[i].len < l) i++;
  const a = ROAD[i - 1], b = ROAD[i], k = (l - a.len) / (b.len - a.len || 1), d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, dx: (b.x - a.x) / d, dy: (b.y - a.y) / d };
}

// ───────────── 안 움직이는 것 (한 번만 그려서 붙여요) ─────────────
// 화면 전체를 벽과 바닥으로 채워요. x0, x1, y0, y1: 방 좌표로 본 화면 끝
export function bake(g, x0, x1, y0, y1, path = true) {
  g.lineCap = g.lineJoin = 'round';
  const wall = g.createLinearGradient(0, Math.min(y0, -40), 0, WALL); wall.addColorStop(0, '#5d6399'); wall.addColorStop(1, '#8a86bf'); g.fillStyle = wall; g.fillRect(x0, y0, x1 - x0, WALL - y0);
  g.fillStyle = 'rgba(255,255,255,.055)'; for (let x = Math.floor(x0 / 44) * 44; x < x1; x += 44) g.fillRect(x, y0, 22, WALL - y0);
  const fl = g.createLinearGradient(0, WALL, 0, Math.max(H, y1)); fl.addColorStop(0, '#d9b1a0'); fl.addColorStop(1, '#e9cbb2'); g.fillStyle = fl; g.fillRect(x0, WALL, x1 - x0, y1 - WALL);
  g.strokeStyle = 'rgba(120,70,70,.16)'; g.lineWidth = 2; for (let y = WALL + 30, r = 0; y < y1; y += 38, r++) { g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); for (let x = Math.floor(x0 / 150) * 150 + (r % 2) * 75; x < x1; x += 150) { g.moveTo(x, y); g.lineTo(x, y + 38); } g.stroke(); }
  g.fillStyle = '#f3e6e4'; g.fillRect(x0, WALL - 9, x1 - x0, 11); g.fillStyle = C.line; g.fillRect(x0, WALL + 1, x1 - x0, 2.4);
  // 창문과 달
  g.save(); g.translate(44, 70); rr(g, -32, -44, 64, 82, 12); fs(g, '#2f3566', C.line, 3.4); g.save(); rr(g, -30, -42, 60, 78, 10); g.clip(); ell(g, 10, -20, 12, 12); fs(g, '#ffe9a6', null); ell(g, 15, -23, 10, 10); fs(g, '#2f3566', null); for (const [x, y, r] of [[-18, -26, 3], [-10, 4, 2.4], [18, 10, 3], [-20, 20, 2], [6, 24, 2.2]]) { star(g, x, y, r + 1); fs(g, '#fff6cf', null); } g.restore(); line(g, [0, -44, 0, 38], 3); line(g, [-32, -3, 32, -3], 3); rr(g, -38, 35, 76, 8, 4); fs(g, '#f3e6e4', C.line, 2.8);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 40, -52); g.lineTo(s * 14, -52); g.quadraticCurveTo(s * 20, -10, s * 38, 14); g.closePath(); fs(g, '#ffb9c0', C.line, 2.6); } rr(g, -44, -57, 88, 8, 4); fs(g, '#c98f77', C.line, 2.6); g.restore();
  // 선반과 상장
  g.save(); g.translate(355, 60); rr(g, -30, -34, 60, 44, 7); fs(g, '#fffaf0', C.line, 3); g.fillStyle = C.line; g.font = `11px ${FONT}`; g.textAlign = 'center'; g.fillText('성실상', 0, -14); star(g, 0, -2, 6.4); fs(g, '#ffcf4d', C.line, 1.4); rr(g, -36, 50, 72, 8, 4); fs(g, '#c98f77', C.line, 2.6); for (const [x, h, c] of [[-26, 27, '#ff9fb2'], [-15, 32, '#59b5a8'], [-4, 25, '#ffd873']]) { rr(g, x - 5, 50 - h, 10, h, 2); fs(g, c, C.line, 2.2); } g.beginPath(); g.moveTo(11, 50); g.lineTo(9, 38); g.lineTo(27, 38); g.lineTo(25, 50); g.closePath(); fs(g, '#f08f6a', C.line, 2.2); for (const s of [-1, 0, 1]) { ell(g, 18 + s * 6, 31 - (s ? 0 : 4), 4.4, 8, s * 0.6); fs(g, '#6cbf73', C.line, 1.8); } g.restore();
  // 바닥 깔개와 문 앞 발판
  ell(g, CHAIR.x, CHAIR.y + 4, 104, 42); fs(g, '#b9a3d6', C.line, 3); ell(g, CHAIR.x, CHAIR.y + 4, 88, 33); fs(g, null, '#dcccf0', 3);
  if (path) {
    g.save(); const l0 = Math.max(x0, -70), far = l0 > x0, lt = g.createLinearGradient(l0, 0, 130, 0); if (far) lt.addColorStop(0, 'rgba(255,241,190,0)'); lt.addColorStop(far ? 0.35 : 0, 'rgba(255,241,190,.75)'); lt.addColorStop(1, 'rgba(255,241,190,0)'); g.fillStyle = lt; g.beginPath(); g.moveTo(l0, 440); g.lineTo(130, 462); g.lineTo(130, 548); g.lineTo(l0, 560); g.fill(); g.restore();
    g.save(); g.translate(56, 502); g.rotate(-0.04); rr(g, -38, -15, 76, 32, 9); fs(g, '#8ccf9b', C.line, 2.8); rr(g, -31, -9, 62, 20, 6); fs(g, null, '#d8f2d4', 2.2); g.restore();
    for (let i = 1; i < 15; i++) { const p = road(i / 15.4), s = i % 2 ? 1 : -1; g.save(); g.translate(p.x - p.dy * s * 5, p.y + p.dx * s * 5); g.rotate(Math.atan2(p.dy, p.dx) + Math.PI / 2); g.fillStyle = 'rgba(255,255,255,.62)'; ell(g, 0, 0, 4, 5.8); g.fill(); for (const x of [-3.4, 0, 3.4]) { ell(g, x, -7.6 + Math.abs(x) * 0.3, 1.5, 1.7); g.fill(); } g.restore(); }
  }
  desk(g);
}
function desk(g) {
  for (const x of [62, 338]) { rr(g, x - 8, 178, 16, 72, 5); fs(g, '#b57e66', C.line, 3); }
  rr(g, 40, 158, 320, 27, 9); fs(g, '#d79c7c', C.line, 3.2); g.fillStyle = 'rgba(255,255,255,.28)'; rr(g, 46, 161, 308, 7, 3.5); g.fill();
  // 모니터 받침, 키보드, 컵, 스탠드
  rr(g, 188, 144, 24, 17, 3); fs(g, '#8b93b8', C.line, 2.8); rr(g, 160, 156, 80, 8, 4); fs(g, '#8b93b8', C.line, 2.8);
  rr(g, 134, 166, 132, 14, 5); fs(g, '#f4f1fb', C.line, 2.6); for (let i = 0; i < 11; i++) { rr(g, 139 + i * 11.2, 169.4, 8, 3, 1); fs(g, '#c9c3e0', null); rr(g, 139 + i * 11.2, 174, 8, 3, 1); g.fill(); }
  g.save(); g.translate(318, 160); g.beginPath(); g.arc(13, -11, 7, -1.4, 1.4); g.lineWidth = 7; g.strokeStyle = C.line; g.stroke(); g.lineWidth = 2.6; g.strokeStyle = '#ff9fb2'; g.stroke(); rr(g, -11, -24, 23, 26, 5); fs(g, '#ff9fb2', C.line, 2.6); ell(g, 0.5, -11, 3.4, 3.4); fs(g, '#fff', null); g.restore();
  g.save(); g.translate(66, 158); g.beginPath(); g.moveTo(-12, 0); g.lineTo(-9, -16); g.lineTo(9, -16); g.lineTo(12, 0); g.closePath(); fs(g, '#f08f6a', C.line, 2.6); for (const [x, r] of [[-7, -0.5], [0, 0], [7, 0.5]]) { ell(g, x, -26 - (x ? 0 : 4), 5.4, 11, r); fs(g, '#6cbf73', C.line, 2.2); } g.restore();
}

// ───────────── 모니터 ─────────────
// 살색 네모 칸은 칸마다 따로 색이 바뀌는 무늬일 뿐이에요. 사람 모양이나 움직임은 전혀 없어요 (일부러 그렇게 정했어요)
const SKIN = ['#f6c7a8', '#eeb08f', '#ffd9c2', '#e79f7f', '#f9b9a6', '#dc9a7c', '#ffe6d6', '#f3a99a'];
const hash = (i, n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };
export function badge(g, x, y, r, t = 0) { // 빨간 테두리의 19 동그라미
  g.save(); g.translate(x, y); g.scale(1 + Math.sin(t * 4) * 0.03, 1 + Math.sin(t * 4) * 0.03); ell(g, 0, 0, r, r); fs(g, '#fff', C.line, r * 0.36); ell(g, 0, 0, r, r); fs(g, '#fff', '#ee3f4d', r * 0.24);
  g.fillStyle = '#3a2226'; g.font = `${r * 1.16}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('19', 0, r * 0.07); g.restore();
}
export function mosaic(g, x, y, w, h, t, n = 15) {
  const c = w / n; for (let j = 0, i = 0; j * c < h; j++) for (let k = 0; k < n; k++, i++) { g.fillStyle = SKIN[(hash(i, Math.floor(t * 2.4 + hash(i, 1) * 9)) * SKIN.length) | 0]; g.fillRect(x + k * c, y + j * c, c + 0.6, c + 0.6); }
}
// mode: 'show'(모자이크), 'off'(꺼짐), 'work'(일하는 척). q: 켜지거나 꺼지는 중 0~1
export function screen(g, mode, t, q = 1) {
  const { x, y, w, h } = SCREEN;
  rr(g, x - 9, y - 9, w + 18, h + 18, 15); fs(g, '#3d3f5c', C.line, 3.4);
  g.save(); rr(g, x, y, w, h, 7); g.clip(); g.fillStyle = '#24263c'; g.fillRect(x, y, w, h);
  if (mode === 'show') { mosaic(g, x, y, w, h, t); badge(g, x + w / 2, y + h / 2 - 6, 33, t); g.fillStyle = 'rgba(58,34,38,.35)'; g.fillRect(x, y + h - 12, w, 12); }
  if (mode === 'off') { const k = Math.max(0, 1 - q); if (k > 0) { g.fillStyle = '#fff'; const ww = w * k; g.fillRect(x + (w - ww) / 2, y + h / 2 - 2 - k * 2, ww, 4 + k * 4); } }
  if (mode === 'work') {
    g.globalAlpha = q; g.fillStyle = '#fdfdff'; g.fillRect(x, y, w, h); g.fillStyle = '#59b5a8'; g.fillRect(x, y, w, 21); g.fillStyle = '#fff'; g.font = `14px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('열심히 일한 보고서', x + 9, y + 11.5);
    line(g, [x + 17, y + 32, x + 17, y + h - 20, x + w * 0.56, y + h - 20].slice(0, 4), 2.4, '#8b93b8'); line(g, [x + 17, y + h - 20, x + w * 0.56, y + h - 20], 2.4, '#8b93b8');
    [0.32, 0.5, 0.42, 0.7, 0.92].forEach((v, i) => { const hh = (h - 58) * v * Math.min(1, q * 1.4) * (1 + Math.sin(t * 3 + i) * 0.03); rr(g, x + 24 + i * 18, y + h - 21 - hh, 12, hh, 3); g.fillStyle = ['#ffb9c0', '#ffd873', '#9fd9f0', '#a9dfa5', '#ff7d8c'][i]; g.fill(); });
    for (let i = 0; i < 5; i++) { const ww = [58, 70, 46, 64, 34][i] * (i === Math.floor(t * 1.6) % 5 ? (t * 1.6) % 1 : 1); rr(g, x + w * 0.62, y + 35 + i * 14, Math.max(4, ww), 5.4, 2.7); g.fillStyle = '#d5d2e6'; g.fill(); }
    g.globalAlpha = 1;
  }
  g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.4, y); g.lineTo(x + w * 0.16, y + h); g.lineTo(x, y + h); g.fill();
  g.restore();
  if (mode === 'show') { const X = x + 8, Y = y + h - 6; rr(g, X, Y - 2, w - 16, 4, 2); g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(); rr(g, X, Y - 2, Math.max(4, (w - 16) * q), 4, 2); g.fillStyle = '#ee3f4d'; g.fill(); ell(g, X + (w - 16) * q, Y, 4, 4); g.fill(); }
}
export { TAU, FONT };
