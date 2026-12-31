// 혼자 놀 때 상대해 주는 컴퓨터. 남자친구도 여자친구도 할 수 있어요.
import { track, offOf, laneOf, KINDS, doorOff, DOOR, LANES, SPOTS, canJump, girlAct, manSpot, SEGS, SPEED } from './sim.js';

// wild: 노리지 않을 때 아무 줄에나 던지는 정도. 보통 사람이 순한맛은 75%, 보통맛은 50%, 매운맛은 30%쯤 이기게, 두 역할이 비슷하게 맞췄어요. 바꾸면 node dev/fair.mjs where solo로 봐요
export const LEVELS = {
  easy: { see: 180, slip: 0.4, think: 0.34, rate: 0.18, aim: 0, wild: 0.8, wave: 0.03, guess: 0 },
  normal: { see: 201, slip: 0.32, think: 0.29, rate: 0.4, aim: 0.3, wild: 0.6, wave: 0.1, guess: 0.1 },
  hard: { see: 242, slip: 0.19, think: 0.2, rate: 0.6, aim: 0.6, wild: 0.4, wave: 0.25, guess: 0.2 },
};

export class AI {
  constructor(who, level = 'normal', rand = Math.random) {
    this.who = who; this.L = LEVELS[level]; this.rand = rand;
    this.inp = { up: false, down: false, jump: false }; this.next = 0; this.skip = new Set(); this.seen = new Set(); this.spotT = 0; this.seg = -1;
  }
  // 남자친구면 입력을 돌려주고, 여자친구면 직접 잔소리를 보내요
  step(s, dt) {
    if (this.seg !== s.seg) { this.seg = s.seg; this.skip.clear(); this.seen.clear(); this.spotT = 0.7 + this.rand() * 1.8; }
    if (s.phase === 'hide') {
      if ((this.spotT -= dt) <= 0) {
        this.spotT = 9;
        let l = (this.rand() * SPOTS) | 0;
        if (this.who === 'man') manSpot(s, l);
        else { if (s.hide.m !== null && this.rand() < this.L.guess) l = s.hide.m; girlAct(s, 'spot', l); }
      }
      return this.inp;
    }
    if (s.phase === 'run') this.who === 'man' ? this.run(s, dt) : this.nag(s, dt);
    return this.inp;
  }

  // 앞에 있는 것들: [{off, lane, span, low, w}]
  ahead(s, see) {
    const out = [];
    for (const e of track(s.seed, s.seg)) {
      if (e.x - s.d > see + 60) break;
      const off = offOf(e, s.d);
      if (off < -34 || off > see || s.got.includes(e.id)) continue;
      if (e.rug) { out.push({ off, lane: e.lane, span: 1, rug: 1, id: e.id }); continue; }
      const K = KINDS[e.k];
      out.push({ off, lane: Math.round(laneOf(e, 0)), now: laneOf(e, off), span: e.span, low: K.low, hw: K.hw, v: 1 + K.f, id: e.id });
    }
    for (const q of s.nags) if (!q.done && q.off > -20 && q.off < see) out.push({ off: q.off, lane: q.lane, span: q.span, low: q.k !== 'msg', hw: 6, nag: 1, id: 'n' + q.id });
    return out;
  }
  run(s, dt) {
    const m = s.man, L = this.L, I = this.inp;
    const A = this.ahead(s, L.see);
    for (const a of A) if (!this.seen.has(a.id)) { this.seen.add(a.id); if (this.rand() < L.slip) this.skip.add(a.id); } // 가끔은 못 봐요
    const live = A.filter((a) => !this.skip.has(a.id));
    const door = doorOff(s);
    const cost = (l) => { // 그 줄로 가면 얼마나 곤란한지
      let c = Math.abs(l - m.lane) * 7 + Math.abs(l - (LANES - 1) / 2) * 2;
      for (const a of live) {
        const inLane = l >= a.lane && l < a.lane + a.span;
        if (a.rug) { if (inLane && a.off > 20) c -= 16; continue; }
        if (a.nag && m.cover > 0.2 && l === m.lane) continue;
        const near = 1 - Math.max(0, a.off) / (L.see + 40);
        if (inLane) c += (a.low ? 30 : 100) * near;
        const mid = l !== m.lane && [m.lane, l].some((q) => q !== m.lane && a.now !== undefined && Math.abs(a.now - q) < 0.7);
        if (mid && a.off < 46 && a.off > -30) c += 160;
      }
      if (door !== null && door < 230) c += l * 34;
      return c;
    };
    // 문에 뛰어들기, 낮은 것과 큰소리 뛰어넘기
    if (canJump(s)) {
      if (door !== null && m.lane === 0 && Math.abs(door) < DOOR * 0.7) { I.jump = true; return; }
      for (const a of live) {
        if (!a.low || m.y < a.lane - 0.6 || m.y > a.lane + a.span - 0.4) continue;
        const v = a.nag ? 365 : Math.max(60, m.spd) * a.v, t = (a.off - a.hw) / v;
        if (t < 0.02 || t > 0.2) continue;
        I.jump = true; return;
      }
    }
    if ((this.next -= dt) > 0) return;
    this.next = L.think * (0.7 + this.rand() * 0.6);
    let best = m.lane, bc = 1e9;
    for (let l = 0; l < LANES; l++) { const c = cost(l); if (c < bc) { bc = c; best = l; } }
    if (best !== m.lane) I[best < m.lane ? 'up' : 'down'] = true;
  }

  nag(s, dt) {
    const g = s.girl, L = this.L, m = s.man;
    const p = s.d - SEGS[s.seg].len, zone = SEGS[s.seg].end !== 'goal' && p > -250;
    if (g.wave <= 0 && this.rand() < L.wave * dt) girlAct(s, 'wave');
    if (g.charge < 1 || this.rand() > L.rate * dt * (g.charge > 2 ? 2 : 1)) return;
    let l = m.lane;
    if (this.rand() < L.aim) { // 닿을 때쯤 비어 있을 줄을 노려요
      const at = s.d + (430 / 365) * SPEED, full = Array(LANES).fill(0);
      for (const e of track(s.seed, s.seg)) if (e.rug && Math.abs(e.x - at) < 90) full[e.lane] += 2; else if (Math.abs(e.x - at) < 70) for (let i = 0; i < e.span; i++) full[Math.round(laneOf(e, 0)) + i] += KINDS[e.k].low ? 0.5 : 1;
      if (zone) l = 0; else { const lo = Math.min(...full), c = full.map((v, i) => i).filter((i) => full[i] === lo && Math.abs(i - m.lane) < 2); l = c.includes(m.lane) || !c.length ? m.lane : c[(this.rand() * c.length) | 0]; }
    } else if (this.rand() < L.wild) l = (this.rand() * LANES) | 0;
    girlAct(s, 'msg', l);
  }
}
