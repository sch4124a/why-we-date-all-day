// 양복 위에 걸친 롱코트와 색을 바꿀 수 있는 승무원 복장. outfits.js가 불러요.
//   샵 옷: 뽀글이 'brown'(갈색 롱코트), 여자친구 'black'(블랙 롱코트)
//   게임 시작 화면의 두 사람: 옷 이름이 '@bite'처럼 @와 게임 id예요. 늘 양복에 롱코트와 승무원 복장이고 색만 게임마다 달라요 (사용자 요청).
//   시작 화면에서는 drawMan(g, { ...cast('bite').man, t })처럼 불러요. 샵에서 고른 옷은 게임 안에서만 보여요.
// 좌표계는 art.js와 같아요. art.js와 서로 불러서, 처음 읽을 때는 C를 쓸 수 없어요.
import { C, ell, fs, rr, line } from './art.js';
import { ARMY, camo } from './army.js';

const SKIN = '#ffe3cf', GOLD = '#ffd66b';
export const tone = (hex, to, q) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - q) + parseInt(to.slice(i, i + 2), 16) * q).toString(16).padStart(2, '0')).join(''); // 두 색 섞기
const dark = (c, q = 0.28) => tone(c, '#2a1a2a', q), light = (c, q = 0.28) => tone(c, '#ffffff', q);

// 게임마다 [코트, 양복, 넥타이], [승무원 복장, 스카프]. 넥타이와 유니폼, 코트와 스카프를 비슷한 색으로 맞춰서 커플 옷처럼 보여요. 새 게임은 한 줄만 더하면 돼요
export const CAST = {
  bite: [['#4b5c8f', '#3a3d52', '#e5484d'], ['#e5484d', '#59c3b5']],
  where: [['#b98a5c', '#4a4657', '#4f93d6'], ['#5a9fe0', '#ffe27a']],
  fart: [['#5f7f58', '#55493f', '#f2a93b'], ['#f2a93b', '#5f9a63']],
  lunch: [['#8c3a4e', '#3f3a4a', '#ff8a3d'], ['#f47a3a', '#fff0c9']],
  clean: [['#8d99b5', '#454c66', '#3fb39d'], ['#3fb39d', '#ffb3c4']],
  wake: [['#6a5596', '#44405c', '#b795ea'], ['#a883e0', '#ffe27a']],
  hit: [['#d9b98c', '#5a4a52', '#ee6f98'], ['#ee6f98', '#fff3df']],
  bed: [['#e8dcc6', '#56607f', '#3f66bd'], ['#3f66bd', '#ffd5a0']],
  peek: [['#4b4759', '#7d7a90', '#c23a56'], ['#b8344f', '#c9c3ea']],
};
export const cast = (id, hair = []) => ({ man: { wear: '@' + id, props: [] }, crew: { wear: '@' + id, props: hair } });

