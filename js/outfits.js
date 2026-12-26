// 입는 옷 그림: 뽀글이의 동물 옷과 승무원의 시대별 유니폼. 축구 유니폼과 외출복은 closet.js에 있어요.
// 좌표계는 art.js와 같아요. 몸은 발밑이 원점, 머리는 얼굴 가운데가 원점이고 R이 얼굴 반지름.
import { C, ell, fs, rr, line, heart, star } from './art.js';
import { kitOf, dayOf, dayHat } from './closet.js';
import { coatMan, coatCrew, cap } from './coats.js';
import { armyOf, armyCap } from './army.js';

const TAU = Math.PI * 2;
const GOLD = '#ffd66b', NAVY = '#33456e', SKY = '#86b0d3', GLOVE = '#fffdf6';

function leaf(g, x, y, r, a, col, lw) {
  g.save(); g.translate(x, y); g.rotate(a);
  g.beginPath(); g.moveTo(0, r * 0.5); g.quadraticCurveTo(-r * 0.75, -r * 0.2, 0, -r); g.quadraticCurveTo(r * 0.75, -r * 0.2, 0, r * 0.5); g.closePath();
  fs(g, col, C.line, lw);
  line(g, [0, r * 0.25, 0, -r * 0.55], lw * 0.7, 'rgba(255,255,255,.55)');
  g.restore();
}
function bow(g, x, y, s, col, knot, lw = 1.4) {
  for (const k of [-1, 1]) {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + k * s * 1.5, y - s); g.quadraticCurveTo(x + k * s * 1.9, y, x + k * s * 1.5, y + s); g.closePath();
    fs(g, col, C.line, lw);
  }
  ell(g, x, y, s * 0.42, s * 0.5); fs(g, knot, C.line, lw);
}

// ───────────────────────── 뽀글이 동물 옷 ─────────────────────────

const SUITS = {
  lion: { f: '#ffca5f', in: '#fff1cf', paw: '#fff1cf' },
  bunny: { f: '#fffaf6', in: '#ffd3d8', paw: '#ffd3d8' },
  bear: { f: '#a9d8f2', in: '#ffffff', paw: '#ffffff' },
  bird: { f: '#4fbcc4', in: '#f4fffd', paw: '#ffb545' },
  leaf: { f: '#a9d24f', in: '#e7f5bd', paw: '#7fb53c' },
};
const LEAVES = ['#3fa65a', '#5cbf5f', '#2f8c50'];

