// 맵 그림: 하늘, 벽과 바닥(한 번만 그려 두는 것), 움직이는 장식, 장애물.
import { W, H, FLOOR, SEAT_W, SEAT_H, MAPS, TRAM } from './sim.js';
import { C, ell, fs, rr, line, heart, star, cloud, shadow, drawPet, drawSeat, drawSeatFront, drawMochi, PET_KINDS } from './art.js';

function face(g, y, gap = 3.6, s = 1) { // 쪼꼬만 얼굴
  for (const k of [-1, 1]) { ell(g, k * gap, y, 1.15 * s, 1.45 * s); fs(g, C.line, null); ell(g, k * (gap + 2.8 * s), y + 2.2 * s, 1.7 * s, 1 * s); fs(g, C.blush, null); }
  line(g, [-1.4 * s, y + 1.5 * s, 0, y + 3 * s, 1.4 * s, y + 1.5 * s], 1.15);
}
function tart(g) { // 에그타르트
  g.beginPath(); g.moveTo(-11.5, -4); g.lineTo(-7.5, 8.5); g.quadraticCurveTo(0, 11, 7.5, 8.5); g.lineTo(11.5, -4); g.closePath(); fs(g, '#f2b45e', C.line, 2);
  for (const x of [-7, -2.4, 2.4, 7]) line(g, [x, 0.5, x * 0.76, 8.4], 1.1, '#d98f3c');
  ell(g, 0, -4.5, 12.4, 5.6); fs(g, '#ffd694', C.line, 2);
  ell(g, 0, -5, 9.4, 3.7); fs(g, '#ffdf3f', '#e8a03c', 1.2);
  ell(g, 3.4, -5.8, 2.2, 0.9); fs(g, '#d98f3c', null); ell(g, -3.2, -4, 1.5, 0.6); fs(g, '#d98f3c', null);
  ell(g, -5, -6.4, 2, 0.7); fs(g, 'rgba(255,255,255,.9)', null);
  face(g, 3.2, 3.2, 0.9);
}

const TAU = Math.PI * 2;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const hash = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

function frame(g, inside, side) { // 둥근 테두리 안에 벽과 바닥을 그려요
  rr(g, 3, 3, W - 6, H - 6, 44); g.fillStyle = '#fff8ec'; g.fill();
  g.save(); rr(g, 3, 3, W - 6, H - 6, 44); g.clip();
  inside();
  g.fillStyle = 'rgba(90,52,54,.10)'; g.fillRect(0, FLOOR.y0, W, 7);
  g.fillStyle = C.line; g.fillRect(0, FLOOR.y0 - 1.5, W, 2.5);
  for (const x of [3, W - 15]) { g.fillStyle = side; g.fillRect(x, FLOOR.y0 + 1, 12, H); }
  g.fillStyle = C.line; g.fillRect(14, FLOOR.y0, 2, H); g.fillRect(W - 16, FLOOR.y0, 2, H);
  g.restore();
  rr(g, 3, 3, W - 6, H - 6, 44); g.strokeStyle = C.line; g.lineWidth = 4; g.stroke();
}
function skyFill(g, vw, vh, stops) {
  const gr = g.createLinearGradient(0, 0, 0, vh);
  stops.forEach(([p, c]) => gr.addColorStop(p, c));
  g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
}
export function clouds(g, vw, vh, t, list, col = '#fff', a = 0.85) {
  g.globalAlpha = a;
  for (const c of list) {
    const span = vw + 220, x = ((((c.x - t * c.v) % 1) + 1) % 1) * span - 110;
    cloud(g, x, c.y * vh, c.s * 1.4, col);
  }
  g.globalAlpha = 1;
}

