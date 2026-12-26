// 뽀글이 군복(army): 풀색 네모 무늬 전투복, 챙 모자, 까만 전투화. 가슴과 모자에는 병장 작대기 네 개를 달았어요 (사용자 요청)
// 실제 부대 마크, 국기, 이름은 넣지 않아요. 좌표계는 art.js와 같아요. art.js와 서로 불러서, 처음 읽을 때는 C를 쓸 수 없어요.
import { C, ell, fs, rr, line } from './art.js';

export const ARMY = { base: '#8f9d62', dark: '#5f7146', sand: '#c2ba88', brown: '#6a5b44', seam: '#4c5a38', tee: '#3f4a34', boot: '#3b3640', bar: '#f4efd8' };
const SKIN = '#ffe3cf', TILE = 24, PX = 10; // 무늬 한 장은 24칸, 한 칸은 10픽셀로 그려 둬요

// 위장 무늬. 색처럼 fillStyle과 strokeStyle에 그대로 넣어서 소매와 바지에도 써요. 처음 그릴 때 한 번만 만들어요
let cloth;
export function camo() {
  if (cloth) return cloth;
  const cv = document.createElement('canvas'), q = cv.getContext('2d'); cv.width = cv.height = TILE * PX;
  const dot = (x, y, w, h, c) => { q.fillStyle = c; for (const a of [0, -TILE]) for (const b of [0, -TILE]) q.fillRect((x + a) * PX, (y + b) * PX, w * PX, h * PX); };
  q.fillStyle = ARMY.base; q.fillRect(0, 0, cv.width, cv.height);
  // 네모 두세 개가 붙어서 얼룩 하나. [x, y]는 왼쪽 위
  for (const [x, y] of [[1, 1], [13, 3], [6, 9], [19, 11], [1, 17], [12, 18]]) { dot(x, y, 5, 2, ARMY.dark); dot(x + 1, y + 2, 5, 2, ARMY.dark); dot(x - 1, y + 1, 2, 2, ARMY.dark); }
  for (const [x, y] of [[8, 4], [20, 6], [1, 11], [13, 12], [7, 20], [20, 20]]) { dot(x, y, 4, 2, ARMY.sand); dot(x + 2, y + 1, 4, 2, ARMY.sand); }
  for (const [x, y] of [[6, 1], [18, 1], [11, 8], [0, 7], [17, 16], [7, 15], [22, 14]]) { dot(x, y, 2, 2, ARMY.brown); dot(x + 1, y + 1, 2, 2, ARMY.brown); }
  cloth = q.createPattern(cv, 'repeat'); cloth.setTransform?.(new DOMMatrix().scale(1 / PX));
  return cloth;
}
function rank(g, x, y, w) { // 병장 작대기 네 개
  rr(g, x - w * 0.5, y - w * 0.44, w, w * 0.88, w * 0.16); fs(g, ARMY.tee, C.line, w * 0.13);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) line(g, [x - w * 0.27, y + i * w * 0.17, x + w * 0.27, y + i * w * 0.17], w * 0.09, ARMY.bar);
}

