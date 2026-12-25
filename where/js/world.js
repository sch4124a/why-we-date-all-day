// 배경과 탈것: 동네 골목 → 노을 진 도심 → 저녁 카페 거리, 지하철 승강장과 버스.
// 세로 기준선 G는 인도의 윗변이에요. 자주 안 바뀌는 그림은 미리 구워 두고 이어 붙여요.
import { C, rr, heart, ell, fs, line, text, petOf } from './art.js';
import { drawPet, cloud } from '../../js/art.js';
import { DOORS, DOOR, LANES } from './sim.js';

const TAU = Math.PI * 2;
export const LANE_H = 37, WALK_H = 44 + (LANES - 1) * LANE_H;
export const laneY = (l) => 26 + l * LANE_H;

export const SKY = { town: ['#9fdcf2', '#d9f3fb', '#fdf3e4'], city: ['#ff9f8d', '#ffc796', '#ffe9c4'], cafe: ['#5e62a8', '#b486bd', '#ffb9b3'], sub: ['#f7f0e4', '#f7f0e4', '#f7f0e4'] };
const PAVE = { town: ['#efe6da', '#e3d7c8', '#d9cbb9'], city: ['#f3dfcb', '#e8cfb8', '#dcbfa6'], cafe: ['#cfc3d8', '#c0b2cd', '#b3a4c2'], sub: ['#ece9e4', '#dedad3', '#d1ccc3'] };
const GREEN = { town: ['#9ed27f', '#7fbb63', '#ff9fb2'], city: ['#b4bf6a', '#98a552', '#ffd84d'], cafe: ['#6f8f8a', '#587873', '#ffb3c9'], sub: ['#c9c3ba', '#b8b1a6', '#fff'] };

function win(g, x, y, w, h, lit) { rr(g, x, y, w, h, 2.5); fs(g, lit ? '#ffe9a3' : '#bfe6f2', C.line, 1.4); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x + 2, y + 2, w * 0.3, h - 4); }
function shop(g, x, w, h, o) { // 가게나 빌라 한 채. 바닥은 y=0
  const { col, sign, sc = '#fff', awn, lit = 0, rows = 1, roof } = o;
  rr(g, x, -h, w, h + 4, [5, 5, 0, 0]); fs(g, col, C.line, 2.2);
  if (roof) { rr(g, x - 3, -h - 5, w + 6, 8, 3); fs(g, roof, C.line, 2); }
  const n = Math.max(1, Math.floor((w - 10) / 24));
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) win(g, x + (w - n * 22) / 2 + i * 22 + 2, -h + 10 + r * 24, 17, 15, lit && (i * 7 + r * 3 + (w | 0)) % 3);
  // 1층 가게
  rr(g, x + 6, -30, w * 0.45, 30, 2); fs(g, lit ? '#fff0b8' : '#d5eef5', C.line, 1.6); rr(g, x + w * 0.62, -28, w * 0.26, 28, 2); fs(g, '#a9795a', C.line, 1.6); ell(g, x + w * 0.82, -13, 1.2, 1.2); fs(g, '#ffe27a', null);
  if (awn) for (let i = 0, m = Math.round(w / 11); i < m; i++) { const a = x + (i * w) / m, b = w / m; g.beginPath(); g.moveTo(a, -40); g.lineTo(a + b, -40); g.lineTo(a + b, -30); g.quadraticCurveTo(a + b / 2, -25, a, -30); g.closePath(); fs(g, i % 2 ? '#fff' : awn, C.line, 1.4); }
  if (sign) { const y = awn ? -48 : -38; g.font = '11px Jua, sans-serif'; const sw = Math.min(w - 6, g.measureText(sign).width + 14); rr(g, x + w / 2 - sw / 2, y - 7, sw, 14, 4); fs(g, sc, C.line, 1.7); text(g, sign, x + w / 2, y + 0.6, 10.5); }
}
function tower(g, x, w, h, col, lit) { rr(g, x, -h, w, h + 4, [4, 4, 0, 0]); fs(g, col, C.line, 2); for (let y = -h + 9; y < -34; y += 13) for (let i = 0; i < Math.floor((w - 8) / 12); i++) { rr(g, x + 6 + i * 12, y, 8, 8, 1.5); fs(g, lit && (i * 5 + ((y + 300) | 0)) % 4 ? '#ffe48f' : 'rgba(255,255,255,.55)', null); } }
function tree(g, x, h, kind, t = 0) {
  line(g, [x, 0, x, -h * 0.5], 6.4); line(g, [x, 0, x, -h * 0.5], 3.4, '#a9795a');
  const c = { town: ['#8ccf74', '#a9e08f'], city: ['#f2a65a', '#ffc27d'], cafe: ['#e895b8', '#f7bcd2'] }[kind];
  for (const p of [0, 1]) for (const [a, b, r] of [[0, -h * 0.78, h * 0.27], [-h * 0.2, -h * 0.6, h * 0.2], [h * 0.2, -h * 0.6, h * 0.2]]) { ell(g, x + a, b, r + (p ? 0 : 2), r * 0.95 + (p ? 0 : 2)); fs(g, p ? c[0] : C.line, null); }
  ell(g, x - h * 0.08, -h * 0.84, h * 0.12, h * 0.08); fs(g, c[1], null);
  if (kind === 'cafe') for (let i = 0; i < 6; i++) { ell(g, x + Math.cos(i * 1.9) * h * 0.24, -h * 0.68 + Math.sin(i * 1.9) * h * 0.18, 1.8, 1.8); fs(g, i % 2 ? '#ffe27a' : '#fff', null); }
}

