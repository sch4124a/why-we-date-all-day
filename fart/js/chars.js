// 방구 피하기 캐릭터. 얼굴은 모두의 art.js를 쓰고, 몸은 앞모습(피하기)과 뒷모습(뀌기)을 여기서 그려요.
// 좌표: 원점은 발밑, 위쪽이 -y, 키는 약 86.
import { C, rr, heart, manHead, crewHead } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';

const TAU = Math.PI * 2;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export function ell(g, x, y, rx, ry, rot = 0) { g.beginPath(); g.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), rot, 0, TAU); }
export function fs(g, fill, stroke = C.line, w = 2) { if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }
export function ln(g, pts, w = 2, col = C.line) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = col; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke();
}

// kind: 옷 종류 / top 윗옷 / arm 소매 / bot 아래옷 / leg 다리 / shoe 신발 / trim 포인트
const JEANS = '#5b6f9c';
const suit = (c, belly, tail, dark) => ({ kind: 'suit', top: c, arm: c, bot: c, leg: c, shoe: c, belly, tail, dark, paw: c });
const kit = (c, trim, pat, dark, shorts = '#ffffff') => ({ kind: 'kit', top: c, arm: c, bot: shorts, leg: C.skin, sock: c, shoe: '#4a4550', trim, pat, dark });
const uni = (top, bot, scarf, trim, o = {}) => ({ kind: 'uni', top, arm: top, bot, leg: '#f6cdb6', shoe: bot, scarf, trim, ...o });
const LOOK = {
  man: {
    '': { kind: 'jacket', top: C.crimson, arm: C.cream, bot: JEANS, leg: JEANS, shoe: '#fff', trim: C.cream },
    lion: suit('#ffca5f', '#fff1cf', 'tuft', '#c97434'), bunny: suit('#fffaf6', '#ffffff', 'pom', '#ffd3d8'), bear: suit('#a9d8f2', '#4d9fd6', 'pom', '#4d9fd6'),
    bird: suit('#4fbcc4', '#f4fffd', 'feather', '#79d3d6'), leaf: suit('#a9d24f', '#e7f5bd', 'leaf', '#3fa65a'),
    red: kit('#e5484d', '#ffffff', '', '#c23238'), blue: kit('#3f7be0', '#ffd84d', 'stripe', '#2f62bd'), green: kit('#35a667', '#ffffff', 'band', '#27834f'),
    yellow: kit('#ffd23f', '#2f8f5b', '', '#e8b321', '#2f8f5b'), sky: kit('#8fd0f5', '#ffffff', 'stripe', '#ffffff'), purple: kit('#8a63d2', '#ffffff', 'half', '#ffc2dd'),
  },
  crew: {
    '': uni(C.red, C.redDark, C.jade, '#ffd66b'), ruby: uni('#ea3b3d', '#ea3b3d', '#fff', C.redDark, { one: 1 }),
    bowler: uni('#f04b38', '#f04b38', '#ffd24d', '#3b3240'), navy: uni('#33456e', '#2b3a5e', '#fff', '#ffd66b'), sky: uni('#86b0d3', '#86b0d3', '#fff', '#5d8cb5', { one: 1 }),
    crop: { kind: 'crop', top: '#ffb7c5', arm: '#ffb7c5', bot: '#6f97c9', leg: '#6f97c9', shoe: '#fff', trim: '#fff' },
    dress: { kind: 'dress', top: '#ff9fb2', arm: '#ffd3dc', bot: '#ff9fb2', leg: '#f6cdb6', shoe: '#ff5f74', trim: '#fff' },
    knit: { kind: 'knit', top: '#fff0d6', arm: '#fff0d6', bot: '#c65b4e', leg: '#6b5160', shoe: '#8a4a3c', trim: '#e9d3ac' },
    denim: { kind: 'denim', top: '#fff', arm: '#ffe27a', bot: '#6f9bd8', leg: '#6f9bd8', shoe: '#fff', trim: '#ffe27a' },
    bear: { ...suit('#b98563', '#f3d9bd', 'pom', '#8d6044') },
    hanbok: { kind: 'hanbok', top: '#fff3c9', arm: '#fff3c9', bot: '#ff7d8c', leg: '#fff', shoe: '#e0403f', trim: '#e0403f' },
    coat: { kind: 'coat', top: '#7fcfc0', arm: '#7fcfc0', bot: '#7fcfc0', leg: '#6b5160', shoe: '#8a5a44', trim: '#fff' },
  },
};
// 볼깨물기에도 있는 옷은 공용 옷 그림(outfits.js)을 그대로 입어요
const memo = {};
export const lookOf = (who, id) => (memo[who + id] ||= (() => {
  const L = LOOK[who][id || ''] || LOOK[who][''], S = LOOK[who][id] && id && !(who === 'crew' && id === 'bear') ? (who === 'man' ? manSuit : crewSuit)(id) : null;
  return S ? { ...L, arm: S.sleeve, paw: S.hand, leg: S.leg, shoe: S.shoe, suit: S } : L;
})());

