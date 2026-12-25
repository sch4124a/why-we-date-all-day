// 화면 그리기와 말풍선 문구
import { track, offOf, laneOf, doorOff, progress, SEGS, KINDS, NAG_FROM, COUNT_TIME, HIDE_TIME, REVEAL_TIME, BOARD_TIME, WAIT_TIME, CAUGHT, MAX_CHARGE, waveCd, LANES, SPOTS, RUG } from './sim.js';
import { C, rr, heart, ell, fs, line, star, text, runner, girl, girlHead, manHead, thing, barrier, item, nag, speech, dove, ITEM_INFO, JERSEY, petOf, rug, umbrella } from './art.js';
import { World, WALK_H, LANE_H, laneY, train, bus, busStop, arch, interior } from './world.js';
import { drawPet, shadow, dizzyStars } from '../../js/art.js';

const TAU = Math.PI * 2, CH = 0.82;
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (a) => a[(Math.random() * a.length) | 0];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

const SAY = {
  nag: ['어디야?', '어디쯤이야?', '출발은 했어?', '진짜 어디야?', '왜 답이 없어?', '지금 어디냐구'],
  idle: ['나 벌써 왔는데~', '몇 시인지 알아?', '흥, 또 늦어?', '다리 아파…', '배고프단 말이야', '커피 다 마셨어'],
  late: ['1분도 안 남았어!', '나 그냥 간다?', '진짜 화낸다!', '안 오면 삐질 거야!'],
  reply: ['거의 다 왔어!', '5분만!', '진짜 다 왔어!', '지금 뛰고 있어!', '코앞이야 코앞!'],
  back: ['아까도 그랬잖아!', '거짓말~!', '5분이 몇 번째야?', '사진 찍어 보내!'],
  bump: ['앗, 죄송해요!', '아야야…', '미안합니다~!', '어이쿠!'],
  flower: ['어머, 꽃이야?', '헤헤 예쁘다…'],
};

