// 이 게임에만 나오는 그림: 유니폼 입은 뽀글이, 사복 입은 여자친구, 길 위의 동물 친구들, 탈것과 아이템.
// 캐릭터 좌표계는 js/art.js와 같아요. 원점은 발밑, 위쪽이 -y.
import { C, rr, heart, manHead, crewHead, drawPet, PET_KINDS, ell, fs, line, star, eyes, mouth, blushMark, varsity, redJacket } from '../../js/art.js';
import { manSuit, crewSuit } from '../../js/outfits.js';
import { onFoot, onWrist, onHip, onHead } from '../../js/props.js';

const TAU = Math.PI * 2;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
export const text = (g, s, x, y, size, col = C.line, align = 'center') => { g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y); };

// ───────────────────────── 유니폼 ─────────────────────────
export const JERSEY = {
  red: { name: '빨강', eff: '발이 조금 더 빨라요', c: '#e5484d', d: '#c23338', a: '#ffffff', shorts: '#ffffff' },
  blue: { name: '파랑', eff: '높이 뛰어서 사람도 넘어요', c: '#3f7be0', d: '#2f62bd', a: '#ffd84d', shorts: '#2f4f95', stripe: 'v' },
  green: { name: '초록', eff: '부딪혀도 금방 일어나요', c: '#35a667', d: '#26804d', a: '#ffffff', shorts: '#ffffff', stripe: 'h' },
  yellow: { name: '노랑', eff: '커피 힘이 오래가요', c: '#ffd23f', d: '#e8b21f', a: '#2f8f5b', shorts: '#3f7be0' },
  sky: { name: '하늘', eff: '잔소리를 들어도 금방 털어요', c: '#8fd0f5', d: '#6bb5e0', a: '#ffffff', shorts: '#3d3a4c', stripe: 'w' },
  purple: { name: '보라', eff: '옆줄 아이템도 끌어와요', c: '#8a63d2', d: '#6d48b3', a: '#ffc2dd', shorts: '#4a3780', stripe: 'half' },
};
// 여자친구가 이 게임에서 풀어 내린 머리로 입는 옷. 나머지 승무원 옷은 공용 그림을 입어요
const DRESSES = ['dress', 'knit', 'denim', 'bear', 'hanbok', 'coat'];

// 유니폼 무늬를 몸통 모양 안에 채워요
export function jerseyBody(g, id, path) {
  const J = JERSEY[id];
  path(); fs(g, J.c, null);
  g.save(); path(); g.clip();
  if (J.stripe === 'v') { g.fillStyle = J.d; for (const x of [-13, -4.5, 4, 12.5]) g.fillRect(x - 1.5, -40, 4.2, 30); }
  if (J.stripe === 'w') { g.fillStyle = J.a; for (const x of [-11.5, -3, 5.5, 14]) g.fillRect(x - 2, -40, 4.4, 30); }
  if (J.stripe === 'h') { g.fillStyle = J.a; g.fillRect(-20, -30, 40, 6.5); }
  if (J.stripe === 'half') { g.fillStyle = J.a; g.fillRect(0, -40, 20, 30); }
  g.fillStyle = 'rgba(90,52,54,.12)'; g.fillRect(-20, -17.5, 40, 5);
  g.restore();
  path(); fs(g, null, C.line, 2.2);
}

