// 여자친구가 머리를 풀었을 때의 그림. 묶은 머리는 art.js의 crewHead에 있고, 어떤 머리인지는 goods.js의 HAIRS가 정해요.
// 얼굴 가운데가 원점이고 R이 얼굴 반지름. 어느 게임에서나 얼굴이 몸보다 나중에 그려져서, 긴 머리는 어깨 앞으로 내려와요.
import { C, ell, fs, line } from './art.js';

// 뽀글머리 덩어리 [x, y, 반지름] (R이 1)
const TOP = [[0, -0.98, 0.36], [-0.44, -0.92, 0.36], [0.44, -0.92, 0.36], [-0.82, -0.66, 0.36], [0.82, -0.66, 0.36]];
const SIDE = [[1.0, -0.28, 0.34], [1.09, 0.13, 0.35], [1.12, 0.53, 0.35], [1.02, 0.89, 0.34], [0.79, 1.1, 0.28]];
const BANGS = [[-0.8, -0.36, 0.22], [-0.52, -0.55, 0.26], [-0.16, -0.66, 0.27], [0.22, -0.66, 0.27], [0.56, -0.54, 0.26], [0.82, -0.35, 0.22]];

function puffs(g, R, list, lw) { // 테두리를 먼저, 안쪽을 나중에 칠하면 덩어리가 하나로 이어져요
  for (const pass of [0, 1]) for (const [x, y, r] of list) { ell(g, x * R, y * R, r * R + (pass ? 0 : lw * 0.62), r * R + (pass ? 0 : lw * 0.62)); g.fillStyle = pass ? C.hairW : C.line; g.fill(); }
}
function swirl(g, R, x, y, r, a) {
  g.beginPath();
  for (let i = 0; i <= 11; i++) { const q = i / 11, d = r * R * (0.72 - q * 0.55), n = a + q * 4.6; g[i ? 'lineTo' : 'moveTo'](x * R + Math.cos(n) * d, y * R + Math.sin(n) * d); }
  g.strokeStyle = C.hairWLight; g.lineWidth = r * R * 0.17; g.lineCap = 'round'; g.stroke();
}

// 얼굴보다 먼저: 뒷머리와 어깨로 내려오는 머리
export function hairBehind(g, R, hair, fx, t) {
  const lw = R * 0.085, sw = Math.sin(t * 7) * 0.025;
  g.save(); g.translate(-fx * R * 0.05, 0);
  if (hair === 'hair-curl') {
    const all = [...TOP, ...[-1, 1].flatMap((s) => SIDE.map(([x, y, r], i) => [s * x + sw * i * 0.6, y, r]))];
    puffs(g, R, all, lw); ell(g, 0, -R * 0.1, R * 1.02, R * 1.0); g.fillStyle = C.hairW; g.fill();
    all.forEach(([x, y, r], i) => { if (i > 2) swirl(g, R, x, y, r, i * 1.9); });
  } else {
    g.beginPath(); g.moveTo(0, -R * 1.13);
    for (const s of [1, -1]) { // 오른쪽으로 내려갔다가 턱 뒤로 돌아서 왼쪽으로 올라와요
      const p = (x, y) => [s * x * R, y * R], q = (x, y) => [(s * x + sw) * R, y * R];
      if (s > 0) { g.bezierCurveTo(...p(0.62, -1.13), ...p(1.1, -0.8), ...p(1.1, -0.1)); g.bezierCurveTo(...p(1.14, 0.5), ...q(1.22, 0.85), ...q(1.17, 1.24)); g.quadraticCurveTo(...q(0.93, 1.42), ...q(0.66, 1.3)); g.quadraticCurveTo(...p(0.68, 1.0), ...p(0.55, 0.62)); g.lineTo(-R * 0.55, R * 0.62); } else { g.quadraticCurveTo(...p(0.68, 1.0), ...q(0.66, 1.3)); g.quadraticCurveTo(...q(0.93, 1.42), ...q(1.17, 1.24)); g.bezierCurveTo(...q(1.22, 0.85), ...p(1.14, 0.5), ...p(1.1, -0.1)); g.bezierCurveTo(...p(1.1, -0.8), ...p(0.62, -1.13), 0, -R * 1.13); }
    }
    g.closePath(); fs(g, C.hairW, C.line, lw);
    for (const s of [-1, 1]) { line(g, [s * R * 1.08, R * 0.66, (s * 1.07 + sw) * R, R * 0.9, (s * 1.03 + sw) * R, R * 1.14], lw * 0.9, C.hairWLight); line(g, [s * R * 0.87, R * 0.92, (s * 0.86 + sw) * R, R * 1.2], lw * 0.6, C.hairWLight); }
  }
  g.restore();
}
// 얼굴 다음: 뽀글뽀글한 앞머리 (생머리는 묶은 머리와 같은 앞머리)
export function curlyBangs(g, R, fx) {
  const list = BANGS.map(([x, y, r]) => [x + fx * 0.04, y, r]);
  puffs(g, R, list, R * 0.07);
  ell(g, fx * R * 0.03, -R * 0.84, R * 0.72, R * 0.26); g.fillStyle = C.hairW; g.fill();
  list.forEach(([x, y, r], i) => swirl(g, R, x, y, r, i * 2.3));
  for (const [x, y, r, a] of [[-0.34, -0.96, 0.24, 0.6], [0.06, -1.02, 0.24, 2.4], [0.46, -0.94, 0.24, 4.2]]) swirl(g, R, x, y, r, a);
}
export function hairPin(g, R) { // 풀었을 때는 빨간 리본을 옆에 꽂아요
  g.save(); g.translate(-R * 0.74, -R * 0.74); g.rotate(-0.55);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * R * 0.2, -R * 0.24, s * R * 0.32, -R * 0.06); g.quadraticCurveTo(s * R * 0.32, R * 0.15, 0, 0); fs(g, C.red, C.line, R * 0.06); }
  ell(g, 0, 0, R * 0.075, R * 0.075); fs(g, C.redDark, C.line, R * 0.06); g.restore();
}