const army = {
  boots: true, shoe: ARMY.boot, hand: SKIN, get leg() { return camo(); }, get sleeve() { return camo(); }, // boots: 누워 있을 때 사람 발로 보여요
  body(g) {
    const pants = () => { g.beginPath(); g.moveTo(-12, -18); g.lineTo(-13, -8.4); g.quadraticCurveTo(-7, -6.4, -1.4, -8); g.lineTo(0, -11); g.lineTo(1.4, -8); g.quadraticCurveTo(7, -6.4, 13, -8.4); g.lineTo(12, -18); g.closePath(); };
    pants(); fs(g, camo(), C.line, 2.2);
    const coat = () => { g.beginPath(); g.moveTo(-11.8, -36); g.quadraticCurveTo(-16.6, -25, -14.8, -14.4); g.quadraticCurveTo(0, -10.6, 14.8, -14.4); g.quadraticCurveTo(16.6, -25, 11.8, -36); g.closePath(); };
    coat(); fs(g, camo(), C.line, 2.2);
    line(g, [-14.4, -17, 0, -13.4, 14.4, -17], 1.2, ARMY.seam); line(g, [0, -29, 0, -13], 1.6, ARMY.seam); // 밑단과 앞여밈
    // 비스듬한 가슴 주머니
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 3, -26.4); g.lineTo(s * 10.8, -28); g.lineTo(s * 11.2, -24.8); g.lineTo(s * 3.2, -23.2); g.closePath(); fs(g, ARMY.base, C.line, 1.2); line(g, [s * 3.4, -23, s * 3.8, -18.4, s * 11, -19.6, s * 11.2, -24.6], 1.1, ARMY.seam); }
    // 속에 입은 티와 빳빳한 깃
    g.beginPath(); g.moveTo(-5.4, -36.6); g.lineTo(0, -28.4); g.lineTo(5.4, -36.6); g.closePath(); fs(g, ARMY.tee, C.line, 1.2);
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 4.6, -37.4); g.lineTo(s * 10, -36); g.lineTo(s * 8.8, -30.6); g.lineTo(s * 0.8, -28.2); g.closePath(); fs(g, camo(), C.line, 1.5); }
    rank(g, 7, -25.6, 5.4);
  },
};
export const armyOf = (kind) => (kind === 'army' ? army : null);

// 챙 모자. 얼굴 가운데가 원점이고, 뽀글머리는 옆과 뒤로 삐져나와요. back: 뒤통수를 볼 때
export function armyCap(g, R, fx = 0, back = false) {
  const lw = R * 0.085, x = -fx * R * 0.05, v = fx * R * 0.12;
  g.save(); g.translate(x, 0);
  const dome = () => { g.beginPath(); g.moveTo(-R * 0.86, -R * 0.66); g.bezierCurveTo(-R * 0.98, -R * 1.3, -R * 0.68, -R * 1.5, -R * 0.32, -R * 1.52); g.lineTo(R * 0.32, -R * 1.52); g.bezierCurveTo(R * 0.68, -R * 1.5, R * 0.98, -R * 1.3, R * 0.86, -R * 0.66); g.quadraticCurveTo(0, -R * 0.86, -R * 0.86, -R * 0.66); g.closePath(); };
  dome(); fs(g, camo(), C.line, lw);
  line(g, [-R * 0.5, -R * 1.41, -R * 0.54 + v * 0.4, -R * 0.82], lw * 0.55, ARMY.seam); line(g, [R * 0.5, -R * 1.41, R * 0.54 + v * 0.4, -R * 0.82], lw * 0.55, ARMY.seam); // 솔기
  line(g, [-R * 0.82, -R * 0.82, 0, -R * 1.0, R * 0.82, -R * 0.82], lw * 0.55, ARMY.seam);
  if (back) { rr(g, -R * 0.26, -R * 0.88, R * 0.52, R * 0.17, R * 0.06); fs(g, ARMY.tee, C.line, lw * 0.6); } // 뒤쪽 조임끈
  else {
    rank(g, v, -R * 1.16, R * 0.35);
    g.beginPath(); g.moveTo(-R * 0.72 + v, -R * 0.74); g.quadraticCurveTo(v, -R * 0.96, R * 0.72 + v, -R * 0.74); g.quadraticCurveTo(R * 0.72 + v * 1.4, -R * 0.42, R * 0.44 + v * 1.4, -R * 0.42); g.quadraticCurveTo(v * 1.4, -R * 0.56, -R * 0.44 + v * 1.4, -R * 0.42); g.quadraticCurveTo(-R * 0.72 + v * 1.4, -R * 0.42, -R * 0.72 + v, -R * 0.74); g.closePath(); fs(g, camo(), C.line, lw); // 챙
  }
  g.restore();
}