function arm(g, x, y, ang, len, L) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const end = L.kind === 'kit' || L.kind === 'crop' || L.kind === 'dress' ? len * 0.45 : len; // 반팔
  g.lineCap = 'round';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, len); g.strokeStyle = C.line; g.lineWidth = 11; g.stroke();
  g.strokeStyle = C.skin; g.lineWidth = 7.4; g.stroke();
  ell(g, 0, len + 3, 4.4, 4.4); fs(g, L.paw || C.skin, C.line, 1.7);
  g.beginPath(); g.moveTo(0, 0); g.lineTo(0, end); g.strokeStyle = L.arm; g.lineWidth = 7.6; g.stroke();
  if (L.kind === 'denim') for (const q of [0.35, 0.8]) ln(g, [-3, len * q, 3, len * q], 1.4, '#fff');
  g.restore();
}
function legs(g, L, w, mv, x0, y0) {
  const a = mv ? Math.sin(w) : 0;
  for (const s of [-1, 1]) {
    const up = mv ? Math.max(0, s * a) * 6 : 0, x = s * x0;
    g.beginPath(); g.moveTo(x, y0); g.lineTo(x, -3 - up); g.lineCap = 'round';
    g.strokeStyle = C.line; g.lineWidth = 9.4; g.stroke(); g.strokeStyle = L.leg; g.lineWidth = 6.2; g.stroke();
    if (L.sock) { g.beginPath(); g.moveTo(x, -7 - up); g.lineTo(x, -3 - up); g.strokeStyle = L.sock; g.stroke(); }
    ell(g, x + s * 0.8, -2.5 - up, 6.2, 4.1); fs(g, L.shoe, C.line, 1.8);
  }
}
const topPath = (g, a = 12, b = 15, y0 = -36, y1 = -13) => { g.beginPath(); g.moveTo(-a, y0); g.quadraticCurveTo(-b - 2, (y0 + y1) / 2, -b, y1); g.quadraticCurveTo(0, y1 + 4, b, y1); g.quadraticCurveTo(b + 2, (y0 + y1) / 2, a, y0); g.closePath(); };
const skirt = (g, a, b, y0, y1) => { g.beginPath(); g.moveTo(-a, y0); g.quadraticCurveTo(-b - 1, (y0 + y1) / 2, -b, y1); g.quadraticCurveTo(0, y1 + 4, b, y1); g.quadraticCurveTo(b + 1, (y0 + y1) / 2, a, y0); g.closePath(); };
function check(g, x, y, w, h, col) { g.strokeStyle = col; g.lineWidth = 1.5; g.beginPath(); for (let i = -4; i <= 4; i++) { g.moveTo(x + i * 6, y); g.lineTo(x + i * 6, y + h); g.moveTo(x - w, y + i * 6); g.lineTo(x + w, y + i * 6); } g.stroke(); }
function pattern(g, L, y0, y1) {
  if (L.pat === 'stripe') for (let x = -14; x <= 14; x += 7) { g.fillStyle = L.dark; g.fillRect(x - 1.6, y0, 3.2, y1 - y0); }
  if (L.pat === 'half') { g.fillStyle = L.dark; g.fillRect(0, y0, 30, y1 - y0); }
  if (L.pat === 'band') { g.fillStyle = L.trim; g.fillRect(-30, y0 + (y1 - y0) * 0.36, 60, 5.5); }
}
const text = (g, s, x, y, size, col) => { g.font = `${size}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };
function tail(g, L, x, y, t, k = 1) {
  const w = Math.sin(t * 5) * 0.22;
  g.save(); g.translate(x, y); g.scale(k, k);
  if (L.tail === 'tuft') { g.rotate(w); ln(g, [0, 0, 12, -4, 15, -15], 6.4); ln(g, [0, 0, 12, -4, 15, -15], 3.2, L.top); ell(g, 15.5, -18, 5, 6, 0.2); fs(g, L.dark, C.line, 1.7); }
  if (L.tail === 'pom') { g.rotate(w); for (const [r, c] of [[6.8, C.line], [5.2, L.belly]]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ell(g, Math.cos(a) * 2.6, Math.sin(a) * 2.6, r * 0.7, r * 0.7); g.fill(); } } }
  if (L.tail === 'feather') for (const d of [-0.5, 0, 0.5]) { g.save(); g.rotate(d + w * 0.6); ell(g, 0, -7, 3.6, 8); fs(g, d ? L.dark : L.top, C.line, 1.6); g.restore(); }
  if (L.tail === 'leaf') { g.rotate(0.5 + w); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-10, -8, 0, -18); g.quadraticCurveTo(10, -8, 0, 0); fs(g, L.dark, C.line, 1.7); ln(g, [0, -2, 0, -14], 1.3, '#cdeaa8'); }
  g.restore();
}

// 앞모습 몸통
function front(g, L, t, fx = 0, jig = 0) {
  const k = L.kind;
  if (L.suit) { L.suit.body(g, t, k === 'suit' ? fx : jig); return; }
  if (k === 'suit') {
    tail(g, L, 12, -17, t, 0.9);
    topPath(g, 11.5, 16.5, -37, -10); fs(g, L.top, C.line, 2.2);
    ell(g, 0, -20, 9.6, 9.6); fs(g, L.belly, null);
    return;
  }
  if (k === 'jacket') {
    topPath(g); fs(g, L.top, C.line, 2.2);
    g.beginPath(); g.moveTo(-4, -36); g.lineTo(0, -28); g.lineTo(4, -36); g.closePath(); fs(g, '#fff', null);
    ln(g, [0, -28, 0, -12], 1.4, C.crimsonDark);
    g.beginPath(); g.moveTo(-15.2, -17); g.quadraticCurveTo(0, -13, 15.2, -17); g.lineTo(14.9, -13); g.quadraticCurveTo(0, -9, -14.9, -13); g.closePath(); fs(g, L.trim, C.line, 1.4);
    text(g, 'K', -7.4, -24.6, 9.5, L.trim); for (const y of [-25, -20]) { ell(g, 2.6, y, 1.1, 1.1); fs(g, L.trim, null); }
    return;
  }
  if (k === 'kit') {
    rr(g, -13, -19, 26, 11, 4); fs(g, L.bot, C.line, 2.2); ln(g, [0, -13, 0, -9], 1.6);
    g.save(); topPath(g, 12, 14, -36, -16); g.fillStyle = L.top; g.fill(); g.clip(); pattern(g, L, -38, -12); g.restore();
    topPath(g, 12, 14, -36, -16); fs(g, null, C.line, 2.2);
    g.beginPath(); g.moveTo(-5, -36); g.lineTo(0, -31); g.lineTo(5, -36); g.closePath(); fs(g, L.trim, C.line, 1.2);
    if (L.pat !== 'band') text(g, '7', 0, -22.6, 11, L.pat === 'stripe' && L.dark === '#ffffff' ? '#3a6ea8' : '#fff');
    return;
  }
  if (k === 'uni') {
    skirt(g, 10, 14, -22, -9); fs(g, L.bot, C.line, 2.2);
    topPath(g, 10.5, 12.5, -35, -18); fs(g, L.top, C.line, 2.2);
    g.beginPath(); g.moveTo(-6, -35.5); g.lineTo(0, -23.5); g.lineTo(6, -35.5); g.closePath(); fs(g, '#fff', C.line, 1.3);
    g.beginPath(); g.moveTo(-7, -36); g.quadraticCurveTo(0, -31, 7, -36); g.quadraticCurveTo(0, -28.5, -7, -36); fs(g, L.scarf, C.line, 1.3);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(3.5, -32); g.quadraticCurveTo(3.5 + s * 5, -29, 4.5 + s * 4.5, -25); g.quadraticCurveTo(3.5 + s, -27, 3.5, -32); fs(g, L.scarf, C.line, 1.2); }
    ell(g, -7.8, -27, 1.6, 1.6); fs(g, L.trim, null);
    return;
  }
  if (k === 'dress') {
    skirt(g, 9, 17, -24, -8); fs(g, L.bot, C.line, 2.2); for (const [x, y] of [[-9, -13], [0, -16], [9, -13], [-4, -10], [5, -9.5]]) { ell(g, x, y, 1.3, 1.3); fs(g, '#fff', null); }
    topPath(g, 10, 10.5, -35.5, -22); fs(g, L.top, C.line, 2.2);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -35); g.quadraticCurveTo(s * 9, -36, s * 8, -30); g.quadraticCurveTo(s * 3, -28, 0, -33); fs(g, '#fff', C.line, 1.2); }
    return;
  }
  if (k === 'knit') {
    g.save(); skirt(g, 11, 15, -22, -9); g.fillStyle = L.bot; g.fill(); g.clip(); check(g, 0, -22, 18, 16, 'rgba(255,240,214,.75)'); g.restore(); skirt(g, 11, 15, -22, -9); fs(g, null, C.line, 2.2);
    topPath(g, 11.5, 13.5, -36, -18); fs(g, L.top, C.line, 2.2); rr(g, -7, -37.5, 14, 5.4, 2.6); fs(g, L.top, C.line, 1.5);
    for (const x of [-6, 0, 6]) ln(g, [x, -30, x, -20], 1.3, L.trim);
    return;
  }
  if (k === 'denim') {
    topPath(g, 11, 13, -36, -20); g.save(); g.fillStyle = L.top; g.fill(); g.clip(); g.fillStyle = L.trim; for (let y = -35; y < -20; y += 5.4) g.fillRect(-20, y, 40, 2.7); g.restore(); topPath(g, 11, 13, -36, -20); fs(g, null, C.line, 2.2);
    topPath(g, 9, 14, -28, -10); fs(g, L.bot, C.line, 2.2); for (const s of [-1, 1]) { ln(g, [s * 7, -28, s * 7.5, -35], 4.4); ln(g, [s * 7, -28, s * 7.5, -35], 2.4, L.bot); ell(g, s * 7, -27, 1.4, 1.4); fs(g, '#ffd84d', C.line, 0.8); }
    rr(g, -5, -25, 10, 7, 2.2); fs(g, '#8db4e6', C.line, 1.3);
    return;
  }
  if (k === 'hanbok') {
    skirt(g, 9.5, 18, -28, -5); fs(g, L.bot, C.line, 2.2); for (const x of [-8, 0, 8]) ln(g, [x * 0.6, -24, x, -7], 1.2, '#ffb0b8');
    topPath(g, 10.5, 12, -36, -26); fs(g, L.top, C.line, 2.2); ln(g, [-5, -36, 1.5, -29, 6, -36], 2, '#fff');
    ln(g, [2, -29, 5, -22, 3, -14], 3.8); ln(g, [2, -29, 5, -22, 3, -14], 2.2, L.trim); ell(g, 2, -29, 2.4, 1.8); fs(g, L.trim, C.line, 1.1);
    return;
  }
  // coat
  skirt(g, 11.5, 16.5, -36, -8); fs(g, L.top, C.line, 2.2); ln(g, [0, -30, 0, -7], 1.4, '#5aa898'); ln(g, [-15.4, -9.6, 0, -6, 15.4, -9.6], 3.4, '#fff');
  for (const y of [-24, -17]) for (const s of [-1, 1]) { ell(g, s * 4, y, 1.5, 1.5); fs(g, '#fff', C.line, 0.9); }
  rr(g, -10, -38, 20, 7.4, 3.6); fs(g, '#fff', C.line, 1.7); rr(g, 3, -33, 6.4, 11, 2.6); fs(g, '#fff', C.line, 1.5);
}

// 뒷모습: 엉덩이를 쏙 내밀고 뒤돌아봐요
function bum(g, L, t, sq) {
  const k = L.kind;
  // 등
  g.save();
  topPath(g, 10, 15, -47, -28); g.fillStyle = L.top; g.fill(); g.clip(); if (k === 'kit') pattern(g, L, -48, -24); if (k === 'denim') { g.fillStyle = L.trim; for (let y = -47; y < -26; y += 5.4) g.fillRect(-20, y, 40, 2.7); } g.restore();
  topPath(g, 10, 15, -47, -28); fs(g, null, C.line, 2.2);
  g.translate(0, -23); g.scale(1 + sq * 0.1, 1 - sq * 0.08);
  const B = (rx = 21, ry = 16.5) => { g.beginPath(); g.moveTo(-rx * 0.72, -ry * 0.86); g.bezierCurveTo(-rx * 1.18, -ry * 0.55, -rx * 1.2, ry * 0.75, -rx * 0.55, ry * 0.95); g.quadraticCurveTo(0, ry * 1.12, rx * 0.55, ry * 0.95); g.bezierCurveTo(rx * 1.2, ry * 0.75, rx * 1.18, -ry * 0.55, rx * 0.72, -ry * 0.86); g.quadraticCurveTo(0, -ry * 1.12, -rx * 0.72, -ry * 0.86); g.closePath(); };
  if (k === 'suit') {
    B(); fs(g, L.bot, C.line, 2.3); ell(g, -10, -6, 5, 3, -0.6); fs(g, 'rgba(255,255,255,.35)', null);
    tail(g, L, 0, -3, t, 1.15);
  } else if (['jacket', 'kit', 'denim', 'crop'].includes(k)) {
    B(); fs(g, L.bot, C.line, 2.3);
    if (k === 'kit') { for (const s of [-1, 1]) ln(g, [s * 19, -8, s * 21.5, 2, s * 14, 12], 2.6, L.top); ln(g, [0, 6, 0, 15], 1.8); text(g, '7', 10, -3, 11, L.bot === '#ffffff' ? L.top : '#fff'); }
    else { // 뒷주머니와 반창고
      const d = k === 'crop' || k === 'denim' ? '#4f7cbc' : '#43547d';
      ln(g, [0, 4, 0, 15], 1.7, d);
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -7); g.lineTo(s * 15, -8); g.lineTo(s * 15, 1); g.lineTo(s * 10, 4.4); g.lineTo(s * 5.4, 1.4); g.closePath(); fs(g, 'rgba(255,255,255,.14)', d, 1.7); }
      heart(g, 10.2, -2.6, 2.3); fs(g, '#ff8a98', null);
    }
    if (k === 'crop') { rr(g, -14.5, -18.5, 29, 6, 3); fs(g, C.skin, C.line, 1.8); }
    if (k === 'jacket') { rr(g, -15.5, -18.5, 31, 6.5, 3); fs(g, L.trim, C.line, 1.8); ln(g, [-14, -15.2, 14, -15.2], 1.4, L.top); }
    if (k === 'denim') for (const s of [-1, 1]) ln(g, [s * 8, -15, s * 3, -25], 3, L.bot);
  } else { // 치마: 동그란 종 모양
    const o = k === 'dress' || k === 'hanbok' ? 23.5 : 21.5;
    const bell = () => { g.beginPath(); g.moveTo(-14, -15); g.bezierCurveTo(-o * 1.05, -10, -o * 1.1, 4, -o, 12.5); g.quadraticCurveTo(-o * 0.5, 17.5, 0, 16.5); g.quadraticCurveTo(o * 0.5, 17.5, o, 12.5); g.bezierCurveTo(o * 1.1, 4, o * 1.05, -10, 14, -15); g.closePath(); };
    g.save(); bell(); g.fillStyle = L.bot; g.fill(); g.clip();
    if (k === 'knit') check(g, 0, -16, 28, 40, 'rgba(255,240,214,.75)');
    if (k === 'dress') for (const [x, y] of [[-14, 0], [-7, 9], [0, 1], [8, 9], [14, 0], [-16, 11], [17, 11], [0, 13]]) { ell(g, x, y, 1.6, 1.6); fs(g, '#fff', null); }
    if (k === 'hanbok') for (const x of [-13, -4.5, 4.5, 13]) ln(g, [x * 0.7, -12, x, 16], 1.4, '#ffb0b8');
    if (k === 'coat') { g.fillStyle = '#fff'; g.fillRect(-30, 9, 60, 12); }
    g.restore(); bell(); fs(g, null, C.line, 2.3);
    ell(g, -11, -5, 5, 2.6, -0.6); fs(g, 'rgba(255,255,255,.28)', null);
    if (k === 'uni') { ln(g, [0, 8, 0, 15.5], 1.6); ln(g, [-14, -14.6, 0, -12.4, 14, -14.6], 2.6, L.trim); }
    if (k === 'dress' || k === 'hanbok' || k === 'coat') { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -11); g.quadraticCurveTo(s * 9, -19, s * 12, -11); g.quadraticCurveTo(s * 9, -4, 0, -11); fs(g, k === 'dress' ? '#ff5f74' : L.trim, C.line, 1.5); } ell(g, 0, -11, 2.6, 2.6); fs(g, k === 'dress' ? '#ff5f74' : L.trim, C.line, 1.4); }
  }
}

// 게임마다 다른 모자 (공용 그림에 없는 것만)
function hatExtra(g, who, id, R) {
  if (who !== 'crew') return;
  if (id === 'knit') { ell(g, -R * 0.12, -R * 1.02, R * 0.86, R * 0.4, -0.14); fs(g, '#c65b4e', C.line, R * 0.085); ell(g, -R * 0.3, -R * 1.14, R * 0.26, R * 0.09, -0.2); fs(g, 'rgba(255,255,255,.35)', null); ln(g, [-R * 0.08, -R * 1.4, -R * 0.02, -R * 1.56], R * 0.14, C.line); }
  if (id === 'bear') { for (const s of [-1, 1]) { ell(g, s * R * 0.72, -R * 0.98, R * 0.31, R * 0.31); fs(g, '#b98563', C.line, R * 0.085); ell(g, s * R * 0.72, -R * 0.95, R * 0.16, R * 0.16); fs(g, '#f3d9bd', null); } ln(g, [-R * 0.92, -R * 0.62, 0, -R * 1.22, R * 0.92, -R * 0.62], R * 0.24); ln(g, [-R * 0.92, -R * 0.62, 0, -R * 1.22, R * 0.92, -R * 0.62], R * 0.13, '#b98563'); }
  if (id === 'coat') { ln(g, [-R * 0.98, -R * 0.2, 0, -R * 2.0, R * 0.98, -R * 0.2], R * 0.17); ln(g, [-R * 0.98, -R * 0.2, 0, -R * 2.0, R * 0.98, -R * 0.2], R * 0.08, '#fff'); for (const s of [-1, 1]) for (const [q, c] of [[0.34, C.line], [0.27, '#fff']]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ell(g, s * R * 1.0 + Math.cos(a) * R * 0.1, R * 0.05 + Math.sin(a) * R * 0.1, R * q * 0.8, R * q * 0.8); g.fill(); } } }
}
// 색이 바뀌는 얼굴: red 참는 중, sick 냄새
export function head(g, who, R, o = {}) {
  (who === 'man' ? manHead : crewHead)(g, R, { ...o, wear: o.wear || '' });
  hatExtra(g, who, o.wear, R);
  const X = (o.fx || 0) * R * 0.19;
  for (const [a, col] of [[o.red, '255,70,70'], [o.sick, '110,190,90']]) if (a > 0) {
    g.save(); const gr = g.createRadialGradient(X, R * 0.4, R * 0.1, X, R * 0.35, R * 0.8); gr.addColorStop(0, `rgba(${col},${0.42 * a})`); gr.addColorStop(1, `rgba(${col},0)`);
    ell(g, X, R * 0.32, R * 0.86, R * 0.54); g.fillStyle = gr; g.fill(); g.restore();
  }
  if (o.cheeks) for (const s of [-1, 1]) { ell(g, X + s * R * 0.62, R * 0.5, R * 0.3, R * 0.26); fs(g, '#ffc9bd', C.line, R * 0.07); ell(g, X + s * R * 0.7, R * 0.4, R * 0.07, R * 0.045, s * 0.5); fs(g, '#fff', null); }
}
export function clothespin(g, x, y, s = 1, rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  for (const d of [-1, 1]) { g.beginPath(); g.moveTo(d * 1, -10); g.lineTo(d * 6.4, -10); g.lineTo(d * 5, 3); g.lineTo(d * 3.6, 10); g.lineTo(d * 0.6, 10); g.closePath(); fs(g, d < 0 ? '#ffd84d' : '#ffc42e', C.line, 1.8); }
  rr(g, -6.4, -3.4, 12.8, 4, 2); fs(g, '#fff', C.line, 1.5);
  g.restore();
}

// 피하는 사람 (앞모습). p: {who, wear, t, moving, walk, fx, mood, hold, pin, blink}
export function drawDodger(g, p) {
  const L = lookOf(p.who, p.wear), t = p.t || 0, mv = p.moving, w = p.walk || 0, m = p.mood || '', man = p.who === 'man';
  const hop = mv ? Math.abs(Math.sin(w)) * 3 : m === 'win' ? Math.abs(Math.sin(t * 7)) * 6 : Math.sin(t * 3) * 0.8, tilt = m === 'sick' ? Math.sin(t * 6) * 0.08 : mv ? Math.sin(w) * 0.05 : 0;
  g.save(); g.rotate(tilt);
  legs(g, L, w, mv, L.kind === 'hanbok' ? 5 : 6.4, -13);
  g.translate(0, -hop);
  const hold = p.hold, up = m === 'win' || (m === 'scared' && mv);
  const la = hold ? 0.5 : up ? 2.05 + Math.sin(t * 20) * 0.3 : mv ? Math.sin(w) * 0.7 + 0.35 : 0.35;
  const ra = hold ? -1.9 + Math.sin(t * 22) * 0.4 : up ? -2.05 - Math.sin(t * 20 + 1.3) * 0.3 : mv ? Math.sin(w) * 0.7 - 0.35 : -0.35;
  if (!up) { arm(g, -12, -31, la, 9, L); if (!hold) arm(g, 12, -31, ra, 9, L); }
  front(g, L, t, p.fx || 0, mv ? Math.sin(w * 2) : 0);
  if (up) { arm(g, -12, -30, la, 13, L); arm(g, 12, -30, ra, 13, L); } else if (hold) arm(g, 12, -30, ra, 13, L);
  const face = hold ? { eye: 'squeeze', mo: 'o', cheeks: 1 }
    : m === 'win' ? { eye: 'happy', mo: man ? 'open' : 'tongue' } : m === 'sick' ? { eye: 'dizzy', mo: 'eek', sick: 1 } : m === 'sad' ? { eye: 'cry', mo: 'sad', sick: 0.5 }
    : m === 'scared' ? { eye: 'scared', mo: 'eek' } : m === 'happy' ? { eye: 'happy', mo: 'smile' } : m === 'chew' ? { eye: 'happy', mo: 'chew', chew: 1, puff: 1 } : { eye: 'normal', mo: man ? 'cat' : 'smile' };
  g.translate((p.fx || 0) * 1.5, -55); g.rotate(-tilt * 1.4);
  head(g, p.who, 23, { ...face, wear: p.wear, fx: p.fx || 0, blink: p.blink, t: mv ? t : t * 0.3, puff: face.puff || 0.2 });
  if (p.pin) clothespin(g, (p.fx || 0) * 4.4, 10.5, 0.74, Math.sin(t * 8) * 0.08);
  if (hold) { // 코 막기
    const x = (p.fx || 0) * 4.2; ln(g, [-15, 27, -14, 14, x - 2, 9], 9.4); ln(g, [-15, 27, -14, 14, x - 2, 9], 6, L.kind === 'kit' || L.kind === 'crop' ? C.skin : L.arm);
    ell(g, x, 7.4, 5, 4.6); fs(g, L.paw || C.skin, C.line, 1.8); ln(g, [x - 1.6, 4.4, x - 1, 8], 1.3); ln(g, [x + 1.6, 4.4, x + 1.6, 8], 1.3);
  }
  g.restore();
}

// 뀌는 사람 (뒤돌아보는 뒷모습). p: {who, wear, t, moving, walk, fx, gas, kick, mood, blink}
export function drawPuffer(g, p) {
  const L = lookOf(p.who, p.wear), t = p.t || 0, w = p.walk || 0, gas = p.gas || 0, kick = p.kick || 0, m = p.mood || '', man = p.who === 'man';
  const strain = clamp((gas - 0.4) / 0.6, 0, 1), sh = strain > 0.5 ? Math.sin(t * 46) * strain * 1.1 : 0;
  g.save(); g.translate(sh, 0);
  legs(g, L, w, p.moving, 9, -12);
  const hop = p.moving ? Math.abs(Math.sin(w)) * 2.4 : 0, wig = kick > 0 ? 0 : Math.sin(t * (4 + strain * 6)) * (1.2 + strain * 1.6);
  g.translate(0, -hop - kick * 5);
  // 얼굴이 먼저 (몸보다 뒤쪽)
  const face = m === 'sad' ? { eye: 'cry', mo: 'sad' } : m === 'win' ? { eye: 'happy', mo: man ? 'open' : 'tongue' } : kick > 0.05 ? { eye: 'happy', mo: man ? 'open' : 'smile' }
    : gas > 0.93 ? { eye: 'squeeze', mo: 'eek', red: 1, cheeks: 1 } : strain > 0.35 ? { eye: 'squeeze', mo: 'eek', red: strain } : { eye: 'normal', mo: man ? 'cat' : 'smile' };
  const up = m === 'win' || kick > 0.35;
  g.save(); g.translate((p.fx || 0) * 3 + 1, -64 + strain * 2); g.rotate(0.07 + Math.sin(t * 2) * 0.03); head(g, p.who, 22.5, { ...face, wear: p.wear, fx: clamp((p.fx || 0) * 0.6 + 0.12, -1, 1), fy: 0.7, blink: p.blink, t: p.moving ? t : t * 0.3, puff: 0.2 }); g.restore();
  for (const s of [-1, 1]) up ? arm(g, s * 12, -42, s * -2.2 + Math.sin(t * 18) * 0.15, 12, L) : arm(g, s * 13, -42, s * (-0.95 - strain * 0.15), 8.5, L);
  g.translate(wig, 0);
  bum(g, L, t, kick > 0 ? -kick * 1.6 : strain * 1.1 + Math.sin(t * 5) * 0.2);
  g.restore();
}