// ───────────────────────── 비행기 ─────────────────────────
const plane = {
  sky(g, vw, vh, t, list) { skyFill(g, vw, vh, [[0, '#9fdcf2'], [0.55, '#cdeffa'], [1, '#ffe9ec']]); clouds(g, vw, vh, t, list); },
  bake(g) {
    frame(g, () => {
      g.fillStyle = '#ffeccf'; g.fillRect(0, 0, W, FLOOR.y0);
      g.fillStyle = '#ffdcae'; g.fillRect(0, 0, W, 22);
      g.fillStyle = '#f6c98e'; g.fillRect(0, 21, W, 3);
      for (let x = 44; x < W; x += 78) { rr(g, x, 9, 30, 5, 2.5); g.fillStyle = '#f3c183'; g.fill(); } // 짐칸 손잡이
      g.fillStyle = '#dff2eb'; g.fillRect(0, FLOOR.y0, W, H); // 카펫
      for (let y = 0; y < 13; y++) for (let x = 0; x < 11; x++) {
        const px = 20 + x * 37 + (y % 2) * 18, py = FLOOR.y0 + 18 + y * 33;
        g.fillStyle = '#cde8de';
        if ((x + y) % 3) { ell(g, px, py, 2.4, 2.4); g.fill(); } else { heart(g, px, py, 4.2); g.fill(); }
      }
    }, '#ffeccf');
  },
  live(g, t, on) {
    for (const x of [58, 104, 150, 250, 296, 342]) {
      g.save();
      rr(g, x - 14, 31, 28, 38, 12);
      g.fillStyle = '#8fd6f0'; g.fill(); g.clip();
      const p = ((((x * 1.7 - t * 26) % 120) + 120) % 120) - 40;
      cloud(g, x - 14 + p, 58, 0.5);
      g.restore();
      rr(g, x - 14, 31, 28, 38, 12); g.strokeStyle = C.line; g.lineWidth = 2.4; g.stroke();
      rr(g, x - 11, 34, 22, 32, 10); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.stroke();
    }
    // 벨트 표시등
    rr(g, 176, 30, 48, 30, 8); fs(g, on ? '#ffd84d' : '#8a6a6a', C.line, 2.4);
    g.strokeStyle = on ? C.line : '#c9b3b0'; g.lineWidth = 2.6; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(183, 47); g.lineTo(193, 47); g.moveTo(207, 47); g.lineTo(217, 47); g.stroke();
    rr(g, 193, 41, 14, 12, 3); g.stroke();
  },
};

// ───────────────────────── 캠퍼스 ─────────────────────────
const LEAF = ['#e2574c', '#f08a4b', '#f7b84b', '#d9455a'];
const campus = {
  sky(g, vw, vh, t, list) { skyFill(g, vw, vh, [[0, '#a5dcf0'], [0.5, '#e3f3ee'], [1, '#ffdcc4']]); clouds(g, vw, vh, t, list); },
  bake(g) {
    frame(g, () => {
      g.fillStyle = '#bfe8f5'; g.fillRect(0, 0, W, FLOOR.y0);
      for (const [x, y, s] of [[70, 20, 0.7], [330, 24, 0.8]]) cloud(g, x, y, s, 'rgba(255,255,255,.85)');
      g.fillStyle = '#b4dca4'; for (const [x, r] of [[20, 60], [110, 44], [300, 50], [385, 64]]) { ell(g, x, 92, r, 38); g.fill(); }
      // 돌로 지은 본관
      const stone = '#eadfce', shade = '#d6c7b0';
      for (const [x, w] of [[52, 112], [236, 112]]) {
        for (let i = 0; i * 14 < w; i++) { rr(g, x + i * 14, 27, 8.4, 9, 1.5); fs(g, stone, C.line, 1.8); }
        g.beginPath(); g.rect(x, 33, w, 60); fs(g, stone, C.line, 2.2);
        g.fillStyle = shade; g.fillRect(x + 1.2, 38, w - 2.4, 3);
        for (let i = 0; i < 4; i++) { // 아치 창문
          const cx = x + 17 + i * 26;
          g.beginPath(); g.moveTo(cx - 7, 74); g.lineTo(cx - 7, 56); g.quadraticCurveTo(cx - 6, 47, cx, 45); g.quadraticCurveTo(cx + 6, 47, cx + 7, 56); g.lineTo(cx + 7, 74); g.closePath(); fs(g, '#8ccbe0', C.line, 1.8);
          line(g, [cx, 47, cx, 74], 1.1); line(g, [cx - 7, 60, cx + 7, 60], 1.1);
        }
      }
      for (const [x, y, r] of [[56, 50, 8], [64, 60, 7], [55, 68, 9], [342, 46, 8], [334, 58, 7], [344, 68, 9], [70, 74, 7], [328, 75, 7]]) { ell(g, x, y, r, r * 0.85); fs(g, '#7dbb74', null); } // 담쟁이
      // 가운데 탑
      for (let i = 0; i < 5; i++) { rr(g, 163 + i * 15.6, 4, 10.4, 11, 1.5); fs(g, stone, C.line, 2); }
      g.beginPath(); g.rect(162, 11, 76, 80); fs(g, stone, C.line, 2.4);
      g.fillStyle = shade; g.fillRect(163.4, 16, 73.2, 3);
      for (const x of [169, 231]) line(g, [x, 20, x, 82], 1.4, shade);
      g.beginPath(); g.moveTo(189, 92); g.lineTo(189, 76); g.quadraticCurveTo(190, 66, 200, 64); g.quadraticCurveTo(210, 66, 211, 76); g.lineTo(211, 92); g.closePath(); fs(g, '#8a5a44', C.line, 2);
      line(g, [200, 66, 200, 84], 1.3);
      // 잔디와 벽돌길
      g.fillStyle = '#d5edb8'; g.fillRect(0, FLOOR.y0, W, H);
      g.fillStyle = '#c5e3a4'; for (let i = 0; i < 90; i++) { const x = 20 + hash(i) * 360, y = 92 + hash(i + 200) * 390; g.fillRect(x, y, 1.6, 5); g.fillRect(x + 3, y + 1.4, 1.6, 4); }
      g.save();
      g.beginPath(); g.rect(178, 80, 44, 420); g.rect(0, 266, W, 34); g.ellipse(200, 283, 84, 62, 0, 0, TAU);
      g.fillStyle = '#f6e3c6'; g.fill(); g.clip();
      g.strokeStyle = '#ead0aa'; g.lineWidth = 1.5; g.beginPath();
      for (let y = 88; y < 500; y += 12) { g.moveTo(0, y); g.lineTo(W, y); for (let x = (y / 12) % 2 < 1 ? 6 : 17; x < W; x += 22) { g.moveTo(x, y); g.lineTo(x, y + 12); } }
      g.stroke(); g.restore();
      for (let i = 0; i < 46; i++) { // 낙엽
        const x = 24 + hash(i + 31) * 352, y = 100 + hash(i + 77) * 376;
        g.save(); g.translate(x, y); g.rotate(hash(i + 5) * TAU); g.globalAlpha = 0.75;
        if (i % 5) { ell(g, 0, 0, 4, 2.1); g.fillStyle = LEAF[i % 4]; g.fill(); } else { heart(g, 0, 0, 3.4); g.fillStyle = '#ff9aa6'; g.fill(); }
        g.restore();
      }
    }, '#8fcb86');
  },
  live(g, t, on) {
    // 시계탑
    ell(g, 200, 41, 15, 15); fs(g, on ? '#ffe27a' : '#fffaf0', C.line, 2.4);
    for (let i = 0; i < 12; i += 3) { const a = (i / 12) * TAU; ell(g, 200 + Math.cos(a) * 11, 41 + Math.sin(a) * 11, 1.1, 1.1); fs(g, C.line, null); }
    const a = on ? t * 9 : t * 0.5;
    g.lineCap = 'round'; line(g, [200, 41, 200 + Math.sin(a) * 9.5, 41 - Math.cos(a) * 9.5], 1.8); line(g, [200, 41, 200 + Math.sin(a / 12 + 2) * 6, 41 - Math.cos(a / 12 + 2) * 6], 2.4);
    heart(g, 200, 41, 1.8); fs(g, '#ff5f74', null);
    for (const s of [-1, 1]) { // 크림슨 깃발
      const x = 200 + s * 54, w = Math.sin(t * 3 + s) * 2.5;
      line(g, [x, 32, x, 6], 2.2);
      g.beginPath(); g.moveTo(x, 6); g.quadraticCurveTo(x + 9, 4 + w, x + 19, 8 + w); g.lineTo(x + 13, 12.5 + w); g.lineTo(x + 19, 18 + w); g.quadraticCurveTo(x + 9, 15 + w, x, 18); g.closePath(); fs(g, C.crimson, C.line, 1.7);
    }
  },
};