// ───────────── 양복에 롱코트 ─────────────
export const BROWN = ['#a9713f', '#4a3a3c', '#a8323f'];
export const coatColors = (kind) => (kind === 'brown' ? BROWN : kind?.[0] === '@' ? CAST[kind.slice(1)]?.[0] : null);
function longcoat([coat, suit, tie]) {
  const lo = dark(coat), hi = light(coat), deep = dark(coat, 0.5), sd = dark(suit, 0.35);
  return {
    boots: true, leg: suit, shoe: '#4a2f2a', sleeve: coat, hand: SKIN, back: coat, // boots: 누워 있을 때 사람 발로 보여요
    body(g, t, fx) {
      const w = Math.sin(t * 4.2) * 1.1, k = (fx || 0) * 1.5; // 자락이 살랑살랑
      // 코트 안감과 양복
      g.beginPath(); g.moveTo(-11, -34); g.lineTo(-14 - k + w, -6); g.lineTo(14 - k + w, -6); g.lineTo(11, -34); g.closePath(); fs(g, deep, null);
      for (const s of [-1, 1]) { line(g, [s * 4.6, -16, s * 5.2, -5], 8.4); line(g, [s * 4.6, -16, s * 5.2, -4], 6, suit); } // 바지
      g.beginPath(); g.moveTo(-9.4, -36); g.lineTo(-9.4, -15.4); g.quadraticCurveTo(0, -12.4, 9.4, -15.4); g.lineTo(9.4, -36); g.closePath(); fs(g, suit, C.line, 1.6);
      g.beginPath(); g.moveTo(-6, -37); g.lineTo(0, -22.4); g.lineTo(6, -37); g.closePath(); fs(g, '#fff', C.line, 1.2);
      g.beginPath(); g.moveTo(-1.9, -33.6); g.lineTo(1.9, -33.6); g.lineTo(1.1, -31); g.lineTo(2.3, -25.6); g.lineTo(0, -22.9); g.lineTo(-2.3, -25.6); g.lineTo(-1.1, -31); g.closePath(); fs(g, tie, C.line, 1.1);
      for (const s of [-1, 1]) line(g, [s * 6.2, -35, s * 4.8, -28.6, s * 0.6, -21.6], 1.5, sd); // 양복 깃
      for (const y of [-19.6, -16.4]) { ell(g, 0, y, 0.95, 0.95); fs(g, GOLD, null); }
      // 양쪽으로 열린 긴 코트. 아래로 갈수록 넓어져요
      for (const s of [-1, 1]) {
        const x = (v) => s * v - k + w, side = () => { g.beginPath(); g.moveTo(s * 11.6, -36.4); g.bezierCurveTo(s * 15.4, -28, s * 13, -20, x(17.6), -5); g.quadraticCurveTo(x(12.4), -2.6, x(7.4), -4); g.bezierCurveTo(s * 7.6, -12, s * 6.4, -18, s * 7, -24); g.lineTo(s * 5.4, -36.4); g.closePath(); };
        g.save(); side(); g.fillStyle = coat; g.fill(); g.clip();
        line(g, [s * 16.4, -30, s * 15.2, -18, x(19), -3], 3.4, lo); // 옆 그늘
        g.restore(); side(); fs(g, null, C.line, 2.2);
        g.beginPath(); g.moveTo(s * 9.2, -14.6); g.lineTo(s * 13.8, -16); g.lineTo(s * 14.2, -13.4); g.lineTo(s * 9.6, -12); g.closePath(); fs(g, coat, C.line, 1.1); // 주머니 덮개
        // 넓은 깃
        g.beginPath(); g.moveTo(s * 5, -37.4); g.lineTo(s * 11, -36); g.lineTo(s * 12, -30.4); g.lineTo(s * 9.4, -30); g.lineTo(s * 10.4, -27.8); g.lineTo(s * 6.8, -20.6); g.quadraticCurveTo(s * 6.6, -29, s * 5, -37.4); g.closePath(); fs(g, hi, C.line, 1.5);
      }
      g.beginPath(); g.moveTo(-12.4, -23.6); g.lineTo(-10.8, -27); g.lineTo(-8.8, -24); g.closePath(); fs(g, '#fff', C.line, 1); // 가슴 주머니의 하얀 손수건
      for (const y of [-20.4, -8.6]) { ell(g, 9.2, y, 1.3, 1.3); fs(g, GOLD, C.line, 0.8); } // 금 단추
    },
  };
}

// ───────────── 여자친구 블랙 롱코트 ─────────────
export const BLACK = { coat: '#38333f', hi: '#6a6276', lo: '#26222c', knit: '#f4e9d8', gold: '#f2cd7a' };
const black = {
  leg: '#4b4450', shoe: '#2c2731', sleeve: BLACK.coat, hand: SKIN, back: BLACK.coat,
  body(g, t, jig) { // 허리를 묶은 까만 롱코트에 크림색 니트. 금 단추와 진주로 고급지게
    const w = Math.sin(t * 3.6) * 0.8 + (jig || 0) * 0.8, B = BLACK;
    const cut = () => { g.beginPath(); g.moveTo(-10.6, -36); g.bezierCurveTo(-14, -29, -11.4, -23, -10.8, -20.4); g.bezierCurveTo(-13.4, -14, -15, -9, -16.4 + w, -5); g.quadraticCurveTo(-8, -2, 0, -3.4); g.quadraticCurveTo(8, -2, 16.4 + w, -5); g.bezierCurveTo(15, -9, 13.4, -14, 10.8, -20.4); g.bezierCurveTo(11.4, -23, 14, -29, 10.6, -36); g.closePath(); };
    g.save(); cut(); g.fillStyle = B.coat; g.fill(); g.clip();
    for (const s of [-1, 1]) { line(g, [s * 6.8, -18, s * 9 + w, -3], 1.4, B.lo); line(g, [s * 12, -15, s * 14 + w, -4], 1.2, B.hi); } // 윤기와 주름
    line(g, [2.2, -20, 3.4 + w * 0.7, -2], 1.5, B.hi); // 여밈
    g.restore(); cut(); fs(g, null, C.line, 2.2);
    g.beginPath(); g.moveTo(-6.4, -37); g.lineTo(0, -24.4); g.lineTo(6.4, -37); g.closePath(); fs(g, B.knit, C.line, 1.2); // 크림색 니트
    line(g, [-4.6, -34.2, 0, -30.8, 4.6, -34.2], 1.1, '#d8c5a4');
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 5, -37.2); g.lineTo(s * 10.8, -35.6); g.lineTo(s * 11.6, -30); g.lineTo(s * 9, -29.6); g.lineTo(s * 9.8, -27.6); g.lineTo(0.6 + s * 0.6, -21.6); g.closePath(); fs(g, B.hi, C.line, 1.4); } // 새틴 깃
    line(g, [-11.2, -19.6, 0, -17, 11.2, -19.6], 4.6); line(g, [-11.2, -19.6, 0, -17, 11.2, -19.6], 2.6, B.lo); rr(g, -2.5, -20.4, 5, 4.6, 1.2); fs(g, null, B.gold, 1.5); // 허리띠와 금 버클
    line(g, [2, -17, 4.6, -12.6, 3.8, -9.6], 3.6); line(g, [2, -17, 4.6, -12.6, 3.8, -9.6], 2, B.lo);
    for (const y of [-13.4, -9]) for (const s of [-1, 1]) { ell(g, s * 5.4 - 1.6 + w * 0.5, y, 1.3, 1.3); fs(g, B.gold, C.line, 0.8); }
  },
};

