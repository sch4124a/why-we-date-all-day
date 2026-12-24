// 손잡고 다니는 두 사람. 얼굴과 옷은 공용 그림을 쓰고, 자세와 표정은 여기서 자유롭게 정해요.
import { C, ell, fs, rr, line, heart, star, legs, arm, varsity, redJacket, manHead, crewHead, shadow } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { drawItem } from './food.js';

// ───────── 이 게임에서 처음 나온 옷 ─────────
const JERSEY = {
  red: { c: '#e8413c', d: '#b92c33', n: '7', sh: '#fff', trim: '#fff' },
  blue: { c: '#3f7fd6', d: '#2b5ca3', n: '10', sh: '#fff', trim: '#ffe27a' },
  yellow: { c: '#ffd23f', d: '#3f9e5b', n: '11', sh: '#3f7fd6', trim: '#3f9e5b' },
};
function jersey(k) {
  const J = JERSEY[k];
  return { sleeve: J.c, hand: C.skin, leg: '#fff', shoe: J.d, body(g) {
    g.beginPath(); g.moveTo(-13.5, -18); g.lineTo(-14.6, -8.6); g.quadraticCurveTo(-7, -6.6, -1.4, -8); g.lineTo(0, -11); g.lineTo(1.4, -8); g.quadraticCurveTo(7, -6.6, 14.6, -8.6); g.lineTo(13.5, -18); g.closePath(); fs(g, J.sh, C.line, 2);
    g.beginPath(); g.moveTo(-12, -36); g.quadraticCurveTo(-16.4, -24, -15, -14.6); g.quadraticCurveTo(0, -11, 15, -14.6); g.quadraticCurveTo(16.4, -24, 12, -36); g.closePath(); fs(g, J.c, C.line, 2.2);
    g.save(); g.clip(); for (const s of [-1, 1]) { line(g, [s * 12.4, -36, s * 15.6, -25, s * 13, -12], 2.2, J.trim); } g.restore();
    g.beginPath(); g.moveTo(-5, -36.4); g.lineTo(0, -30.6); g.lineTo(5, -36.4); g.closePath(); fs(g, J.trim, C.line, 1.2);
    g.font = '12px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = J.trim === '#3f9e5b' ? J.trim : '#fff'; g.fillText(J.n, 0, -21.4);
  } };
}
const CASUAL = {
  dress: { sleeve: '#fff', hand: C.skin, leg: '#f6cdb6', shoe: '#ff9db0', body(g) { // 꽃무늬 원피스
    g.beginPath(); g.moveTo(-10.5, -35); g.quadraticCurveTo(-13.5, -26, -11, -20); g.quadraticCurveTo(-18.5, -13, -18, -8.6); g.quadraticCurveTo(0, -4.6, 18, -8.6); g.quadraticCurveTo(18.5, -13, 11, -20); g.quadraticCurveTo(13.5, -26, 10.5, -35); g.closePath(); fs(g, '#fff0a8', C.line, 2.2);
    g.save(); g.clip(); for (const [x, y] of [[-6, -27], [6, -25], [-11, -13], [-3, -15], [5, -11], [13, -13], [-6, -8]]) { for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283; ell(g, x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5, 1.1, 1.1); fs(g, '#ff9db0', null); } ell(g, x, y, 0.9, 0.9); fs(g, '#fff', null); } g.restore();
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -31); g.quadraticCurveTo(s * 5, -28, s * 9, -32); g.lineTo(s * 7, -36.4); g.closePath(); fs(g, '#fff', C.line, 1.3); }
    line(g, [-11.4, -20, 0, -17, 11.4, -20], 2, '#ff9db0'); heart(g, 0, -30.4, 1.9); fs(g, '#ff7d8c', C.line, 0.9);
  } },
  overall: { sleeve: '#ffd6dc', hand: C.skin, leg: '#f6cdb6', shoe: '#fff', body(g) { // 멜빵바지
    g.beginPath(); g.moveTo(-10.5, -35.5); g.quadraticCurveTo(-13.6, -27, -12, -18); g.lineTo(12, -18); g.quadraticCurveTo(13.6, -27, 10.5, -35.5); g.closePath(); fs(g, '#fff', C.line, 2);
    g.save(); g.clip(); for (const y of [-33, -29, -25, -21]) line(g, [-14, y, 14, y], 1.6, '#ffb3bd'); g.restore();
    g.beginPath(); g.moveTo(-8, -28); g.lineTo(8, -28); g.lineTo(9, -21); g.lineTo(13, -19); g.quadraticCurveTo(15.6, -12, 14.4, -6.6); g.lineTo(1.6, -5.8); g.lineTo(0, -9.6); g.lineTo(-1.6, -5.8); g.lineTo(-14.4, -6.6); g.quadraticCurveTo(-15.6, -12, -13, -19); g.lineTo(-9, -21); g.closePath(); fs(g, '#7ba7dc', C.line, 2);
    for (const s of [-1, 1]) { line(g, [s * 6.4, -27, s * 8.4, -36], 4); line(g, [s * 6.4, -27, s * 8.4, -36], 1.9, '#7ba7dc'); ell(g, s * 6.2, -26.4, 1.4, 1.4); fs(g, '#ffd66b', C.line, 0.9); }
    rr(g, -4, -25, 8, 5.4, 1.6); fs(g, '#93bbe8', C.line, 1.1); heart(g, 0, -22.4, 1.5); fs(g, '#fff', null);
  } },
  cardi: { sleeve: '#ffb1c0', hand: C.skin, leg: '#f6cdb6', shoe: '#a97a5c', body(g) { // 하트 카디건
    g.beginPath(); g.moveTo(-11, -20); g.lineTo(-15.4, -8.4); g.quadraticCurveTo(0, -4.8, 15.4, -8.4); g.lineTo(11, -20); g.closePath(); fs(g, '#fffaf2', C.line, 2);
    for (const x of [-7.6, -2.6, 2.6, 7.6]) line(g, [x * 0.9, -17, x * 1.3, -7.6], 1, '#e7d5c4');
    g.beginPath(); g.moveTo(-10.5, -35.4); g.quadraticCurveTo(-14.4, -26, -13, -16.6); g.quadraticCurveTo(0, -13, 13, -16.6); g.quadraticCurveTo(14.4, -26, 10.5, -35.4); g.closePath(); fs(g, '#ffb1c0', C.line, 2.2);
    g.beginPath(); g.moveTo(-6, -36); g.lineTo(0, -23); g.lineTo(6, -36); g.closePath(); fs(g, '#fff', C.line, 1.3);
    line(g, [0, -23, 0, -14.6], 1.2, '#e2798d'); for (const y of [-20.6, -16.8]) { ell(g, 2.2, y, 1, 1); fs(g, '#fff', C.line, 0.7); }
    heart(g, -7.4, -23, 2.5); fs(g, '#ff5f74', C.line, 0.9);
  } },
};
const suitOf = (who, k) => (who === 'man' ? (JERSEY[k] ? jersey(k) : manSuit(k)) : CASUAL[k] || crewSuit(k));

