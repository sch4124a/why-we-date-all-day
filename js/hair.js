// 여자친구가 머리를 풀었을 때의 그림. 묶은 머리는 art.js의 crewHead에 있고, 어떤 머리인지는 goods.js의 HAIRS가 정해요.
// 얼굴 가운데가 원점이고 R이 얼굴 반지름. 어느 게임에서나 얼굴이 몸보다 나중에 그려져서, 긴 머리는 어깨 앞으로 내려와요.
import { C, ell, fs, line } from './art.js';

const TAU = Math.PI * 2;
// 긴 파마머리. 정수리는 차분하고, 볼 옆부터 굵은 컬이 가슴 아래까지 구불구불 내려와요 (드라마 여자 주인공 느낌, 사용자 요청)
const PERM = { col: '#63423d', hi: '#a37567' };
// 컬 한 가닥: x에서 시작해 y0부터 y1까지 구불구불 내려오고, 끝은 바깥으로 살짝 말려요. s는 왼쪽(-1)인지 오른쪽(1)인지
function curl(g, R, s, { x, y0, y1, w, a = 0.075, ph = 0, out = 0, sw = 0, lw }) {
  const L = [], O = [], M = [], n = 22;
  for (let i = 0; i <= n; i++) {
    const q = i / n, y = y0 + (y1 - y0) * q, th = ((y1 - y0) * q * TAU) / 0.52 + ph, m = x + out * q + a * Math.min(1, q * 3) * Math.sin(th) + (q > 0.86 ? (q - 0.86) * 0.7 : 0), k = w * (q < 0.75 ? 1 : 1 - (q - 0.75) * 4) * (1 + 0.16 * Math.cos(th)), d = sw * q * (y1 - y0);
    L.push([(s * (m - k) + d) * R, y * R]); O.unshift([(s * (m + k) + d) * R, y * R]); if (q > 0.12 && q < 0.86) M.push((s * (m + k * 0.3 * Math.cos(th)) + d) * R, y * R);
  }
  g.beginPath(); [...L, ...O].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.closePath(); fs(g, PERM.col, C.line, lw * 0.75); line(g, M, lw * 0.75, PERM.hi);
}

// 얼굴보다 먼저: 뒷머리와 어깨로 내려오는 머리
export function hairBehind(g, R, hair, fx, t) {
  const lw = R * 0.085, sw = Math.sin(t * 7) * 0.025;
  g.save(); g.translate(-fx * R * 0.05, 0);
  if (hair === 'hair-curl') {
    for (const s of [-1, 1]) curl(g, R, s, { x: 0.9, y0: -0.25, y1: 1.5, w: 0.17, out: 0.26, ph: 3.6, sw: sw * 1.6, lw });
    g.beginPath(); g.moveTo(-R * 0.96, R * 0.62); g.bezierCurveTo(-R * 1.24, R * 0.2, -R * 1.22, -R * 1.15, 0, -R * 1.15); g.bezierCurveTo(R * 1.22, -R * 1.15, R * 1.24, R * 0.2, R * 0.96, R * 0.62); g.closePath(); fs(g, PERM.col, C.line, lw);
    for (const s of [-1, 1]) curl(g, R, s, { x: 0.86, y0: 0.3, y1: 1.72, w: 0.16, out: 0.06, ph: 3.4, sw: sw * 1.6, lw });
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
// 얼굴 다음: 파마머리의 앞머리. 가운데에서 양옆으로 부드럽게 갈라지고, 볼 옆으로 가는 컬이 한 가닥씩 내려와요
export function permBangs(g, R, fx) {
  const lw = R * 0.085, x0 = fx * R * 0.08, X = (x) => x0 * (1 - Math.abs(x)) + x * R;
  for (const s of [-1, 1]) curl(g, R, s, { x: 0.95, y0: -0.3, y1: 0.78, w: 0.095, a: 0.05, ph: 0.4, lw: lw * 0.9 });
  for (const [x, tx, ty, w] of [[-0.3, -0.36, -0.2, 0.085], [-0.12, -0.15, -0.26, 0.07], [0.12, 0.17, -0.25, 0.07], [0.3, 0.38, -0.19, 0.085]]) { // 이마가 비치는 가는 앞머리
    g.beginPath(); g.moveTo(X(x - w), -R * 0.7); g.quadraticCurveTo(X(x - w * 1.3), -R * 0.4, X(tx), ty * R); g.quadraticCurveTo(X(x + w * 1.5), -R * 0.42, X(x + w), -R * 0.7); g.closePath(); fs(g, PERM.col, C.line, lw * 0.5);
  }
  g.beginPath(); g.moveTo(-R * 1.03, R * 0.02); g.bezierCurveTo(-R * 1.12, -R * 0.95, -R * 0.52, -R * 1.15, 0, -R * 1.15); g.bezierCurveTo(R * 0.52, -R * 1.15, R * 1.12, -R * 0.95, R * 1.03, R * 0.02);
  for (const s of [1, -1]) { // 가운데 가르마에서 볼 쪽으로 물결치며 내려와요
    const p = [[1.03, 0.02], [0.92, -0.02, 0.84, -0.12], [0.8, -0.3, 0.62, -0.3], [0.42, -0.34, 0.34, -0.5], [0.22, -0.62, 0, -0.74]];
    if (s > 0) for (const [a, b, c, d] of p.slice(1)) g.quadraticCurveTo(X(a), b * R, X(c), d * R);
    else for (let k = 4; k > 0; k--) { const [a, b] = p[k], e = p[k - 1].slice(-2); g.quadraticCurveTo(X(-a), b * R, k === 1 ? -R * 1.03 : X(-e[0]), e[1] * R); }
  }
  g.closePath(); fs(g, PERM.col, C.line, lw * 0.75);
  for (const s of [-1, 1]) { line(g, [X(s * 0.16), -R * 0.98, X(s * 0.56), -R * 0.86, X(s * 0.76), -R * 0.42], lw * 0.95, PERM.hi); line(g, [X(s * 0.12), -R * 0.8, X(s * 0.4), -R * 0.68, X(s * 0.54), -R * 0.44], lw * 0.6, PERM.hi); }
}
export function hairPin(g, R) { // 풀었을 때는 빨간 리본을 옆에 꽂아요
  g.save(); g.translate(-R * 0.74, -R * 0.74); g.rotate(-0.55);
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(s * R * 0.2, -R * 0.24, s * R * 0.32, -R * 0.06); g.quadraticCurveTo(s * R * 0.32, R * 0.15, 0, 0); fs(g, C.red, C.line, R * 0.06); }
  ell(g, 0, 0, R * 0.075, R * 0.075); fs(g, C.redDark, C.line, R * 0.06); g.restore();
}