// ───────────── 승무원 복장 ─────────────
const crewColors = (kind) => (kind?.[0] === '@' ? CAST[kind.slice(1)]?.[1] : null);
export const cap = (kind) => { const c = crewColors(kind); return c && [c[0], light(c[0], 0.35)]; }; // 배 모양 모자의 [색, 밝은 줄]
function uniform([col, scarf]) {
  const lo = dark(col, 0.2);
  return {
    leg: '#f6cdb6', shoe: dark(col, 0.45), sleeve: col, hand: SKIN, back: col,
    body(g) {
      g.beginPath(); g.moveTo(-10, -22); g.quadraticCurveTo(-14.2, -15, -13, -8.4); g.quadraticCurveTo(0, -5, 13, -8.4); g.quadraticCurveTo(14.2, -15, 10, -22); g.closePath(); fs(g, lo, C.line, 2.2); line(g, [4.6, -14, 5.6, -7.4], 1.2, dark(col, 0.4));
      g.beginPath(); g.moveTo(-10.5, -35); g.quadraticCurveTo(-14, -26, -12.8, -17); g.quadraticCurveTo(0, -13.4, 12.8, -17); g.quadraticCurveTo(14, -26, 10.5, -35); g.closePath(); fs(g, col, C.line, 2.2);
      g.beginPath(); g.moveTo(-6, -35.5); g.lineTo(0, -24.4); g.lineTo(6, -35.5); g.closePath(); fs(g, '#fff', C.line, 1.3); line(g, [0, -24, 0, -15.6], 1.2, dark(col, 0.4));
      for (const y of [-22, -18]) { ell(g, 2.6, y, 1.2, 1.2); fs(g, GOLD, C.line, 0.7); }
      g.beginPath(); g.moveTo(-7, -36); g.quadraticCurveTo(0, -31, 7, -36); g.quadraticCurveTo(0, -27.6, -7, -36); fs(g, scarf, C.line, 1.3); // 목에 맨 스카프
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(3.5, -32); g.quadraticCurveTo(3.5 + s * 5, -29, 4.5 + s * 4.5, -24.6); g.quadraticCurveTo(3.5 + s, -27, 3.5, -32); fs(g, s > 0 ? light(scarf, 0.35) : scarf, C.line, 1.2); }
      ell(g, -7.6, -27, 1.5, 1.5); fs(g, GOLD, null); line(g, [-10.4, -28, -7.6, -27, -5, -28], 1.3, GOLD); // 날개 배지
    },
  };
}

// 방구 피하기의 뒷모습에 쓰는 색 (fart/js/chars.js)
export function backLook(who, kind) {
  if (kind === 'army') return { kind: 'army', top: camo(), bot: camo(), trim: ARMY.seam };
  if (who === 'man') { const c = coatColors(kind); return c && { kind: 'long', top: c[0], bot: c[0], in: dark(c[0], 0.5), belt: dark(c[0]), lapel: light(c[0]), trim: GOLD }; }
  if (kind === 'black') return { kind: 'long', top: BLACK.coat, bot: BLACK.coat, in: BLACK.hi, belt: BLACK.lo, lapel: BLACK.hi, trim: BLACK.gold };
  const c = crewColors(kind); return c && { kind: 'uni', top: c[0], bot: dark(c[0], 0.2), scarf: c[1], trim: GOLD };
}

const memo = {}, once = (id, make) => (memo[id] ||= make());
export const coatMan = (kind) => { const c = coatColors(kind); return c && once('man' + kind, () => longcoat(c)); };
export const coatCrew = (kind) => { if (kind === 'black') return black; const c = crewColors(kind); return c && once('crew' + kind, () => uniform(c)); };
