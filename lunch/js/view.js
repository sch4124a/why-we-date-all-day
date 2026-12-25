// 골목 풍경, 말풍선, 정답 공개 장면. 규칙(sim)은 읽기만 해요.
// 골목 좌표: 가로 390이 가게 두 개, 세로 440. GY가 가게 바닥선, FOOT이 두 사람 발밑.
import { BLOCKS, HEARTS, MENU_NAME, TASTE, isYes } from './sim.js';
import { drawFood, drawItem, face } from './food.js';
import { couple, person, ell, fs, line, star, heart, rr, C } from './people.js';
import { cloud, shadow, drawPet, PET_KINDS } from '../../js/art.js';

const TAU = Math.PI * 2, W = 390, H = 440, GY = 326, FOOT = 408, STEP = 470;
const FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3);
const pick = (a) => a[(Math.random() * a.length) | 0];
export const TCOL = [['#ffe08f', '#ff9c8a'], ['#ecd9c0', '#9ad4f3'], ['#bfe3a4', '#d9bff2']]; // 취향 색: [아니 쪽, 응 쪽]

const SAY = {
  drag: ['저기도 맛있어 보이는데~', '우와, 저기 봐!', '냄새 대박인데?', '저기 줄 선 거 봐!', '한 번만 가 보자~', '저기 어때? 응?'],
  no: ['거긴 좀…', '갑자기 배 안 고파', '다른 데 가자~', '아냐 아냐!'],
  stop: ['안 돼~!', '또 변덕이야?', '거기 아니잖아!', '정신 차려~!'],
  lead: ['여기다!', '너 이거 먹고 싶지?', '이거 맞지?', '따라와 봐!'],
  yes: ['응! 그거!', '응, 완전!', '당연하지~'], nope: ['아니~', '에이, 아니야', '그건 별로~'],
  idle: ['배고프다~', '다 맛있겠다…', '뭐 먹지?', '꼬르륵…'],
  next: ['다음 골목 가자!', '여긴 아닌 것 같아', '더 가 보자~'], aw: ['앗, 저기도…', '맛있어 보였는데', '진짜 안 가?'],
  sweat: ['어? 땀 나는데?', '왜 눈을 피해?', '수상한데…'], calm: ['흠… 진짜지?', '그렇구나~', '믿어도 돼?'],
};
// 가게 색: [벽, 차양]
const SHOP = {
  kimbap: ['#fff3d9', '#6fae5a'], omurice: ['#fff6d2', '#ffb52e'], jjajang: ['#ffe9d6', '#8a5a44'], pasta: ['#fdf0e0', '#7cb95c'], seolleong: ['#f4ece2', '#7a6a8c'], samgye: ['#fff0d2', '#e39a4a'], kalguksu: ['#e6f5ee', '#59b5a8'], udon: ['#e4edf9', '#4f7fc0'],
  bibimbap: ['#fff0dc', '#e39a35'], jeyuk: ['#ffe5da', '#d9502f'], naengmyeon: ['#eaf2f7', '#5e93b8'], jjolmyeon: ['#ffe6ea', '#f27f95'], kimchi: ['#ffe4dc', '#c8352c'], sundubu: ['#ffeadd', '#ec6a3e'], jjamppong: ['#ffe2e0', '#d23a3a'], ramyeon: ['#fff2c4', '#f0a021'],
};

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0;
    this.sky = Array.from({ length: 8 }, (_, i) => ({ x: (i * 0.37) % 1, y: 0.04 + ((i * 0.618) % 1) * 0.5, s: 0.5 + ((i * 7) % 5) * 0.2, v: 0.006 + ((i * 3) % 4) * 0.004 }));
    this.reset(); this.resize();
  }
  reset() { this.pairs = {}; this.bubs = {}; this.parts = []; this.cam = 0; this.walk = 0; this.off = { man: -24, crew: 24 }; this.lean = { man: 0, crew: 0 }; this.talk = 2; this.opp = 0; this.shake = 0; this.spin = 0; this.anim = 0; this.hx = 0; }
  // 아래(또는 옆) 조작판을 뺀 자리에 골목을 그려요
  resize(panel) {
    const dpr = (this.dpr = Math.min(devicePixelRatio || 1, 2.5));
    this.vw = innerWidth; this.vh = innerHeight;
    const w = Math.round(this.vw * dpr), h = Math.round(this.vh * dpr);
    if (this.cv.width !== w || this.cv.height !== h) { this.cv.width = w; this.cv.height = h; }
    const side = panel && panel.left > this.vw * 0.3;
    this.sw = side ? panel.left : this.vw; this.sh = panel ? (side ? this.vh : panel.top + 2) : this.vh; // 장면이 차지하는 크기
    this.k = Math.min(this.sw / W, this.sh / H, 1.75);
    this.ox = this.sw / 2 - (W / 2) * this.k; this.oy = this.sh - H * this.k;
    this.wide = this.vh < 480 && this.vw > this.vh;
  }
  say(who, text, d = 1.6) { this.bubs[who] = { text, t: 0, d }; }
  burst(x, y, k, n = 10, col = '#ff8a98') {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 50 + Math.random() * 80; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, k, col, t: 0, d: 0.6 + Math.random() * 0.5, s: 4 + Math.random() * 3.5, r: Math.random() * 6 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  at(who) { return W / 2 + this.hx * 84 + this.off[who]; }

  event(e, s) {
    if (e.k === 'ask') { this.say('crew', TASTE[e.q].ask[(s.log.filter((l) => l.q === e.q).length) % 3], 9); this.say('man', '음…', 9); }
    if (e.k === 'ans') {
      this.say('man', e.dazed ? (e.yes ? '…응? 아, 응' : '…응? 아, 아니') : pick(e.yes ? SAY.yes : SAY.nope), 2.4);
      this.say('crew', e.proof ? (e.lie ? '거짓말이네!' : '진심이구나!') : e.shade ? '눈이 안 보여…' : pick(e.sweat ? SAY.sweat : SAY.calm), 2.2);
      if (e.proof) this.burst(this.at('crew'), FOOT - 90, 'star', 9, '#ffd84d');
    }
    if (e.k === 'drag') this.say('man', pick(SAY.drag), 1.9);
    if (e.k === 'pass') { this.say('crew', pick(SAY.next), 1.4); this.say('man', pick(SAY.aw), 1.4); }
    if (e.k === 'whim') { this.say('man', '갑자기 다른 게 당겨!', 2.2); this.say('crew', e.q >= 0 ? `${['맵기가', '국물이', '면이냐 밥이'][e.q]} 바뀌었네!` : '또 변덕이야?!', 2.2); this.spin = 1.6; this.burst(this.at('man'), FOOT - 100, 'star', 10, '#c9a7ee'); }
    if (e.k === 'gift') { this.say(e.who, '선물이다!', 1.2); this.burst(this.at(e.who), FOOT - 60, 'heart', 9, '#ffb3bd'); if (e.two) this.say(e.who === 'man' ? 'crew' : 'man', '클로버 덕에 나도!', 1.6); }
    if (e.k === 'use') {
      this.say(e.who, { candy: '힘이 난다!', lens: '이번 대답은 못 속여!', snack: '하나만 먹어 봐~', shade: '후후, 안 보이지?', shut: '어? 문 닫았네~' }[e.i], 1.7);
      this.burst(this.at(e.who), FOOT - 70, 'star', 8, '#ffd84d'); if (e.i === 'shut') this.shake = 0.3;
    }
    if (e.k === 'miss' || e.k === 'hit') { this.bubs = {}; this.scene = { hit: e.k === 'hit', m: e.m, c: e.c, free: e.free, by: e.by }; }
  }

  step(dt, s) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt); this.spin = Math.max(0, this.spin - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 170 * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s) return;
    this.pairs[s.blk] = s.pair;
    const going = s.phase === 'walk' || s.phase === 'intro', f = (a, b, v) => a + (b - a) * Math.min(1, dt * v);
    this.cam = s.phase === 'walk' ? s.blk - 1 + ease(1 - s.pt / s.pd * 1.02) : s.blk;
    if (going && s.phase === 'walk') this.walk += dt * 11;
    this.hx = Math.abs(s.x - this.hx) > 0.9 && s.phase !== 'enter' ? s.x : f(this.hx, s.x, 14);
    // 끄는 사람이 앞장서고, 끌려가는 사람은 뒤에서 버텨요
    const m = s.phase === 'shop' ? s.pull.man : 0, c = s.phase === 'shop' ? s.pull.crew : 0;
    const lead = m || -c, spread = m && c && m !== c ? 29 : m || c ? 27 : 24;
    if (lead) this.side = lead; else if (s.phase !== 'shop') this.side = -1;
    this.off.man = f(this.off.man, (this.side || -1) * spread, 9); this.off.crew = f(this.off.crew, -(this.side || -1) * spread, 9);
    this.lean.man = f(this.lean.man, m * 0.26 || (c ? -c * 0.1 : 0), 10); this.lean.crew = f(this.lean.crew, c * 0.26 || (m ? -m * 0.12 : 0), 10);
    if (m && c && m !== c && Math.random() < dt * 9) this.parts.push({ x: this.at(Math.random() < 0.5 ? 'man' : 'crew') + (Math.random() - 0.5) * 20, y: FOOT - 2, vx: 0, vy: -14, k: 'dust', col: '#fff', t: 0, d: 0.45, s: 4 });
    // 혼잣말
    if (s.phase === 'shop') {
      this.opp = m && c && m !== c ? this.opp + dt : 0; this.talk -= dt;
      if (this.talk <= 0) {
        if (c && !this.bubs.crew) { this.say('crew', pick(m && m !== c && Math.sign(s.x) === m ? SAY.stop : SAY.lead), 1.4); this.talk = 1.7; }
        else if (this.opp > 0.5 && !this.bubs.man && Math.sign(s.x) === c) { this.say('man', pick(SAY.no), 1.4); this.talk = 1.5; }
      }
    } else { this.talk = 0.2; if (s.phase === 'ask' && !this.bubs.man && Math.random() < dt * 0.35) this.say('man', pick(SAY.idle), 1.5); }
  }

  drawSky() {
    const { g, vw, vh } = this, gr = g.createLinearGradient(0, 0, 0, vh);
    gr.addColorStop(0, '#9fdcf2'); gr.addColorStop(0.6, '#d6f1fa'); gr.addColorStop(1, '#fff1e4');
    g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    g.globalAlpha = 0.9;
    for (const c of this.sky) { const span = vw + 220, x = ((((c.x - this.t * c.v) % 1) + 1) % 1) * span - 110; cloud(g, x, c.y * vh, c.s * 1.3); }
    g.globalAlpha = 1;
  }

  // ───────── 골목 ─────────
  street(s, me) {
    const { g, t } = this, half = this.sw / this.k / 2, x0 = W / 2 - half, x1 = W / 2 + half, cam = this.cam * STEP;
    // 뒤쪽 건물
    g.fillStyle = '#c3e3ea';
    for (let i = Math.floor((x0 + cam * 0.4) / 70) - 1; i * 70 - cam * 0.4 < x1; i++) { const h = 92 + ((((i * 53) % 7) + 7) % 7) * 20, x = i * 70 - cam * 0.4; rr(g, x, GY - 70 - h, 64, h + 80, 8); g.fill(); }
    // 인도와 찻길
    g.fillStyle = '#f3e2cb'; g.fillRect(x0, GY, x1 - x0, H - GY + 400);
    for (let i = Math.floor((x0 + cam) / 52) - 1; i * 52 - cam < x1; i++) { const x = i * 52 - cam; line(g, [x + 10, GY + 3, x - 12, H + 30], 1.6, '#e2cba9'); }
    for (const y of [GY + 26, GY + 58, GY + 94]) line(g, [x0, y, x1, y], 1.6, '#e2cba9');
    line(g, [x0, GY, x1, GY], 3);
    for (let n = Math.floor((x0 - W / 2 + cam) / STEP); n * STEP - cam < half + STEP; n++) {
      const cx = W / 2 + n * STEP - cam;
      if (cx < x0 - STEP || cx > x1 + STEP) continue;
      const pair = this.pairs[n];
      for (const i of [0, 1]) {
        const x = cx + (i ? 98 : -98);
        if (x < x0 - 100 || x > x1 + 100) continue;
        if (pair) this.shop(x, pair[i], i, n === s?.blk ? s : null, me); else this.house(x, n * 2 + i);
      }
      this.tree(cx + STEP / 2, n);
    }
  }
  house(x, n) {
    const { g } = this, c = ['#ffe3e6', '#e2f3ec', '#fff0cf', '#e6e8f7'][((n % 4) + 4) % 4], r = ['#f0a3ae', '#86c7b7', '#eebd6b', '#a4a9d9'][((n % 4) + 4) % 4];
    rr(g, x - 84, GY - 170, 168, 172, 12); fs(g, c, C.line, 2.6); rr(g, x - 92, GY - 186, 184, 24, 10); fs(g, r, C.line, 2.6);
    for (const d of [-44, 44]) { rr(g, x + d - 22, GY - 138, 44, 48, 8); fs(g, '#cfeefa', C.line, 2.2); line(g, [x + d, GY - 138, x + d, GY - 90], 2); }
    rr(g, x - 20, GY - 70, 40, 70, 8); fs(g, r, C.line, 2.4); ell(g, x + 11, GY - 34, 2.4, 2.4); fs(g, '#fff', C.line, 1.2);
  }
  tree(x, n) {
    const { g, t } = this, w = calm ? 0 : Math.sin(t * 1.3 + n) * 1.6;
    rr(g, x - 5, GY - 66, 10, 72, 4); fs(g, '#b98563', C.line, 2.4);
    for (const [a, b, r, c] of [[-15, -84, 22, '#9bd07c'], [15, -86, 22, '#9bd07c'], [0, -108, 25, '#aedd8c']]) { ell(g, x + a + w, GY + b, r, r * 0.94); fs(g, c, C.line, 2.4); }
    ell(g, x + w, GY - 90, 22, 17); fs(g, '#a5d784', null); face(g, x + w, GY - 92, 1.3, n % 2 ? 'happy' : '');
    ell(g, x, GY + 7, 17, 5.4); fs(g, '#d8b98f', C.line, 2);
  }
  shop(x, code, i, s, me) {
    const { g, t } = this, id = s ? s.menus[code] : this.menus?.[code] || 'kimbap', [wall, col] = SHOP[id], side = i ? 1 : -1;
    const near = s && s.phase === 'shop' ? clamp(s.x * side * 1.25, 0, 1) : s?.phase === 'enter' && s.door === i ? 1 : 0, shut = s && s.shut === side;
    g.lineJoin = 'round';
    // 벽과 간판
    rr(g, x - 88, GY - 150, 176, 152, 8); fs(g, wall, C.line, 2.8);
    // 문
    rr(g, x - 27, GY - 88, 54, 88, 7); fs(g, '#fff1c9', C.line, 2.4);
    if (!shut) {
      g.save(); rr(g, x - 26, GY - 87, 52, 87, 6); g.clip();
      g.globalAlpha = 0.35 + near * 0.5; const gl = g.createRadialGradient(x, GY - 44, 4, x, GY - 44, 52); gl.addColorStop(0, '#ffcf5c'); gl.addColorStop(1, 'rgba(255,207,92,0)'); g.fillStyle = gl; g.fillRect(x - 30, GY - 90, 60, 90); g.globalAlpha = 1;
      for (const d of [-1, 1]) { const dx = d * near * 20; rr(g, x + (d < 0 ? -26 : 0) + dx, GY - 87, 26, 88, 2); fs(g, '#cfe9f2', C.line, 2); line(g, [x + d * 13 - 5 + dx, GY - 50, x + d * 13 + 5 + dx, GY - 66], 2, '#fff'); ell(g, x + d * 5 + dx, GY - 40, 1.8, 1.8); fs(g, C.line, null); }
      g.restore();
    } else { g.fillStyle = '#b9a79d'; for (let y = GY - 86; y < GY - 2; y += 11) { rr(g, x - 26, y, 52, 9.6, 2); g.fill(); } }
    // 창문 속 손님
    const px = x + side * 57; rr(g, px - 22, GY - 82, 44, 46, 8); fs(g, '#ffe9b8', C.line, 2.4);
    g.save(); rr(g, px - 21, GY - 81, 42, 44, 7); g.clip(); g.translate(px, GY - 46 + Math.max(0, Math.sin(t * 3 + code * 2)) * -2.4); drawPet(g, PET_KINDS[(code * 3 + 1) % PET_KINDS.length], 13.5, { eye: near > 0.3 ? 'wow' : 'dot', t: t + code }); g.restore();
    rr(g, px - 25, GY - 39, 50, 7, 3); fs(g, col, C.line, 2);
    // 화분
    const fx = x - side * 58; rr(g, fx - 13, GY - 17, 26, 17, 4); fs(g, '#e8a06a', C.line, 2.2); for (const d of [-8, 0, 8]) { line(g, [fx + d, GY - 17, fx + d, GY - 28 - (d ? 0 : 6)], 2.4, '#6fae5a'); ell(g, fx + d, GY - 31 - (d ? 0 : 6), 5, 5); fs(g, d ? '#ff9db0' : '#ffe27a', C.line, 1.8); }
    // 차양
    const aw = 184, n = 8, top = GY - 152; g.save();
    for (let j = 0; j < n; j++) { const a = x - aw / 2 + (j * aw) / n, w = aw / n; g.beginPath(); g.moveTo(a, top); g.lineTo(a + w, top); g.lineTo(a + w, top + 17); g.arc(a + w / 2, top + 17, w / 2, 0, Math.PI); g.closePath(); fs(g, j % 2 ? '#fffaf0' : col, C.line, 2); } g.restore();
    // 취향 깃발 세 개
    TASTE.forEach((T, q) => {
      const y = isYes(code, q), a = x + (q - 1) * 56, sw = calm ? 0 : Math.sin(t * 2 + q + code) * 0.03, fw = q === 1 && !y ? 60 : 48;
      g.save(); g.translate(a + (q === 1 ? 0 : (q - 1) * (isYes(code, 1) ? -2 : 4)), top + 31); g.rotate(sw); rr(g, -fw / 2, 0, fw, 21, 7); fs(g, TCOL[q][+y], C.line, 1.9);
      g.fillStyle = C.line; g.font = `14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(y ? T.yes : T.no, 0, 11.4); g.restore();
    });
    // 이름 간판
    rr(g, x - 76, GY - 194, 152, 40, 13); fs(g, '#fffaf0', C.line, 3); rr(g, x - 71.5, GY - 189.5, 143, 31, 9); g.strokeStyle = col; g.lineWidth = 2.4; g.stroke();
    g.fillStyle = C.line; g.font = `24px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(MENU_NAME[id], x, GY - 172.6);
    // 지붕 위 음식
    const b = calm ? 0 : Math.sin(t * 2.6 + code) * 2; g.save(); g.translate(x, GY - 222 + b); ell(g, 0, 2, 40, 33); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); drawFood(g, id, 31, { t: t + code, mood: near > 0.35 ? 'happy' : '' }); g.restore();
    if (shut) { g.save(); g.translate(x, GY - 50); drawItem(g, 'shut', 27); g.restore(); }
    if (s && s.tried[code] >= 0 && s.tried[code] < 9) { g.save(); g.translate(x + 60, GY - 198); g.rotate(0.2); ell(g, 0, 0, 19, 19); fs(g, '#fff', '#d8455d', 3); g.fillStyle = '#d8455d'; g.font = `20px ${FONT}`; g.fillText('꽝', 0, 1); g.restore(); }
    if (s?.grr) { // 시식 꼬치: 배가 솔직하게
      const y = s.grr[i], p = 1 + Math.sin(t * 12) * (y ? 0.05 : 0); g.save(); g.translate(x, GY - 104); g.scale(p, p); rr(g, -47, -15, 94, 30, 15); fs(g, y ? '#ffe27a' : '#efe7df', C.line, 2.4); g.fillStyle = C.line; g.font = `18px ${FONT}`; g.fillText(y ? '꼬르르륵!' : '조용…', 0, 1); g.restore();
    }
  }

  // ───────── 두 사람 ─────────
  pose(s) {
    const t = this.t, ph = s.phase, m = ph === 'shop' ? s.pull.man : 0, c = ph === 'shop' ? s.pull.crew : 0, walk = ph === 'walk', last = s.log[s.log.length - 1];
    const blink = (o) => ((t + o) * 0.85) % 3 < 0.12, lk = this.off.crew > this.off.man ? 1 : -1;
    const man = { t, wear: s.wear.man, props: s.prop.man, moving: walk, walk: this.walk, x: this.off.man, lean: this.lean.man, la: 0.35, ra: -0.35, fx: 0.35 * lk, eye: 'normal', mo: 'cat', blink: blink(0), shade: s.on.shade > 0 };
    const crew = { t, wear: s.wear.crew, props: s.prop.crew, moving: walk, walk: this.walk + 1, x: this.off.crew, lean: this.lean.crew, la: 0.4, ra: -0.4, fx: -0.35 * lk, eye: 'normal', mo: 'smile', blink: blink(1.3), puff: 0.15 };
    const reach = (p, d) => { if (d > 0) p.ra = -1.75 + Math.sin(t * 13) * 0.14; else p.la = 1.75 + Math.sin(t * 13) * 0.14; p.fx = d * 0.9; };
    if (walk) { man.fx = 0.7; crew.fx = 0.7; man.mo = 'smile'; }
    if (ph === 'ans') { man.eye = 'closed'; man.mo = 'o'; man.fx = Math.sin(t * 1.6) * 0.5; crew.fx = -0.7 * lk; crew.eye = 'sparkle'; }
    if (ph === 'show' && last) { if (last.sweat) { man.fx = -0.95 * lk; man.eye = 'scared'; man.mo = 'eek'; man.sweat = 1; crew.mo = 'o'; } else { man.eye = last.yes ? 'happy' : 'normal'; man.mo = 'smile'; } crew.fx = -0.7 * lk; }
    if (m) { reach(man, m); man.eye = 'sparkle'; man.mo = 'open'; man.drool = !(c && c !== m); if (c && c !== m) { man.eye = s.st.man < 0.3 ? 'squeeze' : 'sparkle'; man.mo = 'eek'; man.sweat = s.st.man < 0.25; } }
    else if (c) { man.eye = 'scared'; man.mo = 'o'; man.fx = c * 0.7; }
    if (c) { reach(crew, c); crew.eye = m && m !== c ? 'squeeze' : 'happy'; crew.mo = m && m !== c ? 'eek' : 'smile'; crew.puff = 0.5; crew.sweat = s.st.crew < 0.2; }
    else if (m) { crew.eye = 'scared'; crew.mo = 'eek'; crew.fx = m * 0.7; }
    if (s.phase === 'over') { const w = s.winner === 'crew'; man.eye = 'happy'; man.mo = w ? 'chew' : 'cat'; man.chew = w; crew.eye = w ? 'happy' : 'cry'; crew.mo = w ? 'smile' : 'sad'; }
    if (this.spin > 0) { man.eye = 'dizzy'; man.mo = 'o'; }
    return { man, crew, link: true };
  }

  // o: { me }
  game(s, o) {
    const { g, dpr, k } = this, t = this.t;
    this.menus = s.menus; this.mind = o.me === 'man' && ['ask', 'ans', 'walk', 'intro'].includes(s.phase) && !(this.spin > 0); // 속마음 구름이 보이는 때
    g.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawSky();
    const sh = this.shake > 0 && !calm ? this.shake * 12 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy); g.scale(k, k);
    this.street(s, o.me);
    // 선물 상자
    if (s.gift && !s.gift.by) { const p = this.giftAt(s); g.save(); g.translate(p.x, p.y); g.scale(1.25, 1.25); shadow(g, 0, 17, 14); drawItem(g, 'gift', 20, t); g.restore(); }
    // 두 사람
    const into = s.phase === 'enter' ? clamp((s.pd - s.pt) / 0.55, 0, 1) : 0;
    if (into < 1) {
      g.save(); g.translate(W / 2 + this.hx * 84 + (into ? (s.x * 98 - this.hx * 84) * into : 0), FOOT - into * 78); const z = 1.22 * (1 - into * 0.45); g.scale(z, z); g.globalAlpha = 1 - into * into;
      couple(g, this.pose(s)); g.restore(); g.globalAlpha = 1;
      if (this.spin > 0) { g.save(); g.translate(this.at('man'), FOOT - 122); g.globalAlpha = Math.min(1, this.spin * 2); drawItem(g, 'whim', 17, t * 2); g.restore(); }
      if (s.phase === 'shop') this.stamina(s, o.me);
      if (this.mind) this.thought(s);
    }
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6);
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); fs(g, p.col, C.line, 1.2); } else if (p.k === 'star') { star(g, p.x, p.y, p.s, p.r + p.t * 4); fs(g, p.col, C.line, 1.2); } else { ell(g, p.x, p.y, p.s * (0.6 + p.t / p.d), p.s * (0.6 + p.t / p.d)); fs(g, p.col, null); }
    }
    g.globalAlpha = 1;
    // 말풍선: 겹치지 않게 남친은 위, 여친은 아래 줄
    if (s.phase !== 'enter') for (const who of ['man', 'crew']) if (this.bubs[who]) this.bubble(this.at(who), FOOT - 122 - (who === 'man' && this.bubs.crew ? 31 : 0), this.bubs[who], who);
    if (s.phase === 'intro') this.intro(s, o.me);
    if (s.phase === 'walk') this.banner(s.blk === BLOCKS - 1 ? '마지막 골목이에요!' : `${s.blk + 1}번째 골목`, 1 - s.pt / s.pd, s.blk === BLOCKS - 1);
    if (s.phase === 'enter' && this.scene && s.pd - s.pt > 0.5) this.table(s, (s.pd - s.pt - 0.5) / (s.pd - 0.5));
    if (s.phase === 'over' && s.how === 'time') this.banner('점심시간이 끝났어요!', 0.5, true);
  }
  // 한 입 먹는 동안(정답을 보여 주기 전)이면 그 장면, 아니면 null
  secret(s) { return s.phase === 'enter' && this.scene && s.pd - s.pt < 0.5 + (s.pd - 0.5) * 0.42 ? this.scene : null; }
  giftAt(s) { const q = clamp((3 - s.gift.t) / 3, 0, 1); return { x: W + 40 - q * (W + 90), y: FOOT + 4 - Math.abs(Math.sin(q * 15)) * 26 - s.gift.y * 6 }; }
  hitGift(s, px, py) { if (!s.gift || s.gift.by) return false; const p = this.giftAt(s), x = (px - this.ox) / this.k, y = (py - this.oy) / this.k; return Math.hypot(x - p.x, y - p.y) < 52; }
  stamina(s, me) {
    const { g } = this;
    for (const who of ['man', 'crew']) {
      const v = s.st[who], x = this.at(who) + (this.off[who] > 0 ? 5 : -5), y = FOOT + 9; if (v >= 0.995 && !s.pull[who]) continue;
      rr(g, x - 22, y, 44, 9, 4.5); fs(g, '#fff', C.line, 1.8); g.save(); rr(g, x - 21, y + 1, 42, 7, 3.5); g.clip(); g.fillStyle = v < 0.25 ? '#ff5f74' : who === 'man' ? '#ffb347' : '#59c3b5'; g.fillRect(x - 21, y, 42 * v, 9); g.restore();
    }
  }
  thought(s) { // 나(남친)에게만 보이는 진짜 메뉴
    const { g, t } = this, x = this.at('man') - 62, y = FOOT - 122 + Math.sin(t * 2) * 2;
    for (const [a, b, r] of [[34, 34, 3], [27, 27, 4.6]]) { ell(g, x + a, y + b, r, r); fs(g, '#fff', C.line, 2); }
    ell(g, x, y, 35, 29); fs(g, '#fff', C.line, 2.4); g.save(); g.translate(x, y); drawFood(g, s.menus[s.truth], 21, { t, mood: 'happy' }); g.restore();
  }
  bubble(x, y, b, who) {
    const { g } = this, pop = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (pop <= 0) return;
    g.font = `17px ${FONT}`; const half = this.sw / this.k / 2 - 8, w = g.measureText(b.text).width + 24, cx = clamp(who === 'man' && this.mind ? x - 24 + w / 2 : x + (who === 'man' ? -1 : 1) * 8, W / 2 - half + w / 2, W / 2 + half - w / 2), tip = clamp(x, cx - w / 2 + 14, cx + w / 2 - 14);
    g.save(); g.translate(cx, y); g.scale(pop, pop);
    g.beginPath(); g.moveTo(tip - cx - 6, 11); g.lineTo(tip - cx + 6, 11); g.lineTo(tip - cx, 21); g.closePath(); fs(g, '#fff', C.line, 2.4); rr(g, -w / 2, -14, w, 28, 14); fs(g, who === 'man' ? '#fff' : '#fff4f5', C.line, 2.4);
    g.beginPath(); g.moveTo(tip - cx - 5, 11); g.lineTo(tip - cx + 5, 11); g.lineTo(tip - cx, 18); g.closePath(); g.fillStyle = who === 'man' ? '#fff' : '#fff4f5'; g.fill();
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') {
    const { g } = this; g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = out; g.lineWidth = size * 0.34; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * 0.17; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  banner(txt, q, hot) {
    const { g } = this, a = Math.min(1, q * 7, (1 - q) * 7); if (a <= 0) return;
    g.save(); g.globalAlpha = a; g.translate(W / 2, GY - 118); g.font = `25px ${FONT}`; const w = g.measureText(txt).width + 46; rr(g, -w / 2, -24, w, 48, 24); fs(g, hot ? '#ffd84d' : '#fffaf0', C.line, 3.4); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 1.4); g.restore();
  }
  intro(s, me) { // 시작 카드: 남친에게는 오늘의 진짜 메뉴를 알려 줘요
    const { g, t } = this, q = 1 - s.pt / s.pd, z = q < 0.08 ? ease(q / 0.08) : q > 0.94 ? clamp((1 - q) / 0.06, 0, 1) : 1, man = me === 'man'; if (z <= 0) return;
    g.save(); g.translate(W / 2, GY - 118); g.scale(z, z); rr(g, -148, -92, 296, 184, 28); fs(g, '#fff8ec', C.line, 4); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.line;
    g.font = `21px ${FONT}`; g.fillText(man ? '오늘 내가 진짜 먹고 싶은 건' : '남친이 진짜 먹고 싶은 메뉴는?', 0, -64);
    if (man) { g.save(); g.translate(0, -8); drawFood(g, s.menus[s.truth], 38, { t, mood: 'happy' }); g.restore(); g.font = `28px ${FONT}`; g.fillStyle = '#d8455d'; g.fillText(MENU_NAME[s.menus[s.truth]], 0, 48); g.font = `15px ${FONT}`; g.fillStyle = C.line; g.fillText('여친한테 들키면 안 돼요!', 0, 75); }
    else { const i = Math.floor(t * 5) % 8; g.save(); g.translate(0, -8); drawFood(g, s.menus[i], 38, { t }); g.restore(); g.font = `42px ${FONT}`; g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeText('?', 47, -26); g.fillStyle = '#ff5f74'; g.fillText('?', 47, -26); g.font = `18px ${FONT}`; g.fillStyle = C.line; g.fillText('물어보고, 눈치 보고,', 0, 46); g.fillText('진짜 가게로 끌고 가요!', 0, 69); }
    g.restore();
  }

  // 가게 안: 냠… 하고 나서 정답 공개
  table(s, q) {
    const { g, t } = this, S = this.scene, id = s.menus[S.c], z = ease(q / 0.12), show = q > 0.42, w = 340, h = 296; if (z <= 0) return;
    const half = this.sw / this.k / 2; g.fillStyle = `rgba(90,52,54,${0.34 * z})`; g.fillRect(W / 2 - half - 4, -this.oy / this.k - 4, half * 2 + 8, H + this.oy / this.k + 60);
    g.save(); g.translate(W / 2, 226); g.scale(z, z); g.save(); rr(g, -w / 2, -h / 2, w, h, 30); g.clip();
    const [wall, col] = SHOP[id]; g.fillStyle = wall; g.fillRect(-w, -h, w * 2, h * 2);
    if (show) for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.25; g.fillStyle = i % 2 ? (S.hit ? '#ffe9a6' : '#e9e2ee') : (S.hit ? '#fff6d8' : '#f5f0f7'); g.beginPath(); g.moveTo(0, 20); g.lineTo(Math.cos(a) * 400, 20 + Math.sin(a) * 400); g.lineTo(Math.cos(a + 0.27) * 400, 20 + Math.sin(a + 0.27) * 400); g.fill(); }
    else { line(g, [-w / 2, -92, 0, -66, w / 2, -92], 2); for (let i = 0; i < 9; i++) { const a = i / 8, x = -w / 2 + a * w, y = -92 + 52 * a * (1 - a); g.beginPath(); g.moveTo(x - 11, y); g.lineTo(x + 11, y); g.lineTo(x, y + 20); g.closePath(); fs(g, i % 2 ? col : '#fff', C.line, 1.6); } }
    // 둘이 나란히 앉아서
    const man = { t, wear: s.wear.man, props: s.prop.man, la: 0.5, ra: -0.5, fx: 0.45, up: 0, eye: 'happy', mo: 'chew', chew: 1 }, crew = { t, wear: s.wear.crew, props: s.prop.crew, la: 0.5, ra: -0.5, fx: -0.6, eye: 'sparkle', mo: 'o', puff: 0.2 };
    if (show && S.hit) { man.eye = 'sparkle'; man.la = 2; man.ra = -2; man.up = 1; man.mo = 'open'; crew.eye = 'happy'; crew.mo = 'smile'; crew.la = 2; crew.ra = -2; crew.up = 1; crew.puff = 0.6; }
    if (show && !S.hit) { man.chew = 0; man.eye = 'closed'; man.mo = 'tongue'; man.fx = -0.5; crew.eye = s.hearts > 0 ? 'squeeze' : 'cry'; crew.mo = 'eek'; crew.la = 2; crew.ra = -2; crew.up = 1; }
    const hop = show && S.hit ? Math.abs(Math.sin(t * 8)) * 7 : 0;
    for (const [who, p, x] of [['man', man, -92], ['crew', crew, 92]]) { g.save(); g.translate(x, 112 - hop); g.scale(1.62, 1.62); person(g, who, p); g.restore(); }
    rr(g, -w / 2 - 10, 72, w + 20, 120, 16); fs(g, '#e8b57c', C.line, 3.4); for (const y of [92, 116]) line(g, [-w / 2, y, w / 2, y], 2, '#d79f63');
    g.save(); g.translate(0, 54); drawFood(g, id, 44, { t, mood: show ? (S.hit ? 'happy' : 'sad') : '' }); g.restore(); g.restore();
    rr(g, -w / 2, -h / 2, w, h, 30); g.strokeStyle = C.line; g.lineWidth = 4.4; g.stroke();
    const pop = show ? ease((q - 0.42) / 0.08) : 1;
    g.save(); g.translate(0, -h / 2 + (show ? 36 : 26)); g.scale(pop, pop); g.rotate(show ? -0.04 : 0); this.outlined(show ? (S.hit ? '딱 이거야!' : S.free ? '배가 든든해서 괜찮아!' : '이게 아닌데~') : '냠…', 0, 0, show ? (S.free && !S.hit ? 27 : 38) : 30, show && !S.hit ? '#9a7bd0' : '#ff5f74'); g.restore();
    if (show && !S.hit) { // 솔직한 힌트
      g.save(); g.translate(0, h / 2 - 24); g.scale(pop, pop); g.font = `18px ${FONT}`; const tx = S.m === 0 ? '하나도 안 비슷해' : `${S.m}가지는 비슷해!`; g.textAlign = 'left'; const pw = g.measureText(tx).width + 94; rr(g, -pw / 2, -20, pw, 40, 20); fs(g, '#fff', C.line, 2.6); for (let i = 0; i < 3; i++) { heart(g, -pw / 2 + 21 + i * 19, 0, 7); fs(g, i < S.m ? '#ff7d8c' : '#eadfd6', C.line, 1.6); } g.fillStyle = C.line; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(tx, -pw / 2 + 75, 1.4); g.restore();
    }
    if (show && S.hit) for (let i = 0; i < 9; i++) { const p = (t * 0.6 + i / 9) % 1; g.globalAlpha = 1 - p; heart(g, Math.sin(i * 2.3) * 130, 60 - p * 170, 8 + (i % 3) * 2); fs(g, i % 2 ? '#ff8a98' : '#ffd84d', C.line, 1.6); g.globalAlpha = 1; }
    g.restore();
  }

  // ───────── 게임 첫 화면 ─────────
  title(logo, gear, floor) { // floor: 버튼이 시작하는 높이. 발이 버튼에 가리지 않게 그 위에 세워요
    const { g, dpr, vh, t } = this; g.setTransform(dpr, 0, 0, dpr, 0, 0); this.drawSky();
    const vw = this.wide ? this.vw * 0.55 : this.vw, k = Math.min(vw / W, vh / (this.wide ? 400 : 740), 1.6), u = Math.min(vw / 390, vh / 740, 1.5), top = this.wide ? 40 * u : Math.max(46 * u, vh * 0.075), base0 = this.wide ? vh - 24 : Math.min(vh * 0.6, vh - 262), base = floor && !this.wide ? Math.min(base0, Math.max(floor - 15 * k, top + 145 * u + 132 * k)) : base0;
    const keep = [this.sw, this.k, this.cam, this.pairs]; this.sw = this.wide ? this.vw * 1.5 : this.vw; this.k = k; this.cam = t * 0.09; this.menus = this.show ||= [0, 1, 2, 3, 4, 5, 6, 7].map((i) => ['omurice', 'jjajang', 'samgye', 'udon', 'bibimbap', 'jjolmyeon', 'kimchi', 'ramyeon'][i]);
    this.pairs = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [i + Math.floor(this.cam) - 2, [((i + Math.floor(this.cam)) * 3 + 80) % 8, ((i + Math.floor(this.cam)) * 5 + 83) % 8]]));
    g.save(); g.translate(vw / 2 - (W / 2) * k, base - FOOT * k); g.scale(k, k);
    this.street(null); g.restore(); [this.sw, this.k, this.cam, this.pairs] = keep;
    const fr = g.createLinearGradient(0, base, 0, vh); fr.addColorStop(0, 'rgba(255,241,228,0)'); fr.addColorStop(1, 'rgba(255,241,228,.9)'); g.fillStyle = fr; g.fillRect(0, base, this.vw, vh - base);
    g.save(); g.translate(vw / 2, base + 6 * k); g.scale(1.5 * k, 1.5 * k);
    couple(g, { link: true, man: { x: -25, t, ...gear.man, moving: true, walk: t * 9, la: 1.5 + Math.sin(t * 5) * 0.2, ra: 0, fx: Math.sin(t * 1.4), eye: 'sparkle', mo: 'open', drool: true }, crew: { x: 25, t, ...gear.crew, moving: true, walk: t * 9 + 1, la: 0, ra: -0.4, fx: -0.6, eye: 'normal', mo: 'eek', puff: 0.3, blink: t % 3 < 0.12 } });
    // 자꾸 바뀌는 속마음
    const n = Math.floor(t / 0.95), q = (t / 0.95) % 1, z = 1 + Math.max(0, 1 - q * 5) * 0.25; for (const [a, b, r] of [[-40, -98, 3], [-45, -106, 4.6]]) { ell(g, a, b, r, r); fs(g, '#fff', C.line, 2); } ell(g, -60, -132, 32, 26); fs(g, '#fff', C.line, 2.2); g.translate(-60, -132); g.scale(z, z); drawFood(g, this.show[(n * 3) % 8], 18, { t, mood: 'happy' }); g.restore();
    if (!logo) return;
    this.outlined('변덕쟁이 남자친구의', vw / 2, top, 30 * u, '#fff', '#fff'); this.outlined('변덕쟁이 남자친구의', vw / 2, top, 30 * u, '#ffe27a', 'rgba(0,0,0,0)');
    const rows = [['점심 메뉴를', 47, 54], ['맞춰라', 54, 112]], col = ['#ff7d8c', '#ffb347', '#59c3b5'];
    g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const all = rows.flatMap(([txt, sz, dy]) => { g.font = `${sz * u}px ${FONT}`; const ws = [...txt].map((ch) => g.measureText(ch).width + 3 * u), sum = ws.reduce((a, b) => a + b, 0); let x = vw / 2 - sum / 2; return [...txt].map((ch, i) => { const o = { ch, sz: sz * u, x: x + ws[i] / 2, y: top + dy * u + Math.sin(t * 2.4 + i * 0.7) * 3 * u, r: [-0.05, 0.04, -0.03, 0.05][i % 4] }; x += ws[i]; return o; }); }).filter((o) => o.ch !== ' ');
    const each = (fn) => all.forEach((o, i) => { g.save(); g.translate(o.x, o.y); g.rotate(o.r); g.font = `${o.sz}px ${FONT}`; fn(o, i); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((o) => { g.strokeStyle = st; g.lineWidth = o.sz * lw; g.strokeText(o.ch, 0, 0); }); each((o, i) => { g.fillStyle = col[i % 3]; g.fillText(o.ch, 0, 0); });
  }
}

