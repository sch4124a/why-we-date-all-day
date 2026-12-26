// 방 안의 물건 그림: 창문과 해, 벽시계, 침대와 꼬마 펭귄 이불, 알람 시계, 돼지 인형
import { C, ell, fs, line, rr, heart, star, cloud } from '../../js/art.js';
import { W, H, BX, hhmm } from './sim.js';

const TAU = Math.PI * 2, FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const mix = (a, b, q) => { const f = (c, i) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16); return `rgb(${[0, 1, 2].map((i) => Math.round(f(a, i) + (f(b, i) - f(a, i)) * q)).join(',')})`; };
export const BEDX = [44, 280], BED_TOP = 112, BED_BOTTOM = 456;

// 돼지 얼굴 (인형과 눈금). R: 얼굴 반지름
export function pig(g, R, o = {}) {
  const lw = o.lw ?? R * 0.14, col = o.col || '#ffb3c1', st = o.line === undefined ? C.line : o.line;
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * R * 0.3, -R * 0.78); g.quadraticCurveTo(s * R * 0.75, -R * 1.35, s * R * 1.0, -R * 1.0); g.quadraticCurveTo(s * R * 1.02, -R * 0.6, s * R * 0.82, -R * 0.42); g.closePath(); fs(g, '#ff8fa5', st, lw); }
  ell(g, 0, 0, R * 1.06, R * 0.94); fs(g, col, st, lw);
  for (const s of [-1, 1]) { if (o.awake) { ell(g, s * R * 0.44, -R * 0.14, R * 0.11, R * 0.14); fs(g, C.line, null); } else line(g, [s * R * 0.44 - R * 0.16, -R * 0.14, s * R * 0.44, R * 0.02, s * R * 0.44 + R * 0.16, -R * 0.14], R * 0.1); ell(g, s * R * 0.72, R * 0.26, R * 0.16, R * 0.1); fs(g, 'rgba(255,95,116,.45)', null); }
  ell(g, 0, R * 0.26, R * 0.36, R * 0.27); fs(g, '#ff8fa5', st, lw * 0.8); for (const s of [-1, 1]) { ell(g, s * R * 0.13, R * 0.26, R * 0.06, R * 0.1); fs(g, C.line, null); }
}