// 북부대공 롱코트: 밤하늘색 코트, 눈처럼 하얀 털 깃, 은 장식과 얼음 보석
const DUKE = { coat: '#39406b', dark: '#2a2f52', in: '#8c3350', fur: '#eef1f8', tuft: '#b9c5dc', silver: '#e3eaf6', ice: '#8fe3ff' };
function fur(g, tufts, lw) { // 북슬북슬 털 깃. [x, y, 길이, 방향(라디안, 0은 아래)]
  const one = (x, y, r, a, col, grow) => {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(-r * 0.62 - grow, -r * 0.3); g.quadraticCurveTo(-r * 0.7 - grow, r * 0.5, r * 0.06, r + grow * 1.5); g.quadraticCurveTo(r * 0.7 + grow, r * 0.4, r * 0.62 + grow, -r * 0.3); g.quadraticCurveTo(0, -r * 0.9 - grow, -r * 0.62 - grow, -r * 0.3); g.closePath(); g.fillStyle = col; g.fill(); g.restore();
  };
  for (const pass of [0, 1]) for (const [x, y, r, a] of tufts) one(x, y, r, a, pass ? DUKE.fur : C.line, pass ? 0 : lw);
  for (const [x, y, r, a] of tufts) { g.save(); g.translate(x, y); g.rotate(a); line(g, [-r * 0.26, r * 0.05, -r * 0.06, r * 0.62], r * 0.17, DUKE.tuft); line(g, [r * 0.24, -r * 0.1, r * 0.2, r * 0.36], r * 0.14, DUKE.tuft); g.restore(); }
}
function gem(g, x, y, r) { // 얼음 보석
  g.beginPath(); g.moveTo(x, y - r * 1.3); g.lineTo(x + r, y); g.lineTo(x, y + r * 1.3); g.lineTo(x - r, y); g.closePath(); fs(g, DUKE.ice, C.line, r * 0.5);
  line(g, [x - r * 0.35, y - r * 0.2, x, y - r * 0.7], r * 0.32, '#fff');
}
const duke = {
  boots: true, leg: '#33324a', shoe: '#33324a', sleeve: DUKE.coat, hand: DUKE.silver,
  body(g, t, fx) {
    const w = Math.sin(t * 4.2) * 1.3, k = fx * 1.6; // 자락이 살랑살랑
    const coat = () => { g.beginPath(); g.moveTo(-11.5, -36); g.bezierCurveTo(-16, -28, -11.5, -22, -13, -17); g.quadraticCurveTo(-18, -11, -18.6 - k + w, -4.6); g.quadraticCurveTo(-9, -1.8 - w * 0.4, 0, -4.4); g.quadraticCurveTo(9, -1.8 + w * 0.4, 18.6 - k + w, -4.6); g.quadraticCurveTo(18, -11, 13, -17); g.bezierCurveTo(11.5, -22, 16, -28, 11.5, -36); g.closePath(); };
    g.save(); coat(); g.fillStyle = DUKE.coat; g.fill(); g.clip();
    g.beginPath(); g.moveTo(0, -18); g.lineTo(-6.5 + w, 0); g.lineTo(6.5 + w, 0); g.closePath(); g.fillStyle = DUKE.in; g.fill(); // 와인색 안감
    for (const s of [-1, 1]) line(g, [s * 0.6, -18, s * 6.6 + w, 0], 1.6, DUKE.silver);
    line(g, [-22 - k + w, -8.2, -9, -5.4 - w * 0.4, -5, -6], 1.5, DUKE.silver); line(g, [22 - k + w, -8.2, 9, -5.4 + w * 0.4, 5, -6], 1.5, DUKE.silver); // 은빛 밑단
    g.restore(); coat(); fs(g, null, C.line, 2.2);
    line(g, [-12.4, -18.2, 0, -15.8, 12.4, -18.2], 3.8, DUKE.dark); rr(g, -2.7, -19.6, 5.4, 5, 1.4); fs(g, DUKE.silver, C.line, 1.2); // 허리띠
    for (const s of [-1, 1]) ell(g, s * 5, -22.4, 1.35, 1.35), fs(g, DUKE.silver, C.line, 0.8);
    line(g, [-10.5, -29, -6.5, -22, 0.4, -26.5], 1.3, DUKE.silver); line(g, [-11.4, -27.5, -8, -19.6, 0.4, -25], 1, DUKE.silver); // 은 사슬
    g.beginPath(); g.moveTo(-6, -37); g.lineTo(0, -25.6); g.lineTo(6, -37); g.closePath(); fs(g, '#fff', C.line, 1.4); // 하얀 셔츠와 보석 브로치
    fur(g, [[-14.4, -33.6, 5, 0.75], [-10.2, -32.6, 5.6, 0.4], [14.4, -33.6, 5, -0.75], [10.2, -32.6, 5.6, -0.4]], 1.8);
    gem(g, 0, -29.6, 3);
  },
};