const FAR = {
  town(g) { for (const [x, r, c] of [[90, 110, '#c3e6d3'], [300, 150, '#b2dcc6'], [560, 120, '#c3e6d3'], [760, 140, '#b2dcc6']]) { ell(g, x, 30, r, 74); fs(g, c, null); } namsan(g, 300, '#8fbfae', '#fff'); },
  city(g) { for (const [x, r, c] of [[60, 130, '#f0a98f'], [340, 170, '#e89c86'], [700, 150, '#f0a98f']]) { ell(g, x, 34, r, 80); fs(g, c, null); } namsan(g, 340, '#b5705f', '#ffe9c4'); for (let i = 0; i < 14; i++) { const h = 40 + ((i * 37) % 50); rr(g, i * 60 + 8, -h, 30, h + 10, 3); fs(g, 'rgba(190,110,105,.45)', null); } },
  cafe(g) { for (let i = 0; i < 16; i++) { const h = 44 + ((i * 53) % 70); rr(g, i * 51 + 4, -h, 36, h + 10, 3); fs(g, 'rgba(70,64,125,.55)', null); for (let y = -h + 8; y < -6; y += 11) for (let j = 0; j < 3; j++) if ((i * 3 + j * 5 + y) % 4 > -1 && (i + j) % 2) { g.fillStyle = 'rgba(255,226,140,.8)'; g.fillRect(i * 51 + 10 + j * 9, y, 4, 5); } } // 높은 탑
    g.beginPath(); g.moveTo(420, 6); g.quadraticCurveTo(428, -70, 436, -150); g.lineTo(440, -150); g.quadraticCurveTo(448, -70, 456, 6); g.closePath(); fs(g, 'rgba(70,64,125,.8)', null); for (let y = -132; y < 0; y += 12) { g.fillStyle = 'rgba(255,226,140,.75)'; g.fillRect(436, y, 4, 5); } },
};
function namsan(g, x, col, glow) { // 산 위의 뾰족한 전망탑
  line(g, [x, -30, x, -112], 7, col); line(g, [x, -100, x, -128], 2.4, col); rr(g, x - 13, -86, 26, 13, 5); fs(g, col, null); rr(g, x - 9, -95, 18, 9, 3); fs(g, col, null); g.fillStyle = glow; for (const d of [-8, -2.5, 3]) g.fillRect(x + d, -82, 4, 5);
}
const NEAR = {
  town(g) {
    shop(g, 4, 86, 92, { col: '#ffe0c2', sign: '뽀글 분식', sc: '#ffd1d6', awn: '#ff7d8c', roof: '#e8a583' }); shop(g, 98, 74, 112, { col: '#f6cfc0', rows: 2, sign: '행복 세탁', sc: '#d5ecff', roof: '#c98d79' });
    shop(g, 180, 104, 74, { col: '#dff0e2', sign: '24시 편의점', sc: '#bfe9d8', awn: '#59c3b5' }); shop(g, 292, 80, 124, { col: '#fff0cf', rows: 3, roof: '#d9a86b', sign: '만세 부동산', sc: '#ffe9a3' });
    shop(g, 380, 92, 86, { col: '#ffd9dd', sign: '동네 빵집', sc: '#fff3d6', awn: '#ffb347', roof: '#d98d95' }); shop(g, 480, 84, 118, { col: '#dfe4f7', rows: 2, sign: '코인 노래방', sc: '#ffd9ef', roof: '#9aa5d1' });
    shop(g, 572, 100, 80, { col: '#ffe8d1', sign: '왕만두', sc: '#ffc9b5', awn: '#e0803f' }); shop(g, 680, 112, 104, { col: '#e9f1d8', rows: 2, sign: '튼튼 태권도', sc: '#fff', roof: '#a9bf85' });
  },
  city(g) {
    tower(g, 0, 70, 170, '#ffd9b8'); tower(g, 60, 58, 128, '#f7b9a0'); tower(g, 130, 80, 196, '#ffe5c9'); shop(g, 214, 92, 82, { col: '#ffcfae', sign: '별빛 서점', sc: '#fff3d6', awn: '#e0803f' });
    tower(g, 312, 66, 150, '#f3b49c'); tower(g, 384, 84, 184, '#ffdcbd'); shop(g, 474, 96, 76, { col: '#ffe3c4', sign: '바삭 치킨', sc: '#ffd84d', awn: '#e5484d' }); tower(g, 576, 74, 206, '#f7c3a8'); tower(g, 656, 60, 140, '#ffe5c9'); tower(g, 722, 76, 168, '#f3b49c');
  },
  cafe(g) {
    shop(g, 4, 100, 88, { col: '#f7c7cf', sign: '두근 카페', sc: '#fff3d6', awn: '#ff7d8c', lit: 1, roof: '#b56a86' }); shop(g, 112, 84, 118, { col: '#cdb8e0', rows: 2, sign: '사진 네 컷', sc: '#ffd9ef', lit: 1, roof: '#8a73a8' });
    shop(g, 204, 96, 78, { col: '#ffdcb8', sign: '달콤 케이크', sc: '#ffd1d6', awn: '#8a63d2', lit: 1 }); shop(g, 308, 78, 126, { col: '#b8c4e8', rows: 3, sign: '꽃집', sc: '#ffe0ec', lit: 1, roof: '#7a86b8' });
    shop(g, 394, 104, 84, { col: '#f3d0dd', sign: '모락 국수', sc: '#ffe27a', awn: '#59c3b5', lit: 1, roof: '#b56a86' }); shop(g, 506, 88, 110, { col: '#d6c4ea', rows: 2, sign: '소품 가게', sc: '#d5f3ea', lit: 1, roof: '#8a73a8' });
    shop(g, 602, 96, 80, { col: '#ffd9c2', sign: '와플 와플', sc: '#fff3d6', awn: '#ffb347', lit: 1 }); shop(g, 706, 88, 120, { col: '#c0cbee', rows: 2, sign: '오르골', sc: '#ffd9ef', lit: 1, roof: '#7a86b8' });
  },
};