// 이불 무늬: 털모자와 목도리를 한 꼬마 펭귄 (사용자 요청: 어린이 만화 이불처럼). 우리가 새로 그린 펭귄이라 조종사 모자나 고글처럼 다른 캐릭터를 떠올리게 하는 것은 씌우지 않아요
// 원점은 몸 가운데, 키는 모자까지 64쯤. o: { hat, scarf: 색, sleep: 자는 눈, wave: 흔드는 날개, head: 머리만 }
export const QUILT_COL = { base: '#b9defb', hem: '#fff0b8', fold: '#7fb0dc' };
export function pengu(g, s, o = {}) {
  const st = '#46608f', blue = '#5f86d6', lw = 1.7; g.save(); g.scale(s, s);
  if (!o.head) {
    for (const d of [-1, 1]) { ell(g, d * 7.5, 26, 7, 3.8); fs(g, '#ffa53d', st, lw); g.save(); g.translate(d * 15, 6); g.rotate(d * (o.wave && d > 0 ? -2.1 - o.wave * 0.35 : -0.5)); ell(g, 0, 7, 4.8, 9.5); fs(g, blue, st, lw); g.restore(); }
    ell(g, 0, 11, 16.5, 16); fs(g, blue, st, lw); ell(g, 0, 13.5, 11, 12); fs(g, '#fff', null);
  }
  ell(g, 0, -10, 20, 17.5); fs(g, blue, st, lw); // 머리와 하얀 얼굴
  for (const d of [-1, 1]) { ell(g, d * 7, -9, 9.4, 10); fs(g, '#fff', null); } ell(g, 0, -3.5, 13.5, 8.6); fs(g, '#fff', null);
  for (const d of [-1, 1]) {
    if (o.sleep) { g.beginPath(); g.arc(d * 7.4, -9.5, 3, 0.15 * Math.PI, 0.85 * Math.PI); g.strokeStyle = '#3a3350'; g.lineWidth = 1.7; g.stroke(); } else { ell(g, d * 7.4, -8.6, 2.3, 3); fs(g, '#3a3350', null); ell(g, d * 7.4 + 0.8, -9.8, 0.8, 0.9); fs(g, '#fff', null); }
    ell(g, d * 12.6, -3.4, 3.2, 2.1); fs(g, 'rgba(255,120,140,.55)', null);
  }
  ell(g, 0, -3.6, 4.2, 2.8); fs(g, '#ffa53d', st, 1.3);
  const hat = o.hat || '#ff8fa5'; g.beginPath(); g.moveTo(-17, -18); g.bezierCurveTo(-16, -37, 16, -37, 17, -18); g.closePath(); fs(g, hat, st, lw); rr(g, -19, -22, 38, 7.6, 3.8); fs(g, '#fff', st, lw); ell(g, 0, -34, 5, 4.8); fs(g, '#fff', st, lw); // 방울 털모자
  if (!o.head) { const sc = o.scarf || '#ffd34d'; rr(g, 5, 7, 7, 13, 3); fs(g, sc, st, 1.5); rr(g, -14, 3.6, 28, 7, 3.5); fs(g, sc, st, 1.5); } // 목도리
  g.restore();
}
export function flake(g, x, y, R, a = 0) { g.beginPath(); for (let i = 0; i < 3; i++) { const b = a + (i * Math.PI) / 3, c = Math.cos(b) * R, d = Math.sin(b) * R; g.moveTo(x - c, y - d); g.lineTo(x + c, y + d); } g.lineCap = 'round'; g.lineWidth = R * 0.36; g.strokeStyle = '#fff'; g.stroke(); }
// 이불 한 줄의 무늬. 가운데(x, y)에서 큰 펭귄 하나와 양옆의 꼬마 둘, 다음 줄은 엇갈려요
function printed(g, x, y, k, t, odd) {
  const nod = Math.sin(t * 2) * 0.03;
  for (const [dx, dy, R] of odd ? [[-112, -28, 7], [0, -34, 7], [6, 30, 5.5], [112, 24, 6], [-104, 34, 4.5]] : [[-38, -32, 6.5], [40, -36, 5.5], [-46, 34, 5], [44, 32, 6.5], [-116, -36, 6], [116, -34, 7]]) flake(g, x + dx, y + dy * k, R, dx + nod * 4);
  for (const [dx, dy] of odd ? [[-28, 4], [36, -6]] : [[-114, 8], [115, 10]]) { star(g, x + dx, y + dy * k, 4.6, dx + nod * 5); fs(g, '#ffe27a', null); }
  const put = (dx, dy, sc, rot, o) => { g.save(); g.translate(x + dx, y + dy * k); g.rotate(rot + nod); pengu(g, sc * k, o); g.restore(); };
  if (odd) { put(-68, 2, 0.98, -0.08, { hat: '#8fd6c2', scarf: '#ff8fa5', sleep: true }); put(74, 2, 0.98, 0.08, { hat: '#ffc94d', scarf: '#8fd6c2', wave: 1 + Math.sin(t * 5) }); }
  else { put(-78, 8, 0.8, -0.12, { hat: '#ffc94d', scarf: '#8fd6c2', sleep: true }); put(80, 8, 0.8, 0.12, { hat: '#8fd6c2', scarf: '#ff8fa5' }); put(0, 1, 1.26, 0, { wave: 1 + Math.sin(t * 5) }); }
}