// 얼굴 뒤로 보이는 모자 안쪽과 귀
export function hoodBack(g, R, kind, fx, t) {
  if (kind === 'duke') { // 어깨에서 턱 옆까지 올라오는 털 깃. 턱 밑은 열려 있어요
    for (const s of [-1, 1]) fur(g, [[0.94, 0.24, 0.36, 1.75], [0.95, 0.48, 0.42, 1.35], [0.84, 0.72, 0.44, 0.95], [0.62, 0.9, 0.42, 0.5]].map(([x, y, r, a], i) => [(s * x - fx * 0.06) * R, (y + Math.sin(t * 4 + i) * 0.012) * R, r * R, -s * (a + Math.sin(t * 3.4 + i * 0.9) * 0.05)]), R * 0.085);
    return;
  }
  const S = SUITS[kind], lw = R * 0.085, x0 = -fx * R * 0.08;
  if (!S) return;
  const flop = Math.sin(t * 9) * 0.06;
  if (kind === 'lion') {
    for (const pass of [0, 1]) for (let i = 0; i < 14; i++) { // 갈기
      const a = (i / 14) * TAU + 0.2, rad = R * (1.16 + 0.03 * Math.sin(t * 8 + i));
      ell(g, x0 + Math.cos(a) * rad, -R * 0.16 + Math.sin(a) * rad * 0.98, R * 0.33 + (pass ? 0 : lw), R * 0.33 + (pass ? 0 : lw));
      g.fillStyle = pass ? (i % 2 ? '#d98640' : '#c97434') : C.line; g.fill();
    }
  }
  if (kind === 'bear') for (const s of [-1, 1]) { ell(g, x0 + s * R * 0.86, -R * 1.12, R * 0.34, R * 0.34); fs(g, '#4d9fd6', C.line, lw); ell(g, x0 + s * R * 0.86, -R * 1.1, R * 0.17, R * 0.17); fs(g, S.in, null); }
  if (kind === 'bunny') {
    for (const s of [-1, 1]) {
      g.save(); g.translate(x0 + s * R * 0.45, -R * 1.2); g.rotate(s * (0.16 + flop));
      ell(g, 0, -R * 0.5, R * 0.27, R * 0.68); fs(g, S.f, C.line, lw);
      ell(g, 0, -R * 0.46, R * 0.12, R * 0.46); fs(g, S.in, null);
      if (s > 0) { ell(g, R * 0.14, -R * 0.98, R * 0.36, R * 0.24, 0.5); fs(g, S.f, C.line, lw); } // 한쪽 귀는 접혔어요
      g.restore();
    }
  }
  if (kind === 'leaf') for (let i = 0; i < 15; i++) {
    const a = Math.PI * 0.93 + (i / 14) * Math.PI * 1.14, rad = R * 1.2;
    leaf(g, x0 + Math.cos(a) * rad, -R * 0.2 + Math.sin(a) * rad, R * 0.52, a + Math.PI / 2 + Math.sin(t * 7 + i) * 0.08, LEAVES[i % 3], lw * 0.8);
  }
  ell(g, x0, -R * 0.18, R * 1.2, R * 1.18); fs(g, S.f, C.line, lw);
}
// 머리카락 위로 덮이는 모자 앞쪽. 앞머리는 뽀글뽀글 그대로 보여요
export function hoodFront(g, R, kind, fx, t) {
  if (kind === 'army') return armyCap(g, R, fx);
  const S = SUITS[kind], lw = R * 0.085, x0 = -fx * R * 0.08, x1 = fx * R * 0.05;
  if (!S) return;
  const ring = () => { g.beginPath(); g.ellipse(x0, -R * 0.18, R * 1.2, R * 1.18, 0, 0, TAU); g.moveTo(x1 + R * 0.99, R * 0.1); g.ellipse(x1, R * 0.1, R * 0.99, R * 0.95, 0, 0, TAU); };
  ring(); g.fillStyle = S.f; g.fill('evenodd');
  ell(g, x1, R * 0.1, R * 0.99, R * 0.95); fs(g, null, C.line, lw);
  ell(g, x0, -R * 0.18, R * 1.2, R * 1.18); fs(g, null, C.line, lw);
  if (kind === 'lion') {
    for (const s of [-1, 1]) { ell(g, x0 + s * R * 0.78, -R * 1.06, R * 0.27, R * 0.27); fs(g, S.f, C.line, lw); ell(g, x0 + s * R * 0.78, -R * 1.04, R * 0.13, R * 0.13); fs(g, '#e79a4c', null); }
    for (const d of [-0.2, 0, 0.2]) line(g, [x0 + d * R, -R * 1.3, x0 + d * R * 0.8, -R * 1.08], lw, '#d98640');
  }
  if (kind === 'bear') { ell(g, x0, -R * 1.08, R * 0.13, R * 0.09); fs(g, C.line, null); for (const s of [-1, 1]) { ell(g, x0 + s * R * 0.32, -R * 1.14, R * 0.055, R * 0.07); fs(g, C.line, null); } }
  if (kind === 'bunny') { for (const s of [-1, 1]) { ell(g, x0 + s * R * 0.3, -R * 1.1, R * 0.05, R * 0.065); fs(g, C.line, null); } heart(g, x0, -R * 1.04, R * 0.08); fs(g, '#ff8a98', null); }
  if (kind === 'bird') {
    for (const [d, a] of [[-0.16, -0.5], [0, 0], [0.16, 0.5]]) { g.save(); g.translate(x0 + d * R, -R * 1.3); g.rotate(a + Math.sin(t * 8) * 0.08); ell(g, 0, -R * 0.16, R * 0.1, R * 0.26); fs(g, S.f, C.line, lw * 0.9); g.restore(); }
    g.beginPath(); g.moveTo(x1 - R * 0.36, -R * 0.93); g.quadraticCurveTo(x1, -R * 1.16, x1 + R * 0.36, -R * 0.93); g.quadraticCurveTo(x1, -R * 0.52, x1 - R * 0.36, -R * 0.93); g.closePath(); fs(g, '#ffc94d', C.line, lw); // 부리 챙
    line(g, [x1 - R * 0.24, -R * 0.88, x1, -R * 0.8, x1 + R * 0.24, -R * 0.88], lw * 0.7);
    for (const s of [-1, 1]) { ell(g, x0 + s * R * 0.56, -R * 0.98, R * 0.075, R * 0.09); fs(g, C.line, null); }
  }
  if (kind === 'leaf') {
    for (let i = 0; i < 9; i++) { const a = Math.PI * 1.1 + (i / 8) * Math.PI * 0.8; leaf(g, x0 + Math.cos(a) * R * 1.03, -R * 0.12 + Math.sin(a) * R * 1.02, R * 0.46, a + Math.PI / 2 + (i % 2 ? 0.3 : -0.3), LEAVES[(i + 1) % 3], lw * 0.8); }
    for (const s of [-1, 1]) { g.save(); g.translate(x0, -R * 1.42); g.rotate(s * (0.95 + Math.sin(t * 7) * 0.12)); ell(g, 0, -R * 0.26, R * 0.14, R * 0.28); fs(g, '#c4e86b', C.line, lw * 0.9); g.restore(); } // 새싹
    ell(g, x0 + R * 0.62, -R * 0.98, R * 0.15, R * 0.13); fs(g, '#ff6b5e', C.line, lw * 0.8); line(g, [x0 + R * 0.62, -R * 1.1, x0 + R * 0.62, -R * 0.86], lw * 0.6); // 무당벌레
  }
}

