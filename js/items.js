// 바닥에 떨어진 아이템 그림. 가운데가 원점이고 폭은 24쯤이에요.
import { drawMochi, drawCoffee } from './art.js';

const DRAW = { coffee: (g, t) => drawCoffee(g, 0.92, t), mochi: (g, t) => drawMochi(g, 1, t) };
export function drawItem(g, k, t = 0, s = 1) {
  g.save(); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
  DRAW[k]?.(g, t);
  g.restore();
}