// ───────────────────────── 홍콩 야시장 ─────────────────────────
const NEON = [[60, 34, '야시장', '#ff7fa8'], [342, 34, '밀크티', '#ffc861'], [146, 24, '딤섬', '#7fe3d4'], [254, 24, '하트', '#c79bff']];
const market = {
  sky(g, vw, vh, t, list) {
    skyFill(g, vw, vh, [[0, '#3a3470'], [0.5, '#6d559f'], [1, '#e79ab5']]);
    for (let i = 0; i < 46; i++) { g.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 1.2 + i * 2.1)); ell(g, hash(i) * vw, hash(i + 60) * vh * 0.75, 1 + hash(i + 9) * 1.2, 1 + hash(i + 9) * 1.2); g.fillStyle = '#fff6d8'; g.fill(); }
    g.globalAlpha = 1;
    clouds(g, vw, vh, t, list, '#8f78bd', 0.4);
  },
  bake(g) {
    frame(g, () => {
      g.fillStyle = '#4c4180'; g.fillRect(0, 0, W, FLOOR.y0);
      ell(g, 200, 26, 14, 14); fs(g, '#fff0b8', null); // 달
      const B = [[0, 14, 38, '#7565ad'], [36, 4, 52, '#8a6fb4'], [86, 24, 36, '#6b5ca3'], [120, 8, 50, '#7f6cb8'], [228, 10, 50, '#8a6fb4'], [276, 26, 38, '#6b5ca3'], [312, 6, 52, '#7565ad'], [362, 20, 40, '#8069b0']];
      B.forEach(([x, y, w, c], i) => {
        rr(g, x, y, w, 90, 3); fs(g, c, C.line, 1.8);
        for (let yy = y + 7; yy < 58; yy += 12) for (let xx = x + 6; xx < x + w - 8; xx += 11) { rr(g, xx, yy, 6, 7, 1.4); g.fillStyle = hash(xx * 3 + yy + i) > 0.42 ? '#ffe08a' : '#5a4d92'; g.fill(); }
      });
      for (let i = 0; i < 10; i++) { // 가게 차양
        const x = i * 40; g.beginPath(); g.rect(x, 64, 40, 22); fs(g, '#5d4a7e', null);
        for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + k * 8, 62); g.lineTo(x + k * 8 + 8, 62); g.lineTo(x + k * 8 + 8, 72); g.arc(x + k * 8 + 4, 72, 4, 0, Math.PI); g.closePath(); fs(g, k % 2 ? '#fff4e2' : ['#ff8fa3', '#6fcabd', '#ffc861'][i % 3], C.line, 1.1); }
      }
      // 바닥 타일
      g.fillStyle = '#dccff0'; g.fillRect(0, FLOOR.y0, W, H);
      g.fillStyle = '#d1c1ea'; for (let y = 0; y < 14; y++) for (let x = 0; x < 13; x++) if ((x + y) % 2) g.fillRect(14 + x * 30, FLOOR.y0 + y * 30, 30, 30);
      for (const [x, y, r] of [[120, 190, 95], [300, 180, 85], [110, 385, 90], [280, 440, 100], [200, 110, 80]]) { const gr = g.createRadialGradient(x, y, 4, x, y, r); gr.addColorStop(0, 'rgba(255,226,150,.5)'); gr.addColorStop(1, 'rgba(255,226,150,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(255,150,180,.4)'; heart(g, 28 + hash(i + 3) * 344, 100 + hash(i + 40) * 370, 3.6); g.fill(); }
      // 트램 길
      g.fillStyle = '#a896cf'; g.fillRect(0, 254, W, 52);
      g.fillStyle = '#fff4e2'; for (let x = 18; x < W; x += 22) { g.fillRect(x, 254, 12, 2.6); g.fillRect(x, 303.4, 12, 2.6); }
      for (const y of [269, 291]) { g.fillStyle = '#8674b0'; g.fillRect(0, y - 2.6, W, 5.2); g.fillStyle = '#efe6ff'; g.fillRect(0, y - 1, W, 2); }
      g.fillStyle = 'rgba(255,255,255,.55)'; for (const x of [178, 190, 202, 214]) g.fillRect(x, 259, 7, 42); // 건널목
    }, '#6f5f9f');
  },
  live(g, t, on) {
    for (const [x, y, s, c] of NEON) { // 네온 간판
      const f = Math.sin(t * 7 + x) > -0.93 ? 1 : 0.45, n = s.length, hh = n * 14 + 7;
      rr(g, x - 9.5, y - 13, 19, hh, 5); fs(g, '#3b2f63', C.line, 2);
      g.globalAlpha = f; rr(g, x - 7.4, y - 11, 14.8, hh - 4, 4); g.strokeStyle = c; g.lineWidth = 1.6; g.stroke();
      if (s === '하트') { heart(g, x, y + 1, 4.6); fs(g, c, null); star(g, x, y + 14, 4.4, t * 0.4); fs(g, '#ffe27a', null); }
      else { g.fillStyle = c; g.font = `12px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; [...s].forEach((ch, i) => g.fillText(ch, x, y - 3 + i * 14)); }
      g.globalAlpha = 1;
    }
    // 트램 신호
    rr(g, 180, 42, 40, 19, 7); fs(g, '#3b2f63', C.line, 2.2);
    for (const s of [-1, 1]) { ell(g, 200 + s * 9.5, 51.5, 5.4, 5.4); fs(g, on && Math.sin(t * 16) * s > 0 ? '#ff5f74' : '#7b5b78', C.line, 1.5); }
    // 홍등
    g.beginPath(); g.moveTo(14, 60); for (let i = 0; i < 6; i++) g.quadraticCurveTo(45 + i * 62, 84, 76 + i * 62, 64); g.strokeStyle = C.line; g.lineWidth = 1.5; g.stroke();
    for (let i = 0; i < 6; i++) {
      const x = 45 + i * 62; g.save(); g.translate(x, 74); g.rotate(Math.sin(t * 1.8 + i) * 0.1);
      const gr = g.createRadialGradient(0, 9, 2, 0, 9, 24); gr.addColorStop(0, 'rgba(255,190,110,.55)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(-24, -15, 48, 48);
      ell(g, 0, 9, 9.5, 8); fs(g, '#ff5a52', C.line, 1.8);
      for (const d of [-3.6, 3.6]) { ell(g, 0, 9, Math.abs(d), 8); fs(g, null, '#ff9a86', 1); }
      rr(g, -4, 0, 8, 3, 1.2); fs(g, '#ffd66b', C.line, 1.3); rr(g, -4, 15.4, 8, 3, 1.2); fs(g, '#ffd66b', C.line, 1.3);
      line(g, [0, 18, 0, 24], 1.6, '#ffd66b');
      g.restore();
    }
  },
};
export const SCENES = { plane, campus, market };

// ───────────────────────── 장애물 ─────────────────────────

// 손님과 상인이 앉는 자리: 장애물 하나에 여러 마리
export function petsOf(map) {
  const out = [];
  MAPS[map].solids.forEach((b, si) => {
    const n = b.k === 'seats' ? b.n : b.k === 'bench' ? 3 : b.k === 'stall' ? b.n - 1 : 0;
    for (let i = 0; i < n; i++) {
      const j = out.length;
      const x = b.x + (b.k === 'stall' ? (b.w * (i + 0.5)) / n : ((i + 0.5) * b.w) / n);
      out.push({ si, i, x, y: b.y + (b.k === 'bench' ? 0 : b.k === 'stall' ? -4 : 3), k: PET_KINDS[(j * 5 + (map === 'plane' ? 1 : map === 'campus' ? 3 : 6)) % PET_KINDS.length], sleepy: map !== 'market' && j % 4 === 2, hop: 0, wow: 0 });
    }
  });
  return out;
}
function pet(g, p, t, R = 13.5) {
  g.save();
  g.translate(p.x, p.y - Math.sin((p.hop / 0.35) * Math.PI) * 5 * (p.hop > 0 ? 1 : 0));
  drawPet(g, p.k, R, { eye: p.wow > 0 ? 'wow' : p.sleepy ? 'sleep' : 'dot', t: t + p.x });
  g.restore();
  return p;
}
function zzz(g, p, t) {
  if (!p.sleepy || p.wow > 0) return;
  const z = (t * 0.5 + p.x * 0.01) % 1;
  g.save(); g.globalAlpha *= 1 - z; g.fillStyle = C.jade; g.font = `${8 + z * 5}px ${FONT}`; g.textAlign = 'center';
  g.fillText('z', p.x + 15 + z * 6, p.y - 15 - z * 14); g.restore();
}

const PROP = {
  seats(g, b, t, pets) {
    for (const p of pets) {
      const x = b.x + p.i * SEAT_W;
      drawSeat(g, x, b.y, SEAT_W, SEAT_H); pet(g, p, t); drawSeatFront(g, x, b.y, SEAT_W, SEAT_H); zzz(g, p, t);
    }
  },
  bench(g, b, t, pets) {
    g.fillStyle = 'rgba(90,52,54,.14)'; rr(g, b.x - 2, b.y + b.h - 6, b.w + 4, 11, 6); g.fill();
    for (const y of [-13, -4]) { rr(g, b.x + 1, b.y + y, b.w - 2, 7, 3.4); fs(g, '#d99a5f', C.line, 2); }
    for (const p of pets) {
      pet(g, p, t, 12.5);
      ell(g, p.x, p.y + 11, 10, 4.4); fs(g, ['#ff8fa3', '#a5142f', '#59b5a8'][p.i % 3], C.line, 1.8); // 목도리
      zzz(g, p, t);
    }
    rr(g, b.x, b.y + b.h - 13, b.w, 9, 4); fs(g, '#e8ae74', C.line, 2);
    line(g, [b.x + 6, b.y + b.h - 9.4, b.x + b.w - 6, b.y + b.h - 9.4], 1.2, '#c98a50');
    for (const x of [b.x + 9, b.x + b.w - 9]) { rr(g, x - 3, b.y + b.h - 5, 6, 8, 2); fs(g, '#8a5a44', C.line, 1.8); }
    const x = b.x + b.w * 0.335; rr(g, x - 7, b.y + b.h - 17, 14, 8, 1.5); fs(g, '#fff', C.line, 1.5); line(g, [x, b.y + b.h - 17, x, b.y + b.h - 9], 1.2); // 펼친 책
  },
  hedge(g, b, t) {
    g.fillStyle = 'rgba(90,52,54,.14)'; rr(g, b.x - 2, b.y + b.h - 7, b.w + 4, 12, 7); g.fill();
    const n = 5, bump = (pad) => { for (let i = 0; i < n; i++) { ell(g, b.x + ((i + 0.5) * b.w) / n, b.y + 1 + (i % 2) * 2, 9 + pad, 10 + pad); g.fill(); } };
    g.fillStyle = C.line; bump(2); rr(g, b.x - 2, b.y - 1, b.w + 4, b.h + 3, 9); g.fill();
    g.fillStyle = '#7cc074'; bump(0); rr(g, b.x, b.y + 1, b.w, b.h - 1, 8); g.fill();
    g.fillStyle = '#93d288'; for (let i = 0; i < n; i++) { ell(g, b.x + ((i + 0.5) * b.w) / n - 1, b.y - 3 + (i % 2) * 2, 5, 3.4); g.fill(); }
    for (let i = 0; i < 4; i++) { const x = b.x + 9 + i * 15.4, y = b.y + 11 + ((i * 7) % 3) * 4; for (let k = 0; k < 5; k++) { const a = (k / 5) * TAU; ell(g, x + Math.cos(a) * 2.5, y + Math.sin(a) * 2.5, 2, 2); g.fillStyle = i % 2 ? '#ffb3c4' : '#fff'; g.fill(); } ell(g, x, y, 1.6, 1.6); g.fillStyle = '#ffd24d'; g.fill(); }
  },
  tree(g, b, t, _, a) {
    shadow(g, b.x, b.y + 5, 22);
    g.beginPath(); g.moveTo(b.x - 6, b.y - 26); g.quadraticCurveTo(b.x - 4, b.y - 4, b.x - 11, b.y + 8); g.quadraticCurveTo(b.x, b.y + 12, b.x + 11, b.y + 8); g.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 6, b.y - 26); g.closePath(); fs(g, '#a87452', C.line, 2);
    g.save(); g.globalAlpha *= a; g.translate(b.x + Math.sin(t * 1.3 + b.y) * 1.2, b.y - 45);
    const P = [[-17, 6, 15], [17, 6, 15], [-10, -11, 16], [11, -11, 16], [0, 3, 18]];
    for (const pass of [0, 1]) for (const [x, y, r] of P) { ell(g, x, y, r + (pass ? 0 : 2.2), r + (pass ? 0 : 2.2)); g.fillStyle = pass ? '#ea6a58' : C.line; g.fill(); }
    for (const [x, y, c] of [[-16, 0, '#f58c62'], [-7, -17, '#f9a86b'], [13, -15, '#f58c62'], [20, 3, '#f9a86b'], [-3, 15, '#d9505a']]) { ell(g, x, y, 6.5, 4.4); g.fillStyle = c; g.fill(); }
    for (const s of [-1, 1]) { line(g, [s * 7 - 2.4, 0, s * 7, 2.6, s * 7 + 2.4, 0], 1.7); ell(g, s * 11.6, 4.6, 2.9, 1.7); fs(g, 'rgba(255,200,180,.8)', null); } // 졸린 나무
    line(g, [-2, 4.6, 0, 6.6, 2, 4.6], 1.5);
    g.restore();
  },
  fountain(g, b, t, _, a) {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    ell(g, cx, cy + 4, 57, 39); g.fillStyle = 'rgba(90,52,54,.14)'; g.fill();
    ell(g, cx, cy, 54, 37); fs(g, '#e6dccb', C.line, 2.4);
    ell(g, cx, cy - 2, 46, 30); fs(g, '#93d6ee', C.line, 2);
    for (let i = 0; i < 3; i++) { const q = (t * 0.35 + i / 3) % 1; g.save(); g.globalAlpha *= (1 - q) * 0.8; ell(g, cx, cy - 1, 16 + q * 28, 9 + q * 19); g.strokeStyle = '#fff'; g.lineWidth = 1.6; g.stroke(); g.restore(); }
    const duck = (o) => { const an = t * 0.5 + o; return { x: cx + Math.cos(an) * 34, y: cy - 4 + Math.sin(an) * 20, b: Math.sin(an) }; };
    const D = [0, 0.55].map(duck), dr = (d, i) => { ell(g, d.x, d.y + 5, 8, 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.fill(); g.save(); g.translate(d.x, d.y); drawPet(g, 'chick', i ? 5.6 : 7.4, { t }); g.restore(); };
    D.forEach((d, i) => { if (d.b < 0) dr(d, i); });
    g.save(); g.globalAlpha *= a; // 아기 호랑이 동상
    g.beginPath(); g.moveTo(cx - 13, cy + 7); g.lineTo(cx - 10, cy - 18); g.lineTo(cx + 10, cy - 18); g.lineTo(cx + 13, cy + 7); g.quadraticCurveTo(cx, cy + 12, cx - 13, cy + 7); g.closePath(); fs(g, '#f3ead9', C.line, 2);
    heart(g, cx, cy - 5, 4); fs(g, C.crimson, C.line, 1.3);
    ell(g, cx, cy - 19, 13, 5); fs(g, '#e6dccb', C.line, 2);
    ell(g, cx, cy - 25, 10, 9); fs(g, '#ffb65c', C.line, 2); ell(g, cx, cy - 23, 5.6, 6); fs(g, '#fff0d8', null);
    g.save(); g.translate(cx, cy - 42); drawPet(g, 'tiger', 14.5, { t }); g.restore();
    rr(g, cx - 10, cy - 31.5, 20, 5, 2.5); fs(g, C.crimson, C.line, 1.6);
    g.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const q = (t * 0.9 + i / 4) % 1; g.save(); g.globalAlpha *= 0.9 * (1 - q * 0.5); ell(g, cx + s * (13 + q * 20), cy - 18 - Math.sin(q * Math.PI) * 16 + q * 20, 2.3, 2.9); fs(g, '#d8f3ff', '#5fb1d2', 0.9); g.restore(); }
    D.forEach((d, i) => { if (d.b >= 0) dr(d, i); });
  },
  stall(g, b, t, pets, a) {
    const col = ['#ff8fa3', '#6fcabd', '#ffc861', '#b79bf0'][(b.x + b.y) % 4 | 0], y = b.y;
    g.fillStyle = 'rgba(90,52,54,.16)'; rr(g, b.x - 2, y + b.h - 7, b.w + 4, 13, 7); g.fill();
    for (const x of [b.x + 4, b.x + b.w - 4]) line(g, [x, y + 6, x, y - 32], 5), line(g, [x, y + 6, x, y - 32], 2, '#c08a5c');
    for (const p of pets) { // 상인: 하얀 요리사 모자
      pet(g, p, t, 12.5);
      const hy = p.y - 12.5 - Math.sin((p.hop / 0.35) * Math.PI) * 5 * (p.hop > 0 ? 1 : 0);
      for (const d of [-5, 0, 5]) { ell(g, p.x + d, hy - 4, 4.6, 4.4); fs(g, '#fff', C.line, 1.5); } rr(g, p.x - 7, hy - 3, 14, 6, 2); fs(g, '#fff', C.line, 1.5);
    }
    const n = b.n * 3, sw = b.w / n; // 줄무늬 차양
    g.save(); g.globalAlpha *= a;
    g.beginPath(); g.moveTo(b.x + 3, y - 46); g.lineTo(b.x + b.w - 3, y - 46); g.lineTo(b.x + b.w + 2, y - 31); g.lineTo(b.x - 2, y - 31); g.closePath(); fs(g, col, C.line, 2);
    for (let i = 0; i < n; i++) { const x = b.x + i * sw; g.beginPath(); g.moveTo(x, y - 33); g.lineTo(x + sw, y - 33); g.lineTo(x + sw, y - 29); g.arc(x + sw / 2, y - 29, sw / 2, 0, Math.PI); g.closePath(); fs(g, i % 2 ? '#fff8ec' : col, C.line, 1.5); }
    g.restore();
    rr(g, b.x, y + 7, b.w, b.h - 7, 6); fs(g, '#c98a58', C.line, 2.2); // 판매대
    for (let i = 1; i < b.n * 2; i++) line(g, [b.x + i * 21, y + 14, b.x + i * 21, y + b.h - 2], 1.2, '#a96f43');
    rr(g, b.x - 2, y + 4, b.w + 4, 8, 4); fs(g, '#f2c791', C.line, 2);
    for (let i = 0; i <= b.n * 2 - 1; i++) { // 맛있는 것들
      const x = b.x + 10.5 + i * 21, kind = (i + (b.x | 0)) % 4;
      if (pets.some((p) => Math.abs(p.x - x) < 8)) continue;
      g.save(); g.translate(x, y + 3);
      if (kind === 0) { g.scale(0.55, 0.55); tart(g); }
      else if (kind === 1) { for (const [dx, dy] of [[0, -9], [0, -4], [0, 1]]) { ell(g, dx, dy, 3.6, 3.4); fs(g, '#ffd98a', C.line, 1.4); } line(g, [0, 4, 0, 8], 1.6); } // 어묵꼬치
      else if (kind === 2) { g.beginPath(); g.moveTo(-5, -8); g.lineTo(5, -8); g.lineTo(3.8, 4); g.lineTo(-3.8, 4); g.closePath(); fs(g, '#f0cfa8', C.line, 1.5); for (const d of [-2, 0.4, 2.4]) { ell(g, d, 1.6, 1.1, 1.1); fs(g, C.line, null); } ell(g, 0, -8, 5.6, 2); fs(g, '#fff', C.line, 1.4); line(g, [1.5, -8, 3, -14], 1.8, '#ff7d8c'); } // 버블티
      else drawMochi(g, 0.55, 0);
      g.restore();
    }
  },
  steamer(g, b, t) { // 딤섬 찜기 탑
    shadow(g, b.x, b.y + 7, 18);
    for (let i = 0; i < 3; i++) {
      const y = b.y + 3 - i * 9;
      g.beginPath(); g.ellipse(b.x, y, 14, 5.4, 0, 0, Math.PI); g.lineTo(b.x - 14, y - 7); g.lineTo(b.x + 14, y - 7); g.closePath(); fs(g, i % 2 ? '#e9bd7c' : '#dfab66', C.line, 1.9);
      ell(g, b.x, y - 7, 14, 5.4); fs(g, '#f6dba8', C.line, 1.9);
    }
    const y = b.y - 23, w = 1 + Math.sin(t * 4 + b.x) * 0.03;
    g.save(); g.translate(b.x, y - 3); g.scale(w, 2 - w);
    g.beginPath(); g.moveTo(-9.5, 3); g.bezierCurveTo(-12, -6, -4, -9, 0, -11); g.bezierCurveTo(4, -9, 12, -6, 9.5, 3); g.quadraticCurveTo(0, 7, -9.5, 3); g.closePath(); fs(g, '#fffaf2', C.line, 1.9);
    for (const d of [-0.5, 0, 0.5]) line(g, [d * 4, -9, d * 9, -5.4], 1.1, '#d9c4b0');
    for (const s of [-1, 1]) { ell(g, s * 3.4, -0.8, 1.1, 1.4); fs(g, C.line, null); ell(g, s * 6.2, 1.4, 1.7, 1); fs(g, C.blush, null); } line(g, [-1.3, 0.8, 0, 2.2, 1.3, 0.8], 1.1);
    g.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 0.45 + i / 3 + b.x * 0.01) % 1; g.save(); g.globalAlpha *= (1 - q) * 0.6; ell(g, b.x + Math.sin(q * 6 + i) * 5, y - 14 - q * 20, 3 + q * 4, 2.6 + q * 3.4); g.fillStyle = '#fff'; g.fill(); g.restore(); }
  },
};
const TALL = { tree: [32, 60, 13], fountain: [18, 40, 0], stall: [8, 40, 0] }; // 뒤에 누가 있으면 살짝 비쳐요: [옆 여유, 뒤로 거리, 앞쪽 여유]
export function prop(g, b, t, pets, chars) {
  const T = TALL[b.k]; let a = 1;
  if (T && chars?.some((c) => c.x > b.x - T[0] && c.x < b.x + b.w + T[0] && c.y < b.y + T[2] && c.y > b.y - T[1])) a = 0.4;
  PROP[b.k](g, b, t, pets, a);
}

// ───────────────────────── 딩딩 트램 ─────────────────────────
const RIDERS = ['cat', 'panda', 'shiba', 'bunny', 'tiger', 'penguin'];
export function drawTram(g, x, dir, t) {
  const L = TRAM.len, y = TRAM.y1 + 1, bob = Math.sin(t * 22) * 0.7;
  g.save(); rr(g, 15, FLOOR.y0, W - 30, H, 0); g.clip();
  g.fillStyle = 'rgba(90,52,54,.2)'; rr(g, x - 3, y - 12, L + 6, 16, 8); g.fill();
  g.translate(x + L / 2, y + bob); if (dir < 0) g.scale(-1, 1); g.translate(-L / 2, 0);
  for (const wx of [26, L - 26]) { ell(g, wx, -4, 7, 7); fs(g, '#4a4052', C.line, 2); ell(g, wx, -4, 2.6, 2.6); fs(g, '#e9e0f5', null); }
  rr(g, 0, -42, L, 37, 8); fs(g, '#2fa191', C.line, 2.4); // 아래층
  rr(g, 2, -84, L - 4, 45, 10); fs(g, '#fff4dc', C.line, 2.4); // 위층
  rr(g, 5, -89, L - 10, 8, 4); fs(g, '#2fa191', C.line, 2.2);
  g.fillStyle = '#ffc861'; g.fillRect(1.4, -43, L - 2.8, 5); line(g, [1, -43, L - 1, -43], 1.6); line(g, [1, -38, L - 1, -38], 1.6);
  RIDERS.forEach((k, i) => {
    const up = i < 3, wx = 14 + (i % 3) * 36, wy = up ? -76 : -35, w = 30, h = up ? 27 : 20;
    g.save(); rr(g, wx, wy, w, h, 5); g.fillStyle = '#bfeaf5'; g.fill(); g.clip();
    g.translate(wx + w / 2, wy + h - 5 + Math.sin(t * 9 + i * 2) * 1.5); drawPet(g, k, 10.5, { t: t + i, eye: i % 3 === 1 ? 'wow' : 'dot' });
    g.restore(); rr(g, wx, wy, w, h, 5); fs(g, null, C.line, 1.9);
  });
  ell(g, L - 4, -14, 4, 4.6); fs(g, '#fff3a8', C.line, 1.8);
  g.fillStyle = 'rgba(255,243,168,.45)'; g.beginPath(); g.moveTo(L, -18); g.lineTo(L + 34, -26); g.lineTo(L + 34, -2); g.lineTo(L, -10); g.fill();
  rr(g, L - 12, -72, 12, 22, 4); fs(g, '#ff8fa3', C.line, 1.8); heart(g, L - 6, -61, 3); fs(g, '#fff', null);
  g.restore();
}

// 맵 고르기에 쓰는 작은 그림 (위쪽 절반)
export function drawThumb(cv, map) {
  const dpr = Math.min(devicePixelRatio || 1, 2.5), r = cv.getBoundingClientRect();
  if (!r.width) return false;
  cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
  const g = cv.getContext('2d'), s = cv.width / (W - 28);
  g.scale(s, s); g.translate(-14, map === 'plane' ? -14 : -8);
  g.lineCap = 'round'; g.lineJoin = 'round';
  SCENES[map].bake(g); SCENES[map].live(g, 1, false);
  const pets = petsOf(map);
  MAPS[map].solids.forEach((b, i) => prop(g, b, 1, pets.filter((p) => p.si === i)));
  return true;
}