export class World {
  constructor() { this.s = 0; this.cache = {}; this.cars = [{ k: 'taxi', x: 0, v: 34 }, { k: 'car', x: 260, v: 58, c: '#9db8f0' }, { k: 'mini', x: 520, v: 22 }, { k: 'car', x: 760, v: 46, c: '#ffb3bd' }]; }
  scale(s) { if (Math.abs(s - this.s) > 0.01) { this.s = s; this.cache = {}; } }
  strip(name, w, h, base, draw) {
    let c = this.cache[name];
    if (!c) { c = this.cache[name] = document.createElement('canvas'); c.width = Math.ceil(w * this.s); c.height = Math.ceil(h * this.s); const g = c.getContext('2d'); g.scale(c.width / w, this.s); g.translate(0, base); g.lineJoin = 'round'; g.lineCap = 'round'; draw(g); }
    return c;
  }
  tile(g, name, w, h, base, y, off, W, draw) {
    const c = this.strip(name, w, h, base, draw);
    for (let x = -(((off % w) + w) % w); x < W; x += w) g.drawImage(c, x, y - base, w + 0.6, h);
  }

  // 하늘부터 인도까지. x0부터 오른쪽만 그릴 수도 있어요
  street(g, place, W, H, G, d, t) {
    const S = SKY[place], gr = g.createLinearGradient(0, 0, 0, G);
    gr.addColorStop(0, S[0]); gr.addColorStop(0.65, S[1]); gr.addColorStop(1, S[2]); g.fillStyle = gr; g.fillRect(0, 0, W, G);
    if (place === 'cafe') { for (let i = 0; i < 16; i++) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 2 + i); ell(g, (i * 97) % W, 20 + ((i * 61) % Math.max(60, G * 0.5)), 1.4, 1.4); fs(g, '#fff6d0', null); } g.globalAlpha = 1; ell(g, W * 0.82, G * 0.3, 17, 17); fs(g, '#fff0b8', null); ell(g, W * 0.82 - 7, G * 0.3 - 4, 15, 15); fs(g, 'rgba(120,105,180,.55)', null); }
    else { g.globalAlpha = place === 'city' ? 0.55 : 0.9; for (let i = 0; i < 4; i++) cloud(g, ((((i * 0.31 + 0.1 - t * 0.006 * (1 + (i % 2)) - d * 0.00002) % 1) + 1) % 1) * (W + 160) - 80, 40 + ((i * 47) % Math.max(50, G * 0.42)), 0.7 + (i % 3) * 0.25); g.globalAlpha = 1; if (place === 'city') { ell(g, W * 0.72, G - 120, 24, 24); fs(g, '#fff0b8', null); } }
    this.tile(g, 'far-' + place, 800, 170, 156, G - 46, d * 0.07, W, FAR[place]);
    this.tile(g, 'near-' + place, 800, 230, 214, G - 42, d * 0.34, W, NEAR[place]);
    // 길 건너 인도와 나무
    g.fillStyle = PAVE[place][1]; g.fillRect(0, G - 43, W, 8); g.fillStyle = C.line; g.fillRect(0, G - 43.6, W, 1.6);
    this.tile(g, 'tree-' + place, 640, 76, 70, G - 37, d * 0.52, W, (q) => { for (const [x, h] of [[40, 58], [215, 50], [385, 62], [560, 54]]) tree(q, x, h, place); for (const x of [130, 470]) { line(q, [x, 0, x, -56], 4.6); line(q, [x, 0, x, -56], 2, '#8b8a9b'); ell(q, x, -60, 6, 5); fs(q, place === 'town' ? '#fff' : '#ffe48f', C.line, 1.7); } });
    // 찻길
    g.fillStyle = place === 'cafe' ? '#6d6788' : '#8f8a98'; g.fillRect(0, G - 36, W, 32); g.fillStyle = 'rgba(255,255,255,.75)'; for (let x = -((d * 0.86) % 52); x < W; x += 52) g.fillRect(x, G - 21, 24, 2.6);
  }
  traffic(g, W, G, d, t, near) { // 지나가는 차들
    for (const c of this.cars) { const span = W + 420, x = ((((c.x + t * c.v * 3 - d * 0.8) % span) + span) % span) - 200; g.save(); g.translate(x, G - 12); g.globalAlpha = near ? Math.max(0, 1 - near) : 1; car(g, c, t); g.restore(); }
  }
  walk(g, place, W, H, G, d) { // 우리가 뛰는 인도
    this.tile(g, 'pave-' + place, 240, WALK_H + 8, 7, G, d, W, (q) => {
      const P = PAVE[place], ROWS = Math.ceil(WALK_H / 18), M = laneY((LANES - 1) / 2) - 7; q.save(); q.beginPath(); q.rect(0, -8, 240, WALK_H + 9); q.clip(); q.fillStyle = '#c9c0c4'; q.fillRect(0, -7, 240, 7); q.fillStyle = C.line; q.fillRect(0, -7.6, 240, 1.8); q.fillRect(0, -1, 240, 1.6);
      q.fillStyle = P[0]; q.fillRect(0, 0.6, 240, WALK_H);
      for (let r = 0; r < ROWS; r++) for (let i = 0; i < 8; i++) { if ((i * 5 + r * 3) % 4 === 0) { q.fillStyle = P[1]; q.fillRect(i * 30 + (r % 2) * 15, r * 18 + 1, 29, 17); } }
      q.strokeStyle = P[1]; q.lineWidth = 1.2; for (let r = 1; r < ROWS; r++) { q.beginPath(); q.moveTo(0, r * 18 + 0.6); q.lineTo(240, r * 18 + 0.6); q.stroke(); } for (let r = 0; r < ROWS; r++) for (let i = 0; i < 9; i++) { q.beginPath(); q.moveTo(i * 30 + (r % 2) * 15, r * 18); q.lineTo(i * 30 + (r % 2) * 15, r * 18 + 18); q.stroke(); }
      if (place === 'sub') { q.fillStyle = '#ffd84d'; q.fillRect(0, 3, 240, 8); q.fillStyle = '#e8b93a'; for (let x = 4; x < 240; x += 8) { ell(q, x, 7, 1.5, 1.5); q.fill(); } }
      else { q.fillStyle = place === 'cafe' ? '#d9b95e' : '#f7d774'; q.fillRect(0, M, 240, 13); q.fillStyle = place === 'cafe' ? '#c7a54b' : '#ecc558'; for (let x = 0; x < 240; x += 15) for (const y of [2.4, 6, 9.6]) q.fillRect(x + 2, M + y, 11, 1.6); }
      q.restore();
    });
    g.fillStyle = C.line; g.fillRect(0, G + WALK_H - 1, W, 2);
  }
  front(g, place, W, H, G, d) { // 맨 앞 화단. 조작 버튼 자리
    const y = G + WALK_H, F = GREEN[place], h = H - y + 12;
    g.fillStyle = F[1]; g.fillRect(0, y + 1, W, h);
    if (place === 'sub') { g.fillStyle = '#d1ccc3'; for (let x = -((d * 1.05) % 60); x < W; x += 60) g.fillRect(x, y + 1, 2, h); return; }
    this.tile(g, 'hedge-' + place, 360, 60, 24, y + 14, d * 1.12, W, (q) => { q.beginPath(); q.moveTo(0, 40); q.lineTo(0, -6); for (let i = 0; i < 12; i++) q.quadraticCurveTo(i * 30 + 15, -26 - (i % 3) * 3, i * 30 + 30, -6); q.lineTo(360, 40); q.closePath(); fs(q, F[0], C.line, 2.2); q.fillStyle = F[1]; q.fillRect(0, 20, 360, 20); for (let i = 0; i < 9; i++) { const x = 20 + i * 40, yy = -2 + (i % 3) * 6; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ell(q, x + Math.cos(a) * 3.4, yy + Math.sin(a) * 3.4, 3, 3); fs(q, i % 2 ? '#fff' : F[2], null); } ell(q, x, yy, 2.2, 2.2); fs(q, '#ffe27a', null); } });
  }

  // 지하철 승강장. x0: 역 입구의 화면 위치
  station(g, x0, W, H, G, d, t) {
    const x = Math.max(0, x0); if (x >= W) return;
    g.save(); g.beginPath(); g.rect(x, 0, W, H); g.clip();
    g.fillStyle = '#f4ecdf'; g.fillRect(x, 0, W, G); g.strokeStyle = '#e6dac7'; g.lineWidth = 1.2;
    for (let y = G - 158; y > -20; y -= 16) { g.beginPath(); g.moveTo(x, y); g.lineTo(W, y); g.stroke(); }
    for (let q = -((d * 1) % 32); q < W; q += 32) { g.beginPath(); g.moveTo(q, 0); g.lineTo(q, G - 140); g.stroke(); }
    g.fillStyle = '#59c3b5'; g.fillRect(x, G - 156, W, 9); g.fillStyle = C.line; g.fillRect(x, G - 147, W, 2);
    g.fillStyle = '#4e4252'; g.fillRect(x, G - 145, W, 142); g.fillStyle = '#3f3544'; g.fillRect(x, G - 24, W, 20); // 선로
    for (let q = -((d * 1) % 26); q < W; q += 26) { g.fillStyle = '#6a5a60'; g.fillRect(q, G - 17, 14, 4); }
    g.restore();
  }
  gate(g, x0, H, G) { // 바깥과 승강장 사이의 기둥과 간판
    if (x0 < -80) return;
    g.fillStyle = '#e9dfd2'; g.fillRect(x0 - 16, 0, 32, G); g.fillStyle = '#d6c8b6'; g.fillRect(x0 + 6, 0, 10, G); g.fillStyle = C.line; g.fillRect(x0 - 17, 0, 2.4, G); g.fillRect(x0 + 15, 0, 2.4, G);
    g.save(); g.translate(x0, G - 176); rr(g, -46, -16, 92, 32, 9); fs(g, '#3a9d92', C.line, 2.6); ell(g, -29, 0, 10, 10); fs(g, '#fff', C.line, 1.6); text(g, '2', -29, 1, 14, '#3a9d92'); text(g, '지각역', 12, 1, 19, '#fff'); g.restore();
  }
}