export function manSuit(kind) {
  if (kind === 'duke') return duke;
  const S = SUITS[kind];
  if (!S) return coatMan(kind) || armyOf(kind) || kitOf(kind);
  return {
    leg: S.f, shoe: S.paw, sleeve: S.f, hand: S.paw,
    body(g, t, fx) {
      // 꼬리
      const k = fx > 0 ? -1 : 1, wag = Math.sin(t * 9) * 2.5;
      if (kind === 'lion') { line(g, [k * 10, -16, k * 24, -14, k * 23, -25 + wag], 5.4); line(g, [k * 10, -16, k * 24, -14, k * 23, -25 + wag], 2.6, S.f); ell(g, k * 23, -27 + wag, 4, 5); fs(g, '#c97434', C.line, 1.6); }
      if (kind === 'bunny') { ell(g, k * 15.5, -15, 5, 5); fs(g, '#fff', C.line, 1.8); }
      if (kind === 'bear') { ell(g, k * 15, -15, 3.8, 3.8); fs(g, '#4d9fd6', C.line, 1.8); }
      if (kind === 'bird') for (const d of [-4, 0, 4]) { ell(g, k * 17, -15 + d * 0.8, 6.5, 2.7, k * (-0.25 + d * 0.09)); fs(g, S.f, C.line, 1.5); }
      if (kind === 'leaf') leaf(g, k * 15, -16 + wag * 0.4, 9, k * 1.9, LEAVES[1], 1.5);
      // 통통한 몸통
      g.beginPath();
      g.moveTo(-11, -36);
      g.bezierCurveTo(-19, -27, -19.5, -13, -13, -10);
      g.quadraticCurveTo(0, -6, 13, -10);
      g.bezierCurveTo(19.5, -13, 19, -27, 11, -36);
      g.closePath(); fs(g, S.f, C.line, 2.2);
      ell(g, 0, -19, 10.5, 9.6); fs(g, S.in, null);
      if (kind === 'lion') { // 빨간 넥타이
        g.beginPath(); g.moveTo(-2.4, -33); g.lineTo(2.4, -33); g.lineTo(1.6, -29.5); g.lineTo(3.4, -21); g.lineTo(0, -17.5); g.lineTo(-3.4, -21); g.lineTo(-1.6, -29.5); g.closePath(); fs(g, C.crimson, C.line, 1.4);
      }
      if (kind === 'bunny') { // 민트 손수건
        g.beginPath(); g.moveTo(-11, -34); g.quadraticCurveTo(0, -28, 11, -34); g.lineTo(0, -21.5); g.closePath(); fs(g, C.jadeLight, C.line, 1.5);
        heart(g, 0, -27.4, 1.9); fs(g, '#fff', null);
      }
      if (kind === 'bear') { bow(g, 0, -30.5, 4, '#2f7fbd', '#4d9fd6'); heart(g, 0, -18, 2.8); fs(g, '#ffb3bd', null); }
      if (kind === 'bird') for (const [x, y] of [[-4, -23], [4, -23], [0, -19], [-4, -15], [4, -15]]) line(g, [x - 2, y - 1, x, y + 1.6, x + 2, y - 1], 1.2, '#9ddbdc');
      if (kind === 'leaf') { for (const y of [-27, -21, -15]) { ell(g, 0, y, 1.5, 1.5); fs(g, '#ffb545', C.line, 1); } for (const s of [-1, 1]) leaf(g, s * 5, -33, 7, s * 1.9, LEAVES[s > 0 ? 0 : 1], 1.3); }
    },
    // 파랑새는 팔에 날개가 달렸어요
    wing: kind === 'bird' ? (g, x, y, ang, len) => {
      g.save(); g.translate(x, y); g.rotate(ang);
      const s = x < 0 ? 1 : -1;
      for (const d of [0.95, 0.6, 0.25]) { ell(g, s * 4.5, len * d, 3.6, 7.5, s * -0.7); fs(g, '#79d3d6', C.line, 1.4); }
      g.restore();
    } : null,
  };
}