// 움직이지 않는 것들 (한 번만 그려 둬요)
export function bake(g) {
  g.fillStyle = '#e5ddf6'; g.fillRect(0, 0, W, 124);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 12; x++) { g.fillStyle = 'rgba(255,255,255,.6)'; if ((x + y) % 2) { star(g, x * 36 + 8, 14 + y * 25, 4.6, 0.3); g.fill(); } else { ell(g, x * 36 + 8, 14 + y * 25, 2, 2); g.fill(); } }
  g.fillStyle = '#f3d6b3'; g.fillRect(0, 120, W, H);
  for (let y = 120, r = 0; y < H; y += 32, r++) { if (r % 2) { g.fillStyle = 'rgba(255,244,222,.5)'; g.fillRect(0, y, W, 32); } g.fillStyle = 'rgba(170,118,74,.22)'; g.fillRect(0, y, W, 1.4); for (let x = (r % 3) * 47 + 18; x < W; x += 142) g.fillRect(x, y, 1.4, 32); }
  g.fillStyle = '#fffaf0'; g.fillRect(0, 112, W, 11); line(g, [0, 112, W, 112], 2.2); line(g, [0, 123, W, 123], 2.2);
  ell(g, 338, 402, 74, 56); fs(g, '#d8f0e6', C.line, 2.4); ell(g, 338, 402, 63, 46); g.setLineDash([8, 8]); fs(g, null, '#8fd0bc', 2.2); g.setLineDash([]); // 러그
  // 작은 탁자
  g.fillStyle = 'rgba(90,52,54,.13)'; rr(g, 298, 146, 92, 20, 9); g.fill();
  for (const x of [306, 372]) { rr(g, x, 126, 8, 36, 3); fs(g, '#c98a55', C.line, 2.2); } rr(g, 298, 116, 90, 20, 8); fs(g, '#eab278', C.line, 2.6);
  bed(g);
}
// 침대와 베개. long: 첫 화면에서 아래로 더 길게
export function bed(g, long = 0) {
  const [a, b] = BEDX;
  g.fillStyle = 'rgba(90,52,54,.14)'; rr(g, a - 12, 128, b - a + 26, BED_BOTTOM - 118 + long, 26); g.fill();
  rr(g, a - 8, 78, b - a + 16, 86, 30); fs(g, '#c98a55', C.line, 3); rr(g, a + 6, 90, b - a - 12, 60, 22); fs(g, '#e0a56c', C.line, 2); heart(g, BX, 102, 8); fs(g, '#ffd98a', C.line, 1.8);
  rr(g, a, 118, b - a, BED_BOTTOM - 118 + long, 20); fs(g, '#fffdf7', C.line, 3);
  if (!long) { rr(g, a + 8, BED_BOTTOM - 14, b - a - 16, 18, 9); fs(g, '#c98a55', C.line, 2.6); }
  g.save(); rr(g, a + 2, 120, b - a - 4, BED_BOTTOM - 138, 18); g.clip(); for (let y = 200; y < BED_BOTTOM; y += 26) { g.fillStyle = 'rgba(190,214,242,.3)'; g.fillRect(a, y, b - a, 11); } g.restore();
  // 베개
  g.beginPath(); g.moveTo(a + 24, 136); g.quadraticCurveTo(BX, 118, b - 24, 136); g.quadraticCurveTo(b - 8, 180, b - 26, 226); g.quadraticCurveTo(BX, 240, a + 26, 226); g.quadraticCurveTo(a + 8, 180, a + 24, 136); g.closePath(); fs(g, '#d3e6fb', C.line, 2.8);
  for (const [x, y] of [[a + 32, 150], [b - 34, 152], [a + 36, 214], [b - 38, 214]]) { star(g, x, y, 5, 0.3); fs(g, '#fff', null); }
}