export class View {
  constructor(cv) {
    this.cv = cv; this.g = cv.getContext('2d'); this.t = 0; this.parts = []; this.world = new World(); this.walkT = 0; this.shake = 0; this.iris = 0; this.bub = {}; this.mood = { k: 'wait', t: 0 }; this.idle = 3; this.fly = []; this.demo = 0; this.done = 0;
    this.resize();
  }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5), cs = getComputedStyle(document.documentElement);
    this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr; this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const sat = parseFloat(cs.getPropertyValue('--sat')) || 0, sab = parseFloat(cs.getPropertyValue('--sab')) || 0;
    this.wide = this.vh < 480 && this.vw > this.vh; // 가로로 눕힌 휴대폰
    const k = (this.k = this.wide ? this.vh / 434 : Math.min(this.vw / 400, this.vh / 660, 1.7));
    this.W = this.vw / k; this.H = this.vh / k; this.top = sat / k;
    this.L = this.wide ? (parseFloat(cs.getPropertyValue('--sal')) || 0) / k : 0; this.R = this.wide ? (parseFloat(cs.getPropertyValue('--sar')) || 0) / k : 0; // 가로로 눕혔을 때 카메라 자리
    const hud = this.top + 60 / k; this.barY = this.wide ? this.top + 24 : hud + 9;
    if (this.wide) { this.panel = { x: this.W / 2 - 98 + this.L / 2, y: 44, w: 236, h: 100 }; this.G = this.H - WALK_H - 14; }
    else {
      const cb = Math.min(114, this.H * 0.168) + sab / k, ph = clamp(this.H * 0.2, 108, 190), pw = Math.min(this.W - 20, 460);
      this.panel = { x: (this.W - pw) / 2, y: this.barY + 20, w: pw, h: ph }; this.G = this.H - cb - WALK_H;
    }
    this.mx = this.W > 520 ? Math.min(this.W * 0.24, 210) + this.L * 0.5 : 82;
    this.world.scale(k * dpr);
  }
  base() { const { g, dpr, k } = this; g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0); g.globalAlpha = 1; g.lineJoin = 'round'; g.lineCap = 'round'; }
  ly(l) { return this.G + laneY(l); }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n = 8, col = '#ff8a98') {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 80; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, k, col, t: 0, d: 0.5 + Math.random() * 0.4, s: 3 + Math.random() * 3 }); }
    if (this.parts.length > 100) this.parts.splice(0, this.parts.length - 100);
  }
  label(s, x, y, col = '#ff5f74', size = 21) { this.parts.push({ x, y, vx: 0, vy: -32, k: 'text', txt: s, col, t: 0, d: 1.15, s: size }); }
  say(who, txt, d = 1.7) { this.bub[who] = { txt, t: 0, d }; }
  act(k, d = 1.1) { this.mood = { k, t: d }; }
  event(e, s, me) {
    const x = this.mx, y = this.ly(s.man.y) - s.man.z;
    if (e.k === 'go') { this.act('call', 1.2); this.say('girl', '자기야, 어디야?', 1.8); this.say('man', '지, 지금 나가!', 1.6); }
    if (e.k === 'jump') this.burst(x, y, 'dust', 5, '#fff');
    if (e.k === 'bump') { this.shake = 0.28; this.burst(x + 12, y - 40, 'star', 7, '#ffd84d'); this.say('man', pick(SAY.bump), 1.2); this.label('쿵!', x + 30, y - 78, '#ffb347', 26); this.bonk = { id: e.id, t: 0 }; if (Math.random() < 0.5) this.act('bored', 1); }
    if (e.k === 'item') {
      this.burst(x, y - 30, e.i === 'flower' ? 'heart' : 'star', 8, { coffee: '#ffb347', buds: '#59c3b5', flower: '#ff8a98', jersey: JERSEY[e.j]?.c }[e.i]);
      this.label(e.i === 'jersey' ? `${JERSEY[e.j].name} 유니폼! ${JERSEY[e.j].eff}` : ITEM_INFO[e.i], x, y - 92, e.i === 'jersey' ? JERSEY[e.j].c : '#ff5f74', 17);
      if (e.i === 'flower') { this.act('happy', 3.4); this.say('girl', pick(SAY.flower), 2.4); }
    }
    if (e.k === 'send') { this.act('shout', 0.9); this.say('girl', (this.lastNag = pick(SAY.nag)), 1.1); this.launch('msg', e.l + (e.sp - 1) / 2, e.sp); }
    if (e.k === 'wave') { this.act('shout', 1.7); this.say('girl', '대체 언제와?!', 1.7); this.shake = 0.35; for (const l of [0, 1, 2]) this.launch('wave', e.l + l, 1); }
    if (e.k === 'gift') { this.label(ITEM_INFO[e.i], this.panel.x + this.panel.w * 0.66, this.panel.y + 34, '#ff5f74', 15); if (e.i === 'dove') this.launch('dove', s.man.lane, 1); }
    if (e.k === 'nag') { this.burst(x, y - 60, 'dust', 6, '#ffb3bd'); this.say('man', pick(SAY.reply), 1.5); setTimeout(() => this.say('girl', pick(SAY.back), 1.5), 900); }
    if (e.k === 'boom') { this.shake = 0.3; this.burst(x, y - 20, 'star', 8, '#ff5f74'); this.say('man', '헉! 미안해!', 1.2); }
    if (e.k === 'block') { this.label('통!', x + 18, y - 112, '#59c3b5', 24); this.burst(x + 16, y - 92, 'heart', 6, '#ffb3bd'); }
    if (e.k === 'mute') { this.say('man', '♪ 라라라~', 1.1); this.burst(x, y - 70, 'dust', 5, '#bfe9d8'); }
    if (e.k === 'dodge') this.label('휙!', x - 4, y - 84, '#59c3b5', 19);
    if (e.k === 'board') { this.label('탔다!', x + 62, y - 104, '#59c3b5', 30); this.burst(x + 10, y - 50, 'star', 9, '#ffd84d'); }
    if (e.k === 'miss') { this.say('man', '으악, 가지 마~!', 2); this.act('bored', 2); }
    if (e.k === 'seg') this.act('call', 1);
    if (e.k === 'hide') { this.picks = null; this.parts = []; this.bub = {}; }
    if (e.k === 'spawn' && me === 'girl') this.label('톡 눌러서 받아요!', this.panel.x + this.panel.w - 62, this.panel.y + this.panel.h - 6, '#ff5f74', 13);
  }
  launch(k, l, sp) { const p = this.panel; this.fly.push({ k, sp, x0: p.x + p.w * 0.3, y0: p.y + p.h * 0.6, x1: Math.min(this.W + 30, this.mx + NAG_FROM), y1: this.ly(l) - 30, t: 0 }); }

  step(dt, s, live) {
    this.t += dt; this.shake = Math.max(0, this.shake - dt);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.k !== 'text') { p.vy += 150 * dt; p.vx *= 1 - dt * 2; } else p.vy *= 1 - dt * 1.6; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const k in this.bub) { const b = this.bub[k]; b.t += dt; if (b.t > b.d) delete this.bub[k]; }
    for (const f of this.fly) f.t += dt / 0.3; this.fly = this.fly.filter((f) => f.t < 1);
    this.mood.t -= dt; if (this.bonk) { this.bonk.t += dt; if (this.bonk.t > 1.4) this.bonk = null; }
    this.iris = Math.max(0, this.iris - dt * 2.4);
    if (!s || !live) return;
    const v = s.phase === 'run' || s.phase === 'board' ? s.man.spd : 0;
    this.walkT += Math.min(v, 300) * dt * 0.062;
    if (s.phase === 'run') {
      if (s.man.boost > 0 && Math.random() < dt * 22) this.parts.push({ x: this.mx - 14, y: this.ly(s.man.y) - 4 - s.man.z, vx: -130, vy: -14, k: 'dust', col: '#fff', t: 0, d: 0.45, s: 5 });
      if ((this.idle -= dt) <= 0) { this.idle = 5 + Math.random() * 4; if (!this.bub.girl && s.girl.calm <= 0) { this.say('girl', pick(s.time < 14 ? SAY.late : SAY.idle), 2); if (this.mood.t <= 0) this.act(s.time < 14 ? 'angry' : 'bored', 1.6); } }
    }
    this.done = s.phase === 'over' ? this.done + dt : 0;
  }

  // ───────────── 한 판 그리기 ─────────────
  // o: {me: 'man'|'girl', spot}
  game(s, o) {
    this.base();
    const { g, W, H, G } = this, t = this.t, hide = s.phase === 'hide' || s.phase === 'reveal';
    const sh = this.shake > 0 && !calm ? this.shake * 13 : 0;
    g.save(); g.translate(Math.sin(t * 71) * sh, Math.cos(t * 63) * sh);
    hide ? this.hideScene(s, o) : this.street(s, o);
    this.drawParts();
    g.restore();
    this.girlPanel(s, o);
    for (const f of this.fly) { const q = f.t, x = f.x0 + (f.x1 - f.x0) * q, y = f.y0 + (f.y1 - f.y0) * q * q - Math.sin(q * Math.PI) * 26; g.save(); g.translate(x, y + 30); g.scale(0.5 + q * 0.5, 0.5 + q * 0.5); nag(g, f.k, t, { big: f.sp > 1 }); g.restore(); }
    this.map(s);
    if (!hide && s.phase !== 'over') this.controls(s, o);
    this.wipe(s);
    if (s.phase === 'count') this.count(s, o.me);
    if (s.phase === 'run' && s.seg === 0 && s.d < 150) this.big(o.me === 'man' ? '뛰어!' : '잔소리 시작!', s.d / 150);
    if (s.phase === 'over' && this.done < 1.6) this.big(s.winner === 'man' ? '도착!' : '지각!', this.done / 1.6);
  }

  street(s, o) {
    const { g, W, H, G, mx, world } = this, t = this.t, seg = SEGS[s.seg], m = s.man, place = seg.place || 'town';
    const p = s.d - seg.len, tr = seg.end === 'train', gx = tr ? mx + (seg.len - 60 - s.d) : W + 999; // 역 입구 위치
    // 바깥
    if (gx > -20) {
      world.street(g, place, W, H, G, s.d, t);
      const near = seg.end === 'bus' && p > -420 ? clamp((p + 420) / 120, 0, 1) : 0; world.traffic(g, W, G, s.d, t, near);
    }
    if (tr && gx < W) {
      world.station(g, gx, W, H, G, s.d, t);
      g.save(); g.beginPath(); g.rect(Math.max(0, gx), 0, W, H); g.clip();
      if (s.phase === 'wait') { const q = s.pt / WAIT_TIME; if (q > 0.62) train(g, mx, p, G, t, { slide: (1 - q) ** 2 * 5200, open: 0 }); else if (q < 0.36) train(g, mx, 500, G, t, { slide: -((q / 0.36) ** 2) * 1500, open: q < 0.06 ? 1 : 0 }); }
      else train(g, mx, s.phase === 'board' && s.stat.miss && p > 1100 ? 500 : p, G, t, { open: s.phase === 'board' ? clamp((s.pt / BOARD_TIME - 0.15) * 3, 0, 1) : 1 });
      g.restore();
    }
    if (seg.end === 'bus' && p > -640) {
      const off = doorOff(s); let x = off ?? -40, open = 1, glow = p > -120;
      if (s.phase === 'wait') { const q = s.pt / WAIT_TIME; if (q > 0.6) { x = -40 + (1 - q) ** 2 * 3600; open = 0; } else if (q < 0.36) { x = -((q / 0.36) ** 2) * 700; open = q < 0.06 ? 1 : 0; } else x = 9999; glow = false; }
      if (s.phase === 'board') { x = p > 750 ? 0 : x; open = clamp((s.pt / BOARD_TIME - 0.15) * 3, 0, 1); }
      if (x < 2000) bus(g, mx, x, G, t, { open, glow, roll: x * 0.09 + (p > 0 ? t * 5 : 0) });
    }
    world.walk(g, place, W, H, G, s.d);
    if (tr && gx < W) { g.save(); g.beginPath(); g.rect(Math.max(0, gx), G - 8, W, WALK_H + 20); g.clip(); world.walk(g, 'sub', W, H, G, s.d); g.restore(); }
    // 문 앞 바닥 화살표
    const door = doorOff(s);
    if (door !== null && door < W && s.phase === 'run' && p > -300) for (let i = 0; i < 3; i++) { const q = (t * 1.6 + i / 3) % 1; g.globalAlpha = Math.sin(q * Math.PI); g.strokeStyle = '#ff5f74'; g.lineWidth = 5; g.beginPath(); const yy = this.ly(0) + 14 - q * 26; g.moveTo(mx + door - 11, yy + 8); g.lineTo(mx + door, yy); g.lineTo(mx + door + 11, yy + 8); g.stroke(); g.globalAlpha = 1; }

    // 줄별로 뒤에서 앞으로
    const L = [], T = this.t, moving = s.phase === 'run' && m.spd > 20;
    if (seg.end === 'bus') { const x = mx + seg.len + 40 - s.d; if (x > -40 && x < W + 40) L.push({ y: G + 6, f: () => busStop(g, x, G, t) }); }
    for (const e of track(s.seed, s.seg)) {
      const off = offOf(e, s.d), x = mx + off; if (x < (e.rug ? -110 : -60)) continue; if (x > W + 110) { if (e.x - s.d > 900) break; continue; }
      if (e.rug) { const y = this.ly(e.lane), on = m.cover > 0 && Math.abs(e.x - s.d) < RUG + 30; L.push({ y: G - 1, f: () => { g.save(); g.translate(x, y); rug(g, RUG, t, on); g.restore(); } }); continue; }
      if (e.item) { if (s.got.includes(e.id)) continue; const y = this.ly(e.lane); L.push({ y: y - 1, f: () => { shadow(g, x, y, 11); g.save(); g.translate(x, y - 24 + Math.sin(t * 4 + e.id) * 3); g.globalAlpha = 0.45; ell(g, 0, 0, 20 + Math.sin(t * 6) * 1.5, 20 + Math.sin(t * 6) * 1.5); fs(g, '#fff6c9', null); g.globalAlpha = 1; item(g, e.k, t, { j: e.j }); g.restore(); } }); continue; }
      const l = laneOf(e, off), wow = this.bonk?.id === e.id, near = Math.abs(off) < 60;
      const one = (lane, k, extra) => { const y = this.ly(lane); L.push({ y, f: () => { if (k.k !== 'puddle') shadow(g, x + (extra || 0), y, KINDS[e.k].hw + 3); g.save(); g.translate(x + (extra || 0), y + (wow ? -Math.abs(Math.sin(this.bonk.t * 14)) * 7 * Math.max(0, 1 - this.bonk.t) : 0)); if (wow && KINDS[e.k].low) g.rotate(Math.sin(this.bonk.t * 20) * 0.3 * Math.max(0, 1 - this.bonk.t)); g.scale(CH, CH); thing(g, k, { t: T, walk: this.walkT * (1 + KINDS[e.k].f) + e.v, moving, wow: near }); g.restore(); if (wow) { g.globalAlpha = Math.max(0, 1 - this.bonk.t); text(g, '!', x + 12, y - 74, 20, '#ff5f74'); g.globalAlpha = 1; } } }); };
      if (e.k === 'couple') { one(l, { k: 'walk', v: e.v }); one(l + 1, { k: 'walk', v: e.v + 13 }, 4); L.push({ y: this.ly(l) + 1, f: () => { heart(g, x + 2, this.ly(l) - 74 + Math.sin(t * 4) * 3, 5); fs(g, '#ff8a98', C.line, 1.6); line(g, [x - 2, this.ly(l) - 14, x + 2, this.ly(l + 1) - 20], 6); line(g, [x - 2, this.ly(l) - 14, x + 2, this.ly(l + 1) - 20], 3, C.skin); } }); }
      else if (e.k === 'bar') for (let i = 0; i < 3; i++) { const y = this.ly(e.lane + i); L.push({ y, f: () => { shadow(g, x, y, 10); g.save(); g.translate(x, y); if (wow) g.rotate(Math.sin(this.bonk.t * 20) * 0.3 * Math.max(0, 1 - this.bonk.t)); barrier(g, t); g.restore(); if (i < 2) { line(g, [x, y - 22, x, y - 22 + LANE_H], 5); line(g, [x, y - 22, x, y - 22 + LANE_H], 2.4, i ? '#ffd84d' : '#ff8f4d'); } } }); }
      else one(l, e);
      if (e.k === 'rider' && off > 210) L.push({ y: this.ly(l) + 2, f: () => this.warn(Math.min(W - 24, x), this.ly(l) - 30, t) });
    }
    for (const q of s.nags) {
      const x = mx + q.off; if (x > W + 60) { if (o.me === 'man' && q.k !== 'dove') this.warnLane(q, t); continue; }
      if (q.k === 'msg') { const y = this.ly(q.lane + (q.span - 1) / 2); L.push({ y: y + (q.span > 1 ? 20 : 1), f: () => { shadow(g, x, y, 22); g.save(); g.translate(x, y); nag(g, 'msg', t, { big: q.span > 1, txt: q.span > 1 ? '어디야?!!' : '어디야?' }); g.restore(); } }); }
      else if (q.k === 'wave') { for (let i = 0; i < 3; i++) L.push({ y: this.ly(q.lane + i), f: () => { g.save(); g.translate(x + i * 5, this.ly(q.lane + i)); nag(g, 'wave', t, { i }); g.restore(); } }); L.push({ y: this.ly(q.lane) - 1, f: () => { g.save(); g.translate(x + 30, this.ly(q.lane) - 46); g.rotate(-0.08 + Math.sin(t * 24) * 0.03); this.outlined('대체 언제와?!', 0, 0, 25, '#ff5f74'); g.restore(); } }); }
      else L.push({ y: this.ly(q.lane), f: () => { g.save(); g.translate(x, this.ly(q.lane)); nag(g, 'dove', t); g.restore(); } });
    }
    if (seg.end === 'goal') { // 약속 장소와 여자친구
      const x = mx + seg.len - s.d; if (x < W + 120) {
        L.push({ y: G - 5, f: () => arch(g, x + 62, G, t, 'back') }, { y: G + WALK_H + 5, f: () => arch(g, x + 62, G, t, 'front') });
        const win = s.phase === 'over' && s.winner === 'man', gy = this.ly(win ? s.man.y : (LANES - 1) / 2);
        L.push({ y: gy - 0.5, f: () => { shadow(g, x + 34, gy, 16); g.save(); g.translate(x + 34 - (win ? 4 : 0), gy); g.scale(CH, CH); girl(g, { t, wear: s.girl.wear, props: s.girl.props, mood: win ? 'hug' : 'wait', fx: -0.8, blink: (t * 0.8) % 3 < 0.12 }); g.restore(); if (win) for (let i = 0; i < 4; i++) { const q = (t * 0.7 + i / 4) % 1; g.globalAlpha = 1 - q; heart(g, x + 18 + Math.sin(i * 2.1 + t) * 26, gy - 70 - q * 46, 6 + (i % 2) * 3); fs(g, '#ff8a98', C.line, 1.8); g.globalAlpha = 1; } } });
      }
    }
    L.push({ y: this.ly(m.y), f: () => this.man(s, o) });
    L.sort((a, b) => a.y - b.y).forEach((e) => e.f());
    if (tr && gx > -90 && gx < W + 90) world.gate(g, gx, H, G);
    world.front(g, tr && gx < -10 ? 'sub' : place, W, H, G, s.d);
  }
  warn(x, y, t) { const { g } = this; if (Math.sin(t * 18) < -0.3) return; g.save(); g.translate(x, y); g.beginPath(); g.moveTo(0, -15); g.lineTo(15, 11); g.lineTo(-15, 11); g.closePath(); fs(g, '#ffd84d', C.line, 2.6); text(g, '!', 0, 2, 18); g.restore(); }
  warnLane(q, t) { const { g, W } = this; for (let i = 0; i < q.span; i++) { const y = this.ly(q.lane + i) - 26; g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 20); g.save(); g.translate(W - 20, y); ell(g, 0, 0, 13, 13); fs(g, '#ff7d8c', C.line, 2.2); text(g, '!', 0, 1, 17, '#fff'); g.restore(); g.globalAlpha = 1; } }

  man(s, o) {
    const { g, mx, t } = { g: this.g, mx: this.mx, t: this.t }, m = s.man, y = this.ly(m.y), board = s.phase === 'board' ? 1 - s.pt / BOARD_TIME : 0;
    shadow(g, mx, y, 15 - Math.min(6, m.z * 0.1));
    if (s.phase === 'board' && board > 0.8) return;
    g.save(); g.translate(mx + board * (s.nags ? 6 : 0), y - m.z - Math.sin(Math.min(1, board * 1.25) * Math.PI) * 34 - board * 26); const k = CH * (1 - board * 0.18); g.scale(k, k);
    if (m.inv > 0 && m.stun <= 0 && m.reply <= 0 && s.phase === 'run') g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 26);
    const over = s.phase === 'over', run = over ? 0 : s.phase === 'wait' || s.phase === 'count' ? 0 : clamp(m.spd / 180, 0, 1);
    if (m.cover > 0 && m.stun <= 0) { const q = Math.min(1, m.cover / 0.2); g.save(); g.translate(8, -74); g.rotate(0.12 + Math.sin(t * 9) * 0.03); g.scale(q, q); umbrella(g, 40); g.restore(); } // 우산이 활짝. 얼굴을 가리지 않게 뒤에 그려요
    runner(g, { t, walk: this.walkT, run, wear: m.wear, props: m.props, air: m.z > 1 || board, stun: m.stun, reply: m.reply, boost: m.boost, mute: m.mute, flower: s.girl.calm > 0 || (over && s.winner === 'man'), fx: 0.62, mood: over ? (s.winner === 'man' ? 'hug' : 'sad') : s.phase === 'wait' ? 'sad' : s.phase === 'count' ? 'hurry' : s.time < 12 ? 'hurry' : '', blink: (t * 0.9) % 3 < 0.12 });
    if (m.stun > 0) { g.globalAlpha = 1; g.translate(0, -90); dizzyStars(g, t, 24); }
    g.restore(); g.globalAlpha = 1;
    if (m.reply > 0) { g.save(); g.translate(mx + 40, y - 34); rr(g, -4, -9, 34, 18, 9); fs(g, '#fff', C.line, 1.8); for (let i = 0; i < 3; i++) { ell(g, 5 + i * 8, Math.sin(t * 10 - i) * 2, 2.2, 2.2); fs(g, '#ff7d8c', null); } g.restore(); }
    if (o.me === 'man' && s.phase === 'count') this.marker(mx, y - 92);
    const b = this.bub.man; if (b && !board) this.bubble(b, clamp(mx + 26, 60, this.W - 60), y - m.z - 98, mx - clamp(mx + 26, 60, this.W - 60), 15);
  }
  marker(x, y) { const { g, t } = { g: this.g, t: this.t }; y += Math.sin(t * 6) * 3; rr(g, x - 15, y - 11, 30, 20, 10); fs(g, '#ff5f74', '#fff', 2); g.beginPath(); g.moveTo(x - 5, y + 9); g.lineTo(x + 5, y + 9); g.lineTo(x, y + 15); g.closePath(); fs(g, '#ff5f74', null); text(g, '나', x, y, 15, '#fff'); }
  bubble(b, x, y, tx, size = 14) { const pop = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (pop <= 0) return; const { g } = this; g.save(); g.translate(x, y); g.scale(pop, pop); speech(g, b.txt, 0, 0, size, { tx, ty: size * 1.45 }); g.restore(); }
  drawParts() {
    const { g } = this;
    for (const p of this.parts) {
      g.globalAlpha = p.k === 'text' ? 1 : Math.min(1, (1 - p.t / p.d) * 1.7);
      if (p.k === 'text') { const pop = Math.max(0.01, Math.min(1, p.t / 0.12, (p.d - p.t) / 0.14)); g.font = `${p.s}px Jua`; const w = g.measureText(p.txt).width / 2 + 8; g.save(); g.translate(clamp(p.x, w, this.W - w), p.y); g.scale(pop, pop); this.outlined(p.txt, 0, 0, p.s, p.col); g.restore(); }
      else if (p.k === 'heart') { heart(g, p.x, p.y, p.s); fs(g, p.col, C.line, 1.2); } else if (p.k === 'star') { star(g, p.x, p.y, p.s * 1.3, p.t * 5); fs(g, p.col, C.line, 1.3); } else { ell(g, p.x, p.y, p.s * (0.6 + p.t / p.d), p.s * (0.6 + p.t / p.d)); fs(g, p.col, null); }
    }
    g.globalAlpha = 1;
  }

  // ───────────── 여자친구 창 (약속 장소에서 기다리는 중) ─────────────
  girlPanel(s, o) {
    const { g, t } = this, p = this.panel, late = clamp(1 - s.time / s.limit, 0, 1), me = o.me === 'girl';
    g.save(); g.fillStyle = 'rgba(90,52,54,.28)'; rr(g, p.x, p.y + 5, p.w, p.h, 20); g.fill();
    rr(g, p.x, p.y, p.w, p.h, 20); g.save(); g.clip();
    const gr = g.createLinearGradient(0, p.y, 0, p.y + p.h); gr.addColorStop(0, late > 0.66 ? '#8f86c4' : late > 0.33 ? '#ffc29c' : '#c5ebf7'); gr.addColorStop(1, '#ffe9ec'); g.fillStyle = gr; g.fillRect(p.x, p.y, p.w, p.h);
    const by = p.y + p.h - 15, sc = clamp(p.h / 112, 0.95, 1.55), gx = p.x + p.w * (this.wide ? 0.24 : 0.27);
    // 카페 앞 테라스
    rr(g, p.x - 10, by - 104 * sc, p.w * 0.56, 108 * sc, 6); fs(g, '#f7d9c2', C.line, 2.4); for (let i = 0; i < 9; i++) { const a = p.x - 10 + (i * p.w * 0.58) / 9, b = (p.w * 0.58) / 9; g.beginPath(); g.moveTo(a, by - 104 * sc); g.lineTo(a + b, by - 104 * sc); g.lineTo(a + b, by - 90 * sc); g.quadraticCurveTo(a + b / 2, by - 83 * sc, a, by - 90 * sc); g.closePath(); fs(g, i % 2 ? '#fff' : '#ff7d8c', C.line, 1.7); }
    rr(g, p.x + 12, by - 74 * sc, p.w * 0.46, 56 * sc, 6); fs(g, late > 0.5 ? '#ffe9a3' : '#d5eef5', C.line, 2);
    g.fillStyle = '#e9cdb5'; g.fillRect(p.x, by - 6, p.w, 40); g.fillStyle = C.line; g.fillRect(p.x, by - 7, p.w, 2);
    // 큰 시계: 약속 시간까지 바늘이 돌아가요
    const cx = p.x + p.w * (this.wide ? 0.86 : 0.86), cr = 17 * sc, cy = by - 74 * sc; line(g, [cx, by, cx, cy], 8); line(g, [cx, by, cx, cy], 4.4, '#8b8a9b');
    ell(g, cx, cy, cr + 3, cr + 3); fs(g, '#fff', C.line, 2.6); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; ell(g, cx + Math.sin(a) * cr * 0.82, cy - Math.cos(a) * cr * 0.82, i % 3 ? 0.9 : 1.7, i % 3 ? 0.9 : 1.7); fs(g, C.line, null); }
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, cr * 0.72, -Math.PI / 2 - (s.time / s.limit) * TAU * 0.98, -Math.PI / 2); g.closePath(); fs(g, s.time < 12 ? 'rgba(255,95,116,.75)' : 'rgba(255,179,189,.75)', null);
    const a = -(s.time / s.limit) * TAU * 0.98; line(g, [cx, cy, cx + Math.sin(a) * cr * 0.74, cy - Math.cos(a) * cr * 0.74], 2.8); line(g, [cx, cy, cx, cy - cr * 0.45], 3.4); ell(g, cx, cy, 2.2, 2.2); fs(g, '#ff5f74', C.line, 1);
    // 테이블과 빈 컵 (기다릴수록 늘어나요)
    const tx = p.x + p.w * (this.wide ? 0.52 : 0.55); line(g, [tx, by - 2, tx, by - 25 * sc], 6); rr(g, tx - 25 * sc, by - 29 * sc, 50 * sc, 7, 3.5); fs(g, '#fff6e2', C.line, 2.2);
    const cups = 1 + Math.floor(late * 3.99); for (let i = 0; i < Math.min(3, cups); i++) { g.save(); g.translate(tx + (i - 1) * 14 * sc, by - 37 * sc); g.scale(0.72 * sc, 0.72 * sc); item(g, 'coffee', t); g.restore(); }
    // 여자친구
    const over = s.phase === 'over', gone = over && s.winner === 'man' || (SEGS[s.seg].end === 'goal' && SEGS[s.seg].len - s.d < this.W - this.mx);
    const mood = over ? 'sulk' : this.mood.t > 0 ? this.mood.k : s.phase === 'hide' || s.phase === 'reveal' ? 'hunt' : s.girl.calm > 0 ? 'happy' : s.time < 14 ? 'angry' : 'wait';
    if (!gone) { shadow(g, gx, by + 1, 17 * sc); g.save(); g.translate(gx, by + 1); g.scale(sc, sc); girl(g, { t, wear: s.girl.wear, props: s.girl.props, mood, fx: mood === 'happy' ? 0 : 0.35, fy: mood === 'wait' ? 0.5 : 0, blink: ((t + 1.2) * 0.8) % 3 < 0.12 }); g.restore(); }
    else { rr(g, gx - 32, by - 52 * sc, 64, 24, 8); fs(g, '#fff8ec', C.line, 2); text(g, '마중 나감!', gx, by - 52 * sc + 12.5, 12.5); }
    if (me && s.phase === 'count') this.marker(gx + 1, by - 92 * sc);
    // 선물
    const q = s.girl.gift; if (q && s.phase === 'run') { const x = p.x + p.w * 0.7, y = p.y + p.h * 0.36 + Math.sin(t * 5) * 4, b = 1 + Math.sin(t * 9) * 0.06; if (q.t > 1.2 || Math.sin(t * 20) > -0.3) { ell(g, x, y, 25 * b, 25 * b); fs(g, 'rgba(255,255,255,.88)', '#ffd84d', 3.4); g.save(); g.translate(x, y); g.scale(1.2, 1.2); item(g, q.k, t); g.restore(); } this.giftAt = { x, y }; } else this.giftAt = null;
    g.restore();
    rr(g, p.x, p.y, p.w, p.h, 20); fs(g, null, C.line, 3.6); rr(g, p.x + 2.6, p.y + 2.6, p.w - 5.2, p.h - 5.2, 17.6); fs(g, null, 'rgba(255,255,255,.7)', 2);
    const b = this.bub.girl; if (b && !gone) { g.font = `${15}px Jua`; const w = g.measureText(b.txt).width / 2 + 12, x = Math.min(p.x + p.w - w - 6, gx + 30 * sc + w); this.bubble(b, x, p.y + 24, gx + 26 * sc - x, 15); }
    g.restore();
  }

  // 맨 위 지도: 집 → 지하철 → 버스 → 약속 장소
  map(s) {
    const w = this.wide ? Math.max(90, this.panel.x - this.L - 160) : Math.min(this.W - 56, 400), x0 = this.wide ? this.L + 142 : (this.W - w) / 2;
    this.mapLine(this.g, this.t, x0, w, this.barY, progress(s), s);
  }
  mapLine(g, t, x0, w, y, q, s) {
    const at = (v) => x0 + w * v;
    line(g, [x0, y, x0 + w, y], 11); line(g, [x0, y, x0 + w, y], 6.4, '#fff'); if (q > 0.01) line(g, [x0, y, at(q), y], 6.4, '#ff8a98');
    const dot = (v, col, f) => { g.save(); g.translate(at(v), y); ell(g, 0, 0, 10.5, 10.5); fs(g, col, C.line, 2.2); f(); g.restore(); };
    dot(0, '#ffe27a', () => { g.beginPath(); g.moveTo(-5.4, 0); g.lineTo(0, -5.6); g.lineTo(5.4, 0); g.closePath(); fs(g, C.line, null); g.fillRect(-3.6, 0, 7.2, 5); });
    dot(0.325, '#59c3b5', () => { rr(g, -4.6, -5.6, 9.2, 10, 2.4); fs(g, '#fff', null); g.fillStyle = '#3a9d92'; g.fillRect(-3, -3.6, 6, 3.6); ell(g, -2.2, 2.4, 1, 1); g.fill(); ell(g, 2.2, 2.4, 1, 1); g.fill(); });
    dot(0.695, '#4c8fe0', () => { rr(g, -6, -4.6, 12, 8, 2); fs(g, '#fff', null); g.fillStyle = '#3a76c2'; for (const x of [-4.4, -1, 2.4]) g.fillRect(x, -3, 2.4, 2.8); ell(g, -3, 4, 1.5, 1.5); fs(g, C.line, null); ell(g, 3, 4, 1.5, 1.5); fs(g, C.line, null); });
    dot(1, '#ffd9df', () => { heart(g, 0, 0.4, 5.6); fs(g, '#ff5f74', null); });
    g.save(); g.translate(at(q), y - 3 + Math.sin(t * 12) * (s.man.spd > 40 ? 1.4 : 0)); manHead(g, 12.5, { fx: 0.4, eye: s.man.stun > 0 ? 'dizzy' : 'normal', mo: 'o', t: 0 }); g.restore();
  }

  // ───────────── 여자친구 조작 표시 ─────────────
  controls(s, o) {
    if (o.me !== 'girl') return;
    const { g, W, t } = this, gl = s.girl, ok = gl.charge >= 1 && gl.calm <= 0 && s.phase === 'run';
    for (let l = 0; l < LANES; l++) { const y = this.ly(l) - 13, hot = this.tap && this.tap.l === l ? Math.max(0, 1 - (t - this.tap.t) * 4) : 0; g.save(); g.translate(W - (this.wide ? 146 + this.R : 42), y); g.globalAlpha = ok ? 1 : 0.45; const k = 1 + hot * 0.25 + (ok ? Math.sin(t * 6 + l) * 0.025 : 0); g.scale(k, k); g.beginPath(); g.moveTo(-34, 0); g.lineTo(-23, -8); g.lineTo(-23, 8); g.closePath(); fs(g, '#ff7d8c', C.line, 2.2); rr(g, -26, -14, 60, 28, 14); fs(g, gl.mega && ok ? '#ffb347' : '#ff7d8c', C.line, 2.4); text(g, '어디야?', 4, 1, 14.5, '#fff'); g.restore(); }
    // 남은 잔소리
    const y = this.wide ? this.H - 34 : this.G + WALK_H + (this.H - this.G - WALK_H) * 0.42, x0 = 34 + this.L;
    rr(g, x0 - 22, y - 22, 132, 44, 22); fs(g, 'rgba(255,248,236,.94)', C.line, 2.6);
    for (let i = 0; i < MAX_CHARGE; i++) { const q = clamp(gl.charge - i, 0, 1), x = x0 + i * 40 + 4; g.save(); g.translate(x, y); g.globalAlpha = gl.calm > 0 ? 0.35 : 1; const shape = () => { g.beginPath(); g.ellipse(0, -1.5, 14, 11, 0, 0.7, TAU + 0.35); g.lineTo(-10, 13); g.closePath(); }; shape(); fs(g, '#f1e2cf', null); g.save(); shape(); g.clip(); g.fillStyle = q >= 1 ? '#ff7d8c' : '#ffc4ca'; g.fillRect(-16, 14 - 28 * q, 32, 30); g.restore(); shape(); fs(g, null, C.line, 2.2); text(g, '?', 0, -0.5, 15, q >= 1 ? '#fff' : C.line); g.restore(); }
    if (gl.calm > 0) { heart(g, x0 + 44, y, 11 + Math.sin(t * 8)); fs(g, '#ff8a98', C.line, 2); text(g, '사르르…', x0 + 44, y - 32, 14); }
  }
  lane(yPx) { const y = yPx / this.k; if (y < this.G - 34 || y > this.G + WALK_H + 14) return -1; return clamp(Math.round((y - this.G - laneY(0) + 13) / LANE_H), 0, LANES - 1); }
  gift(xPx, yPx) { const a = this.giftAt; return !!a && Math.hypot(xPx / this.k - a.x, yPx / this.k - a.y) < 44; }

  // ───────────── 숨바꼭질: "어디야?" ─────────────
  spots() { const { W, H } = this, p = this.panel, y0 = this.wide ? 0 : p.y + p.h * 0.5, fy = this.wide ? H - 50 : Math.min(H - 60, y0 + (H - y0) * 0.72), gap = Math.min(W * 0.236, 150); return { y0, fy, x: Array.from({ length: SPOTS }, (_, i) => W / 2 + (i - (SPOTS - 1) / 2) * gap), k: this.wide ? 1.35 : clamp(gap / 70, 1.3, 1.9) }; }
  spotAt(xPx, yPx) { const S = this.spots(), x = xPx / this.k, y = yPx / this.k; if (y < S.y0) return -1; let b = 0; S.x.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(S.x[b] - x)) b = i; }); return b; }
  hideScene(s, o) {
    const { g, W, H, t } = this, h = s.hide || {}, S = this.spots(), veh = SEGS[s.seg].veh, me = o.me, rev = s.phase === 'reveal', q = rev ? 1 - s.pt / REVEAL_TIME : 0;
    interior(g, veh, W, 0, H, S.fy, t);
    const jig = Math.sin(t * 5) * 1.2, kinds = veh === 'train' ? ['bear', 'bunny', 'panda', 'tiger'] : ['tiger', 'penguin', 'cat', 'bear'], hold = veh === 'train' ? ['paper', 'bag', 'phone', 'gift'] : ['gift', 'paper', 'bag', 'phone'];
    const mine = me === 'man' ? h.m : null, shown = rev && q > 0.34;
    for (let i = 0; i < SPOTS; i++) {
      const x = S.x[i], here = (mine === i && !rev) || (rev && h.m === i && (me === 'man' || shown));
      const sel = !rev && (me === 'man' ? h.m : h.g) === i;
      if (sel) { g.globalAlpha = 0.6 + 0.25 * Math.sin(t * 8); ell(g, x, S.fy + 6, 52, 17); fs(g, '#ffe27a', '#ff7d8c', 3); g.globalAlpha = 1; }
      shadow(g, x, S.fy, 27 * S.k * 0.8);
      if (here) { // 뒤에 숨은 뽀글이
        const out = shown ? Math.min(1, (q - 0.34) / 0.12) : 0, caught = rev && h.hit && shown; const side = i === SPOTS - 1 ? -1 : 1; g.save(); g.translate(x + side * (15 + out * 13) * S.k, S.fy - 4 - Math.abs(jig) * (rev ? 0 : 1) - (caught ? Math.abs(Math.sin(t * 14)) * 8 : 0)); g.scale(S.k * 0.86, S.k * 0.86);
        runner(g, { t, run: 0, wear: s.man.wear, props: s.man.props, walk: 0, stun: caught ? 1 : 0, fx: 0.4 * side, mood: shown ? 'relief' : 'hurry', blink: t % 2 < 0.1 }); g.restore();
      }
      this.passenger(kinds[i], hold[i], x, S.fy + 3, S.k, i, t, veh);
      if (h.x === i && me === 'girl' && !rev) { g.strokeStyle = '#ff5f74'; g.lineWidth = 7; g.beginPath(); g.moveTo(x - 24, S.fy - 90); g.lineTo(x + 24, S.fy - 42); g.moveTo(x + 24, S.fy - 90); g.lineTo(x - 24, S.fy - 42); g.stroke(); text(g, '여긴 아냐!', x, S.fy - 110, 15, '#d8455d'); }
      if (!rev) { const y = S.fy + 26, on = sel; ell(g, x, y + 6, 17, 17); fs(g, on ? '#ff7d8c' : '#fff', C.line, 2.6); text(g, String(i + 1), x, y + 7, 18, on ? '#fff' : C.line); }
    }
    // 찾는 불빛
    let lx, r = 74 * S.k * 0.62;
    if (rev) { const a = Math.min(1, q / 0.3), e = 1 - (1 - a) ** 3; lx = W / 2 + Math.sin(q * 18) * W * 0.3 * (1 - e) + (S.x[h.g ?? 1] - W / 2) * e; }
    if (rev || me === 'man') {
      if (!rev) { lx = W / 2 + Math.sin(t * 1.9) * W * 0.36; }
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.arc(lx, S.fy - 50, r, 0, TAU, true); g.fillStyle = `rgba(60,35,60,${rev ? (shown && !h.hit ? Math.max(0.08, 0.5 - (q - 0.34) * 3) : 0.5) : 0.2})`; g.fill(); ell(g, lx, S.fy - 50, r, r); fs(g, null, 'rgba(255,230,140,.95)', 4); g.restore();
    }
    const cy = this.wide ? 26 : S.y0 + (S.fy - 178 * 1 - S.y0) * 0.5 + this.panel.h * 0.22;
    if (rev) { if (shown) { const pop = Math.min(1, (q - 0.34) / 0.1); g.save(); g.translate(W / 2, S.fy - 150); g.scale(pop, pop); this.outlined(h.hit ? '찾았다!' : '휴, 안 들켰다!', 0, 0, h.hit ? 50 : 38, h.hit ? '#ff5f74' : '#59c3b5'); this.outlined(h.hit ? `${CAUGHT}초 혼났어요` : '신나서 더 빨리 뛰어요', 0, 38, 20, '#fff', 'rgba(0,0,0,0)'); g.restore(); } return; }
    const y = this.wide ? 170 : Math.max(this.panel.y + this.panel.h + 32, S.fy - 214), L = me === 'man' ? ['어디야?!', '누구 뒤에 숨을까요?'] : ['어디야?!', '누구 뒤에 숨었을까요?'];
    if (!this.wide) { const w = 236; rr(g, W / 2 - w / 2, y - 25, w, 62, 20); fs(g, '#fff8ec', C.line, 3); text(g, L[0], W / 2, y - 6, 23, '#d8455d'); text(g, L[1], W / 2, y + 17, 16); const z = clamp(s.pt / HIDE_TIME, 0, 1); line(g, [W / 2 - 100, y + 50, W / 2 + 100, y + 50], 11); line(g, [W / 2 - 100, y + 50, W / 2 + 100, y + 50], 6, '#fff'); line(g, [W / 2 - 100, y + 50, W / 2 - 100 + 200 * z, y + 50], 6, z < 0.3 ? '#ff5f74' : '#59c3b5'); }
    else { rr(g, W - 208 - this.R, 60, 196, 34, 15); fs(g, '#fff8ec', C.line, 2.6); text(g, `${L[1]} ${Math.ceil(s.pt)}`, W - 110 - this.R, 78, 14.5); }
  }
  passenger(kind, hold, x, y, k, i, t, veh, g = this.g) {
    const col = ['#ff9f8a', '#9db8f0', '#ffd16b', '#c9a6e8', '#8fc98a', '#f7a8c0'][(i + (veh === 'bus' ? 3 : 0)) % 6], b = Math.sin(t * 2.2 + i) * 0.012;
    g.save(); g.translate(x, y); g.scale(k, k); g.rotate(b);
    for (const s of [-1, 1]) { ell(g, s * 9, -3, 8, 5); fs(g, '#7a6a7c', C.line, 2); }
    g.beginPath(); g.moveTo(-17, -46); g.quadraticCurveTo(-27, -22, -23, -6); g.quadraticCurveTo(0, 0, 23, -6); g.quadraticCurveTo(27, -22, 17, -46); g.closePath(); fs(g, col, C.line, 2.4);
    if (i === 1) for (const yy of [-36, -25, -14]) { ell(g, 0, yy, 1.8, 1.8); fs(g, '#fff', null); } else line(g, [-22, -19, 0, -14.5, 22, -19], 4, 'rgba(255,255,255,.65)');
    g.save(); g.translate(0, -61); drawPet(g, kind, 21, { t: t + i, eye: hold === 'phone' ? 'sleep' : 'dot' }); g.restore();
    if (hold === 'paper') { rr(g, -25, -45, 50, 32, 2); fs(g, '#fffdf4', C.line, 2.2); line(g, [0, -45, 0, -13], 1.5); text(g, '신문', -12, -38, 8); for (let r = 0; r < 4; r++) { line(g, [-21, -31 + r * 4.4, -4, -31 + r * 4.4], 1.2, '#c9b3b0'); line(g, [4, -39 + r * 6, 21, -39 + r * 6], 1.2, '#c9b3b0'); } }
    if (hold === 'bag') { rr(g, -19, -28, 38, 27, 4); fs(g, '#ffd9df', C.line, 2.2); g.beginPath(); g.arc(0, -28, 9, Math.PI, 0); g.strokeStyle = C.line; g.lineWidth = 2.4; g.stroke(); heart(g, 0, -15, 6); fs(g, '#ff7d8c', null); }
    if (hold === 'gift') { rr(g, -21, -31, 42, 29, 4); fs(g, '#bfe9d8', C.line, 2.2); g.fillStyle = '#ff7d8c'; g.fillRect(-3.5, -30, 7, 27); for (const s of [-1, 1]) { ell(g, s * 7, -35, 7, 4.4, s * -0.4); fs(g, '#ff7d8c', C.line, 1.8); } }
    if (hold === 'phone') { rr(g, -8, -36, 16, 22, 3); fs(g, '#3a2a2c', C.line, 1.8); }
    for (const s of [-1, 1]) { ell(g, s * (hold === 'phone' ? 10 : 24), -26, 5, 5); fs(g, { bear: '#b98563', bunny: '#fff3f0', panda: '#4d4450', tiger: '#ffb65c', penguin: '#5b6f8f', cat: '#d9d2de' }[kind], C.line, 1.9); }
    g.restore();
  }

  // ───────────── 큰 글자와 장면 전환 ─────────────
  outlined(txt, x, y, size, fill = '#ff5f74', out = '#fff') { const { g } = this; g.font = `${size}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = out; g.lineWidth = size * 0.36; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * 0.19; g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y); }
  wipe(s) { // 동그랗게 닫혔다 열리기
    if (s.phase !== this.was) { if (this.was === 'board' || this.was === 'reveal') this.iris = 1; this.was = s.phase; }
    const c = s.phase === 'board' ? clamp(1 - s.pt / 0.28, 0, 1) : s.phase === 'reveal' ? clamp(1 - s.pt / 0.25, 0, 1) : this.iris; if (c <= 0.001) return;
    const { g, W, H } = this, R = Math.hypot(W, H) * 0.62, r = R * (1 - c), cx = s.phase === 'board' || s.phase === 'run' ? this.mx : W / 2, cy = this.G + 10;
    g.beginPath(); g.rect(-5, -5, W + 10, H + 10); g.arc(cx, cy, Math.max(0.1, r * 1.5), 0, TAU, true); g.fillStyle = '#ffb3bd'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy, Math.max(0.1, r * 1.5), 0, TAU); g.stroke();
  }
  big(txt, q) { const { g } = this; g.save(); g.globalAlpha = clamp((1 - q) * 3, 0, 1); g.translate(this.W / 2, this.wide ? this.H * 0.62 : (this.panel.y + this.panel.h + this.G) / 2 + 20); const s = 0.6 + Math.min(1, q * 6) * 0.45; g.scale(s, s); this.outlined(txt, 0, 0, 62); g.restore(); }
  count(s, me) {
    const { g, W } = this, n = Math.max(1, Math.ceil(Math.min(s.pt, COUNT_TIME) - 0.001)), q = 1 - (s.pt - Math.floor(s.pt - 0.001)), top = this.panel.y + this.panel.h, cy = this.wide ? this.H * 0.55 : top + Math.max(118, (this.G + 60 - top) * 0.6);
    const L = me === 'man' ? ['약속 시간에 늦기 전에', '여자친구에게 달려가요!'] : ['남자친구가 있는 줄로', '"어디야?"를 보내요!'];
    if (!this.wide) { g.font = '24px Jua'; const w = g.measureText(L[1]).width + 40; rr(g, W / 2 - w / 2, cy - 112, w, 66, 22); fs(g, '#fff8ec', C.line, 3.4); text(g, L[0], W / 2, cy - 94, 16.5); text(g, L[1], W / 2, cy - 69, 23, '#d8455d'); }
    g.save(); g.translate(W / 2, cy); const k = 1.35 - 0.35 * Math.min(1, q * 5); g.scale(k, k); this.outlined(String(n), 0, 0, 76); g.restore();
    const h = me === 'man' ? this.how : matchMedia('(pointer: coarse)').matches ? '줄을 톡 누르면 날아가요' : '숫자 키나 클릭으로 보내기, 스페이스로 큰소리';
    g.font = '16px Jua'; const w = g.measureText(h).width + 28; rr(g, W / 2 - w / 2, cy + 48, w, 32, 16); fs(g, 'rgba(90,52,54,.84)', null); text(g, h, W / 2, cy + 65, 16, '#fff');
  }

  // ───────────── 첫 화면 ─────────────
  title(logo, dt, fit, floor) { // floor: 첫 화면 버튼이 시작하는 높이(화면 px). 그 위 공간에 그림을 맞춰요
    this.base(); const { g, W, H, t } = this, FL = this.wide || !floor ? H : floor / this.k; this.demo += dt * 150; this.walkT += dt * 11;
    const z = Math.min((this.wide ? W * 0.52 : W) / 400, this.wide ? 0.72 : 1) * (this.wide ? 1 : 0.94), hb = this.top + 48 / this.k; // hb: '다른 게임' 버튼이 끝나는 높이
    const s = this.wide ? 1.15 : clamp((FL - hb - 156 * z - 40) / 140, 0.9, 1.6), vw = this.wide ? W * 0.52 : W, y = this.wide ? H * 0.6 + 74 : FL - 32, G = y - 74, d = this.demo, top = this.wide ? 44 : Math.max(hb + 52 * z, (hb + y - 145 * s) / 2 - 36 * z);
    this.world.street(g, 'town', W, H, G, d, t); this.world.traffic(g, W, G, d, t, 0); this.world.walk(g, 'town', W, H, G, d); this.world.front(g, 'town', W, H, G, d);
    const x = vw / 2 - Math.min(vw * 0.18, 84 * s);
    // 전화기 속 여자친구
    const px = vw / 2 + Math.min(vw * 0.24, 92 * s), py = y - 54 * s, sh = Math.sin(t * 30) * (Math.sin(t * 2.2) > 0.2 ? 1.6 : 0);
    g.save(); g.translate(px + sh, py); g.rotate(0.09); rr(g, -45 * s, -66 * s, 90 * s, 134 * s, 15 * s); fs(g, '#4a3a4c', C.line, 3); rr(g, -39 * s, -56 * s, 78 * s, 112 * s, 8 * s); g.save(); g.clip(); g.fillStyle = '#ffd9df'; g.fillRect(-60 * s, -80 * s, 130 * s, 160 * s); for (let i = 0; i < 6; i++) { heart(g, (-32 + (i % 3) * 32) * s, (-38 + ((i / 3) | 0) * 50) * s, 6 * s); fs(g, '#ffc4cc', null); } g.translate(0, 80 * s); g.scale(1.2 * s, 1.2 * s); girl(g, { t, ...fit.girl, mood: Math.sin(t * 2.2) > 0.2 ? 'shout' : 'angry', fx: -0.6 }); g.restore(); rr(g, -39 * s, -56 * s, 78 * s, 112 * s, 8 * s); fs(g, null, C.line, 2.4); g.restore();
    // 달리는 뽀글이
    const hop = Math.max(0, Math.sin(t * 1.6) - 0.72) * 90; shadow(g, x, y + 10, 24 * s); g.save(); g.translate(x, y + 10 - hop); g.scale(1.32 * s, 1.32 * s); runner(g, { t, walk: this.walkT, run: 1, air: hop > 2, ...fit.man, fx: 0.62, mood: 'hurry', blink: t % 3 < 0.1 }); g.restore();
    { const c = (t * 0.55) % 1, n = Math.floor(t * 0.55) % 3, pop = Math.min(1, c / 0.08, (1 - c) / 0.08); g.save(); g.translate(px - 22 * s, py - 72 * s); g.rotate(-0.06); g.scale(Math.max(0.01, pop), Math.max(0.01, pop)); speech(g, ['어디야?', '대체 언제와?', '또 늦어?'][n], 0, 0, 15.5 * s, { fill: '#ff7d8c', col: '#fff', tx: 14 * s, ty: 24 * s }); g.restore(); }
    if (!logo) return;
    const cx = vw / 2;
    const put = (str, y, sz, col, gap, seed) => { const L = [...str], tot = L.reduce((a, c) => a + (c === ' ' ? 0.4 : 1), 0); let x = cx - ((tot - 1) * gap) / 2; const P = L.map((c, i) => { const v = c === ' ' ? 0.4 : 1, o = { c, x: x + ((v - 1) * gap) / 2, y: y + Math.sin(t * 2.4 + i * 0.7 + seed) * 3.6, r: [-0.07, 0.05, -0.03, 0.07][i % 4], col: col[i % col.length] }; x += v * gap; return o; }).filter((p) => p.c !== ' '); g.font = `${sz}px Jua`; g.textAlign = 'center'; g.textBaseline = 'middle'; const each = (f) => P.forEach((p) => { g.save(); g.translate(p.x, p.y); g.rotate(p.r); f(p); g.restore(); }); for (const [st, lw] of [['#fff', 0.44], [C.line, 0.21]]) each((p) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(p.c, 0, 0); }); each((p) => { g.fillStyle = p.col; g.fillText(p.c, 0, 0); }); };
    put('어디야?', top, 74 * z, ['#ff7d8c', '#ffb347', '#59c3b5', '#ff7d8c'], 76 * z, 0); put('대체 언제와?', top + 72 * z, 47 * z, ['#ffe27a', '#fff', '#ffb3c9', '#bfe9d8'], 50 * z, 2);
  }
}

// 카드 속 작은 그림
export function portrait(cv, who, t, o = {}) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h); g.scale(dpr, dpr); g.lineJoin = 'round'; g.lineCap = 'round';
  const s = r.height / 124, blink = t % 3 < 0.12;
  if (who === 'both') { // 결과 화면
    const win = o.win === 'man'; g.translate(r.width / 2, r.height - 9 * s);
    g.save(); g.translate((win ? -24 : -40) * s, 0); g.scale(s, s); shadow(g, 0, 0, 17); runner(g, { t, run: 0, ...o.man, fx: 0.5, mood: win ? 'hug' : 'sad', flower: win, blink }); g.restore();
    g.save(); g.translate((win ? 25 : 40) * s, 0); g.scale(s, s); shadow(g, 0, 0, 17); girl(g, { t, ...o.girl, fx: win ? -0.5 : 0.7, mood: win ? 'happy' : 'sulk', blink }); g.restore();
    for (let i = 0; i < 4; i++) { const q = (t * 0.45 + i / 4) % 1; g.globalAlpha = 1 - q; if (win) { heart(g, Math.sin(i * 2.1) * 40 * s, (-82 - q * 24) * s, 5 * s); fs(g, '#ff8a98', C.line, 1.3); } else if (i < 2) { ell(g, (62 + i * 8 + q * 6) * s, (-78 - q * 18) * s, (3 + q * 4) * s, (3 + q * 4) * s); fs(g, '#fff', C.line, 1.3); } }
    g.globalAlpha = 1; return;
  }
  g.translate(r.width / 2, r.height - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  if (who === 'man') runner(g, { t, walk: t * 10, run: o.on ? 1 : 0, ...o.fit, fx: 0.55, mood: o.on ? 'hurry' : 'idle', blink }); else girl(g, { t, ...o.fit, mood: o.on ? (Math.sin(t * 1.6) > 0.3 ? 'angry' : 'wait') : 'wait', fx: Math.sin(t * 1.2) * 0.35, blink });
}