function car(g, c, t) {
  const col = c.k === 'taxi' ? '#f29a4a' : c.k === 'mini' ? '#7fc96a' : c.c, bob = Math.sin(t * 9 + c.x) * 0.5;
  for (const x of [-15, 15]) { ell(g, x, 2, 5, 5); fs(g, '#4d4450', C.line, 1.6); ell(g, x, 2, 1.8, 1.8); fs(g, '#fff', null); }
  g.translate(0, bob);
  if (c.k === 'mini') { rr(g, -34, -27, 68, 28, 7); fs(g, col, C.line, 2.2); for (let i = 0; i < 4; i++) { rr(g, -29 + i * 15, -22, 12, 11, 2.4); fs(g, '#d5eef5', C.line, 1.4); } text(g, '마을', 8, -5, 8, '#fff'); return; }
  g.beginPath(); g.moveTo(-15, -11); g.quadraticCurveTo(-12, -23, -4, -23); g.lineTo(7, -23); g.quadraticCurveTo(14, -22, 17, -11); g.closePath(); fs(g, '#d5eef5', C.line, 2.1); line(g, [1, -23, 1, -11], 1.8); rr(g, -26, -12, 52, 13, 6); fs(g, col, C.line, 2.2); ell(g, 23, -6, 2, 2.4); fs(g, '#ffe48f', null);
  if (c.k === 'taxi') { rr(g, -4, -29, 13, 7, 2.4); fs(g, '#ffe27a', C.line, 1.6); }
}

