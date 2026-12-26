// 컴퓨터 상대. 사람과 똑같이 보이는 것(view)만 보고, 남은 카드를 여러 번 상상해서 이길 가능성을 재요.
import { DECK, actives, best, live, sum, view } from './sim.js';

// n: 상상하는 횟수, off: 가능성을 잘못 재는 정도, slip: 갈아입기를 아무렇게나 고르는 정도, wise: 상대가 멈춘 것과 올린 것까지 생각하는지
const SKILL = { easy: { n: 30, off: 0.24, slip: 0.28, wise: false }, normal: { n: 80, off: 0.1, slip: 0.08, wise: false }, hard: { n: 220, off: 0.02, slip: 0, wise: true } };
// 컴퓨터마다 거는 버릇: bold 잘 올려요, bluff 허세, stick 웬만하면 안 접어요 (이기는 힘은 거의 같아요)
export const TONES = [
  { name: '호떡', bold: 0.85, bluff: 0.07, stick: 0.02 }, { name: '두부', bold: 0.4, bluff: 0.02, stick: -0.03 }, { name: '찐빵', bold: 0.6, bluff: 0.16, stick: 0 },
  { name: '콩떡', bold: 0.35, bluff: 0.04, stick: 0.07 }, { name: '붕어', bold: 0.65, bluff: 0.1, stick: 0.03 },
];
const wants = (room) => (room >= 4 ? 1 : room === 3 ? 0.9 : room === 2 ? 0.6 : room === 1 ? 0.2 : room === 0 ? 0 : room >= -2 ? 0.3 : 0); // 남은 여유만큼 더 갈아입고 싶은 마음

// 이길 몫(0~1). first: 내가 지금 할 일 'hit' | 'stay' | ''(아직 몰라요)
function chance(v, me, first, n, wise, rand) {
  const pool = [...DECK], seats = v.seats.filter((x) => live(x) && !x.fold), mine = v.seats[me];
  for (const x of v.seats) for (const c of x.cards) if (c != null) pool.splice(pool.indexOf(c), 1);
  let got = 0;
  for (let r = 0; r < n; r++) {
    let left = pool.length; const draw = () => { const j = (rand() * left) | 0, c = pool[j]; pool[j] = pool[--left]; pool[left] = c; return c; };
    const list = seats.map((x) => {
      if (x === mine) return { x, cards: [...x.cards], stay: x.stay };
      let cards; const from = left;
      for (let tries = 0; tries < (wise ? 4 : 1); tries++) { left = from; cards = x.cards.map((c) => c ?? draw()); const room = v.limit - sum(cards); if (!(x.stay && (room >= 4 || room < -1) && rand() < 0.8) && !(x.raised && (room < 0 || room > 5) && rand() < 0.45)) break; }
      return { x, cards, stay: x.stay };
    });
    if (!(v.phase === 'bet' && v.b === 2)) for (let turn = first, more = true, k = 0; more && left && k < 9; k++) {
      more = false;
      for (const p of list) {
        if (p.stay || !left) continue; const my = p.x === mine && turn; if (p.x === mine) turn = '';
        if (my ? my === 'hit' : rand() < wants(v.limit - sum(p.cards))) { p.cards.push(draw()); more = true; } else p.stay = true;
      }
    }
    const w = best(list, v.limit); if (w.some((p) => p.x === mine)) got += 1 / w.length;
  }
  return got / n;
}
// i번 자리가 지금 할 일 [무엇, 값]. level이 null이면 자리를 비운 사람 대신이라 조심스럽게만 해요 (코인을 더 걸지 않아요)
export function decide(s, i, level, rand = Math.random) {
  const v = view(s, i), x = v.seats[i], K = SKILL[level] || SKILL.normal, tone = TONES[x.tone] || TONES[1], off = () => (rand() + rand() - 1) * K.off;
  if (v.phase === 'show') return ['next'];
  if (v.phase === 'open') { // 처음에는 가운데쯤 되는 카드를 보여 줘서 속마음을 감춰요
    const o = [0, 1, 2].sort((a, b) => x.cards[a] - x.cards[b]); return ['open', level && K.slip < 0.2 && rand() < 0.7 ? o[1] : (rand() * 3) | 0];
  }
  if (v.phase === 'hit') {
    const over = sum(x.cards) > v.limit; // 이미 넘었으면 아무렇게나 더 받지 않아요
    if (!over && rand() < (level ? K.slip : 0)) return [rand() < 0.5 ? 'hit' : 'stay'];
    return [chance(v, i, 'hit', K.n, K.wise, rand) + (over ? 0 : off() * 0.5) > chance(v, i, 'stay', K.n, K.wise, rand) + (over ? 0.04 : 0.01) ? 'hit' : 'stay'];
  }
  const e = chance(v, i, '', K.n, K.wise, rand) + off(), n = actives(v).length, c = v.level - x.bet, pot = v.pot + c, need = c / pot, room = v.cap - v.level;
  if (!level) return [!c || e > need + 0.03 ? 'call' : 'fold'];
  const deep = v.level / v.cap, up = (f) => ['raise', v.level + Math.max(1, Math.min(room, Math.round(Math.min(pot * f, 2 + v.cap * 0.22) * (0.7 + rand() * 0.6))))]; // deep: 이번 라운드가 벌써 얼마나 커졌는지
  if (room > 0 && x.raised < 2) {
    if (e > 1.35 / n + 0.06 * x.raised + c / (pot * 3) + deep * (0.1 + 0.05 * n) && rand() < tone.bold) return up(0.2 + 0.5 * tone.bold * e);
    if (level !== 'easy' && !x.raised && rand() < tone.bluff * (c ? 0.4 : 1)) return up(0.35);
  }
  return [!c || e > need * (level === 'easy' ? 0.75 : 0.95) - tone.stick + deep * 0.02 * n ? 'call' : 'fold'];
}

// 컴퓨터들의 생각하는 시간을 맡아요. who(i): 컴퓨터 세기, 자리를 비운 사람은 '', 사람이 직접 하면 null
export class Brains {
  constructor(rand = Math.random) { this.rand = rand; this.k = -1; this.at = {}; }
  step(s, act, who) {
    if (s.phase === 'deal' || s.phase === 'over') return;
    if (this.k !== s.k) { this.k = s.k; this.at = {}; }
    const list = s.phase === 'open' ? s.seats.map((_, i) => i) : s.phase === 'show' ? [] : [s.turn];
    for (const i of list) {
      const x = s.seats[i], lv = who(i); if (lv == null || !live(x) || (s.phase === 'open' && x.op >= 0)) continue;
      this.at[i] ??= s.el + (s.phase === 'open' ? 0.5 + this.rand() * 1.6 : 0.9 + this.rand() * (s.phase === 'bet' ? 1.1 : 0.8));
      if (s.el >= this.at[i]) { this.at[i] = Infinity; const [k, v] = decide(s, i, lv || null, this.rand); act(i, k, v); if (s.phase !== 'open') return; }
    }
  }
}
