// 평소 옷 그림: 뽀글이의 축구 유니폼 6벌과 여자친구의 외출복 6벌. outfits.js가 불러서 동물 옷, 승무원 유니폼과 함께 내보내요.
// 좌표계는 art.js와 같아요. 실제 구단 로고나 상표는 넣지 않고 등번호 7만 달아요.
import { C, ell, fs, rr, line } from './art.js';

const TAU = Math.PI * 2, SKIN = '#ffe3cf'; // art.js와 서로 불러서, 처음 읽을 때는 C를 쓸 수 없어요
const top = (g, a, b, y0, y1) => { g.beginPath(); g.moveTo(-a, y0); g.quadraticCurveTo(-b - 2, (y0 + y1) / 2, -b, y1); g.quadraticCurveTo(0, y1 + 4, b, y1); g.quadraticCurveTo(b + 2, (y0 + y1) / 2, a, y0); g.closePath(); };
const skirt = (g, a, b, y0, y1) => { g.beginPath(); g.moveTo(-a, y0); g.quadraticCurveTo(-b - 1, (y0 + y1) / 2, -b, y1); g.quadraticCurveTo(0, y1 + 4, b, y1); g.quadraticCurveTo(b + 1, (y0 + y1) / 2, a, y0); g.closePath(); };

