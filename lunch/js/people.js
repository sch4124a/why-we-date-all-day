// 손잡고 다니는 두 사람. 얼굴과 옷은 공용 그림을 쓰고, 자세와 표정은 여기서 자유롭게 정해요.
import { C, ell, fs, rr, line, heart, star, legs, arm, varsity, redJacket, manHead, crewHead, shadow } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { onHip, onHead } from '../../js/props.js';
import { drawItem } from './food.js';

const suitOf = (who, k) => (who === 'man' ? manSuit : crewSuit)(k);

// p: { t, wear, props, walk, moving, lean, la, ra(null이면 안 그려요), up, eye, mo, chew, drool, fx, fy, blink, puff, sweat, shade, flush }
export function person(g, who, p) {
  const man = who === 'man', t = p.t || 0, w = p.walk || 0, suit = suitOf(who, p.wear || ''), has = (k) => !!p.props?.includes(k);
  const hop = p.moving ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 3 + (man ? 0 : 1)) * 0.8;
  const sleeve = suit?.sleeve || (man ? C.cream : C.red), hand = suit?.hand || C.skin, x = man ? 13 : 11.5;
  g.save();
  g.rotate((p.lean || 0) + (p.moving ? Math.sin(w) * 0.04 : 0));
  legs(g, w, p.moving, suit?.shoe || (man ? C.white : C.red), suit?.leg || (man ? '#4b5a7a' : '#f6cdb6'), man ? -14 : -13, man ? 7 : 5.5, has('shoes'));
  g.translate(0, -hop);
  const arms = () => { for (const [s, a] of [[-1, p.la], [1, p.ra]]) if (a != null) { suit?.wing?.(g, s * x, -30, a, p.up ? 13 : 9); arm(g, s * x, -30, a, p.up ? 13 : 9, sleeve, hand, has('watch') && s === (p.ra == null ? -1 : 1), suit?.short); } };
  if (!p.up) arms();
  if (suit) suit.body(g, t, p.moving ? Math.sin(w * 2) : p.fx || 0); else (man ? varsity : redJacket)(g);
  if (has('battery')) onHip(g);
  if (p.up) arms();
  g.translate((p.fx || 0) * 1.5, man ? -56 : -54);
  g.rotate(-(p.lean || 0) * 0.55);
  const o = { eye: p.eye || 'normal', mo: p.mo || (man ? 'cat' : 'smile'), fx: p.fx || 0, fy: p.fy || 0, blink: p.blink, t: p.moving ? t : t * 0.3, chew: p.chew, drool: p.drool, puff: p.puff || 0, wear: p.wear };
  (man ? manHead : crewHead)(g, 23, o);
  if (p.props?.length) onHead(g, 23, p.props, who, p.fx || 0);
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