// 창밖: q가 0이면 해 뜰 때, 1이면 해가 중천
export function windowSky(g, q, t) {
  const x = 36, y = 16, w = 132, h = 78;
  g.save(); rr(g, x, y, w, h, 12); g.clip();
  const sky = g.createLinearGradient(0, y, 0, y + h); sky.addColorStop(0, mix('#8d9ae0', '#6cc6f5', Math.min(1, q * 1.6))); sky.addColorStop(1, mix('#ffc4a0', '#d9f3ff', Math.min(1, q * 1.6))); g.fillStyle = sky; g.fillRect(x, y, w, h);
  const sx = x + 20 + q * 47, sy = y + h - 6 - Math.sin((q * Math.PI) / 2) * 46, R = 14;
  g.save(); g.translate(sx, sy); g.rotate(t * 0.3); for (let i = 0; i < 10; i++) { g.rotate(TAU / 10); g.beginPath(); g.moveTo(R + 3, -3); g.lineTo(R + 10 + Math.sin(t * 4 + i) * 1.6, 0); g.lineTo(R + 3, 3); g.closePath(); g.fillStyle = '#ffb347'; g.fill(); } g.restore();
  ell(g, sx, sy, R, R); fs(g, mix('#ff9f6b', '#ffe066', q), C.line, 2.2);
  g.fillStyle = C.line; const aw = q > 0.7; if (aw) { ell(g, sx - 4.6, sy - 1, 1.6, 2); g.fill(); ell(g, sx + 4.6, sy - 1, 1.6, 2); g.fill(); } else for (const s of [-1, 1]) line(g, [sx + s * 4.6 - 2.4, sy - 1, sx + s * 4.6, sy + 1.2, sx + s * 4.6 + 2.4, sy - 1], 1.4); line(g, [sx - 2.4, sy + 4, sx, sy + 6, sx + 2.4, sy + 4], 1.3);
  cloud(g, x + 104 + Math.sin(t * 0.4) * 4, y + 38, 0.62); cloud(g, x + 28 - q * 10, y + 24, 0.36);
  g.fillStyle = '#9fd98a'; ell(g, x + 34, y + h + 8, 50, 20); g.fill(); g.fillStyle = '#86c96a'; ell(g, x + 116, y + h + 8, 56, 22); g.fill();
  g.restore(); rr(g, x, y, w, h, 12); fs(g, null, C.line, 3); line(g, [x + w / 2, y, x + w / 2, y + h], 2.6);
  for (const s of [0, 1]) { const X = s ? x + w : x, d = s ? -1 : 1; g.beginPath(); g.moveTo(X - d * 9, y - 5); g.lineTo(X + d * 23, y - 5); g.quadraticCurveTo(X + d * 21, y + 42, X + d * 5, y + 50); g.quadraticCurveTo(X + d * 9, y + 74, X + d * 3, y + h + 5); g.lineTo(X - d * 9, y + h + 5); g.closePath(); fs(g, '#ffb9c6', C.line, 2.4); line(g, [X + d * 2, y - 3, X + d * 3, y + 46], 1.3, '#ff93a8'); line(g, [X - d * 8, y + 50, X + d * 7, y + 50], 3.4, '#fff'); }
  rr(g, x - 14, y - 9, w + 28, 8, 4); fs(g, '#fffaf0', C.line, 2.2);
}