// ───────────────────────── 축구 유니폼 ─────────────────────────
// [몸 색, 포인트, 무늬, 무늬 색, 바지]
const KIT = {
  red: ['#e5484d', '#ffffff', '', '', '#ffffff'], blue: ['#3f7be0', '#ffd84d', 'stripe', '#2f62bd', '#ffffff'], green: ['#35a667', '#ffffff', 'band', '#ffffff', '#ffffff'],
  yellow: ['#ffd23f', '#2f8f5b', '', '', '#2f8f5b'], purple: ['#8a63d2', '#ffffff', 'half', '#ffc2dd', '#ffffff'],
};
// 하늘 유니폼: 진한 하늘색에서 아래로 갈수록 연한 회하늘색으로 번지고, 목선과 소매 끝은 하얘요 (사용자가 보내 준 사진 느낌). 팀 이름, 로고, 스폰서 글자는 넣지 않아요
// 어디야?(where/js/art.js)와 방구 피하기(fart/js/chars.js)도 이 색을 같이 써요
export const FADE = { top: '#5c96d9', mid: '#79ace2', low: '#d3e3f1', trim: '#f3f8fd', shoe: '#33415f' };
export const fade = (g, y0, y1) => { const c = g.createLinearGradient(0, y0, 0, y1); c.addColorStop(0, FADE.top); c.addColorStop(0.42, FADE.mid); c.addColorStop(1, FADE.low); return c; };
const skyKit = {
  leg: SKIN, sock: FADE.mid, shoe: FADE.shoe, sleeve: FADE.top, hand: SKIN, short: FADE.trim, // short에 색을 적으면 소매 끝단이 그 색이에요
  body(g) {
    rr(g, -13, -19, 26, 11, 4); fs(g, '#fff', C.line, 2.2); line(g, [0, -13, 0, -9], 1.6); for (const s of [-1, 1]) line(g, [s * 10.6, -15, s * 10.8, -9.8], 1.6, FADE.mid);
    g.save(); top(g, 12, 14, -36, -16); g.fillStyle = fade(g, -35, -15); g.fill(); g.clip();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 16, -31); g.quadraticCurveTo(s * 11, -27, s * 12.4, -20); g.lineTo(s * 18, -20); g.closePath(); fs(g, 'rgba(243,248,253,.7)', null); } // 겨드랑이 옆선
    g.restore(); top(g, 12, 14, -36, -16); fs(g, null, C.line, 2.2);
    g.beginPath(); g.moveTo(-6.4, -36.6); g.quadraticCurveTo(0, -28.4, 6.4, -36.6); g.closePath(); fs(g, FADE.trim, C.line, 1.1); g.beginPath(); g.moveTo(-3.8, -36.6); g.quadraticCurveTo(0, -32.2, 3.8, -36.6); g.closePath(); fs(g, SKIN, null);
    g.font = '11.5px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('7', 0, -23.6);
  },
};
// 쫄쫄이 내복: 위아래 다 까맣고 몸에 착 붙는 얇은 내복에 맨발. 편해서 잘 돌아다녀요 (사용자 요청)
export const SNUG = { col: '#35323c', sheen: '#6d687a', seam: '#524d5c' };
const naebok = {
  boots: true, leg: SNUG.col, shoe: SKIN, sleeve: SNUG.col, hand: SKIN, // boots: 누워 있을 때 사람 발로 보여요
  body(g) {
    g.beginPath(); g.moveTo(-10.6, -21); g.quadraticCurveTo(-13, -14, -11.4, -7.4); g.lineTo(-2.2, -7); g.lineTo(0, -10.6); g.lineTo(2.2, -7); g.lineTo(11.4, -7.4); g.quadraticCurveTo(13, -14, 10.6, -21); g.closePath(); fs(g, SNUG.col, C.line, 2.2);
    top(g, 10.8, 11.8, -36, -18.4); fs(g, SNUG.col, C.line, 2.2);
    line(g, [-11, -18.6, 0, -15.2, 11, -18.6], 1.2, SNUG.sheen); // 바지 허리선
    line(g, [-7.6, -31.4, -9.4, -26.4, -8.6, -21.6], 1.5, SNUG.sheen); line(g, [8.4, -14.6, 9.4, -11.6, 8.8, -9.4], 1.3, SNUG.sheen); line(g, [-8.4, -14.6, -9.4, -11.6, -8.8, -9.4], 1.3, SNUG.sheen); // 착 붙어서 반들반들
    g.beginPath(); g.moveTo(-5.8, -36.6); g.quadraticCurveTo(0, -29.4, 5.8, -36.6); g.closePath(); fs(g, SKIN, SNUG.sheen, 1.7);
  },
};
export function kitOf(kind) {
  if (kind === 'sky') return skyKit;
  if (kind === 'naebok') return naebok;
  const K = KIT[kind];
  if (!K) return null;
  const [col, trim, pat, pc, pants] = K;
  return {
    leg: SKIN, shoe: '#4a4550', sleeve: col, hand: SKIN, short: true,
    body(g) {
      rr(g, -13, -19, 26, 11, 4); fs(g, pants, C.line, 2.2); line(g, [0, -13, 0, -9], 1.6);
      g.save(); top(g, 12, 14, -36, -16); g.fillStyle = col; g.fill(); g.clip(); g.fillStyle = pc;
      if (pat === 'stripe') for (let x = -14; x <= 14; x += 7) g.fillRect(x - 1.6, -38, 3.2, 26);
      if (pat === 'half') g.fillRect(0, -38, 30, 26);
      if (pat === 'band') g.fillRect(-30, -28.6, 60, 5.5);
      g.restore();
      top(g, 12, 14, -36, -16); fs(g, null, C.line, 2.2);
      g.beginPath(); g.moveTo(-5, -36); g.lineTo(0, -31); g.lineTo(5, -36); g.closePath(); fs(g, trim, C.line, 1.2);
      if (pat !== 'band') { g.font = '11px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('7', 0, -22.6); }
    },
  };
}

// ───────────────────────── 여자친구 외출복 ─────────────────────────
export const LADY = { dress: '#e2d7c5', cardi: '#cabaa0', fold: '#c0b198', light: '#f6f0e5', strap: '#c9824e' }; // 미시룩 색. 방구 피하기(fart/js/chars.js)도 같이 써요
export const sandal = (g, x, y, s, col) => { line(g, [x + s * 0.8 - 4.4, y + 0.3, x + s * 0.8, y + 1.5, x + s * 0.8 + 4.4, y + 0.3], 2.3, col); }; // 발등에 걸치는 샌들 끈
const DAY = {
  dress: { sleeve: '#ff9fb2', hand: SKIN, shoe: '#ff5f74', leg: '#f6cdb6', short: true, body(g) { // 분홍 원피스
    skirt(g, 9, 17, -24, -8); fs(g, '#ff9fb2', C.line, 2.2);
    for (const [x, y] of [[-9, -13], [0, -16], [9, -13], [-4, -10], [5, -9.5]]) { ell(g, x, y, 1.3, 1.3); fs(g, '#fff', null); }
    top(g, 10, 10.5, -35.5, -22); fs(g, '#ff9fb2', C.line, 2.2);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -35); g.quadraticCurveTo(s * 9, -36, s * 8, -30); g.quadraticCurveTo(s * 3, -28, 0, -33); fs(g, '#fff', C.line, 1.2); }
  } },
  knit: { sleeve: '#fff0d6', hand: SKIN, shoe: '#8a4a3c', leg: '#6b5160', body(g) { // 크림 니트와 체크치마
    g.save(); skirt(g, 11, 15, -22, -9); g.fillStyle = '#c65b4e'; g.fill(); g.clip(); g.strokeStyle = 'rgba(255,240,214,.75)'; g.lineWidth = 1.5; g.beginPath();
    for (let i = -3; i <= 3; i++) { g.moveTo(i * 6, -24); g.lineTo(i * 6, -4); g.moveTo(-18, -22 + i * 6); g.lineTo(18, -22 + i * 6); }
    g.stroke(); g.restore(); skirt(g, 11, 15, -22, -9); fs(g, null, C.line, 2.2);
    top(g, 11.5, 13.5, -36, -18); fs(g, '#fff0d6', C.line, 2.2); rr(g, -7, -37.5, 14, 5.4, 2.6); fs(g, '#fff0d6', C.line, 1.5);
    for (const x of [-6, 0, 6]) line(g, [x, -30, x, -20], 1.3, '#e9d3ac');
  } },
  denim: { sleeve: '#ffe27a', hand: SKIN, shoe: '#fff', leg: '#6f9bd8', body(g) { // 멜빵바지와 줄무늬 티
    top(g, 11, 13, -36, -20); g.save(); g.fillStyle = '#fff'; g.fill(); g.clip(); g.fillStyle = '#ffe27a'; for (let y = -35; y < -20; y += 5.4) g.fillRect(-20, y, 40, 2.7); g.restore(); top(g, 11, 13, -36, -20); fs(g, null, C.line, 2.2);
    top(g, 9, 14, -28, -10); fs(g, '#6f9bd8', C.line, 2.2);
    for (const s of [-1, 1]) { line(g, [s * 7, -28, s * 7.5, -35], 4.4); line(g, [s * 7, -28, s * 7.5, -35], 2.4, '#6f9bd8'); ell(g, s * 7, -27, 1.4, 1.4); fs(g, '#ffd84d', C.line, 0.8); }
    rr(g, -5, -25, 10, 7, 2.2); fs(g, '#8db4e6', C.line, 1.3);
  } },
  bear: { sleeve: '#b98563', hand: '#f3d9bd', shoe: '#8d6044', leg: '#b98563', body(g, t) { // 곰돌이 후드
    ell(g, 15, -16 + Math.sin(t * 5), 4.4, 4.4); fs(g, '#f3d9bd', C.line, 1.8);
    top(g, 11.5, 16.5, -37, -10); fs(g, '#b98563', C.line, 2.2); ell(g, 0, -20, 9.6, 9.6); fs(g, '#f3d9bd', null);
    for (const s of [-1, 1]) line(g, [s * 3.4, -35, s * 4, -28], 1.5, '#fff3df');
  } },
  hanbok: { sleeve: '#fff3c9', hand: SKIN, shoe: '#e0403f', leg: '#fff', body(g) { // 한복
    skirt(g, 9.5, 18, -28, -5); fs(g, '#ff7d8c', C.line, 2.2); for (const x of [-8, 0, 8]) line(g, [x * 0.6, -24, x, -7], 1.2, '#ffb0b8');
    top(g, 10.5, 12, -36, -26); fs(g, '#fff3c9', C.line, 2.2); line(g, [-5, -36, 1.5, -29, 6, -36], 2, '#fff');
    line(g, [2, -29, 5, -22, 3, -14], 3.8); line(g, [2, -29, 5, -22, 3, -14], 2.2, '#e0403f'); ell(g, 2, -29, 2.4, 1.8); fs(g, '#e0403f', C.line, 1.1);
  } },
  coat: { sleeve: '#7fcfc0', hand: '#fff', shoe: '#8a5a44', leg: '#6b5160', body(g) { // 겨울 코트
    skirt(g, 11.5, 16.5, -36, -8); fs(g, '#7fcfc0', C.line, 2.2); line(g, [0, -30, 0, -7], 1.4, '#5aa898'); line(g, [-15.4, -9.6, 0, -6, 15.4, -9.6], 3.4, '#fff');
    for (const y of [-24, -17]) for (const s of [-1, 1]) { ell(g, s * 4, y, 1.5, 1.5); fs(g, '#fff', C.line, 0.9); }
    rr(g, -10, -38, 20, 7.4, 3.6); fs(g, '#fff', C.line, 1.7); rr(g, 3, -33, 6.4, 11, 2.6); fs(g, '#fff', C.line, 1.5);
  } },
  lady: { sleeve: LADY.cardi, hand: SKIN, shoe: SKIN, strap: LADY.strap, leg: '#f6cdb6', body(g) { // 미시룩: 발목까지 똑 떨어지는 무지 롱 원피스에 같은 색 짧은 가디건, 체인 가방, 샌들 (사용자가 보내 준 사진 느낌). 노출이나 몸매 강조 없이 우아하게 그려요
    const cut = () => { g.beginPath(); g.moveTo(-9.6, -36); g.quadraticCurveTo(-11.2, -29, -9.6, -23); g.bezierCurveTo(-11.4, -16, -11.2, -10, -12.2, -5.4); g.quadraticCurveTo(0, -2.6, 12.2, -5.4); g.bezierCurveTo(11.2, -10, 11.4, -16, 9.6, -23); g.quadraticCurveTo(11.2, -29, 9.6, -36); g.closePath(); };
    g.save(); cut(); g.fillStyle = LADY.dress; g.fill(); g.clip(); line(g, [12, -24, 10.6, -14, 11.4, -2], 4, LADY.fold); g.restore();
    line(g, [-4.6, -20, -5.6, -13, -5.2, -7], 1.2, LADY.fold); line(g, [3.6, -17, 4.6, -11, 4.2, -6.4], 1.2, LADY.fold); line(g, [-8.6, -19, -9.2, -13, -9, -8.6], 1.4, LADY.light); // 길게 떨어지는 주름
    cut(); fs(g, null, C.line, 2.2);
    g.beginPath(); g.moveTo(-5.4, -36.6); g.quadraticCurveTo(0, -30.6, 5.4, -36.6); g.closePath(); fs(g, SKIN, LADY.fold, 1.4);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -36.4); g.quadraticCurveTo(s * 4.6, -28, s * 7, -22.4); g.quadraticCurveTo(s * 9.6, -21.4, s * 11.6, -22.6); g.quadraticCurveTo(s * 12.6, -30, s * 9.8, -36.2); g.closePath(); fs(g, LADY.cardi, C.line, 1.7); } // 짧은 가디건
    line(g, [-8, -35, -11.6, -26, -13, -17], 2.8); g.save(); g.setLineDash([1.6, 1.5]); line(g, [-8, -35, -11.6, -26, -13, -17], 1.5, '#f2dc9a'); g.restore(); // 체인 가방. 보조배터리(오른쪽 허리)와 겹치지 않게 왼쪽에 메요
    rr(g, -19, -17.6, 11.4, 8.6, 2.8); fs(g, '#fff7e6', C.line, 1.8); line(g, [-18, -14.4, -13.3, -12.4, -8.6, -14.4], 1.1, '#d9c7a4'); ell(g, -13.3, -12.6, 1.2, 1.2); fs(g, '#ffd66b', C.line, 0.7);
  } },
};
export const dayOf = (kind) => DAY[kind] || null;
// 외출복에 딸린 모자와 머리 장식. 얼굴 가운데가 원점
export function dayHat(g, R, kind) {
  if (kind === 'knit') { // 베레모
    ell(g, -R * 0.12, -R * 1.02, R * 0.86, R * 0.4, -0.14); fs(g, '#c65b4e', C.line, R * 0.085); ell(g, -R * 0.3, -R * 1.14, R * 0.26, R * 0.09, -0.2); fs(g, 'rgba(255,255,255,.35)', null);
    line(g, [-R * 0.08, -R * 1.4, -R * 0.02, -R * 1.56], R * 0.14);
  }
  if (kind === 'bear') { // 곰 귀 머리띠
    for (const s of [-1, 1]) { ell(g, s * R * 0.72, -R * 0.98, R * 0.31, R * 0.31); fs(g, '#b98563', C.line, R * 0.085); ell(g, s * R * 0.72, -R * 0.95, R * 0.16, R * 0.16); fs(g, '#f3d9bd', null); }
    line(g, [-R * 0.92, -R * 0.62, 0, -R * 1.22, R * 0.92, -R * 0.62], R * 0.24); line(g, [-R * 0.92, -R * 0.62, 0, -R * 1.22, R * 0.92, -R * 0.62], R * 0.13, '#b98563');
  }
  if (kind === 'lady') for (const s of [-1, 1]) { // 달랑이는 진주 귀걸이
    ell(g, s * R * 1.0, R * 0.36, R * 0.055, R * 0.055); fs(g, '#ffd66b', C.line, R * 0.045); ell(g, s * R * 1.02, R * 0.54, R * 0.115, R * 0.125); fs(g, '#fffdf6', C.line, R * 0.055);
  }
  if (kind === 'coat') { // 털 귀마개
    line(g, [-R * 0.98, -R * 0.2, 0, -R * 2.0, R * 0.98, -R * 0.2], R * 0.17); line(g, [-R * 0.98, -R * 0.2, 0, -R * 2.0, R * 0.98, -R * 0.2], R * 0.08, '#fff');
    for (const s of [-1, 1]) for (const [q, c] of [[0.34, C.line], [0.27, '#fff']]) { g.fillStyle = c; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ell(g, s * R * 1.0 + Math.cos(a) * R * 0.1, R * 0.05 + Math.sin(a) * R * 0.1, R * q * 0.8, R * q * 0.8); g.fill(); } }
  }
}