// 카드 속 작은 그림
function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(dpr, dpr); return { g, w: r.width, h: r.height };
}
export function portrait(cv, who, t, o = {}) {
  const f = fit(cv); if (!f) return; const { g } = f, s = f.h / 124;
  g.translate(f.w / 2, f.h - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  const man = who === 'man', on = o.on;
  person(g, who, { t, ...o.fit, moving: on, walk: t * 10, la: on && man ? 1.7 + Math.sin(t * 8) * 0.15 : 0.35, ra: on && !man ? -1.7 - Math.sin(t * 8) * 0.15 : -0.35, up: on, fx: Math.sin(t * 1.2) * 0.35, eye: on ? (man ? 'sparkle' : 'happy') : 'normal', mo: on && man ? 'open' : man ? 'cat' : 'smile', drool: on && man, blink: t % 3 < 0.12, puff: 0.3 });
}
export function ending(cv, s, t) {
  const f = fit(cv); if (!f) return; const { g } = f, k = Math.min(f.h / 150, f.w / 300), win = s.winner === 'crew', time = s.how === 'time';
  g.translate(f.w / 2, f.h - 8 * k); g.scale(k, k);
  const m = { x: -52, t, wear: s.wear.man, props: s.prop.man, fx: 0.4, la: 0.4, ra: -0.4 }, c = { x: 52, t, wear: s.wear.crew, props: s.prop.crew, fx: -0.4, la: 0.4, ra: -0.4, puff: 0.2 };
  if (win) { Object.assign(m, { eye: 'happy', mo: 'chew', chew: 1 }); Object.assign(c, { eye: 'happy', mo: 'smile', la: 2, ra: -2, up: 1 }); } else if (time) { Object.assign(m, { eye: 'cry', mo: 'chew', chew: 1 }); Object.assign(c, { eye: 'normal', mo: 'chew' }); } else { Object.assign(m, { eye: 'happy', mo: 'tongue', la: 2, ra: -2, up: 1 }); Object.assign(c, { eye: 'cry', mo: 'sad' }); }
  g.save(); g.scale(1.28, 1.28); shadow(g, m.x, 0, 16); shadow(g, c.x, 0, 16); for (const [w, p] of [['man', m], ['crew', c]]) { g.save(); g.translate(p.x, 0); person(g, w, p); g.restore(); } g.restore();
  g.save(); g.translate(0, -44 + Math.sin(t * 3) * 3); drawFood(g, time && !win ? 'samgak' : s.menus[s.truth], 31, { t, mood: win ? 'happy' : time ? '' : 'sad' }); g.restore();
  for (let i = 0; i < 5; i++) { const q = (t * 0.45 + i / 5) % 1; g.globalAlpha = 1 - q; if (win) { heart(g, Math.sin(i * 2.1) * 110, -70 - q * 55, 6); fs(g, '#ff8a98', null); } } g.globalAlpha = 1;
}
export function still(cv, fn, r = 26) { // 버튼 속 그림 (한 번만)
  const dpr = Math.min(devicePixelRatio || 1, 2.5), w = Math.round((cv.clientWidth || 44) * dpr); cv.width = cv.height = w; const g = cv.getContext('2d'); g.scale(w / (2 * r), w / (2 * r)); g.translate(r, r); fn(g);
}
export { drawFood, drawItem, heart, fs, C, HEARTS };