// 벽시계. min이 null이면 지금 시간을 몰라요 (눈을 감고 있으니까)
function dial(g, R, min, t) { // 시계 얼굴. min이 null이면 물음표
  ell(g, 0, 0, R, R); fs(g, '#ffd98a', C.line, 2.8); ell(g, 0, 0, R * 0.8, R * 0.8); fs(g, '#fffdf7', C.line, 2);
  for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; ell(g, Math.sin(a) * R * 0.66, Math.cos(a) * R * 0.66, i % 3 ? 1.1 : 2, i % 3 ? 1.1 : 2); fs(g, C.line, null); }
  if (min == null) { g.fillStyle = '#d8455d'; g.font = `${R * 0.95}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.rotate(Math.sin(t * 3) * 0.12); g.fillText('?', 0, R * 0.05); g.restore(); return; }
  const h = ((min / 60) % 12) * (TAU / 12), m = (min % 60) * (TAU / 60); g.lineCap = 'round'; line(g, [0, 0, Math.sin(h) * R * 0.36, -Math.cos(h) * R * 0.36], 3.6); line(g, [0, 0, Math.sin(m) * R * 0.58, -Math.cos(m) * R * 0.58], 2.4, '#d8455d'); ell(g, 0, 0, 2.6, 2.6); fs(g, C.line, null);
}
export function wallClock(g, x, y, R, min, t, bump = 0) {
  g.save(); g.translate(x, y); g.scale(1 + bump * 0.14, 1 + bump * 0.14); dial(g, R, min, t); g.restore();
  const txt = min == null ? '?:??' : hhmm(Math.round(min)); g.font = `17px ${FONT}`; const w = g.measureText(txt).width + 18; rr(g, x - w / 2, y + R - 3, w, 22, 11); fs(g, min == null ? '#fff' : '#ffe27a', C.line, 2.2); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x, y + R + 9);
}


// 꼬마 펭귄 이불. y: 가운데, len: 길이, wob: 꿈틀거림
export function quilt(g, y, len, t, wob = 0, hands = null) {
  const a = BEDX[0] - 9, b = BEDX[1] + 9, y0 = y - len / 2, y1 = y + len / 2, w = Math.sin(t * 22) * wob * 5, br = Math.sin(t * 1.7) * 1.6;
  g.fillStyle = 'rgba(90,52,54,.15)'; rr(g, a + 3, y0 + 8, b - a - 2, len + 2, 26); g.fill();
  const path = () => { g.beginPath(); g.moveTo(a + 16, y0 + w); g.quadraticCurveTo(BX, y0 - 9 - br - w, b - 16, y0 + w); g.quadraticCurveTo(b + 2, y0 + 2, b, y0 + 22); g.quadraticCurveTo(b + 5 - w, y, b, y1 - 18); g.quadraticCurveTo(b + 2, y1, b - 18, y1 + w); g.quadraticCurveTo(BX + 40, y1 + 8, BX, y1 + 1); g.quadraticCurveTo(BX - 40, y1 + 8, a + 18, y1 - w); g.quadraticCurveTo(a - 2, y1, a, y1 - 18); g.quadraticCurveTo(a - 5 + w, y, a, y0 + 22); g.quadraticCurveTo(a - 2, y0 + 2, a + 16, y0 + w); g.closePath(); };
  path(); fs(g, QUILT_COL.base, null); g.save(); path(); g.clip();
  const n = Math.max(1, Math.round((len - 26) / 106)), step = (len - 20) / n;
  for (let i = 0; i < n; i++) printed(g, BX, y0 + 17 + step * (i + 0.5), Math.min(1, step / 104), t, i % 2);
  g.beginPath(); g.moveTo(a - 10, y0 - 20); g.lineTo(b + 10, y0 - 20); g.lineTo(b + 10, y0 + 17); g.quadraticCurveTo(BX, y0 + 9 - br, a - 10, y0 + 17); g.closePath(); fs(g, QUILT_COL.hem, C.line, 2.2); // 접은 윗단
  g.restore(); path(); fs(g, null, C.line, 3);
  if (hands) for (const s of [-1, 1]) { const hx = BX + s * 52, hy = y0 + 3 + Math.sin(t * 3 + s) * 0.8; ell(g, hx, hy, 10.5, 9); fs(g, hands, C.line, 2.4); for (const d of [-4, 0, 4]) line(g, [hx + d, hy + 2, hx + d, hy + 7.4], 1.7); }
}
// 걷어 낸 이불 뭉치
export function quiltBall(g, x, y, t, s = 1) {
  g.save(); g.translate(x, y); g.scale(s, s); g.rotate(Math.sin(t * 10) * 0.06);
  g.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, b = ((i + 0.5) / 9) * TAU, c = ((i + 1) / 9) * TAU; if (!i) g.moveTo(Math.cos(a) * 34, Math.sin(a) * 27); g.quadraticCurveTo(Math.cos(b) * 47, Math.sin(b) * 37, Math.cos(c) * 34, Math.sin(c) * 27); } g.closePath(); fs(g, QUILT_COL.base, C.line, 2.8);
  for (const d of [-1, 1]) { line(g, [d * 34, -9, d * 27, -5, d * 24, 1], 2, QUILT_COL.fold); line(g, [d * 24, 21, d * 20, 15], 2, QUILT_COL.fold); } flake(g, -27, 10, 4); flake(g, 27, 10, 4); g.translate(0, 6); pengu(g, 0.72, { head: true }); g.restore();
}