// p: { t, wear, walk, moving, lean, la, ra(null이면 안 그려요), up, eye, mo, chew, drool, fx, fy, blink, puff, sweat, shade, flush }
export function person(g, who, p) {
  const man = who === 'man', t = p.t || 0, w = p.walk || 0, suit = suitOf(who, p.wear || '');
  const hop = p.moving ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 3 + (man ? 0 : 1)) * 0.8;
  const sleeve = suit?.sleeve || (man ? C.cream : C.red), hand = suit?.hand || C.skin, x = man ? 13 : 11.5;
  g.save();
  g.rotate((p.lean || 0) + (p.moving ? Math.sin(w) * 0.04 : 0));
  legs(g, w, p.moving, suit?.shoe || (man ? C.white : C.red), suit?.leg || (man ? '#4b5a7a' : '#f6cdb6'), man ? -14 : -13, man ? 7 : 5.5);
  g.translate(0, -hop);
  const arms = () => { for (const [s, a] of [[-1, p.la], [1, p.ra]]) if (a != null) { suit?.wing?.(g, s * x, -30, a, p.up ? 13 : 9); arm(g, s * x, -30, a, p.up ? 13 : 9, sleeve, hand); } };
  if (!p.up) arms();
  if (suit) suit.body(g, t, p.moving ? Math.sin(w * 2) : p.fx || 0); else (man ? varsity : redJacket)(g);
  if (p.up) arms();
  g.translate((p.fx || 0) * 1.5, man ? -56 : -54);
  g.rotate(-(p.lean || 0) * 0.55);
  const o = { eye: p.eye || 'normal', mo: p.mo || (man ? 'cat' : 'smile'), fx: p.fx || 0, fy: p.fy || 0, blink: p.blink, t: p.moving ? t : t * 0.3, chew: p.chew, drool: p.drool, puff: p.puff || 0, wear: JERSEY[p.wear] || CASUAL[p.wear] ? '' : p.wear };
  (man ? manHead : crewHead)(g, 23, o);
  if (p.shade) { g.save(); g.translate((p.fx || 0) * 4.6, 3.2); drawItem(g, 'shade', 18.6); g.restore(); }
  if (p.sweat) { // 식은땀 뻘뻘
    for (let i = 0; i < 4; i++) {
      const q = (t * 1.1 + i * 0.27) % 1, s = i % 2 ? 1 : -1;
      g.globalAlpha = Math.min(1, (1 - q) * 2.4); g.beginPath(); const sx = s * (19 + (i > 1 ? 7 : 0) + q * 5), sy = -14 + (i > 1 ? 9 : 0) + q * 17;
      g.moveTo(sx, sy - 5); g.quadraticCurveTo(sx + 4.4, sy + 1.4, sx, sy + 3.4); g.quadraticCurveTo(sx - 4.4, sy + 1.4, sx, sy - 5); fs(g, '#8fd3f5', '#3f86b0', 1.2);
    }
    g.globalAlpha = 1;
  }
  g.restore();
}
const shoulder = (x, lean, s) => ({ x: x + s * 12 * Math.cos(lean) + 30 * Math.sin(lean), y: -30 * Math.cos(lean) + s * 12 * Math.sin(lean) });