// ───────────────────────── 승무원 유니폼 ─────────────────────────

const HAT = { ruby: 1, bowler: 1, navy: 1, sky: 1, knit: 1 };
export const hasHat = (kind) => !!HAT[kind] || !!cap(kind);

export function crewHat(g, R, kind, fx) {
  if (kind === 'knit') return dayHat(g, R, kind);
  const lw = R * 0.085;
  g.save();
  g.translate(-fx * R * 0.1 + R * 0.08, -R * 1.0);
  g.rotate(0.1);
  if (kind === 'ruby') { // 동그란 빨간 모자
    g.beginPath(); g.moveTo(-R * 0.58, R * 0.1); g.lineTo(-R * 0.5, -R * 0.32); g.quadraticCurveTo(0, -R * 0.52, R * 0.5, -R * 0.32); g.lineTo(R * 0.58, R * 0.1); g.quadraticCurveTo(0, -R * 0.12, -R * 0.58, R * 0.1); g.closePath();
    fs(g, '#ea3b3d', C.line, lw);
    line(g, [-R * 0.52, -R * 0.12, 0, -R * 0.33, R * 0.52, -R * 0.12], lw * 0.9, '#ff8a86');
    ell(g, 0, -R * 0.45, R * 0.08, R * 0.07); fs(g, '#ea3b3d', C.line, lw * 0.8);
  } else if (kind === 'bowler') { // 까만 중절모
    g.beginPath(); g.moveTo(-R * 0.52, R * 0.0); g.bezierCurveTo(-R * 0.56, -R * 0.85, R * 0.56, -R * 0.85, R * 0.52, R * 0.0); g.closePath(); fs(g, '#3b3240', C.line, lw);
    g.beginPath(); g.moveTo(-R * 0.53, -R * 0.2); g.quadraticCurveTo(0, -R * 0.36, R * 0.53, -R * 0.2); g.lineTo(R * 0.53, 0); g.quadraticCurveTo(0, -R * 0.16, -R * 0.53, 0); g.closePath(); fs(g, '#e0403f', null);
    g.beginPath(); g.moveTo(-R * 0.86, R * 0.0); g.quadraticCurveTo(0, -R * 0.28, R * 0.86, R * 0.0); g.quadraticCurveTo(R * 0.9, R * 0.17, R * 0.72, R * 0.14); g.quadraticCurveTo(0, -R * 0.08, -R * 0.72, R * 0.14); g.quadraticCurveTo(-R * 0.9, R * 0.17, -R * 0.86, 0); g.closePath(); fs(g, '#4a4052', C.line, lw);
    line(g, [-R * 0.3, -R * 0.42, -R * 0.2, -R * 0.55, 0, -R * 0.57], lw * 0.8, '#7d7087');
  } else { // 배 모양 모자
    const [col, hi] = cap(kind) || (kind === 'navy' ? [NAVY, '#51669a'] : [SKY, '#b5d2ea']);
    g.beginPath(); g.moveTo(-R * 0.66, R * 0.08); g.quadraticCurveTo(-R * 0.5, -R * 0.42, 0, -R * 0.5); g.quadraticCurveTo(R * 0.5, -R * 0.42, R * 0.66, R * 0.08); g.quadraticCurveTo(0, -R * 0.14, -R * 0.66, R * 0.08); g.closePath(); fs(g, col, C.line, lw);
    line(g, [-R * 0.56, -R * 0.08, -R * 0.1, -R * 0.16, R * 0.14, -R * 0.45], lw * 0.85, hi);
    star(g, R * 0.32, -R * 0.17, R * 0.12); fs(g, GOLD, C.line, lw * 0.6);
  }
  g.restore();
}