export function doorway(g, w, h, open, t, glow) { // 문. 가운데가 원점, 바닥 y=0
  rr(g, -w / 2 - 3, -h - 3, w + 6, h + 3, 5); fs(g, '#5a3436', null);
  g.save(); g.beginPath(); g.rect(-w / 2, -h, w, h); g.clip(); g.fillStyle = '#ffe9a3'; g.fillRect(-w / 2, -h, w, h); g.fillStyle = '#ffd67a'; g.fillRect(-w / 2, -12, w, 12);
  if (open > 0.5) { const b = Math.sin(t * 9) * 3; text(g, '타!', 0, -h * 0.62 + b * 0.4, 20, '#e0484d'); g.beginPath(); g.moveTo(-8, -h * 0.28 + b); g.lineTo(0, -h * 0.42 + b); g.lineTo(8, -h * 0.28 + b); g.strokeStyle = '#e0484d'; g.lineWidth = 4; g.lineCap = 'round'; g.stroke(); }
  for (const s of [-1, 1]) { const x = s * open * (w / 2); rr(g, s < 0 ? -w / 2 + x : x, -h, w / 2, h, 2); fs(g, '#e6ecef', C.line, 2); rr(g, (s < 0 ? -w / 2 + x : x) + 5, -h + 9, w / 2 - 10, h * 0.42, 3); fs(g, '#bfe6f2', C.line, 1.5); }
  g.restore();
  if (glow) { g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 9); rr(g, -w / 2 - 4, -h - 4, w + 8, h + 4, 6); fs(g, null, '#ffd84d', 3.4); g.globalAlpha = 1; }
}