// 두 사람을 나란히. o: { man, crew: person의 옵션 + x, link: 손을 잡고 있나, k: 배율 }
export function couple(g, o) {
  const m = o.man, c = o.crew, side = c.x >= m.x ? 1 : -1;
  for (const p of [m, c]) shadow(g, p.x, 0, 16);
  const put = (who, p, inner) => { g.save(); g.translate(p.x, 0); person(g, who, o.link ? { ...p, [inner > 0 ? 'ra' : 'la']: null } : p); g.restore(); };
  put('crew', c, -side); put('man', m, side);
  if (!o.link) return;
  const a = shoulder(m.x, m.lean || 0, side), b = shoulder(c.x, c.lean || 0, -side), d = Math.hypot(a.x - b.x, a.y - b.y), sag = Math.max(1, 17 - d * 0.32);
  const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag }, sm = suitOf('man', m.wear || ''), sc = suitOf('crew', c.wear || '');
  g.lineCap = 'round';
  for (const [p, col] of [[a, sm?.sleeve || C.cream], [b, sc?.sleeve || C.red]]) { line(g, [p.x, p.y, mid.x, mid.y], 10); line(g, [p.x, p.y, mid.x, mid.y], 6.8, col); }
  for (const [s, col] of [[-side, sm?.hand || C.skin], [side, sc?.hand || C.skin]]) { ell(g, mid.x + s * 2.2, mid.y, 4.2, 4.2); fs(g, col, C.line, 1.6); }
}
export { ell, fs, line, star, heart, rr, C };