export function crewSuit(kind) {
  if (kind === 'ruby') return { sleeve: '#ea3b3d', hand: GLOVE, shoe: '#e9c9a2', leg: '#f6cdb6', body(g) {
    dress(g, '#ea3b3d', 15.5, -9);
    g.beginPath(); g.moveTo(-7, -36); g.quadraticCurveTo(-8, -30, 0, -29); g.quadraticCurveTo(8, -30, 7, -36); g.closePath(); fs(g, '#fff', C.line, 1.3);
    bow(g, 1, -30, 3.2, '#fffdf6', '#ffe3e0', 1.2);
    for (const y of [-24, -19]) { ell(g, 0, y, 1.3, 1.3); fs(g, GOLD, C.line, 0.8); }
    line(g, [-12.6, -17, 0, -13.6, 12.6, -17], 1.4, C.redDark);
  } };
  if (kind === 'bowler') return { sleeve: '#f04b38', hand: '#3b3240', shoe: '#3b3240', leg: '#c9a596', body(g) {
    dress(g, '#f04b38', 18, -8.5);
    for (const x of [-9, 0, 9]) line(g, [x * 0.75, -17, x * 1.25, -8.5], 1.2, '#c93326'); // 주름
    line(g, [-11.8, -19, 0, -15.8, 11.8, -19], 2.6, '#3b3240');
    ell(g, 0, -17.6, 2, 2); fs(g, GOLD, C.line, 1);
    for (const s of [-1, 1]) { // 줄무늬 깃
      g.beginPath(); g.moveTo(0, -30); g.lineTo(s * 8.5, -36.5); g.lineTo(s * 9.5, -29); g.closePath(); fs(g, '#ffd24d', C.line, 1.3);
      line(g, [s * 4, -32.8, s * 6, -29.5], 1.4, '#3f78c9'); line(g, [s * 6.4, -34.6, s * 8.2, -29.4], 1.4, '#e0403f');
    }
  } };
  if (kind === 'navy') return { sleeve: NAVY, hand: GLOVE, shoe: '#2b2d45', leg: '#d9b3a3', cuff: GOLD, body(g) {
    skirt(g, '#2b3a5e');
    jacket(g, NAVY);
    g.beginPath(); g.moveTo(-6.5, -36); g.lineTo(0, -26); g.lineTo(6.5, -36); g.closePath(); fs(g, '#fff', C.line, 1.3);
    line(g, [0, -26, 0, -17], 1.2, '#22304f');
    for (const x of [-4.4, 4.4]) for (const y of [-26.5, -22, -17.8]) { ell(g, x * (y < -26 ? 1.25 : 1), y, 1.25, 1.25); fs(g, GOLD, C.line, 0.7); }
    for (const s of [-1, 1]) line(g, [s * 7.4, -34.6, s * 11.2, -32.4], 2, GOLD);
  } };
  if (kind === 'sky') return { sleeve: SKY, hand: GLOVE, shoe: '#3a3a4d', leg: '#f6cdb6', body(g) {
    dress(g, SKY, 17.5, -8.5);
    for (const x of [-7, 0, 7]) line(g, [x * 0.8, -16, x * 1.35, -8.5], 1.2, '#6493bb');
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, -29.5); g.lineTo(s * 7.6, -36.4); g.lineTo(s * 8, -30.4); g.closePath(); fs(g, '#a9cbe6', C.line, 1.3); line(g, [s * 7.4, -34.6, s * 11.2, -32.4], 2.2, '#3f5f86'); }
    for (const y of [-27, -22.6]) { ell(g, 0, y, 1.1, 1.1); fs(g, '#fff', C.line, 0.7); }
    line(g, [-11.8, -18.6, 0, -15.4, 11.8, -18.6], 3, '#5d8cb5');
    rr(g, -2.4, -19.4, 4.8, 4.4, 1.2); fs(g, null, '#fff', 1.3);
    line(g, [4, -25.4, 6.4, -24.4, 8.8, -25.6], 1.2, GOLD);
  } };
  if (kind === 'crop') return { sleeve: '#ffa3b8', hand: C.skin, shoe: '#fff', leg: '#f6cdb6', short: true, body(g, t, jig) {
    // 청바지
    g.beginPath(); g.moveTo(-11.5, -17); g.quadraticCurveTo(-15, -11, -13.4, -7); g.lineTo(-1.6, -6.2); g.lineTo(0, -9.4); g.lineTo(1.6, -6.2); g.lineTo(13.4, -7); g.quadraticCurveTo(15, -11, 11.5, -17); g.closePath(); fs(g, '#6f97c9', C.line, 2.1);
    line(g, [-13.2, -8.8, -2.2, -8], 1.1, '#b7cfeb'); line(g, [2.2, -8, 13.2, -8.8], 1.1, '#b7cfeb');
    // 볼록 뱃살: 찹쌀떡처럼 동그랗게 톡 나온 배. 더 크면 임산부 같고, 납작하면 처져 보여요 (사용자가 고친 모양). 배 위에는 허리띠나 하트 같은 장식을 얹지 않아요 (사용자 결정)
    const j = jig * 0.75, b = Math.sin(t * 5) * 0.3, y = -20.3;
    ell(g, 0, y + b * 0.5, 12.3 + j, 8.1 - j * 0.5 + b); fs(g, C.skin, C.line, 2);
    ell(g, 0, y - 0.6, 9.6 + j * 0.8, 5.2 + b); fs(g, 'rgba(255,255,255,.3)', null); // 말랑한 윤기
    ell(g, -6, y - 2.2, 2.9, 1.5, -0.5); fs(g, 'rgba(255,255,255,.9)', null); ell(g, -2, y - 3.3, 0.9, 0.7); fs(g, 'rgba(255,255,255,.9)', null);
    for (const s of [-1, 1]) { ell(g, s * 7.2, y + 2.1, 2.5, 1.5); fs(g, 'rgba(255,150,150,.55)', null); }
    line(g, [-1.3, y + 1.6, 0, y + 3.8, 1.3, y + 1.6], 1.5); // 배꼽
    // 크롭티
    g.beginPath(); g.moveTo(-10, -35.6); g.quadraticCurveTo(-13.6, -30, -12.6, -26.6); g.quadraticCurveTo(0, -24 + b, 12.6, -26.6); g.quadraticCurveTo(13.6, -30, 10, -35.6); g.closePath(); fs(g, '#ffa3b8', C.line, 2.1);
    line(g, [-12, -27.7, 0, -25.4 + b, 12, -27.7], 1.4, '#ffd3dc'); // 밑단
    for (const [x, y, q] of [[-8.6, -31.4, 0], [8.8, -30.4, 1], [-6, -28.6, 2], [6.6, -33.6, 3]]) { const r = 0.7 + 0.7 * Math.abs(Math.sin(t * 2.4 + q * 1.6)); line(g, [x - r, y, x + r, y], 0.8, '#fff'); line(g, [x, y - r, x, y + r], 0.8, '#fff'); } // 반짝이
    g.beginPath(); g.moveTo(-5, -36.4); g.quadraticCurveTo(0, -33, 5, -36.4); g.closePath(); fs(g, C.skin, C.line, 1.2);
    heart(g, 0, -30, 3); fs(g, GOLD, C.line, 1.1); ell(g, -1, -30.8, 0.7, 0.5); fs(g, '#fff', null);
  } };
  return coatCrew(kind) || dayOf(kind);
}
function dress(g, col, w, y1) { // 허리가 잘록한 원피스
  g.beginPath();
  g.moveTo(-10.5, -35);
  g.quadraticCurveTo(-13.5, -26, -11.6, -19);
  g.quadraticCurveTo(-w, -13, -w, y1);
  g.quadraticCurveTo(0, y1 + 4, w, y1);
  g.quadraticCurveTo(w, -13, 11.6, -19);
  g.quadraticCurveTo(13.5, -26, 10.5, -35);
  g.closePath(); fs(g, col, C.line, 2.2);
}
function skirt(g, col) {
  g.beginPath(); g.moveTo(-10, -22); g.quadraticCurveTo(-14.6, -15, -13.4, -8.5); g.quadraticCurveTo(0, -5, 13.4, -8.5); g.quadraticCurveTo(14.6, -15, 10, -22); g.closePath(); fs(g, col, C.line, 2.2);
}
function jacket(g, col) {
  g.beginPath(); g.moveTo(-10.5, -35); g.quadraticCurveTo(-14, -26, -13, -16.5); g.quadraticCurveTo(0, -13, 13, -16.5); g.quadraticCurveTo(14, -26, 10.5, -35); g.closePath(); fs(g, col, C.line, 2.2);
}
