import { W, H, FLOOR, MAPS, BITE_TIME, COUNT_TIME, SKILL, HOLD, LAST, OUTFITS, power, can, perk, tramX, TRAM } from './sim.js';
import { C, ell, rr, cloud, shadow, heart, drawMan, drawCrew, dizzyStars, drawMochi, drawBiteScene } from './art.js';
import { SCENES, petsOf, prop, drawTram } from './scenes.js';
import { drawItem } from './items.js';

const TAU = Math.PI * 2;
const CHAR = 0.86;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const LINES = {
  man: ['볼 한 입만~', '거기 서요~!', '말랑말랑…', '찹쌀떡 볼!', '앙 할 거야~'],
  crew: ['안 돼요~!', '꺄아~!', '볼은 안 돼요!'],
  plane: { man: ['비행기가 흔들려도 앙!'], crew: ['손님, 앉아 주세요!', '좌석벨트 매세요!', '기내에서 뛰지 마세요!'] },
  campus: { man: ['여긴 내가 잘 알지!', '수업보다 볼!', '잔디밭 돌진~'], crew: ['수업 가셔야죠!', '도서관에선 조용히!', '잔디 밟지 마세요~'] },
  market: { man: ['에그타르트보다 볼!', '딤섬보다 말랑해!'], crew: ['여긴 제 구역이에요!', '밀크티 쏟아져요~!', '줄 서세요~!'] },
  taunt: ['메롱~', '못 잡겠죠?', '여기예요~'],
  bitten: ['내 볼…!', '힝…', '볼 늘어나요!'],
  yum: ['말랑해!', '꿀맛!', '냠냠'],
  mochi: ['어? 떡이네?', '이건 찹쌀떡…'],
  bonk: ['쿵!', '아야야…'],
  slip: ['미끄덩~!', '어어어~?'],
  boing: ['통!', '배가 말랑해…'],
};
const EV = {
  turb: ['난기류예요! 꽉 잡아요~', '좌석벨트 매세요!'],
  snow: ['첫눈이에요! 미끌미끌~', '와, 눈이다!'],
  tram: ['딩딩! 트램이 지나가요~', '트램 조심하세요!'],
};
// 아이템을 주웠을 때 뜨는 글자: [뽀글이, 승무원]
const NOTE = {
  coffee: ['커피! 쌩쌩', '커피! 쌩쌩'], mochi: ['냠! 떡이다', '볼 대신 찹쌀떡!'], tart: ['에그타르트! 기술 빨리', '에그타르트! 기술 빨리'],
  candy: ['왕뽀글이로 변신!', '쪼꼬미로 변신!'], bubble: ['방울방울~ 갇혀라!', '방울방울~ 갇혀라!'], banana: ['냠! 껍질 조심~', '냠! 껍질 조심~'],
};
const pick = (a) => a[(Math.random() * a.length) | 0];

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d');
    this.t = 0; this.parts = []; this.bubs = {}; this.shake = 0; this.tilt = 0; this.talk = 2;
    this.sky = Array.from({ length: 9 }, (_, i) => ({ x: (i * 0.37) % 1, y: (i * 0.618) % 1, s: 0.6 + ((i * 7) % 5) * 0.22, v: 0.012 + ((i * 3) % 4) * 0.006 }));
    this.size = { man: 1, crew: 1 }; this.lift = { man: 0, crew: 0 }; this.notes = []; this.snow = 0;
    this.map = 'plane'; this.pets = petsOf('plane');
    this.resize();
  }
  // 새 판 시작: 맵을 바꾸고 화면 효과를 비워요
  reset(map) {
    this.parts = []; this.bubs = {}; this.notes = []; this.snow = 0; this.tilt = 0;
    this.size = { man: 1, crew: 1 }; this.lift = { man: 0, crew: 0 };
    this.map = map; this.pets = petsOf(map); this.bakeCabin();
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    this.dpr = dpr;
    const cs = getComputedStyle(document.documentElement);
    const top = 62 + (parseFloat(cs.getPropertyValue('--sat')) || 0), bot = 96 + (parseFloat(cs.getPropertyValue('--sab')) || 0);
    this.k = Math.min((this.vw - 6) / W, (this.vh - top - bot) / H, 1.7);
    this.wide = this.vh < 480 && this.vw > this.vh; // 가로로 눕힌 휴대폰
    if (this.wide) this.k = Math.min((this.vw - 300) / W, (this.vh - 12) / H);
    this.ox = (this.vw - W * this.k) / 2;
    this.oy = this.wide ? (this.vh - H * this.k) / 2 : top + Math.max(0, (this.vh - top - bot - H * this.k) * 0.4);
    this.bakeCabin();
  }

  bakeCabin() {
    const s = this.k * this.dpr;
    const c = (this.cabin = document.createElement('canvas'));
    c.width = Math.ceil(W * s); c.height = Math.ceil(H * s);
    const g = c.getContext('2d');
    g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    SCENES[this.map].bake(g);
  }
  drawSky(map = 'plane') { SCENES[map].sky(this.g, this.vw, this.vh, this.t, this.sky); }

  burst(x, y, k, n = 8, col = '#ff8a98') {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 70;
      this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, k, col, t: 0, d: 0.5 + Math.random() * 0.4, s: 3 + Math.random() * 3 });
    }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  say(who, text, d = 1.5) { this.bubs[who] = { text, t: 0, d }; }

  // 규칙에서 나온 사건을 화면 효과로
  event(e, s) {
    const { man, crew } = s;
    if (e.k === 'dash') { const c = s[e.who]; this.burst(c.x, c.y, 'dust', 6, '#fff'); if (e.who === 'man') this.say('man', '앙~!', 0.7); }
    if (e.k === 'bonk') { this.burst(man.x, man.y - 50, 'star', 6, '#ffd84d'); this.say('man', pick(LINES.bonk), 1); this.shake = 0.25; }
    if (e.k === 'bump') { const c = s[e.who]; this.burst(c.x, c.y - 20, 'star', 5, '#ffd84d'); this.say(e.who, '으쌰!', 0.7); }
    if (e.k === 'bite') { this.bubs = {}; this.notes = []; this.shake = 0.3; this.pets.forEach((p) => { p.wow = 3; p.hop = Math.random() * 0.4 + 0.3; }); }
    if (e.k === 'item') {
      this.burst(e.x, e.y - 8, 'heart', 7, e.i === 'mochi' ? '#ffb3c0' : e.i === 'box' ? '#ffd84d' : '#59b5a8');
      const O = e.i === 'box' && OUTFITS[e.who][e.o], who = e.who === 'man' ? 0 : 1;
      if (O) { this.burst(s[e.who].x, s[e.who].y - 40, 'star', 12, '#fff'); this.note(e.x, e.y, O.name + '!', O.tip); } else if (NOTE[e.i]) this.note(e.x, e.y, NOTE[e.i][who]);
    }
    if (e.k === 'kit') { const c = s[e.who], O = OUTFITS[e.who][e.o]; this.burst(c.x, c.y - 40, 'star', 12, '#fff'); if (O) this.note(c.x, c.y - 30, O.name + '!', O.tip); }
    if (e.k === 'mochi') { this.burst(e.x, e.y - 40, 'heart', 12, '#ffd9df'); this.say('man', pick(LINES.mochi), 1.5); this.say('crew', '휴~', 1.2); }
    if (e.k === 'slip') { this.burst(e.x, e.y - 4, 'star', 7, '#ffdc4a'); this.say(e.who, pick(LINES.slip), 1); }
    if (e.k === 'pop') { this.burst(e.x, e.y - 40, 'dust', 14, '#bfe6ff'); this.say('crew', '뽁! 살았다', 1); }
    if (e.k === 'boing') { this.burst(e.x, e.y - 24, 'heart', 12, '#ffb7c5'); this.say('crew', '볼록 배 공격!', 1.2); this.say('man', pick(LINES.boing), 1.2); this.shake = 0.2; this.belly = 0.5; }
    if (e.k === 'turb') this.say('crew', EV[e.m]?.[1] || '', 1.6);
    if (e.k === 'afterbite') { this.say('crew', pick(LINES.bitten), 1.5); this.say('man', pick(LINES.yum), 1.3); }
  }
  note(x, y, text, sub) { this.notes.push({ x, y, text, sub, t: 0 }); if (this.notes.length > 3) this.notes.shift(); }

  step(dt, s) {
    this.t += dt;
    this.shake = Math.max(0, this.shake - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 150 * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    for (const n of this.notes) n.t += dt;
    this.notes = this.notes.filter((n) => n.t < (n.sub ? 2.1 : 1.3));
    this.belly = Math.max(0, (this.belly || 0) - dt);
    if (!s) return;
    const ease = 1 - Math.exp(-dt * 9);
    for (const who of ['man', 'crew']) {
      const c = s[who];
      this.size[who] += ((c.mag > 0 ? (who === 'man' ? 1.36 : 0.62) : 1) - this.size[who]) * ease;
      this.lift[who] += ((c.bub > 0 ? 15 : power(c) === 'fly' ? 26 : 0) - this.lift[who]) * ease;
    }
    const blow = s.turb.on > 0 && (s.phase === 'play' || s.phase === 'bite');
    this.snow += ((this.map === 'campus' && blow ? 1 : 0) - this.snow) * Math.min(1, dt * 1.6);
    const on = s.phase === 'play' && s.turb.on > 0 && this.map === 'plane';
    const target = on ? s.turb.dx * 0.035 + Math.sin(this.t * 17) * 0.008 : 0;
    this.tilt += (target * (calm ? 0.3 : 1) - this.tilt) * Math.min(1, dt * 5);
    for (const p of this.pets) { p.hop = Math.max(0, p.hop - dt); p.wow = Math.max(0, p.wow - dt); }
    if (s.phase !== 'play') return;
    const { man, crew } = s, d = Math.hypot(man.x - crew.x, man.y - crew.y);
    this.talk -= dt;
    if (this.talk <= 0) {
      this.talk = 3.5 + Math.random() * 3;
      if (d < 130) { const w = Math.random() < 0.5 ? 'man' : 'crew'; this.say(w, pick(Math.random() < 0.5 ? LINES[w] : LINES[this.map][w])); }
      else if (d > 230 && Math.random() < 0.5) this.say('crew', pick(LINES.taunt), 1.3);
    }
    for (const c of [man, crew]) {
      if ((c.boost > 0 || can(c, 'fast')) && Math.random() < dt * 14) this.parts.push({ x: c.x, y: c.y - 4, vx: 0, vy: -10, k: 'dust', col: '#fff', t: 0, d: 0.4, s: 4 });
      if (c.zip > 0 && Math.random() < dt * 10) this.parts.push({ x: c.x + (Math.random() - 0.5) * 40, y: c.y - 20 - Math.random() * 50, vx: 0, vy: -30, k: 'star', col: '#ffd84d', t: 0, d: 0.5, s: 3 });
      if (power(c) === 'hide' && Math.hypot(c.vx, c.vy) > 40 && Math.random() < dt * 5) this.parts.push({ x: c.x, y: c.y - 10, vx: (Math.random() - 0.5) * 40, vy: -40, k: 'leaf', col: '#5cbf5f', t: 0, d: 0.7, s: 4 });
    }
    for (const p of this.pets) if (Math.hypot(p.x - crew.x, p.y + 11 - crew.y) < 50 && p.hop <= 0 && Math.random() < dt * 2) { p.hop = 0.35; p.wow = 0.9; }
  }

  // o: {me:'man'|'crew'|null, taunt:bool}
  game(s, o) {
    const { g, dpr, k } = this, t = this.t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawSky(this.map);
    const sh = this.shake > 0 && !calm ? this.shake * 14 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy + Math.cos(t * 63) * sh);
    g.scale(k, k);
    if (this.tilt) { g.translate(W / 2, H / 2); g.rotate(this.tilt); g.translate(-W / 2, -H / 2); }
    g.drawImage(this.cabin, 0, 0, W, H);
    g.lineCap = 'round'; g.lineJoin = 'round';
    SCENES[this.map].live(g, t, s.turb.warn > 0 || s.turb.on > 0);
    if (this.snow > 0.02) this.drawSnowFloor();

    const { man, crew } = s, d = Math.hypot(man.x - crew.x, man.y - crew.y), tx = tramX(s);
    const behind = [man, crew, ...s.items].filter((c) => !c.who || power(c) !== 'fly');
    const list = s.items.map((it) => ({ y: it.k === 'peel' ? 0 : it.y + 6, f: () => this.item(it) }));
    MAPS[this.map].solids.forEach((b, i) => list.push({ y: b.y + b.h + b.r, f: () => prop(g, b, t, this.pets.filter((p) => p.si === i), behind) }));
    if (tx !== null) list.push({ y: TRAM.y1, f: () => drawTram(g, tx, s.turb.dx, t) });
    // 날아다닐 때는 가구 위로 보여요
    const at = (c) => c.y + (power(c) === 'fly' ? 60 : 0);
    list.push({ y: at(man), f: () => this.man(s, man, d, o) }, { y: at(crew), f: () => this.crew(s, crew, d, o) });
    list.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    if (this.snow > 0.02) this.drawSnowfall();

    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6);
      g.fillStyle = p.col;
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
      else if (p.k === 'star') { g.beginPath(); g.arc(p.x, p.y, p.s * 0.8, 0, TAU); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
      else if (p.k === 'leaf') { ell(g, p.x, p.y, p.s, p.s * 0.55, p.t * 6); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
      else { g.beginPath(); g.arc(p.x, p.y, p.s * (0.6 + p.t / p.d), 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
    if (o.me && (s.phase === 'count' || s.time > 54)) this.marker(s[o.me]);
    const near = this.bubs.man && this.bubs.crew && Math.abs(man.x - crew.x) < 130 && Math.abs(man.y - crew.y) < 34;
    const up = near ? (man.y < crew.y ? 'man' : 'crew') : ''; // 말풍선이 겹치면 한 명은 위로
    for (const who of ['man', 'crew']) if (this.bubs[who]) this.bubble(s[who], this.bubs[who], who === up ? 28 : 0);

    if (s.phase !== 'bite') for (const n of this.notes) this.drawNote(n);

    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (s.phase === 'play' && s.turb.warn > 0) this.banner(EV[MAPS[this.map].ev.k][0], '#ffd84d');
    if (s.phase === 'count') this.count(s.pt, o.me, s.round);
    if (s.phase === 'play' && s.time > s.round - 0.8) this.big(o.me === 'crew' ? '도망가!' : '시작!', (s.round - s.time) / 0.8);
    if (s.phase === 'bite') {
      const q = 1 - s.pt / BITE_TIME;
      g.fillStyle = `rgba(90,52,54,${0.28 * Math.min(1, q * 8) * Math.min(1, (1 - q) * 8)})`; g.fillRect(0, 0, this.vw, this.vh);
      const cy = this.oy + H * k * 0.5, ch = Math.min(420, Math.max(250, this.vw * 0.77));
      g.save(); g.translate(0, cy - ch / 2);
      const w = Math.min(this.vw, 900);
      g.translate((this.vw - w) / 2, 0);
      drawBiteScene(g, w, ch, q, t, 3 - s.lives, s.lives <= 0, { man: this.wearOf(man), crew: this.wearOf(crew), props: crew.props });
      g.restore();
    }
  }
  // 지금 보이는 옷: 상자에서 나온 옷이 먼저, 없으면 샵에서 골라 입고 온 옷
  wearOf(c) { return OUTFITS[c.who][c.wt > 0 ? c.wear : c.base]?.k || ''; }
  item(it) {
    const { g, t } = this;
    if (it.t < 2.5 && Math.sin(it.t * 18) < -0.2) return;
    if (it.k === 'peel') { // 누가 놓은 껍질인지 바닥 색으로 알려 줘요
      ell(g, it.x, it.y, 16, 8); g.fillStyle = it.o === 1 ? 'rgba(255,125,140,.42)' : 'rgba(70,185,170,.42)'; g.fill();
      g.save(); g.translate(it.x, it.y); drawItem(g, 'peel', t); g.restore();
      return;
    }
    shadow(g, it.x, it.y + 6, 11);
    g.save(); g.translate(it.x, it.y - 6 + Math.sin(t * 4 + it.id) * 2.5); drawItem(g, it.k, t + it.id, it.k === 'box' ? 1.12 : 1); g.restore();
  }
  // 발밑 고리(옷이 얼마나 남았는지), 그림자, 뜨기, 크기, 미끄러지며 돌기까지 하고 그릴 준비를 해요
  place(c, r) {
    const { g, t } = this, size = this.size[c.who], up = this.lift[c.who], bob = up > 1 ? Math.sin(t * 5) * 3 : 0;
    if (c.wt > 0) {
      const q = Math.min(1, c.wt / (power(c) === 'ace' ? HOLD[c.who].ace : LAST[c.who].wear * perk(c, 'clover')));
      g.lineWidth = 3.4; g.strokeStyle = 'rgba(255,255,255,.75)'; ell(g, c.x, c.y, 22, 9.5); g.stroke();
      g.strokeStyle = c.who === 'man' ? '#ff7d8c' : '#3fb3a4'; g.beginPath(); g.ellipse(c.x, c.y, 22, 9.5, 0, -Math.PI / 2, -Math.PI / 2 + q * TAU); g.stroke();
    }
    shadow(g, c.x, c.y, r * size * (1 - up * 0.012));
    g.save(); g.translate(c.x, c.y - up - bob); g.scale(CHAR * size, CHAR * size);
    if (c.slip > 0) { g.translate(0, -38); g.rotate(Math.sin(c.slip * 11) * 0.55); g.translate(0, 38); }
  }
  bubbleAround(c) {
    if (c.bub <= 0) return;
    const { g, t } = this, w = 1 + Math.sin(t * 7) * 0.03;
    ell(g, 0, -44, 46 * w, 54 / w); g.fillStyle = 'rgba(176,226,255,.38)'; g.fill(); g.strokeStyle = '#5b8fb9'; g.lineWidth = 2.6; g.stroke();
    g.beginPath(); g.ellipse(0, -44, 35 * w, 43 / w, 0, Math.PI * 1.08, Math.PI * 1.42); g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke();
    g.beginPath(); g.ellipse(0, -44, 37 * w, 45 / w, 0, 0.2, 0.9); g.strokeStyle = 'rgba(255,150,200,.8)'; g.lineWidth = 3; g.stroke();
  }
  man(s, c, d, o) {
    const { g, t } = this, v = Math.hypot(c.vx, c.vy), wear = this.wearOf(c);
    if (power(c) === 'hide' && s.phase === 'play') g.globalAlpha = o.me === 'man' ? 0.6 : c.dash > 0 || d < 60 ? 0.55 : 0.13;
    this.place(c, 16);
    const dizzy = (c.stun > 0 || c.slip > 0) && !(c.stun > 0.75 && s.crew.inv > 1.4);
    const mood = s.phase === 'over' ? (s.winner === 'man' ? 'win' : 'sad') : c.stun > 0.75 && s.crew.inv > 1.4 ? 'chew' : d < 130 && s.crew.inv <= 0.4 && c.bub <= 0 ? 'hunt' : '';
    const fly = power(c) === 'fly';
    drawMan(g, { t, wear, props: c.props, moving: v > 16 || fly || c.bub > 0, walk: fly || c.bub > 0 ? t * 14 : c.walk, fx: c.fx, fy: c.fy, dash: c.dash > 0, stun: dizzy || c.bonk > 0, mood: fly && !mood ? 'win' : mood, blink: (t * 0.9) % 3 < 0.12 });
    if (dizzy || c.bonk > 0) { g.save(); g.translate(0, wear ? -100 : -92); dizzyStars(g, t, 24); g.restore(); }
    this.bubbleAround(c);
    g.restore(); g.globalAlpha = 1;
  }
  crew(s, c, d, o) {
    const { g, t } = this, v = Math.hypot(c.vx, c.vy), wear = this.wearOf(c), pw = power(c);
    this.place(c, 15);
    const mood = s.phase === 'over' ? (s.winner === 'crew' ? 'win' : 'cover') : c.slip > 0 ? 'ouch' : pw === 'belly' ? 'taunt' : c.inv > 1.2 && !c.shield && s.phase === 'play' ? 'cover' : d < 120 ? 'scared' : o.taunt || this.bubs.crew?.text === '메롱~' ? 'taunt' : v < 16 ? 'happy' : '';
    if (c.inv > 0 && s.phase === 'play') g.globalAlpha = 0.62 + 0.38 * Math.sin(t * 22);
    const fly = pw === 'fly' || c.bub > 0;
    if (pw === 'fly') for (const k of [-1, 1]) { // 등에 달린 작은 날개
      g.save(); g.translate(k * 9, -30); g.scale(k, 1); g.rotate(-0.25 + Math.sin(t * 18) * 0.35);
      for (const [x, y, r] of [[17, 5, 7], [14, 0, 8], [10, -5, 8]]) { ell(g, x, y, r + 4, r * 0.55, -0.2); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 1.7; g.stroke(); }
      g.restore();
    }
    drawCrew(g, { t, wear, props: c.props, belly: this.belly, moving: v > 16 || fly, walk: fly ? t * 14 : c.walk, fx: c.fx, fy: c.fy, dash: c.dash > 0, mood, bitten: 3 - s.lives, puff: 0.15 + (3 - s.lives) * 0.3, blink: ((t + 1.2) * 0.8) % 3 < 0.12 });
    g.globalAlpha = 1;
    if (mood === 'scared') { // 땀방울
      g.fillStyle = '#8fd3f5';
      for (const i of [0, 1]) { const q = (t * 1.6 + i * 0.5) % 1, sx = i ? 1 : -1; g.globalAlpha = 1 - q; g.beginPath(); g.ellipse(sx * (26 + q * 12), -80 - Math.sin(q * 3) * 10, 2.4, 3.8, sx * 0.5, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    if (c.shield) {
      g.beginPath(); g.ellipse(0, -44, 39, 53, 0, 0, TAU);
      g.fillStyle = 'rgba(255,190,205,.22)'; g.fill(); g.strokeStyle = 'rgba(255,140,165,.8)'; g.lineWidth = 2.5; g.setLineDash([7, 6]); g.lineDashOffset = -t * 20; g.stroke(); g.setLineDash([]);
      g.save(); g.translate(28, -84 + Math.sin(t * 5) * 2); drawMochi(g, 0.85, t); g.restore();
    }
    this.bubbleAround(c);
    g.restore();
  }
  drawSnowFloor() {
    const { g } = this;
    g.save(); g.globalAlpha = this.snow * 0.6; g.fillStyle = '#fdfeff'; rr(g, 16, FLOOR.y0 + 1, W - 32, H - FLOOR.y0 - 6, [0, 0, 28, 28]); g.fill(); g.restore();
  }
  drawSnowfall() {
    const { g, t } = this;
    g.save(); rr(g, 5, 5, W - 10, H - 10, 42); g.clip(); g.globalAlpha = this.snow;
    for (let i = 0; i < 60; i++) {
      const q = (t * (0.16 + (i % 5) * 0.035) + i * 0.137) % 1, x = ((i * 53.7) % W) + Math.sin(t * 1.4 + i) * 12, r = 1.8 + (i % 4) * 0.8;
      ell(g, x, q * (H + 20) - 10, r, r); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = 'rgba(120,170,200,.45)'; g.lineWidth = 0.7; g.stroke();
    }
    g.restore();
  }
  drawNote(n) {
    const { g } = this, end = n.sub ? 2.1 : 1.3, pop = Math.min(1, n.t / 0.14) * Math.min(1, (end - n.t) / 0.2);
    g.font = `17px ${FONT}`; const w1 = g.measureText(n.text).width; g.font = `13.5px ${FONT}`;
    const w = Math.max(w1, n.sub ? g.measureText(n.sub).width : 0) + 24, h = n.sub ? 46 : 28;
    const x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, n.x)), y = Math.max(h / 2 + 4, Math.min(H - h / 2 - 6, n.y + 26 + h / 2));
    g.save(); g.translate(x, y); g.scale(pop, pop);
    rr(g, -w / 2, -h / 2, w, h, 13); g.fillStyle = '#ffe27a'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2.2; g.stroke();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `17px ${FONT}`; g.fillText(n.text, 0, n.sub ? -9 : 1);
    if (n.sub) { g.font = `13.5px ${FONT}`; g.fillText(n.sub, 0, 11); }
    g.restore();
  }
  headY(c) { return c.y - this.lift[c.who] - 100 * CHAR * this.size[c.who]; }
  marker(c) {
    const { g, t } = this, y = this.headY(c) - 8 + Math.sin(t * 6) * 3;
    g.font = `15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    rr(g, c.x - 15, y - 11, 30, 20, 10); g.fillStyle = '#ff5f74'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
    g.beginPath(); g.moveTo(c.x - 5, y + 9); g.lineTo(c.x + 5, y + 9); g.lineTo(c.x, y + 15); g.fill();
    g.fillStyle = '#fff'; g.fillText('나', c.x, y);
  }
  bubble(c, b, lift = 0) {
    const { g } = this, pop = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12);
    if (pop <= 0) return;
    g.font = `14px ${FONT}`;
    const w = g.measureText(b.text).width + 18, x = Math.max(w / 2 + 8, Math.min(W - w / 2 - 8, c.x)), y = Math.max(16, this.headY(c) - 11 - lift);
    g.save(); g.translate(x, y); g.scale(pop, pop);
    g.beginPath(); g.moveTo(c.x - x - 5, 9); g.lineTo(c.x - x + 5, 9); g.lineTo(c.x - x, 17); g.closePath();
    g.fillStyle = '#fff'; g.strokeStyle = C.line; g.lineWidth = 2; g.stroke();
    rr(g, -w / 2, -12, w, 23, 11.5); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(c.x - x - 4, 9); g.lineTo(c.x - x + 4, 9); g.lineTo(c.x - x, 14.5); g.closePath(); g.fill();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 0.5);
    g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') {
    const { g } = this;
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = out; g.lineWidth = size * 0.34; g.strokeText(txt, x, y);
    g.strokeStyle = C.line; g.lineWidth = size * 0.17; g.strokeText(txt, x, y);
    g.fillStyle = fill; g.fillText(txt, x, y);
  }
  banner(txt, col) {
    const { g } = this, y = this.oy + 118 * this.k;
    g.font = `20px ${FONT}`; const w = g.measureText(txt).width + 36;
    rr(g, this.vw / 2 - w / 2, y - 19, w, 38, 19); g.fillStyle = col; g.fill(); g.strokeStyle = C.line; g.lineWidth = 3; g.stroke();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, this.vw / 2, y + 1);
  }
  count(pt, me, round) {
    const { g } = this, n = Math.max(1, Math.ceil(Math.min(pt, COUNT_TIME) - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001));
    const cx = this.vw / 2, cy = this.oy + H * this.k * 0.5;
    g.save(); g.translate(cx, cy); const s = 1.35 - 0.35 * Math.min(1, q * 5); g.scale(s, s);
    this.outlined(String(n), 0, 0, 92); g.restore();
    if (!me) return;
    const L = me === 'man' ? [`${round}초 안에`, '볼을 3번 깨물어요!'] : [`${round}초 동안`, '볼을 지켜요!'];
    g.font = `27px ${FONT}`;
    const w = g.measureText(L[1]).width + 44;
    rr(g, cx - w / 2, cy - 142, w, 76, 24); g.fillStyle = '#fff8ec'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 3.5; g.stroke();
    g.fillStyle = C.line; g.font = `18px ${FONT}`; g.fillText(L[0], cx, cy - 122);
    g.fillStyle = '#d8455d'; g.font = `27px ${FONT}`; g.fillText(L[1], cx, cy - 93);
    const h = matchMedia('(pointer: coarse)').matches ? '화면을 끌면 움직여요' : '방향키로 움직이고 스페이스로 기술';
    g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30;
    rr(g, cx - hw / 2, cy + 66, hw, 34, 17); g.fillStyle = 'rgba(90,52,54,.82)'; g.fill();
    g.fillStyle = '#fff'; g.fillText(h, cx, cy + 84);
  }
  big(txt, q) {
    const { g } = this;
    g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.vw / 2, this.oy + H * this.k * 0.5);
    const s = 0.6 + Math.min(1, q * 6) * 0.5; g.scale(s, s); this.outlined(txt, 0, 0, 72); g.restore();
  }

  // 첫 화면: 구름 위의 추격전
  title(showLogo, look) {
    const { g, dpr, vh, t } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawSky();
    const vw = this.wide ? this.vw * 0.55 : this.vw;
    const s = Math.min(vw / 390, vh / (this.wide ? 400 : 760), 1.5);
    const y = vh * (this.wide ? 0.84 : 0.545);
    cloud(g, vw * 0.5, y + 26 * s, 5.4 * s, '#ffffff');
    cloud(g, vw * 0.5 - 130 * s, y + 34 * s, 3 * s, '#fff');
    cloud(g, vw * 0.5 + 120 * s, y + 30 * s, 3.2 * s, '#fff');
    const sway = Math.sin(t * 1.1) * 12 * s;
    const lunge = Math.max(0, Math.sin(t * 1.7) - 0.75) * 4;
    const mx = vw / 2 + 82 * s + sway - lunge * 26 * s, cx = vw / 2 - 74 * s + sway * 0.6 - lunge * 10 * s, fy = y + 10 * s;
    shadow(g, cx, fy, 34 * s); shadow(g, mx, fy, 36 * s);
    g.save(); g.translate(cx, fy); g.scale(2.05 * s, 2.05 * s);
    drawCrew(g, { t, ...look?.crew, moving: true, walk: t * 13, fx: -0.75, mood: 'scared', puff: 0.5 }); g.restore();
    g.save(); g.translate(mx, fy); g.scale(2.05 * s, 2.05 * s);
    drawMan(g, { t, ...look?.man, moving: true, walk: t * 12, fx: -0.85, mood: 'hunt', dash: lunge > 0.4 }); g.restore();
    for (let i = 0; i < 3; i++) { const q = (t * 0.5 + i / 3) % 1; g.globalAlpha = (1 - q) * 0.9; heart(g, mx + (30 + i * 16) * s, fy - 150 * s - q * 60 * s, 8 * s); g.fillStyle = '#ff8a98'; g.fill(); }
    g.globalAlpha = 1;
    if (!showLogo) return;
    const top = Math.max(vh * 0.165, 92 * s);
    const L = [...'볼깨물기'], sz = 74 * s, gap = 80 * s;
    // 겉 테두리를 먼저 모두 그려야 글자끼리 안 잘려요
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const pos = L.map((_, i) => [vw / 2 + (i - 1.5) * gap, top + Math.sin(t * 2.4 + i * 0.7) * 5 * s, [-0.08, 0.05, -0.04, 0.08][i]]);
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) L.forEach((ch, i) => { const [x, yy, r] = pos[i]; g.save(); g.translate(x, yy); g.rotate(r); g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); g.restore(); });
    L.forEach((ch, i) => { const [x, yy, r] = pos[i]; g.save(); g.translate(x, yy); g.rotate(r); g.fillStyle = ['#ff7d8c', '#ffb347', '#59c3b5', '#ff7d8c'][i]; g.fillText(ch, 0, 0); g.restore(); });
    g.save(); g.translate(vw / 2 + 168 * s, top - 42 * s); g.rotate(0.2); drawMochi(g, 1.7 * s, t); g.restore();
    this.outlined('앙! 찹쌀떡 볼을 지켜라', vw / 2, top + 66 * s, 22 * s, '#fff', 'rgba(0,0,0,0)');
  }
}

// 카드 속 작은 그림
export function portrait(cv, who, mood, t, o = {}) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5);
  if (!r.width) return;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
  g.scale(dpr, dpr);
  const s = r.height / 124; // 토끼 귀까지 들어가게
  if (who === 'both') { // 결과 화면
    const manWin = mood === 'man';
    g.translate(r.width / 2, r.height - 9 * s);
    for (const [x, f] of [[-40, 0], [40, 1]]) {
      g.save(); g.translate(x * s, 0); g.scale(s, s); shadow(g, 0, 0, 17);
      if (f) drawCrew(g, { t, ...o.look?.crew, mood: manWin ? 'cover' : 'win', bitten: o.bitten, puff: 0.2 + o.bitten * 0.3, fx: -0.25 });
      else drawMan(g, { t, ...o.look?.man, mood: manWin ? 'win' : 'sad', fx: 0.25 });
      g.restore();
    }
    for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4) % 1; g.globalAlpha = 1 - q; heart(g, (manWin ? -40 : 40) * s + Math.sin(i * 2.1) * 34 * s, (-78 - q * 30) * s, 5 * s); g.fillStyle = '#ff8a98'; g.fill(); }
    g.globalAlpha = 1;
    return;
  }
  g.translate(r.width / 2, r.height - 9 * s); g.scale(s, s);
  shadow(g, 0, 0, 17);
  (who === 'man' ? drawMan : drawCrew)(g, { t, ...o.look?.[who], mood, moving: o.moving, walk: t * 10, fx: Math.sin(t * 1.2) * 0.35, puff: 0.3, blink: t % 3 < 0.12 });
}
export { SKILL };