// 지하철. p: 승강장에서 달린 거리(px), X: 남자친구의 화면 x, slide: 옆으로 미끄러진 정도
export function train(g, X, p, G, t, o = {}) {
  const { slide = 0, open = 1, shut = -DOOR } = o, by = G - 6;
  g.save(); g.translate(X - p + slide, by);
  const x0 = DOORS[0] - 175, x1 = DOORS[3] + 130;
  g.fillStyle = 'rgba(40,25,35,.35)'; g.fillRect(x0, -3, x1 - x0, 6);
  rr(g, x0, -124, x1 - x0, 119, 12); fs(g, '#f3f6f7', C.line, 2.6); g.save(); rr(g, x0, -124, x1 - x0, 119, 12); g.clip(); g.fillStyle = '#59c3b5'; g.fillRect(x0, -48, x1 - x0, 9); g.fillStyle = '#ff9fb2'; g.fillRect(x0, -37, x1 - x0, 4); g.fillStyle = '#dfe6e9'; g.fillRect(x0, -124, x1 - x0, 10); g.restore();
  for (let i = 0; i <= DOORS.length; i++) { // 창문과 손님
    const a = i ? DOORS[i - 1] + 40 : x0 + 40, b = i < DOORS.length ? DOORS[i] - 40 : x1 - 22; if (b - a < 50) continue;
    const n = Math.floor((b - a + 10) / 82); for (let k = 0; k < n; k++) { const x = a + ((b - a) - n * 82 + 10) / 2 + k * 82; rr(g, x, -103, 72, 46, 9); fs(g, '#cfeaf4', C.line, 2.2); g.save(); rr(g, x, -103, 72, 46, 9); g.clip(); g.save(); g.translate(x + 24 + (k % 2) * 24, -64); drawPet(g, petOf(i * 3 + k), 15, { t: t + i, eye: (i + k) % 3 ? 'dot' : 'sleep' }); g.restore(); g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x + 8, -103); g.lineTo(x + 20, -103); g.lineTo(x + 6, -57); g.lineTo(x - 6, -57); g.fill(); g.restore(); }
  }
  DOORS.forEach((q) => { const off = q - p, c = off < shut ? Math.max(0, 1 - (shut - off) / 26) : 1; g.save(); g.translate(q, -5); doorway(g, 56, 92, open * c, t, open > 0.9 && off > shut && off < 210); g.restore(); });
  g.restore();
}
// 버스. off: 앞문까지의 거리
export function bus(g, X, off, G, t, o = {}) {
  const { open = 1, glow = true, roll = 0 } = o;
  g.save(); g.translate(X + off, G - 3); g.translate(0, Math.sin(t * 22) * 0.6);
  const L = -232, R = 40;
  for (const x of [-182, -42]) { ell(g, x, -5, 13, 13); fs(g, '#4d4450', C.line, 2.4); ell(g, x, -5, 5.5, 5.5); fs(g, '#e6ecef', C.line, 1.6); line(g, [x + Math.cos(roll) * 4, -5 + Math.sin(roll) * 4, x - Math.cos(roll) * 4, -5 - Math.sin(roll) * 4], 1.6); }
  g.beginPath(); g.roundRect(L, -116, R - L, 106, [14, 20, 8, 8]); fs(g, '#4c8fe0', C.line, 2.8);
  g.save(); g.beginPath(); g.roundRect(L, -116, R - L, 106, [14, 20, 8, 8]); g.clip(); g.fillStyle = '#fff'; g.fillRect(L, -46, R - L, 7); g.fillStyle = '#3a76c2'; g.fillRect(L, -24, R - L, 20); g.fillStyle = '#6ba7ee'; g.fillRect(L, -116, R - L, 10); g.restore();
  for (let i = 0; i < 4; i++) { const x = L + 12 + i * 47; if (i === 2) continue; rr(g, x, -94, 40, 38, 7); fs(g, '#d8eff7', C.line, 2.2); g.save(); rr(g, x, -94, 40, 38, 7); g.clip(); g.save(); g.translate(x + 20, -62); drawPet(g, petOf(i * 5 + 2), 14, { t: t + i, eye: i ? 'dot' : 'sleep' }); g.restore(); g.restore(); }
  rr(g, L + 108, -98, 36, 84, 5); fs(g, '#e6ecef', C.line, 2.2); line(g, [L + 126, -97, L + 126, -15], 2); for (const x of [L + 112, L + 129]) { rr(g, x, -90, 11, 36, 2.6); fs(g, '#bfe6f2', C.line, 1.5); }
  for (const [x, w] of [[33, 6]]) { rr(g, x, -92, w, 40, 3); fs(g, '#d8eff7', C.line, 2); }
  rr(g, -92, -112, 62, 15, 4); fs(g, '#3a2a2c', C.line, 1.4); text(g, '사랑 1004', -61, -104, 11, '#ffd84d'); heart(g, L + 26, -34, 5.5); fs(g, '#fff', null); text(g, '어디든 버스', L + 72, -33, 11, '#fff');
  ell(g, R - 5, -22, 4, 5); fs(g, '#ffe48f', C.line, 1.6);
  g.save(); g.translate(0, -10); doorway(g, 48, 88, open, t, glow); g.restore();
  for (let i = 0; i < 3; i++) { const q = (t * 1.3 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.7; ell(g, L - 8 - q * 26, -10 - q * 12, 4 + q * 7, 4 + q * 6); fs(g, '#fff', null); } g.globalAlpha = 1;
  g.restore();
}
export function busStop(g, x, G, t) { // 정류장 표지판
  g.save(); g.translate(x, G + 6); line(g, [0, 0, 0, -84], 6); line(g, [0, 0, 0, -84], 3, '#8b8a9b'); rr(g, -22, -108, 44, 30, 6); fs(g, '#4c8fe0', C.line, 2.4); text(g, '헐레벌떡', 0, -98, 9.5, '#fff'); text(g, '정류장', 0, -87, 9.5, '#ffe27a'); g.restore();
}
const ARCH = (() => { // 풍선을 고른 간격으로. [x, 깊이(0 뒤 ~ 1 앞), 높이]
  const P = []; let px = 0, py = 1e9;
  for (let i = 0; i <= 300; i++) { const q = i / 300, x = q * 30, h = 122 * (1 - Math.abs(2 * q - 1) ** 5), y = q * (WALK_H - 14) - h; if (Math.hypot(x - px, y - py) > 14.5) { P.push([x, q, h]); px = x; py = y; } }
  return P;
})();
export function arch(g, x, G, t, part) { // 약속 장소의 풍선 문. 뒤쪽 기둥과 앞쪽 기둥을 따로 그려요
  const col = ['#ff8a98', '#fff', '#ffd84d', '#ffb3c9', '#8fd0f5'], y0 = G + 8;
  g.save(); g.translate(x, 0);
  ARCH.forEach(([a, q, h], i) => { if ((q < 0.5) !== (part === 'back')) return; const y = y0 + q * (WALK_H - 14) - h, xx = a + Math.sin(t * 2 + i) * 0.8; ell(g, xx, y, 9.5, 10.5); fs(g, col[i % 5], C.line, 1.9); ell(g, xx - 3, y - 4, 2, 3, 0.4); fs(g, 'rgba(255,255,255,.8)', null); });
  if (part === 'front') { g.translate(16, G - 62); rr(g, -44, -15, 88, 30, 13); fs(g, '#fff8ec', C.line, 2.6); text(g, '약속 장소', 0, 1, 17, '#d8455d'); }
  g.restore();
}

// 지하철이나 버스 안. 숨바꼭질 무대. (x0,y0)-(W,H)
export function interior(g, veh, W, y0, H, fy, t) {
  g.save(); g.beginPath(); g.rect(0, y0, W, H - y0); g.clip();
  const sub = veh === 'train';
  g.fillStyle = sub ? '#f1f4f2' : '#fff0d6'; g.fillRect(0, y0, W, H); g.fillStyle = sub ? '#dfe8e5' : '#f6dcb4'; g.fillRect(0, y0, W, 16);
  const wy = fy - 178, wh = 84;
  for (let i = -1; i < W / 130 + 1; i++) { // 창밖 풍경
    const x = i * 132 + ((W / 2) % 132) - 58; rr(g, x, wy, 116, wh, 14); g.save(); g.clip();
    if (sub) { g.fillStyle = '#4a4058'; g.fillRect(x, wy, 116, wh); for (let k = 0; k < 3; k++) { const q = (((k * 70 - t * 420) % 260) + 260) % 260 - 60; g.fillStyle = 'rgba(255,226,140,.75)'; rr(g, x + q, wy + 16 + k * 18, 40, 4, 2); g.fill(); } }
    else { const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#ff9f8d'); gr.addColorStop(0.6, '#ffd29c'); gr.addColorStop(0.62, '#8fb8d8'); gr.addColorStop(1, '#6d9cc4'); g.fillStyle = gr; g.fillRect(x, wy, 116, wh); ell(g, x + 70, wy + 42, 11, 11); fs(g, '#fff0b8', null); for (let k = 0; k < 4; k++) { const q = (((k * 60 - t * 150) % 240) + 240) % 240 - 50; g.fillStyle = '#c9655f'; g.fillRect(x + q, wy + 24, 5, 70); } g.fillStyle = '#c9655f'; g.fillRect(x, wy + 58, 116, 5); for (let k = 0; k < 7; k++) { const q = (((k * 30 - t * 40) % 210) + 210) % 210 - 40; rr(g, x + q, wy + 34 - (k % 3) * 6, 18, 24 + (k % 3) * 6, 2); fs(g, 'rgba(160,90,100,.35)', null); } }
    g.restore(); rr(g, x, wy, 116, wh, 14); fs(g, null, C.line, 3); rr(g, x + 5, wy + 5, 106, wh - 10, 10); fs(g, null, 'rgba(255,255,255,.5)', 2);
  }
  rr(g, -10, fy - 82, W + 20, 34, 8); fs(g, sub ? '#59c3b5' : '#7fa8e8', C.line, 2.6); rr(g, -10, fy - 52, W + 20, 20, 6); fs(g, sub ? '#3a9d92' : '#5f8bd0', C.line, 2.6);
  g.fillStyle = sub ? '#d9d4cc' : '#c9b8a4'; g.fillRect(0, fy - 32, W, H); g.fillStyle = C.line; g.fillRect(0, fy - 33, W, 2.2); g.fillStyle = sub ? '#cbc5bb' : '#bca992'; for (let x = 10; x < W; x += 46) g.fillRect(x, fy - 30, 2, H);
  line(g, [-5, y0 + 26, W + 5, y0 + 26], 7); line(g, [-5, y0 + 26, W + 5, y0 + 26], 3.6, sub ? '#dfe6e9' : '#ffd84d');
  for (let x = 24; x < W; x += 52) { const a = Math.sin(t * 2.6 + x * 0.02) * 0.14; g.save(); g.translate(x, y0 + 27); g.rotate(a); line(g, [0, 0, 0, 20], 3.4, '#8b8a9b'); ell(g, 0, 28, 8, 8); fs(g, null, C.line, 5.6); ell(g, 0, 28, 8, 8); fs(g, null, '#fff6e2', 2.8); g.restore(); }
  g.restore();
}
