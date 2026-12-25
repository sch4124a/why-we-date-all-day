// 혼자 놀 때 상대해 주는 컴퓨터. 남자친구도 여자친구도 할 수 있어요.
import { track, offOf, girlAct, manSpot, SPEED } from './sim.js';

export const LEVELS = {
  easy: { see: 180, slip: 0.4, think: 0.34, rate: 0.22, aim: 0.2, wave: 0.06, guess: 0.0 },
  normal: { see: 215, slip: 0.25, think: 0.25, rate: 0.5, aim: 0.6, wave: 0.2, guess: 0.15 },
  hard: { see: 270, slip: 0.11, think: 0.15, rate: 0.95, aim: 0.85, wave: 0.4, guess: 0.3 },
};

export class AI {
  constructor(who, level = 'normal', rand = Math.random) {
    this.who = who; this.L = LEVELS[level]; this.rand = rand;
    this.inp = { up: false, down: false }; this.next = 0; this.skip = new Set(); this.seen = new Set(); this.spotT = 0; this.seg = -1;
  }
  // 남자친구면 입력을 돌려주고, 여자친구면 직접 잔소리를 보내요
  step(s, dt) {
    if (this.seg !== s.seg) { this.seg = s.seg; this.skip.clear(); this.seen.clear(); this.spotT = 0.7 + this.rand() * 1.8; }
    if (s.phase === 'hide') {
      if ((this.spotT -= dt) <= 0) {
        this.spotT = 9;
        let l = (this.rand() * 3) | 0;
        if (this.who === 'man') manSpot(s, l);
        else { if (s.hide.m !== null && this.rand() < this.L.guess) l = s.hide.m; girlAct(s, 'spot', l); }
      }
      return this.inp;
    }
    if (s.phase === 'run') this.who === 'man' ? this.run(s, dt) : this.nag(s, dt);
    return this.inp;
  }

  // 앞에 있는 것들: [{off, lane, span}]
  ahead(s, see) {
    const out = [];
    for (const e of track(s.seed, s.seg)) {
      if (e.x - s.d > see + 60) break;
      const off = offOf(e, s.d);
      if (off < -34 || off > see || s.got.includes(e.id)) continue;
      if (e.item) { out.push({ off, lane: e.lane, span: 1, item: 1, id: e.id }); continue; }
      out.push({ off, lane: e.lane, span: e.span, id: e.id });
    }
    for (const q of s.nags) if (!q.done && q.off > -20 && q.off < see) out.push({ off: q.off, lane: q.lane, span: q.span, id: 'n' + q.id });
    return out;
  }
  run(s, dt) {
    const m = s.man, L = this.L, I = this.inp;
    const A = this.ahead(s, L.see);
    for (const a of A) if (!this.seen.has(a.id)) { this.seen.add(a.id); if (this.rand() < L.slip) this.skip.add(a.id); } // 가끔은 못 봐요
    const live = A.filter((a) => !this.skip.has(a.id));
    if ((this.next -= dt) > 0) return;
    this.next = L.think * (0.7 + this.rand() * 0.6);
    const cost = (l) => { // 그 줄로 가면 얼마나 곤란한지
      let c = Math.abs(l - m.lane) * 7 + (l === 1 ? 0 : 3);
      for (const a of live) {
        const inLane = l >= a.lane && l < a.lane + a.span, cross = l !== m.lane && Math.min(l, m.lane) <= a.lane + a.span - 1 && Math.max(l, m.lane) >= a.lane && !(m.lane >= a.lane && m.lane < a.lane + a.span);
        if (a.item) { if (inLane && a.off > 20) c -= 16; continue; }
        if (inLane) c += 100 * (1 - Math.max(0, a.off) / (L.see + 40));
        if (cross && a.off < 50 && a.off > -30) c += 160;
      }
      return c;
    };
    let best = m.lane, bc = 1e9;
    for (let l = 0; l < 3; l++) { const c = cost(l); if (c < bc) { bc = c; best = l; } }
    if (best < m.lane) I.up = true; else if (best > m.lane) I.down = true;
  }

  nag(s, dt) {
    const g = s.girl, L = this.L, m = s.man;
    if (g.wave <= 0 && this.rand() < L.wave * dt) girlAct(s, 'wave');
    if (g.charge < 1 || this.rand() > L.rate * dt * (g.charge > 2 ? 2 : 1)) return;
    let l = m.lane;
    if (this.rand() < L.aim) { // 닿을 때쯤 비어 있을 줄을 노려요
      const at = s.d + (430 / 365) * SPEED, full = [0, 0, 0];
      for (const e of track(s.seed, s.seg)) if (!e.item && Math.abs(e.x - at) < 70) for (let i = 0; i < e.span; i++) full[e.lane + i]++;
      const lo = Math.min(...full), c = [0, 1, 2].filter((i) => full[i] === lo); l = c.includes(m.lane) ? m.lane : c[(this.rand() * c.length) | 0];
    } else if (this.rand() < 0.4) l = (this.rand() * 3) | 0;
    girlAct(s, 'msg', l);
  }
}