// 옷장 그림이나 떠 있는 아이템으로 쓰는 유니폼 한 벌
export function jerseyIcon(g, id, s = 1) {
  const J = JERSEY[id];
  g.save(); g.scale(s, s); g.translate(0, 25); g.lineJoin = 'round';
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * 9, -37); g.lineTo(k * 20, -30); g.lineTo(k * 16, -22); g.lineTo(k * 9, -26); g.closePath(); fs(g, J.stripe === 'half' && k > 0 ? J.a : J.c, C.line, 2.2); line(g, [k * 19.2, -29.6, k * 15.6, -22.4], 2.4, J.a === '#ffffff' || J.stripe === 'half' ? '#fff' : J.a); }
  jerseyBody(g, id, () => { g.beginPath(); g.moveTo(-10, -37.5); g.quadraticCurveTo(0, -33, 10, -37.5); g.lineTo(12, -13); g.quadraticCurveTo(0, -10.5, -12, -13); g.closePath(); });
  line(g, [-5, -36.4, 0, -33, 5, -36.4], 2.2, J.a);
  numberSeven(g, 0, -23.5, J);
  g.restore();
}
function numberSeven(g, x, y, J) {
  g.font = `14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  g.strokeStyle = C.line; g.lineWidth = 2.6; g.strokeText('7', x, y); g.fillStyle = '#fff'; g.fillText('7', x, y);
}

// ───────────────────────── 달리는 뽀글이 ─────────────────────────
function limb(g, x, y, a1, l1, a2, l2, w, col, w2 = w, col2 = col) { // 두 마디 팔다리
  const mx = x + Math.sin(a1) * l1, my = y + Math.cos(a1) * l1, ex = mx + Math.sin(a2) * l2, ey = my + Math.cos(a2) * l2;
  g.lineCap = 'round'; g.lineJoin = 'round';
  const path = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.lineTo(ex, ey); };
  path(); g.strokeStyle = C.line; g.lineWidth = Math.max(w, w2) + 3.4; g.stroke();
  g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.strokeStyle = col2; g.lineWidth = w2; g.stroke();
  g.beginPath(); g.moveTo(x, y); g.lineTo(mx, my); g.strokeStyle = col; g.lineWidth = w; g.stroke();
  return [ex, ey];
}
function phone(g, x, y, a, s = 1, glow = '#bfe9ff') {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  rr(g, -3.6, -6.4, 7.2, 12.8, 2); fs(g, '#3a2a2c', C.line, 1.4); rr(g, -2.4, -5, 4.8, 9.4, 1); fs(g, glow, null); g.restore();
}
function bouquet(g, x, y, a = 0, s = 1) {
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.lineJoin = 'round';
  g.beginPath(); g.moveTo(-7, -3); g.lineTo(7, -3); g.lineTo(1.6, 11); g.lineTo(-1.6, 11); g.closePath(); fs(g, '#fff3d6', C.line, 1.8);
  for (const [fx, fy, c] of [[-6, -6, '#ff8a98'], [6, -6, '#ffb347'], [0, -10, '#ff5f74'], [0, -4, '#ffd9df']]) {
    for (let i = 0; i < 5; i++) { const q = (i / 5) * TAU; ell(g, fx + Math.cos(q) * 2.6, fy + Math.sin(q) * 2.6, 2.4, 2.4); fs(g, c, null); }
    ell(g, fx, fy, 1.7, 1.7); fs(g, '#ffe27a', null);
  }
  line(g, [-3.6, 3.5, 0, 5.5, 3.6, 3.5], 2.2, '#ff7d8c'); g.restore();
}
function headphones(g, R) {
  g.beginPath(); g.arc(0, -R * 0.1, R * 1.1, Math.PI * 1.08, Math.PI * 1.92); g.strokeStyle = C.line; g.lineWidth = R * 0.24; g.lineCap = 'round'; g.stroke();
  g.strokeStyle = '#fff'; g.lineWidth = R * 0.12; g.stroke();
  for (const s of [-1, 1]) { rr(g, s * R * 1.02 - R * 0.15, -R * 0.12, R * 0.3, R * 0.5, R * 0.14); fs(g, '#59c3b5', C.line, R * 0.085); }
}

// p: {t, walk, run, wear, props, air, stun, reply, boost, mute, flower, mood, fx, blink}
const JACKET = { sleeve: C.cream, hand: C.skin, leg: '#4b5a7a', shoe: '#fff', body: varsity }; // 과잠
export function runner(g, p) {
  const t = p.t, J = JERSEY[p.wear], S = J ? null : manSuit(p.wear) || JACKET, has = (k) => p.props?.includes(k), w = p.walk || 0, run = p.run ?? 1, air = p.air, fx = p.fx ?? 0.75;
  const down = p.stun > 0, typing = p.reply > 0 && !down, m = p.mood;
  const amp = down || !run ? 0 : air ? 1 : 0.35 + 0.65 * Math.min(1, run);
  const hop = air || down ? 0 : Math.abs(Math.sin(w)) * 3.4 * amp + (run ? 0 : (Math.sin(t * 3) + 1) * 0.4);
  const lean = down ? Math.sin(t * 9) * 0.08 : (typing ? 0.02 : 0.15 * Math.min(1, run) + (p.boost > 0 ? 0.1 : 0)) * Math.sign(fx || 1);
  g.save(); g.rotate(lean); g.translate(0, -hop);
  // 다리: 가랑이에서 앞뒤로 시원하게
  const leg = (k, s) => {
    const a = air ? (k ? 1.0 : -0.75) : Math.sin(w + (k ? 0 : Math.PI)) * 0.95 * amp;
    const b = air ? (k ? 0.1 : -1.5) : a - Math.max(0, Math.cos(w + (k ? 0 : Math.PI))) * 1.25 * amp;
    const d = run || air ? (fx < 0 ? -1 : 1) : 1;
    const [ex, ey] = limb(g, s, -16, a * d, 6.2, b * d, 6.6, 6.4, J ? C.skin : S.leg, 5.6, J ? (J.a === '#ffffff' ? '#fff' : J.a) : S.leg);
    g.save(); g.translate(ex, Math.min(ey, -2.4 + hop)); g.rotate(-b * 0.55 * d); if (has('shoes')) onFoot(g, d, 0.4, d); else { ell(g, 2 * d, 0.4, 6.2, 3.7); fs(g, p.boost > 0 ? '#ffb347' : J ? '#fff' : S.shoe, C.line, 1.8); if (J) line(g, [0.5 * d, -1.6, 3.4 * d, -1], 1.3, J.c); } g.restore();
  };
  const arm = (k) => { // 짧은 소매 + 맨팔
    const s = k ? 1 : -1;
    let a, b, len = 6.5, len2 = 7.5;
    if (m === 'win') { a = s * 2.5; b = s * 2.75; } else if (m === 'hug') { a = 1.5; b = 1.75; len2 = 9; }
    else if (down) { a = s * 0.9; b = s * 1.5 + Math.sin(t * 9) * 0.3; }
    else if (typing) { a = k ? 0.5 : 0.9; b = k ? 2.2 : 2.0; }
    else if (air) { a = s * 2.2; b = s * 2.5; }
    else if (run) { a = Math.sin(w + (k ? Math.PI : 0)) * 1.05 * amp; b = a + 1.35 * amp; if (fx < 0) { a = -a; b = -b; } }
    else { a = s * 0.35; b = s * 0.2; }
    S?.wing?.(g, s * 11, -31, -a, 10);
    const [ex, ey] = J ? limb(g, s * 11, -31, a, len, b, len2, 8, J.stripe === 'half' && k ? J.a : J.c, 5.4, C.skin) : limb(g, s * 11, -31, a, len, b, len2, 7.8, S.sleeve, 7.4, S.sleeve);
    ell(g, ex, ey, 3.7, 3.7); fs(g, J ? C.skin : S.hand, C.line, 1.6);
    if (k && has('watch')) { g.save(); g.translate(ex, ey); g.rotate(-b); onWrist(g, -4); g.restore(); }
    return [ex, ey];
  };
  leg(0, -4.5);
  const back = arm(0); if (p.flower) bouquet(g, back[0], back[1] - 4, m === 'hug' ? 0.3 : -0.35);
  leg(1, 4.5);
  if (!J) S.body(g, t, run ? Math.sin(w * 2) : fx); else { // 반바지와 유니폼
  g.beginPath(); g.moveTo(-11.5, -20); g.lineTo(-12.4, -11.5); g.quadraticCurveTo(-6, -9.6, -0.8, -11.8); g.quadraticCurveTo(6, -9.6, 12.4, -11.5); g.lineTo(11.5, -20); g.closePath(); fs(g, J.shorts, C.line, 2);
  jerseyBody(g, p.wear, () => { g.beginPath(); g.moveTo(-11.5, -36.5); g.quadraticCurveTo(-14.5, -25, -13, -16.5); g.quadraticCurveTo(0, -13.4, 13, -16.5); g.quadraticCurveTo(14.5, -25, 11.5, -36.5); g.closePath(); });
  line(g, [-5 + fx * 2, -36, fx * 2, -31.6, 5 + fx * 2, -36], 2.4, J.a);
  numberSeven(g, -Math.sign(fx) * 3.2, -24.5, J);
  }
  if (has('battery')) onHip(g);
  const front = arm(1);
  if (typing) phone(g, front[0] + 2, front[1] - 4, 0.25);
  // 얼굴
  const face = down ? { eye: 'dizzy', mo: 'eek' } : typing ? { eye: 'scared', mo: 'eek' } : m === 'win' || m === 'hug' ? { eye: 'happy', mo: 'smile' } : m === 'sad' ? { eye: 'cry', mo: 'sad' }
    : m === 'relief' ? { eye: 'happy', mo: 'o' } : p.mute > 0 ? { eye: 'happy', mo: 'cat' } : p.boost > 0 ? { eye: 'sparkle', mo: 'open' } : air ? { eye: 'sparkle', mo: 'o' } : m === 'hurry' ? { eye: 'scared', mo: 'open' } : { eye: 'normal', mo: m === 'idle' ? 'cat' : 'o' };
  g.translate(fx * 2.4, -56); g.rotate(-lean * 0.7 + (amp && !air ? Math.sin(w * 2) * 0.03 : 0));
  manHead(g, 23, { ...face, fx, fy: typing ? 0.9 : 0, blink: p.blink, t: amp ? t : t * 0.3, wear: J ? '' : p.wear });
  if (p.props?.length) onHead(g, 23, p.props, 'man', fx);
  if (p.mute > 0) headphones(g, 23);
  if (!down && (m === 'hurry' || typing || (run > 0.5 && !m))) { // 땀방울
    g.fillStyle = '#8fd3f5';
    for (let i = 0; i < 2; i++) { const q = (t * 1.5 + i * 0.5) % 1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(-(20 + q * 16) * (fx < 0 ? -1 : 1), -16 - i * 9 - Math.sin(q * 3) * 6, 2.4, 3.6, 0.9, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
  }
  g.restore();
}

// ───────────────────────── 여자친구 ─────────────────────────
const HAIR = '#4a333b', HAIR_L = '#7d5f6b';
// 몸보다 뒤에 그리는 머리카락: 어깨까지 오는 물결 머리 (한복은 땋은 머리, 곰돌이는 모자 속)
export function hairBack(g, R, dress, t) {
  if (dress === 'bear') return;
  const lw = R * 0.085, sway = Math.sin(t * 2.2) * R * 0.03;
  if (dress === 'hanbok') {
    g.beginPath(); g.moveTo(R * 0.55, R * 0.3); g.bezierCurveTo(R * 1.5, R * 0.8, R * 1.15 + sway, R * 1.5, R * 1.2 + sway, R * 2.05); g.bezierCurveTo(R * 0.9 + sway, R * 1.7, R * 0.75, R * 1.2, R * 0.35, R * 0.7); g.closePath(); fs(g, HAIR, C.line, lw);
    g.save(); g.translate(R * 1.16 + sway, R * 1.9); g.beginPath(); g.moveTo(0, 0); g.lineTo(-R * 0.18, R * 0.55); g.lineTo(R * 0.04, R * 0.45); g.lineTo(R * 0.24, R * 0.55); g.closePath(); fs(g, C.red, C.line, lw * 0.8); ell(g, 0, 0, R * 0.13, R * 0.1); fs(g, C.red, C.line, lw * 0.8); g.restore();
    ell(g, 0, -R * 0.12, R * 1.05, R * 1.0); fs(g, HAIR, C.line, lw);
  } else {
    g.beginPath(); g.moveTo(-R * 1.02, -R * 0.2);
    g.bezierCurveTo(-R * 1.3, R * 0.4, -R * 1.02 + sway, R * 0.75, -R * 1.22 + sway, R * 1.32);
    g.quadraticCurveTo(-R * 0.85 + sway, R * 1.5, -R * 0.55, R * 1.18); g.lineTo(R * 0.55, R * 1.18);
    g.quadraticCurveTo(R * 0.85 + sway, R * 1.5, R * 1.22 + sway, R * 1.32);
    g.bezierCurveTo(R * 1.02 + sway, R * 0.75, R * 1.3, R * 0.4, R * 1.02, -R * 0.2);
    g.bezierCurveTo(R * 1.0, -R * 1.45, -R * 1.0, -R * 1.45, -R * 1.02, -R * 0.2); g.closePath(); fs(g, HAIR, C.line, lw);
    for (const s of [-1, 1]) line(g, [s * R * 1.0, R * 0.55, s * R * 0.92 + sway, R * 0.9, s * R * 1.02 + sway, R * 1.22], lw * 0.7, HAIR_L);
  }
}
export function girlHead(g, R, o = {}) {
  const { eye = 'normal', mo = 'smile', fx = 0, fy = 0, blink = false, t = 0, puff = 0.2, dress = 'dress', brow = 0, red = 0 } = o;
  const lw = R * 0.085;
  g.lineJoin = 'round'; g.lineCap = 'round';
  if (o.hair !== false) hairBack(g, R, dress, t);
  const hood = dress === 'bear';
  if (hood) { // 곰 귀 달린 모자
    for (const s of [-1, 1]) { ell(g, s * R * 0.78, -R * 1.02, R * 0.32, R * 0.32); fs(g, '#b98563', C.line, lw); ell(g, s * R * 0.78, -R * 1.0, R * 0.16, R * 0.16); fs(g, '#f3d9bd', null); }
    ell(g, 0, -R * 0.08, R * 1.24, R * 1.2); fs(g, '#b98563', C.line, lw);
  }
  // 얼굴: 볼이 빵빵한 찹쌀떡 모양
  const c = R * 1.02 * (1 + puff * 0.12);
  g.beginPath(); g.moveTo(-R * 0.86, -R * 0.2);
  g.bezierCurveTo(-R * 0.92, R * 0.05, -c * 1.04, R * 0.2, -c, R * 0.47); g.bezierCurveTo(-c * 0.94, R * 0.84, -R * 0.45, R * 0.93, 0, R * 0.9);
  g.bezierCurveTo(R * 0.45, R * 0.93, c * 0.94, R * 0.84, c, R * 0.47); g.bezierCurveTo(c * 1.04, R * 0.2, R * 0.92, R * 0.05, R * 0.86, -R * 0.2);
  g.bezierCurveTo(R * 0.8, -R * 0.85, -R * 0.8, -R * 0.85, -R * 0.86, -R * 0.2); g.closePath(); fs(g, C.skin, C.line, lw);
  if (red > 0) { g.save(); g.clip(); g.globalAlpha *= Math.min(0.6, red * 0.6); const gr = g.createLinearGradient(0, -R * 0.8, 0, R); gr.addColorStop(0, '#ff7f7a'); gr.addColorStop(1, 'rgba(255,160,150,0)'); g.fillStyle = gr; g.fillRect(-R * 1.3, -R, R * 2.6, R * 2); g.restore(); }
  const X = fx * R * 0.18, Y = fy * R * 0.07;
  for (const s of [-1, 1]) { blushMark(g, X + s * R * 0.68, Y + R * 0.52, R * 0.2); g.fillStyle = 'rgba(255,255,255,.8)'; ell(g, X + s * R * 0.78, Y + R * 0.3, R * 0.07, R * 0.045, s * 0.5); g.fill(); }
  eyes(g, eye, X, Y + R * 0.16, R * 0.43, R * 0.205, blink, fx * R * 0.05);
  if ((eye === 'normal' || eye === 'scared' || eye === 'sparkle') && !blink) for (const s of [-1, 1]) { line(g, [X + s * R * 0.57, Y + R * 0.02, X + s * R * 0.71, Y - R * 0.05], lw * 0.75); line(g, [X + s * R * 0.61, Y + R * 0.11, X + s * R * 0.75, Y + R * 0.09], lw * 0.65); }
  if (brow) for (const s of [-1, 1]) line(g, [X + s * R * 0.6, Y - R * (0.13 + brow * 0.1), X + s * R * 0.25, Y - R * (0.13 - brow * 0.06)], lw * 1.1, HAIR);
  mouth(g, mo, X, Y + R * 0.52, R * (mo === 'open' ? 0.2 : 0.135));
  // 앞머리
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(k * R * 0.98, -R * 0.35); g.quadraticCurveTo(k * R * 1.1, R * 0.2, k * R * 0.92, R * 0.5); g.quadraticCurveTo(k * R * 0.84, R * 0.1, k * R * 0.72, -R * 0.3); g.closePath(); fs(g, HAIR, C.line, lw * 0.7); }
  g.beginPath(); g.moveTo(-R * 1.0, -R * 0.08);
  g.bezierCurveTo(-R * 1.12, -R * 0.95, -R * 0.45, -R * 1.13, 0, -R * 1.11); g.bezierCurveTo(R * 0.45, -R * 1.13, R * 1.12, -R * 0.95, R * 1.0, -R * 0.08);
  if (dress === 'hanbok') { g.bezierCurveTo(R * 0.85, -R * 0.4, R * 0.4, -R * 0.55, 0, -R * 0.78); g.bezierCurveTo(-R * 0.4, -R * 0.55, -R * 0.85, -R * 0.4, -R * 1.0, -R * 0.08); }
  else { g.quadraticCurveTo(R * 0.8, -R * 0.2, R * 0.62, -R * 0.26); g.quadraticCurveTo(R * 0.5, -R * 0.34, R * 0.42, -R * 0.24); g.quadraticCurveTo(R * 0.2, -R * 0.16, 0, -R * 0.24); g.quadraticCurveTo(-R * 0.2, -R * 0.14, -R * 0.4, -R * 0.24); g.quadraticCurveTo(-R * 0.7, -R * 0.2, -R * 1.0, -R * 0.08); }
  g.closePath(); fs(g, HAIR, C.line, lw * 0.8);
  line(g, [-R * 0.62, -R * 0.62, -R * 0.36, -R * 0.86, 0, -R * 0.9], lw * 1.2, HAIR_L);
  if (dress !== 'hanbok') for (const x of [-0.42, 0, 0.4]) line(g, [x * R, -R * 0.55, x * R * 1.05, -R * 0.4, x * R, -R * 0.3], lw * 0.55, HAIR_L);
  // 머리 장식
  if (dress === 'dress') { bow(g, R * 0.72, -R * 0.82, R * 0.42, '#ff5f74', lw, 0.35); }
  if (dress === 'denim') { for (const s of [-1, 1]) { ell(g, s * R * 0.92, -R * 0.42, R * 0.13, R * 0.13); fs(g, '#ffd84d', C.line, lw * 0.7); star(g, s * R * 0.92, -R * 0.42, R * 0.09, t * 0.5); fs(g, '#fff', null); } }
  if (dress === 'knit') {
    g.save(); g.translate(-R * 0.12, -R * 0.9); g.rotate(-0.16); ell(g, 0, 0, R * 0.98, R * 0.42); fs(g, '#c65b4e', C.line, lw); ell(g, -R * 0.3, -R * 0.14, R * 0.34, R * 0.1, -0.2); fs(g, 'rgba(255,255,255,.28)', null); line(g, [0, -R * 0.4, R * 0.04, -R * 0.58], lw * 1.5); g.restore();
  }
  if (dress === 'hanbok') { ell(g, 0, -R * 1.0, R * 0.26, R * 0.12); fs(g, '#ffd84d', C.line, lw * 0.7); ell(g, 0, -R * 1.0, R * 0.09, R * 0.07); fs(g, C.red, null); }
  if (dress === 'coat') {
    g.beginPath(); g.arc(0, -R * 0.08, R * 1.1, Math.PI * 1.12, Math.PI * 1.88); g.strokeStyle = C.line; g.lineWidth = R * 0.2; g.stroke(); g.strokeStyle = '#7fcfc0'; g.lineWidth = R * 0.09; g.stroke();
    for (const s of [-1, 1]) { ell(g, s * R * 1.03, R * 0.16, R * 0.27, R * 0.3); fs(g, '#fff', C.line, lw * 0.9); for (let i = 0; i < 3; i++) { ell(g, s * R * 1.03 + Math.cos(i * 2.1) * R * 0.1, R * 0.16 + Math.sin(i * 2.1) * R * 0.1, R * 0.07, R * 0.07); fs(g, '#e9f6f3', null); } }
  }
  if (hood) { g.beginPath(); g.arc(0, -R * 0.06, R * 1.14, Math.PI * 0.86, Math.PI * 2.14); g.strokeStyle = '#d3a582'; g.lineWidth = R * 0.13; g.stroke(); }
}
function bow(g, x, y, s, col, lw, a = 0) {
  g.save(); g.translate(x, y); g.rotate(a);
  for (const k of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(k * s * 0.7, -s * 0.8, k * s, -s * 0.2); g.quadraticCurveTo(k * s, s * 0.5, 0, 0); fs(g, col, C.line, lw * 0.8); }
  ell(g, 0, 0, s * 0.22, s * 0.22); fs(g, col, C.line, lw * 0.8); g.restore();
}

// 승무원 옷일 때 얼굴: 공용 얼굴에 화난 눈썹과 빨개진 볼만 더해요
function crewFace(g, R, o) {
  crewHead(g, R, o);
  const X = o.fx * R * 0.18;
  if (o.red > 0) { const gr = g.createRadialGradient(X, R * 0.4, R * 0.1, X, R * 0.35, R * 0.85); gr.addColorStop(0, `rgba(255,90,90,${0.4 * o.red})`); gr.addColorStop(1, 'rgba(255,90,90,0)'); ell(g, X, R * 0.32, R * 0.88, R * 0.54); fs(g, gr, null); }
  if (o.brow) for (const s of [-1, 1]) line(g, [X + s * R * 0.6, -R * (0.13 + o.brow * 0.1), X + s * R * 0.25, -R * (0.13 - o.brow * 0.06)], R * 0.095, C.hairW);
}
const UNIFORM = { sleeve: C.red, hand: C.skin, leg: '#f6cdb6', shoe: C.red, body: redJacket }; // 빨간 재킷
const SLEEVE = { dress: '#ff9fb2', knit: '#fff0d6', denim: '#ffe27a', bear: '#b98563', hanbok: '#fff3c9', coat: '#7fcfc0' };
// p: {t, wear, props, mood: wait|bored|angry|shout|call|happy|hug|sulk|hunt, fx, walk, moving}
export function girl(g, p) {
  const t = p.t, d = p.wear || '', S = DRESSES.includes(d) ? null : crewSuit(d) || UNIFORM, has = (k) => p.props?.includes(k), m = p.mood || 'wait', fx = p.fx ?? 0.2, mv = p.moving, w = p.walk || 0;
  const mad = m === 'angry' || m === 'shout' || m === 'sulk' || m === 'hunt';
  const hop = m === 'happy' || m === 'hug' ? Math.abs(Math.sin(t * 7)) * 4 : m === 'shout' ? Math.abs(Math.sin(t * 16)) * 2 : mv ? Math.abs(Math.sin(w)) * 3 : Math.sin(t * 2.4) * 0.6 + 0.6;
  const tap = (m === 'bored' || m === 'angry') ? Math.max(0, Math.sin(t * 9)) * 4 : 0; // 발 톡톡
  g.save(); g.lineJoin = 'round';
  // 다리와 신발
  const sock = S ? S.leg : d === 'knit' ? '#c65b4e' : d === 'denim' ? '#6f9bd8' : d === 'coat' ? '#6a4a40' : d === 'bear' ? '#5b6f8f' : '#f6cdb6';
  const shoe = S ? S.shoe : { dress: '#ff5f74', knit: '#8a5a44', denim: '#fff', bear: '#fff', hanbok: '#ff5f74', coat: '#a56a4b' }[d];
  for (const s of [-1, 1]) {
    const lift = mv ? Math.max(0, s * Math.sin(w)) * 6 : s > 0 ? tap : 0, x = s * 5.6;
    line(g, [x, -14, x, -3 - lift * 0.5], 9.2); line(g, [x, -14, x, -3 - lift * 0.5], 6.2, sock);
    if (has('shoes')) onFoot(g, x, -2.6 - lift * 0.6, s); else { ell(g, x + s, -2.6 - lift * 0.6, 6, 4); fs(g, shoe, C.line, 1.8); }
  }
  g.translate(0, -hop);
  if (!S) { g.save(); g.translate(fx * 1.5, -54); hairBack(g, 23, d, t); g.restore(); }
  const bare = d === 'dress' || d === 'denim', sleeve = S ? S.sleeve : SLEEVE[d];
  const arm = (s, a, b, l2 = 7) => { const [x, y] = limb(g, s * 10.5, -30, a, 5.8, b, l2, 7.6, sleeve, bare ? 5.2 : 7.2, bare ? C.skin : sleeve); ell(g, x, y, 3.7, 3.7); fs(g, S ? S.hand : C.skin, C.line, 1.6); if (s > 0 && has('watch')) { g.save(); g.translate(x, y); g.rotate(-b); onWrist(g, -4); g.restore(); } return [x, y]; };
  const armsUp = m === 'happy' || m === 'hug';
  if (!armsUp && m !== 'call' && m !== 'shout' && !mad) { arm(-1, -0.3, -0.1); }
  S ? S.body(g, t, 0) : dressBody(g, d); if (has('battery')) onHip(g);
  if (armsUp) { if (m === 'hug') { arm(-1, -1.3, -1.6, 9); arm(1, -0.6, -1.5, 9); } else { arm(-1, -2.4, -2.8); arm(1, 2.4, 2.8); } }
  else if (m === 'shout') { const [x, y] = arm(1, 1.2, 2.5, 8); phone(g, x + 1, y - 4, 0.2, 1.05, '#ffd9df'); arm(-1, -1.0, 0.6); }
  else if (m === 'hunt') { const [x, y] = arm(1, 1.3, 2.0, 8); phone(g, x + 1, y - 4, 0.5, 1.05); arm(-1, -1.0, 0.6); }
  else if (mad) { arm(-1, -0.95, 0.75); arm(1, 0.95, -0.75); } // 허리에 손
  else { const [x, y] = arm(1, 0.55, 2.5, 7); phone(g, x + 1, y - 4, 0.15); }
  const face = m === 'shout' ? { eye: 'squeeze', mo: 'open', brow: 1, puff: 0.5, red: 0.8 } : m === 'angry' ? { eye: 'normal', mo: 'sad', brow: 1, puff: 1, red: 0.7 } : m === 'hunt' ? { eye: 'normal', mo: 'cat', brow: 0.8, puff: 0.4 }
    : m === 'sulk' ? { eye: 'closed', mo: 'sad', brow: 0.7, puff: 1.2, red: 0.4 } : m === 'happy' || m === 'hug' ? { eye: 'happy', mo: 'smile', puff: 0.4 } : m === 'bored' ? { eye: 'normal', mo: 'chew', brow: 0.4, puff: 0.7 } : { eye: 'normal', mo: 'smile' };
  g.translate(fx * 1.5, -54); if (m === 'shout') g.rotate(Math.sin(t * 34) * 0.03);
  S ? crewFace(g, 23, { ...face, wear: d, fx, fy: p.fy || 0, t: t * 0.3, blink: p.blink }) : girlHead(g, 23, { ...face, hair: false, dress: d, fx, fy: p.fy || 0, t, blink: p.blink });
  if (p.props?.length) onHead(g, 23, p.props, 'girl', fx);
  if (m === 'angry' || m === 'shout') { // 화났다는 표시와 콧김
    g.save(); g.translate(17, -21); const q = 1 + Math.sin(t * 12) * 0.12; g.scale(q, q); g.strokeStyle = '#e5484d'; g.lineWidth = 2.6; g.lineCap = 'round';
    for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); g.beginPath(); g.moveTo(1.8, 6); g.quadraticCurveTo(1.8, 1.8, 6, 1.8); g.stroke(); } g.restore();
    for (const s of [-1, 1]) { const q2 = (t * 1.4 + (s > 0 ? 0.5 : 0)) % 1; g.globalAlpha = (1 - q2) * 0.9; ell(g, s * (25 + q2 * 14), -8 - q2 * 12, 3 + q2 * 4, 3 + q2 * 4); fs(g, '#fff', C.line, 1.2); g.globalAlpha = 1; }
  }
  g.restore();
}
export function dressBody(g, d) {
  const top = (col, hem = -18) => { g.beginPath(); g.moveTo(-10, -35.5); g.quadraticCurveTo(-13.4, -26, -12, hem); g.quadraticCurveTo(0, hem + 3.4, 12, hem); g.quadraticCurveTo(13.4, -26, 10, -35.5); g.closePath(); fs(g, col, C.line, 2.2); };
  const skirt = (col, y0, w, y1) => { g.beginPath(); g.moveTo(-9.5, y0); g.quadraticCurveTo(-w, (y0 + y1) / 2, -w - 1, y1); g.quadraticCurveTo(0, y1 + 4, w + 1, y1); g.quadraticCurveTo(w, (y0 + y1) / 2, 9.5, y0); g.closePath(); fs(g, col, C.line, 2.2); };
  if (d === 'dress') {
    skirt('#ff9fb2', -24, 15.5, -9.5); for (const x of [-10, -3.4, 3.4, 10]) { ell(g, x, -13.4 + Math.abs(x) * 0.02, 1.3, 1.3); fs(g, '#fff', null); }
    top('#ff9fb2', -22); line(g, [-11.6, -22, 0, -19, 11.6, -22], 2.6, '#ff5f74');
    for (const s of [-1, 1]) { ell(g, s * 4.4, -34, 5, 3.2, s * 0.35); fs(g, '#fff', C.line, 1.4); }
  } else if (d === 'knit') {
    skirt('#c65b4e', -21, 14.5, -9.5);
    for (const x of [-8, 0, 8]) line(g, [x * 0.8, -20, x * 1.25, -9], 1.4, '#ffd9a8'); line(g, [-13, -14.5, 0, -11.4, 13, -14.5], 1.4, '#ffd9a8');
    top('#fff0d6', -19); line(g, [-6, -35.6, 0, -33.4, 6, -35.6], 4.4); line(g, [-6, -35.6, 0, -33.4, 6, -35.6], 2, '#f1d9ae');
    for (const x of [-6, 0, 6]) line(g, [x, -31, x + 1, -26, x, -21], 1.2, '#e6cb9b');
    heart(g, 0, -26, 3.2); fs(g, '#ff8a98', null);
  } else if (d === 'denim') {
    top('#fff6d6', -18); g.save(); for (const y of [-32, -28, -24]) line(g, [-11.4, y, 0, y + 2.4, 11.4, y], 1.9, '#ffd45e'); g.restore();
    g.beginPath(); g.moveTo(-7.6, -30); g.lineTo(7.6, -30); g.lineTo(8.6, -22); g.lineTo(12.6, -21); g.lineTo(13, -10.5); g.quadraticCurveTo(6.5, -8.2, 0.8, -11); g.quadraticCurveTo(-6.5, -8.2, -13, -10.5); g.lineTo(-12.6, -21); g.lineTo(-8.6, -22); g.closePath(); fs(g, '#6f9bd8', C.line, 2.1);
    for (const s of [-1, 1]) { line(g, [s * 6, -30, s * 7.4, -35.4], 4.4); line(g, [s * 6, -30, s * 7.4, -35.4], 2.2, '#6f9bd8'); ell(g, s * 5.8, -29, 1.4, 1.4); fs(g, '#ffe27a', C.line, 0.9); }
    rr(g, -4.2, -26.6, 8.4, 6, 2); fs(g, '#8fb5e8', C.line, 1.3);
  } else if (d === 'bear') {
    top('#b98563', -11.5); ell(g, 0, -19.5, 7.8, 7.4); fs(g, '#f3d9bd', null); line(g, [-11.8, -13, 0, -9.8, 11.8, -13], 1.6, '#8f6144');
    for (const s of [-1, 1]) line(g, [s * 3, -34, s * 3.4, -27], 1.5, '#fff');
  } else if (d === 'hanbok') {
    skirt('#ff7d8c', -28, 17, -5.5); for (const x of [-9, -3, 3, 9]) line(g, [x * 0.75, -24, x * 1.3, -7], 1.1, '#e25a6d');
    g.beginPath(); g.moveTo(-10, -35.5); g.quadraticCurveTo(-13, -30, -12, -25.5); g.quadraticCurveTo(0, -22.5, 12, -25.5); g.quadraticCurveTo(13, -30, 10, -35.5); g.closePath(); fs(g, '#fff3c9', C.line, 2.1);
    line(g, [-5, -36, 1.5, -29], 3.6); line(g, [-5, -36, 1.5, -29], 1.8, '#fff'); line(g, [5, -36, 1.5, -29], 3.6); line(g, [5, -36, 1.5, -29], 1.8, '#fff');
    for (const [x, y] of [[-1, -14], [4.5, -16.5]]) { line(g, [1.6, -28.5, x + 1.5, -22, x, y], 4); line(g, [1.6, -28.5, x + 1.5, -22, x, y], 2.3, C.red); } ell(g, 1.6, -28.5, 2, 1.6); fs(g, C.red, C.line, 1);
  } else {
    skirt('#7fcfc0', -26, 13.5, -9.5); top('#7fcfc0', -19); line(g, [0, -30, 0, -8], 1.5, '#4fa394');
    for (const y of [-25, -19]) { ell(g, 3.6, y, 1.4, 1.4); fs(g, '#fff', C.line, 0.9); }
    line(g, [-13.5, -10.4, 0, -6.8, 13.5, -10.4], 5.4); line(g, [-13.5, -10.4, 0, -6.8, 13.5, -10.4], 3, '#fff');
    ell(g, 0, -33.6, 11, 4.8); fs(g, '#fff', C.line, 1.9); rr(g, 3, -32.5, 6, 13, 2.6); fs(g, '#fff', C.line, 1.7); for (const x of [4.6, 7.4]) line(g, [x, -21.6, x, -19.6], 1.1);
  }
}

// ───────────────────────── 길 위의 친구들 ─────────────────────────
const CLOTH = ['#ff9f8a', '#7fcfc0', '#ffd16b', '#9db8f0', '#c9a6e8', '#f7a8c0', '#8fc98a', '#f2b27a'];
export const petOf = (v) => PET_KINDS[v % PET_KINDS.length];

function pal(g, o) { // 두 발로 걷는 동물
  const { v, t, walk = 0, moving = true, scale = 1, hold } = o, a = moving ? Math.sin(walk) : 0, col = CLOTH[(v >> 2) % CLOTH.length], fur = { tiger: '#ffb65c', bear: '#b98563', bunny: '#fff3f0', cat: '#d9d2de', penguin: '#5b6f8f', shiba: '#eeb06e', chick: '#ffe07a', panda: '#4d4450' }[petOf(v)];
  g.save(); g.scale(scale, scale);
  for (const s of [-1, 1]) { const x = s * 5 + s * a * 3, l = Math.max(0, s * a) * 4; line(g, [s * 4.4, -13, x, -3.5 - l], 8.6); line(g, [s * 4.4, -13, x, -3.5 - l], 5.6, '#7a6a7c'); ell(g, x - 1, -2.6 - l, 5.2, 3.5); fs(g, fur, C.line, 1.7); }
  g.translate(0, -Math.abs(a) * 2);
  const arm = (s, sw) => { const [x, y] = limb(g, s * 9.5, -27, sw, 5.5, sw - 0.3, 5.5, 7, col); ell(g, x, y, 3.3, 3.3); fs(g, fur, C.line, 1.5); return [x, y]; };
  if (hold !== 'paper') arm(1, -a * 0.6 + 0.2);
  g.beginPath(); g.moveTo(-9.5, -32); g.quadraticCurveTo(-13, -22, -11.5, -11.5); g.quadraticCurveTo(0, -8, 11.5, -11.5); g.quadraticCurveTo(13, -22, 9.5, -32); g.closePath(); fs(g, col, C.line, 2);
  if (v % 3 === 0) { line(g, [-11.8, -20, 0, -17, 11.8, -20], 3, 'rgba(255,255,255,.65)'); } else if (v % 3 === 1) { for (const y of [-26, -20, -14.5]) { ell(g, 0, y, 1.3, 1.3); fs(g, '#fff', null); } } else { heart(g, -4, -22, 2.8); fs(g, 'rgba(255,255,255,.8)', null); }
  let h = null;
  if (hold === 'phone') { h = arm(-1, -1.0); phone(g, h[0] - 1, h[1] - 5, -0.2); }
  else if (hold === 'paper') { g.save(); g.translate(0, -18); rr(g, -14, -9, 28, 17, 1.5); fs(g, '#fffdf4', C.line, 1.8); line(g, [0, -9, 0, 8], 1.3); for (const y of [-5, -1.5, 2, 5]) { line(g, [-11, y, -3, y], 1.1, '#c9b3b0'); line(g, [3, y, 11, y], 1.1, '#c9b3b0'); } for (const s of [-1, 1]) { ell(g, s * 13, 0, 3.4, 3.4); fs(g, fur, C.line, 1.5); } g.restore(); }
  else if (hold !== 'none') arm(-1, a * 0.6 - 0.2);
  g.translate(-1.5, -45); if (hold === 'phone') g.rotate(-0.08);
  drawPet(g, petOf(v), 15.5, { eye: o.eye || (hold === 'phone' ? 'sleep' : 'dot'), t });
  g.restore();
  return h;
}
function puppy(g, t, walk) {
  g.save(); const a = Math.sin(walk * 1.6);
  for (const x of [-6, -2, 4, 8]) line(g, [x, -6, x + a * 2.4 * (x % 4 ? 1 : -1), -1.6], 4.4); for (const x of [-6, -2, 4, 8]) line(g, [x, -6, x + a * 2.4 * (x % 4 ? 1 : -1), -1.6], 2, '#fff6ea');
  line(g, [9, -11, 14, -15 + Math.sin(t * 18) * 3], 5.4); line(g, [9, -11, 14, -15 + Math.sin(t * 18) * 3], 2.6, '#fff6ea');
  ell(g, 1, -9.5, 10.5, 6.2); fs(g, '#fff6ea', C.line, 1.8);
  g.translate(-10, -15); drawPet(g, 'shiba', 7.6, { t }); line(g, [2, 8, 6, 7], 2.2, '#ff5f74'); g.restore();
}
function kickboard(g) {
  line(g, [-13, -4, 13, -4], 6.4); line(g, [-13, -4, 13, -4], 3.2, '#7fd069'); line(g, [-13, -5, -17, -34], 5); line(g, [-13, -5, -17, -34], 2.2, '#f4f4f4');
  line(g, [-22, -34, -12.5, -36], 4.6); for (const x of [-14, 13]) { ell(g, x, -3, 4, 4); fs(g, '#4d4450', C.line, 1.4); ell(g, x, -3, 1.3, 1.3); fs(g, '#fff', null); }
}

// 길 위의 물건과 사람. 발밑이 원점
export function thing(g, e, o) {
  const { t, walk = 0, moving = true, wow = false } = o, v = e.v, eye = wow ? 'dot' : undefined;
  switch (e.k) {
    case 'walk': pal(g, { v, t, walk: walk + v, moving, eye }); break;
    case 'stand': pal(g, { v, t, moving: false, hold: v % 4 === 0 ? 'phone' : v % 4 === 1 ? 'paper' : undefined, eye }); break;
    case 'phone': pal(g, { v, t, walk: walk * 0.6 + v, moving, hold: 'phone' }); { const q = (t * 0.8 + v) % 1; g.globalAlpha = 1 - q; text(g, '♪', -19 - q * 5, -58 - q * 14, 11, '#8a63d2'); g.globalAlpha = 1; } break;
    case 'dog': g.save(); g.translate(13, 0); const h = [-10, -17]; pal(g, { v: v & ~7 | 2, t, walk: walk + v, moving, eye }); line(g, [h[0], h[1], -18, -9, -27, -11], 1.8, '#ff5f74'); g.restore(); g.save(); g.translate(-14, 1); puppy(g, t, moving ? walk : 0); g.restore(); break;
    case 'rider': kickboard(g); g.save(); g.translate(3, -5); pal(g, { v, t, moving: false, hold: 'none', eye: 'dot' }); limb(g, -9, -26, -0.9, 5.5, -1.5, 6, 6.6, CLOTH[(v >> 2) % CLOTH.length]); g.save(); g.translate(-1.5, -53); g.beginPath(); g.arc(0, 0, 16.5, Math.PI, 0); g.closePath(); fs(g, '#ff7d8c', C.line, 2.2); line(g, [-19, 0.5, 17, 0.5], 3.4); line(g, [-4, -15, -5, -2], 2, '#fff'); g.restore(); g.restore();
      for (let i = 0; i < 3; i++) { const q = (t * 3 + i / 3) % 1; g.globalAlpha = 1 - q; line(g, [20 + q * 16, -12 - i * 13, 32 + q * 16, -12 - i * 13], 2.4, '#fff'); } g.globalAlpha = 1; break;
    case 'stall': stall(g, t, v); break;
    case 'sign': line(g, [-8, -2, -5, -36], 4.4); line(g, [9, -2, 6, -36], 4.4); g.save(); g.rotate(-0.03); rr(g, -12.5, -46, 25, 38, 4); fs(g, ['#ffe27a', '#ffb3bd', '#bfe9d8'][v % 3], C.line, 2.2); rr(g, -9.5, -43, 19, 32, 2.6); fs(g, '#fffaf0', null); const w = [['오늘', '커피', '반값'], ['빵', '갓', '구움'], ['떡', '볶', '이']][v % 3]; w.forEach((s, i) => text(g, s, 0, -37 + i * 10, 8.6, i === 1 ? '#d8455d' : C.line)); g.restore(); break;
    case 'pillar': rr(g, -12, -112, 24, 112, 3); fs(g, '#e9dfd2', C.line, 2.4); g.fillStyle = '#d6c8b6'; g.fillRect(4, -110, 6.6, 108); rr(g, -12, -34, 24, 12, 0); fs(g, '#59c3b5', C.line, 1.6); rr(g, -14, -8, 28, 8, 2); fs(g, '#c9b8a4', C.line, 2); break;
    case 'cone': rr(g, -10, -4, 20, 5, 2); fs(g, '#e8743c', C.line, 1.9); g.beginPath(); g.moveTo(-7, -4); g.lineTo(-2, -23); g.quadraticCurveTo(0, -25, 2, -23); g.lineTo(7, -4); g.closePath(); fs(g, '#ff8f4d', C.line, 1.9); g.beginPath(); g.moveTo(-5.2, -11); g.lineTo(5.2, -11); g.lineTo(3.7, -16.4); g.lineTo(-3.7, -16.4); g.closePath(); fs(g, '#fff', null); ell(g, -1.8, -8, 0.9, 1.2); fs(g, C.line, null); ell(g, 2, -8, 0.9, 1.2); fs(g, C.line, null); break;
    case 'puddle': g.beginPath(); g.ellipse(0, 0, 21, 7, 0, 0, TAU); fs(g, '#9fd8f2', '#6bb5e0', 2); ell(g, 9, 2.6, 9, 4); fs(g, '#9fd8f2', null); ell(g, -6, -1.6, 7, 2); fs(g, 'rgba(255,255,255,.8)', null); ell(g, 7, 1.6, 3, 1); fs(g, 'rgba(255,255,255,.8)', null); break;
    case 'scoot': g.save(); g.translate(0, -3); g.rotate(0.02); g.scale(1, 0.5); line(g, [-20, 2, 12, 4], 8); line(g, [-20, 2, 12, 4], 4.4, '#7fd069'); g.restore(); line(g, [10, -4, 19, -14], 5); line(g, [10, -4, 19, -14], 2.2, '#f4f4f4'); line(g, [14, -17, 23, -11], 4.4); for (const x of [-17, 11]) { ell(g, x, -4, 4.6, 4.2); fs(g, '#4d4450', C.line, 1.4); ell(g, x, -4, 1.5, 1.4); fs(g, '#fff', null); } break;
    case 'bags': for (const [x, y, r, c] of [[-6, 0, 8.6, '#fffdf6'], [7, 1, 7.6, '#ffe9ef']]) { g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x - r * 1.1, y - r * 1.4, x - 2, y - r * 1.7); g.lineTo(x + 2, y - r * 1.7); g.quadraticCurveTo(x + r * 1.1, y - r * 1.4, x + r, y); g.closePath(); fs(g, c, C.line, 1.9); line(g, [x - 4, y - r * 2, x, y - r * 1.7, x + 4, y - r * 2.05], 1.9); } line(g, [-9, -6, -6, -4.4, -3, -6], 1.3); ell(g, -9, -8, 0.9, 1.1); fs(g, C.line, null); ell(g, -3, -8, 0.9, 1.1); fs(g, C.line, null); break;
    case 'doves': for (let i = 0; i < 4; i++) dove(g, [-13, -3, 7, 15][i], [-1, 3, -2, 4][i], t + i * 0.7, 1, false); break;
    case 'bar': break; // 줄마다 따로 그려요
    case 'case': rr(g, -9, -21, 18, 18, 4); fs(g, ['#ff9f8a', '#9db8f0', '#ffd16b'][v % 3], C.line, 2); line(g, [-4, -21, -4, -28, 4, -28, 4, -21].slice(0, 4), 2); line(g, [4, -21, 4, -28], 2); line(g, [-4.6, -28, 4.6, -28], 3); for (const x of [-4, 0, 4]) line(g, [x, -18, x, -6], 1.3, 'rgba(90,52,54,.35)'); for (const x of [-6, 6]) { ell(g, x, -1.8, 2, 2); fs(g, '#4d4450', null); } heart(g, 0, -12, 3); fs(g, '#fff', null); break;
    case 'wet': g.beginPath(); g.moveTo(-10, 0); g.lineTo(-3, -24); g.lineTo(3, -24); g.lineTo(10, 0); g.closePath(); fs(g, '#ffd84d', C.line, 2); text(g, '!', 0, -12, 14); break;
  }
}
export function barrier(g, t) { // 공사 중 칸막이 (한 줄치)
  for (const s of [-1, 1]) line(g, [0, -3, s * 7, 1], 4);
  g.save(); g.transform(0.35, 0, -0.18, 1, 0, 0); rr(g, -14, -20, 28, 11, 3); fs(g, '#ffd84d', C.line, 2.4); g.fillStyle = C.line; for (const x of [-9, 0, 9]) { g.beginPath(); g.moveTo(x - 4, -10); g.lineTo(x, -19); g.lineTo(x + 4, -19); g.lineTo(x, -10); g.fill(); } g.restore();
  ell(g, 0, -24, 3.2, 3.2); fs(g, Math.sin(t * 10) > 0 ? '#ff5f74' : '#ffb3bd', C.line, 1.6);
}
function stall(g, t, v) { // 붕어빵 수레
  for (const x of [-18, 18]) { ell(g, x, -4, 5, 5); fs(g, '#4d4450', C.line, 1.6); ell(g, x, -4, 1.7, 1.7); fs(g, '#fff', null); }
  g.save(); g.translate(2, -13); pal(g, { v: (v & ~7) | 1, t, moving: false }); g.restore();
  rr(g, -28, -29, 56, 23, 4); fs(g, '#ffb867', C.line, 2.3); rr(g, -24, -24, 48, 13, 3); fs(g, '#fff6e2', C.line, 1.5); text(g, '붕어빵', 0, -17, 11.5, '#d8455d');
  for (const x of [-25, 25]) line(g, [x, -29, x, -66], 3.6);
  for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-32 + i * 10.7, -78); g.lineTo(-21.3 + i * 10.7, -78); g.lineTo(-21.3 + i * 10.7, -64); g.quadraticCurveTo(-26.6 + i * 10.7, -58, -32 + i * 10.7, -64); g.closePath(); fs(g, i % 2 ? '#fff' : '#ff7d8c', C.line, 1.8); }
  for (const x of [-14, 0, 14]) fish(g, x, -32, 0.62);
  for (const d of [-12, 6]) { const q = (t * 0.6 + d) % 1; g.globalAlpha = (1 - Math.abs(q)) * 0.7; ell(g, d + Math.sin(t * 3 + d) * 2, -40 - Math.abs(q) * 14, 3, 4); fs(g, '#fff', null); g.globalAlpha = 1; }
}
function fish(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.beginPath(); g.moveTo(9, 0); g.lineTo(16, -6); g.lineTo(16, 6); g.closePath(); fs(g, '#d9934a', C.line, 2.4); ell(g, 0, 0, 11, 7); fs(g, '#eaa95c', C.line, 2.4); ell(g, -5.5, -1.4, 1.4, 1.4); fs(g, C.line, null); line(g, [2, -4, 4, 0, 2, 4], 1.5, '#b87432'); g.restore();
}
export function dove(g, x, y, t, s = 1, fly = false) {
  g.save(); g.translate(x, y - (fly ? 12 + Math.sin(t * 9) * 3 : Math.abs(Math.sin(t * 5)) * 1.4)); g.scale(s, s);
  if (!fly) { line(g, [-1.5, -2, -2, 1], 1.4, '#ff8a6a'); line(g, [2, -2, 2, 1], 1.4, '#ff8a6a'); }
  g.beginPath(); g.moveTo(5, -7); g.lineTo(12, -8); g.lineTo(8, -2); g.closePath(); fs(g, '#8d95b5', C.line, 1.4);
  ell(g, 1, -6, 7, 5); fs(g, '#b9c0d8', C.line, 1.6); ell(g, -5, -12, 4.2, 4); fs(g, '#b9c0d8', C.line, 1.6); ell(g, -3.4, -8.8, 2.6, 1.4); fs(g, '#8fd3b5', null);
  g.beginPath(); g.moveTo(-9, -12.6); g.lineTo(-12.4, -11.2); g.lineTo(-8.6, -10.6); g.closePath(); fs(g, '#ffb347', C.line, 1); ell(g, -6, -12.8, 0.9, 1.1); fs(g, C.line, null);
  if (fly) { const a = Math.sin(t * 24) * 0.9; g.save(); g.translate(2, -8); g.rotate(a); ell(g, 2, -6, 4, 8, 0.4); fs(g, '#dfe4f2', C.line, 1.4); g.restore(); } else { ell(g, 3, -6.4, 4, 2.6, 0.15); fs(g, '#dfe4f2', C.line, 1.2); }
  g.restore();
}

// ───────────────────────── 아이템 ─────────────────────────
export function item(g, k, t, o = {}) {
  g.save(); g.lineJoin = 'round';
  if (k === 'coffee') {
    g.beginPath(); g.moveTo(-8, -7); g.lineTo(8, -7); g.lineTo(6, 11); g.quadraticCurveTo(0, 13, -6, 11); g.closePath(); fs(g, '#c98e5f', C.line, 2); g.beginPath(); g.moveTo(-7.6, -4); g.lineTo(7.6, -4); g.lineTo(7.2, 0); g.lineTo(-7.2, 0); g.closePath(); fs(g, '#fff0dc', null);
    for (const [x, y] of [[-3, 3], [2.6, 5]]) { rr(g, x - 2.2, y - 2.2, 4.4, 4.4, 1); fs(g, 'rgba(255,255,255,.6)', null); } rr(g, -9.5, -10.4, 19, 4, 2); fs(g, '#fff', C.line, 1.8); line(g, [2, -10, 5, -19], 4); line(g, [2, -10, 5, -19], 1.9, '#59c3b5');
  } else if (k === 'buds') {
    rr(g, -10, -8, 20, 17, 7); fs(g, '#fff', C.line, 2); line(g, [-10, -1, 10, -1], 1.4); ell(g, 0, 3, 1.4, 1.4); fs(g, '#59c3b5', null);
    for (const s of [-1, 1]) { ell(g, s * 5, -10, 4, 4); fs(g, '#fff', C.line, 1.8); line(g, [s * 6.6, -9, s * 6.8, -4], 3.8); line(g, [s * 6.6, -9, s * 6.8, -4], 1.8, '#fff'); }
  } else if (k === 'flower') bouquet(g, 0, 0, 0, 1.15);
  else if (k === 'jersey') jerseyIcon(g, o.j, 0.68);
  else if (k === 'boba') {
    g.beginPath(); g.moveTo(-9, -9); g.lineTo(9, -9); g.lineTo(6.6, 12); g.quadraticCurveTo(0, 14, -6.6, 12); g.closePath(); fs(g, '#f0c9a0', C.line, 2); for (const [x, y] of [[-4, 9], [0, 10.4], [4, 9], [-2, 6], [2.4, 6.2]]) { ell(g, x, y, 1.9, 1.9); fs(g, '#6a4030', null); }
    g.beginPath(); g.arc(0, -9, 9.4, Math.PI, 0); g.closePath(); fs(g, 'rgba(255,255,255,.75)', C.line, 1.9); line(g, [1, -12, 4, -24], 5); line(g, [1, -12, 4, -24], 2.6, '#ff8a98');
  } else if (k === 'mega') {
    g.rotate(-0.2 + Math.sin(t * 8) * 0.06); g.beginPath(); g.moveTo(-9, -4); g.lineTo(9, -12); g.lineTo(9, 10); g.lineTo(-9, 4); g.closePath(); fs(g, '#ff7d8c', C.line, 2); rr(g, -14, -5, 7, 10, 3); fs(g, '#fff', C.line, 1.8); line(g, [-6, 5, -4, 12], 5); line(g, [-6, 5, -4, 12], 2.4, '#fff'); ell(g, 9, -1, 3, 11); fs(g, '#ffd9df', C.line, 1.8);
  } else if (k === 'dove') dove(g, 1, 9, t, 1.3);
  g.restore();
}
export const ITEM_INFO = { coffee: '커피: 슝!', buds: '이어폰: 잔소리가 안 들려요', flower: '꽃다발: 여자친구가 사르르', boba: '버블티: 잔소리 가득!', mega: '확성기: 다음 잔소리가 두 줄!', dove: '비둘기 친구들 출동!' };

// ───────────────────────── 잔소리 ─────────────────────────
export function speech(g, s, x, y, size, o = {}) { // 말풍선. 꼬리는 (tx, ty) 쪽으로
  g.font = `${size}px ${FONT}`; const w = Math.max(size * 1.8, g.measureText(s).width + size * 1.15), h = size * 1.72, r = h / 2;
  const { fill = '#fff', col = C.line, tx = 0, ty = h, lw = 2.2 } = o;
  g.save(); g.translate(x, y); g.lineJoin = 'round';
  const a = Math.atan2(ty, tx), bx = Math.max(-w / 2 + r, Math.min(w / 2 - r, tx * 0.6)), px = -Math.sin(a) * size * 0.36, py = Math.cos(a) * size * 0.36;
  const tail = () => { g.beginPath(); g.moveTo(bx + px, py + Math.sign(ty) * 2); g.lineTo(tx, ty); g.lineTo(bx - px, -py + Math.sign(ty) * 2); g.closePath(); };
  tail(); fs(g, null, C.line, lw * 2); rr(g, -w / 2, -h / 2, w, h, r); fs(g, fill, C.line, lw); tail(); fs(g, fill, null);
  text(g, s, 0, size * 0.05, size, col); g.restore(); return w;
}
export function nag(g, k, t, o = {}) {
  if (k === 'msg') { // 날아오는 "어디야?" 말풍선 (화난 눈썹)
    const s = 1 + Math.sin(t * 16) * 0.04; g.save(); g.translate(0, -34); g.scale(s * (o.big ? 1.25 : 1), s * (o.big ? 1.25 : 1));
    for (let i = 0; i < 3; i++) line(g, [34 + ((t * 90 + i * 9) % 14), -8 + i * 8, 46 + ((t * 90 + i * 9) % 14), -8 + i * 8], 2.6, 'rgba(255,125,140,.75)');
    speech(g, o.txt || '어디야?', 0, 0, 17, { fill: '#ff7d8c', col: '#fff', tx: -34, ty: 9 }); g.restore();
  } else if (k === 'wave') { // 바닥을 구르는 큰소리 (한 줄치)
    g.save(); const s = 1 + Math.sin(t * 22 + (o.i || 0)) * 0.08; g.scale(s, s);
    star(g, 0, -9, 17, t * 5); fs(g, '#ff5f74', C.line, 2.2); star(g, 0, -9, 9.5, t * 5); fs(g, '#ffd84d', null); g.restore();
  } else if (k === 'dove') for (let i = 0; i < 4; i++) dove(g, [-14, -3, 8, 17][i], [0, 5, -3, 4][i], t + i * 0.37, 1, true);
}
// 우산 자리: 여기를 지나는 동안 우산이 펴져서 잔소리를 막아요. 가운데가 원점, w는 반폭
export function rug(g, w, t, on) {
  rr(g, -w, -15, w * 2, 28, 13); fs(g, on ? '#c9f2e8' : '#dff6f0', '#59c3b5', 2.6); rr(g, -w + 5, -10.5, w * 2 - 10, 19, 9); g.setLineDash([7, 6]); g.lineDashOffset = -t * 14; fs(g, null, '#8ed8cc', 1.8); g.setLineDash([]);
  for (const x of [-w * 0.58, 0, w * 0.58]) { g.save(); g.translate(x, 5 + Math.sin(t * 4 + x) * 0.8); umbrella(g, 9.5); g.restore(); }
}
export function umbrella(g, r) { // 손잡이 끝이 원점 근처, 위로 펴져요
  line(g, [0, 0, 0, -r * 1.1], r * 0.3); line(g, [0, 0, 0, -r * 1.1], r * 0.13, '#ffe27a');
  const y = -r * 0.75, top = () => { g.beginPath(); g.moveTo(-r, y); g.bezierCurveTo(-r * 0.95, y - r * 1.15, r * 0.95, y - r * 1.15, r, y); for (let i = 0; i < 4; i++) { const x = r - (i + 1) * r * 0.5; g.quadraticCurveTo(x + r * 0.25, y - r * 0.22, x, y); } g.closePath(); };
  top(); fs(g, '#ff9fb2', null); g.save(); top(); g.clip(); g.fillStyle = '#fff'; for (const x of [-0.5, 0.25]) { g.beginPath(); g.moveTo(0, y - r); g.lineTo(x * r, y + 2); g.lineTo((x + 0.32) * r, y + 2); g.closePath(); g.fill(); } g.restore();
  top(); fs(g, null, C.line, Math.max(1.5, r * 0.085)); ell(g, 0, y - r * 0.9, r * 0.08, r * 0.08); fs(g, C.line, null);
}
export { manHead, C, rr, heart, ell, fs, line, star };
