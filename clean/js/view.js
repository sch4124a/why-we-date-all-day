// 화면 그리기: 방과 거실, 두 사람, 말풍선, 끝나는 장면, 첫 화면
import { W, H, MAPS, RACKS, PER, ROUND, FLY, SHAKE, pegX, pegY, cap, count, nagR, petAt, ammoMax } from './sim.js';
import { C, ell, fs, line, rr, heart, star, cloud, shadow, dizzyStars, drawMan, drawCrew, drawPet, manHead, crewHead } from '../../js/art.js';
import { trash, cloth, drop, stack, heap, bag, item, robot, runner, bin, table, rackBack, washer, drawer, ITEM_SAY } from './stuff.js';

const TAU = Math.PI * 2, CHAR = 0.86, FONT = 'Jua, "Apple SD Gothic Neo", sans-serif';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (a) => a[(Math.random() * a.length) | 0], out3 = (q) => 1 - Math.pow(1 - clamp(q, 0, 1), 3);

const SAY = {
  man: { room: ['이따 치울게~', '5분만!', '이거 쓰레기 아니야', '나중에 한 번에 치우려고', '냠냠', '여기가 편해~'], living: ['빨래했다! 칭찬해 줘', '너는 것까지가 내 몫~', '탁탁 펴서~', '세탁기 또 돌려야지'] },
  girl: { room: ['또 어질렀어?!', '양말은 빨래통에!', '방금 치웠는데!', '하나, 둘, 셋…'], living: ['각 잡아서 착!', '보송보송해~', '이걸 언제 다 개…', '또 널었어?!'] },
  caught: ['안 치웠어…', '치, 치우려고 했어', '지금 막 하려던 참!', '어… 음…'],
  buds: ['♪ 안 들려~', '♬ 뭐라고?'],
  miss: ['휴~ 안 들켰다', '(살금살금)'],
  wet: ['앗 차가워!', '으앗!', '물 튀었잖아!'],
  hit: ['아야!', '나한테 던졌어?!'],
};

export class View {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext('2d'); this.t = 0; this.reset(); this.resize();
  }
  reset() { Object.assign(this, { parts: [], pops: [], bubs: {}, rings: [], shake: 0, rush: 0, bump: 0, open: 0, spin: 0, talk: 2.5, sunny: 0, folds: [] }); }
  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2.5);
    this.vw = innerWidth; this.vh = innerHeight; this.dpr = dpr;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    const cs = getComputedStyle(document.documentElement), px = (v) => parseFloat(cs.getPropertyValue(v)) || 0;
    const top = 70 + px('--sat'), bot = 104 + px('--sab'); // 아래는 버튼 자리
    this.wide = this.vh < 480 && this.vw > this.vh;
    this.k = this.wide ? Math.min((this.vw - 330) / W, (this.vh - 10) / H) : Math.min((this.vw - 6) / W, (this.vh - top - bot) / H, 1.7);
    this.ox = (this.vw - W * this.k) / 2;
    this.oy = this.wide ? (this.vh - H * this.k) / 2 : top + Math.max(0, (this.vh - top - bot - H * this.k) * 0.36);
    this.baked = {};
  }

  // ───────────── 배경 (한 번만 그려 두고 써요) ─────────────
  floor(map) {
    if (this.baked[map]) return this.baked[map];
    const s = this.k * this.dpr, c = (this.baked[map] = document.createElement('canvas'));
    c.width = Math.max(1, Math.ceil(W * s)); c.height = Math.max(1, Math.ceil(H * s));
    const g = c.getContext('2d'); g.scale(s, s); g.lineCap = g.lineJoin = 'round';
    const box = () => rr(g, 3, 3, W - 6, H - 6, 38);
    g.save(); box(); g.clip();
    map === 'room' ? this.bakeRoom(g) : this.bakeLiving(g);
    g.restore(); box(); fs(g, null, C.line, 4);
    return c;
  }
  planks(g, y0, a, b, lineCol) {
    g.fillStyle = a; g.fillRect(0, y0, W, H);
    for (let y = y0, r = 0; y < H; y += 31, r++) { if (r % 2) { g.fillStyle = b; g.fillRect(0, y, W, 31); } g.fillStyle = lineCol; g.fillRect(0, y, W, 1.4); for (let x = (r % 3) * 47 + 18; x < W; x += 142) g.fillRect(x, y, 1.4, 31); }
  }
  bakeRoom(g) {
    g.fillStyle = '#cfe6f7'; g.fillRect(0, 0, W, 124);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 11; x++) { g.fillStyle = 'rgba(255,255,255,.55)'; star(g, x * 40 + (y % 2) * 20, 12 + y * 25, 4.4, 0.2); g.fill(); }
    this.planks(g, 126, '#f4d9b4', 'rgba(255,244,222,.55)', 'rgba(170,118,74,.24)');
    g.fillStyle = '#fffaf0'; g.fillRect(0, 116, W, 11); line(g, [0, 116, W, 116], 2.2); line(g, [0, 127, W, 127], 2.2);
    // 창문과 포스터, 선반
    rr(g, 158, 16, 84, 66, 10); fs(g, '#a9e0f5', C.line, 3); g.save(); g.clip(); cloud(g, 184, 60, 0.6); cloud(g, 228, 42, 0.45); g.restore(); line(g, [200, 16, 200, 82], 2.4); line(g, [158, 49, 242, 49], 2.4);
    for (const d of [-1, 1]) { g.beginPath(); g.moveTo(200 + d * 50, 10); g.lineTo(200 + d * 26, 10); g.quadraticCurveTo(200 + d * 32, 48, 200 + d * 44, 92); g.lineTo(200 + d * 52, 92); g.closePath(); fs(g, '#ffd98a', C.line, 2.2); } rr(g, 144, 7, 112, 7, 3.5); fs(g, '#fffaf0', C.line, 2);
    g.save(); g.translate(44, 44); g.rotate(-0.06); rr(g, -21, -26, 42, 52, 4); fs(g, '#fff', C.line, 2.2); rr(g, -17, -22, 34, 44, 2); fs(g, '#a5142f', null); g.scale(0.72, 0.72); drawPet(g, 'tiger', 16, { t: 0 }); g.restore();
    line(g, [282, 62, 384, 62], 8); line(g, [282, 62, 384, 62], 4, '#eab278');
    ['#ff9fb2', '#7fcfc0', '#ffd84d', '#a78bd8', '#7ea6dc'].forEach((c, i) => { rr(g, 288 + i * 10, 35 - (i % 2) * 4, 9, 24 + (i % 2) * 4, 2); fs(g, c, C.line, 1.8); }); g.save(); g.translate(362, 47); drawPet(g, 'bear', 11, { t: 0, eye: 'dot' }); g.restore();
    // 침대
    g.fillStyle = 'rgba(90,52,54,.13)'; rr(g, 16, 128, 130, 98, 14); g.fill();
    rr(g, 18, 84, 126, 56, 16); fs(g, '#c98a55', C.line, 2.8); rr(g, 22, 104, 118, 110, 12); fs(g, '#fff', C.line, 2.8);
    rr(g, 34, 110, 44, 27, 11); fs(g, '#fffaf0', C.line, 2.2); rr(g, 84, 110, 44, 27, 11); fs(g, '#ffe0e4', C.line, 2.2); heart(g, 106, 123, 5); fs(g, '#ff9fb2', null);
    g.beginPath(); g.moveTo(22, 152); g.quadraticCurveTo(80, 142, 140, 156); g.lineTo(140, 204); g.quadraticCurveTo(140, 216, 128, 216); g.lineTo(34, 216); g.quadraticCurveTo(22, 216, 22, 204); g.closePath(); fs(g, '#86b8e8', C.line, 2.6);
    g.save(); g.clip(); for (let i = 0; i < 9; i++) { ell(g, 36 + (i % 3) * 42 + (((i / 3) | 0) % 2) * 18, 168 + ((i / 3) | 0) * 18, 4.4, 4.4); fs(g, '#fff', null); } g.restore();
    // 책상
    g.fillStyle = 'rgba(90,52,54,.13)'; rr(g, 258, 150, 124, 26, 10); g.fill();
    for (const x of [268, 362]) { rr(g, x, 138, 9, 34, 3); fs(g, '#c98a55', C.line, 2.2); } rr(g, 334, 122, 38, 44, 5); fs(g, '#e4a869', C.line, 2.4); for (const y of [130, 148]) { rr(g, 339, y, 28, 14, 3); fs(g, '#ffdcae', C.line, 1.8); ell(g, 353, y + 7, 1.8, 1.8); fs(g, C.line, null); }
    rr(g, 258, 108, 122, 18, 7); fs(g, '#eab278', C.line, 2.6);
    rr(g, 276, 78, 50, 33, 5); fs(g, '#5a6b86', C.line, 2.4); rr(g, 280, 82, 42, 25, 2); fs(g, '#bfe8f7', null); heart(g, 301, 95, 6); fs(g, '#ff7d8c', null); rr(g, 270, 110, 62, 6, 3); fs(g, '#dfe6ee', C.line, 1.8);
    line(g, [356, 109, 362, 92, 350, 82], 3.6); line(g, [356, 109, 362, 92, 350, 82], 1.6, '#ffd84d'); g.beginPath(); g.moveTo(340, 86); g.lineTo(352, 74); g.lineTo(358, 86); g.closePath(); fs(g, '#ffd84d', C.line, 2);
    // 러그
    ell(g, 200, 356, 122, 82); fs(g, '#ffe7ea', C.line, 2.4); ell(g, 200, 356, 109, 71); g.setLineDash([8, 8]); fs(g, null, '#ffb3bd', 2.2); g.setLineDash([]);
    rr(g, 318, 462, 54, 66, 14); fs(g, 'rgba(127,207,192,.35)', null);
  }
  bakeLiving(g) {
    g.fillStyle = '#ffe9c9'; g.fillRect(0, 0, W, 124); for (let x = 8; x < W; x += 27) { g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(x, 0, 12, 118); }
    this.planks(g, 126, '#ecd3b8', 'rgba(255,246,230,.5)', 'rgba(150,104,70,.22)');
    g.fillStyle = '#fffaf0'; g.fillRect(0, 116, W, 11); line(g, [0, 116, W, 116], 2.2); line(g, [0, 127, W, 127], 2.2);
    // 베란다 큰 창
    rr(g, 118, 10, 164, 92, 10); fs(g, '#a9e0f5', C.line, 3); g.save(); g.clip(); cloud(g, 150, 46, 0.7); cloud(g, 246, 34, 0.55); g.fillStyle = '#9fd98a'; ell(g, 150, 108, 60, 22); g.fill(); ell(g, 244, 110, 70, 26); g.fillStyle = '#86c96a'; g.fill(); g.restore(); line(g, [200, 10, 200, 102], 2.6);
    // 소파
    g.fillStyle = 'rgba(90,52,54,.13)'; rr(g, 124, 142, 152, 24, 12); g.fill();
    rr(g, 138, 88, 124, 48, 16); fs(g, '#ffb48a', C.line, 2.8); rr(g, 146, 96, 52, 30, 10); fs(g, '#ffc7a5', C.line, 2); rr(g, 202, 96, 52, 30, 10); fs(g, '#ffc7a5', C.line, 2);
    rr(g, 138, 124, 124, 34, 10); fs(g, '#ffa679', C.line, 2.6); for (const x of [126, 248]) { rr(g, x, 108, 26, 50, 12); fs(g, '#ffb48a', C.line, 2.8); }
    // 햇살과 러그
    g.fillStyle = 'rgba(255,238,170,.34)'; g.beginPath(); g.moveTo(126, 168); g.lineTo(274, 168); g.lineTo(330, H); g.lineTo(70, H); g.fill();
    for (const y of [306, 446]) { rr(g, 28, y - 26, 344, 52, 22); fs(g, 'rgba(159,214,192,.38)', null); rr(g, 34, y - 20, 332, 40, 17); g.setLineDash([8, 8]); fs(g, null, 'rgba(255,255,255,.9)', 2); g.setLineDash([]); }
    for (const [x, c] of [[60, '#8fd3f5'], [340, '#ffc78f']]) { ell(g, x, 178, 40, 13); fs(g, c, null); g.globalAlpha = 1; }
  }

  // ───────────── 효과 ─────────────
  burst(x, y, k, n, col) {
    for (let i = 0; i < n; i++) { const a = (i / n) * TAU + Math.random() * 0.6, v = 40 + Math.random() * 70; this.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, k, col, t: 0, d: 0.45 + Math.random() * 0.4, s: 3 + Math.random() * 3.6 }); }
    if (this.parts.length > 90) this.parts.splice(0, this.parts.length - 90);
  }
  pop(x, y, text, col, size = 17) { this.pops.push({ x: clamp(x, 40, W - 40), y, text, col, size, t: 0, r: (Math.random() - 0.5) * 0.24 }); if (this.pops.length > 8) this.pops.shift(); }
  say(r, text, d = 1.4) { this.bubs[r] = { text, t: 0, d }; }
  event(e, s) {
    const M = s.man;
    if (e.k === 'toss') { this.pop(e.x, e.y - 76, e.c > 2 ? '우르르!' : '휙!', '#ff9f43', 15 + e.c * 2); this.bump = 0.3; }
    if (e.k === 'pick') { this.burst(e.x, e.y, 'star', 4, '#ffe27a'); this.pop(e.x, e.y - 22, e.f ? '가득!' : '쏙', e.f ? '#ff7d8c' : '#59c3b5', e.f ? 18 : 14); if (e.f) this.say('girl', '쓰레기통으로!', 1.3); }
    if (e.k === 'dump') { const b = MAPS.room.bin; this.open = 1; this.burst(b.x, b.y - 36, 'heart', 7, '#7fdcc0'); this.pop(b.x - 8, b.y - 58, `${e.c}개 쏙!`, '#59c3b5', 19); }
    if (e.k === 'suck') this.burst(e.x, e.y, 'star', 4, '#bfe8f7');
    if (e.k === 'load') this.spin = 1.6;
    if (e.k === 'hang') { this.pop(e.x, e.y - 64, '탁!', '#ff9f43', 15); }
    if (e.k === 'fold') { this.folds.push({ x: e.x, y: e.y, k: e.i, t: 0 }); this.pop(e.x, e.y - 62, e.f ? '한 아름!' : '착!', e.f ? '#ff7d8c' : '#59c3b5', e.f ? 18 : 15); if (e.f) this.say('girl', '서랍에 넣자!', 1.3); }
    if (e.k === 'store') { const d = MAPS.living.drawer; this.open = 1; this.burst(d.x, d.y - 50, 'heart', 7, '#7fdcc0'); this.pop(d.x - 14, d.y - 6, `${e.c}벌 쏙!`, '#59c3b5', 19); }
    if (e.k === 'steal') { this.pop(e.x, e.y - 60, '앙!', '#ff7d8c', 17); }
    if (e.k === 'pet') { this.banner = { text: s.map === 'room' ? '고양이가 휴지를 물고 도망가요!' : '강아지가 빨래를 물고 가요!', t: 0, d: 2 }; }
    if (e.k === 'tissue') this.burst(e.x, e.y, 'dust', 5, '#fff');
    if (e.k === 'nag') {
      this.rings.push({ x: e.x, y: e.y - 34, r: e.m ? 420 : e.r, t: 0 }); this.pop(e.x, e.y - 92, '치웠어?!', '#ff5f74', e.m ? 32 : 24); delete this.bubs.girl;
      if (e.h === 1) { this.say('man', pick(SAY.caught), 1.5); this.shake = 0.2; this.burst(M.x, M.y - 50, 'dust', 6, '#fff'); } else if (e.h === 2) this.say('man', pick(SAY.buds), 1.3); else if (Math.random() < 0.6) this.say('man', pick(SAY.miss), 1.1);
    }
    if (e.k === 'roar') { this.rings.push({ x: e.x, y: e.y - 40, r: 90, t: 0 }); this.pop(e.x, e.y - 100, '어흥!', '#ff9f43', 26); this.say('girl', '엄마야!', 1); }
    if (e.k === 'belly') { this.pop(e.x, e.y - 40, '통!', '#ff7d8c', 26); this.say('girl', '배로 튕겨 냈지~', 1.3); }
    if (e.k === 'shake') { for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, v = 120 + Math.random() * 70; this.parts.push({ x: e.x, y: e.y - 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 30, k: 'drop', col: '#8fd3f5', t: 0, d: 0.5, s: 4 + Math.random() * 2 }); } this.rings.push({ x: e.x, y: e.y - 30, r: SHAKE.r, t: 0, c: '#8fd3f5' }); this.pop(e.x, e.y - 92, '탈탈!', '#4fb0dd', 24); }
    if (e.k === 'wet') { this.say('girl', pick(s.map === 'room' ? SAY.hit : SAY.wet), 1.2); this.shake = 0.18; this.burst(e.x, e.y - 40, s.map === 'room' ? 'star' : 'drop', 8, s.map === 'room' ? '#ffe27a' : '#8fd3f5'); }
    if (e.k === 'item') { this.burst(e.x, e.y - 8, 'heart', 8, e.r === 'man' ? '#ffb347' : '#7fdcc0'); this.say(e.r, ITEM_SAY[e.i], 1.7); if (e.i === 'sun') this.sunny = 1.4; if (e.i === 'pile') this.spin = 1; }
    if (e.k === 'spawn') this.burst(e.x, e.y - 8, 'dust', 6, '#fff');
    if (e.k === 'rush') this.banner = { text: '10초 남았어요!', t: 0, d: 1.6 };
    if (e.k === 'over') { this.bubs = {}; this.overT = this.t; }
  }
  step(dt, s) {
    this.t += dt;
    for (const k of ['shake', 'bump', 'spin', 'sunny']) this[k] = Math.max(0, this[k] - dt); this.open = Math.max(0, this.open - dt * 2);
    for (const p of this.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += (p.k === 'dust' ? -20 : 190) * dt; p.vx *= 1 - dt * 2; }
    this.parts = this.parts.filter((p) => p.t < p.d);
    for (const L of ['pops', 'rings', 'folds']) { for (const p of this[L]) p.t += dt; }
    this.pops = this.pops.filter((p) => p.t < 0.85); this.rings = this.rings.filter((p) => p.t < 0.55); this.folds = this.folds.filter((p) => p.t < 0.3);
    if (this.banner && (this.banner.t += dt) > this.banner.d) this.banner = null;
    for (const k in this.bubs) { const b = this.bubs[k]; b.t += dt; if (b.t > b.d) delete this.bubs[k]; }
    if (!s || s.phase !== 'play') return;
    if ((this.talk -= dt) <= 0) { this.talk = 2.6 + Math.random() * 2.6; const r = Math.random() < 0.5 ? 'man' : 'girl'; if (!this.bubs[r] && s[r].stun <= 0) this.say(r, pick(SAY[r][s.map]), 1.4); }
    for (const c of [s.man, s.girl]) if (c.boost > 0 && Math.random() < dt * 14) this.parts.push({ x: c.x, y: c.y - 4, vx: 0, vy: -10, k: 'dust', col: '#fff', t: 0, d: 0.4, s: 4 });
  }

  // ───────────── 게임 화면 ─────────────
  game(s, o) {
    const { g, dpr, k, t } = this;
    this.backdrop(s.map);
    const sh = this.shake > 0 && !calm ? this.shake * 14 : 0;
    g.translate(this.ox + Math.sin(t * 71) * sh, this.oy + Math.cos(t * 63) * sh); g.scale(k, k);
    g.drawImage(this.floor(s.map), 0, 0, W, H);
    if (s.map === 'living') { washer(g, 22, 164, t, this.spin > 0 || s.man.n < 1); drawer(g, 302, 164, this.open); g.save(); g.translate(170, 112); drawPet(g, 'cat', 12.5, { eye: 'sleep', t }); g.restore(); }
    else if (s.pet < 0 && s.petN === 0) { g.save(); g.translate(112, 146 + Math.sin(t * 2) * 0.8); drawPet(g, 'cat', 13, { eye: 'sleep', t }); g.restore(); }
    g.save(); rr(g, 5, 5, W - 10, H - 10, 36); g.clip(); // 소리와 물이 닿는 동그라미
    for (const r of this.rings) { const q = r.t / 0.55; g.globalAlpha = (1 - q) * 0.75; ell(g, r.x, r.y + 28, r.r * out3(q), r.r * out3(q) * 0.94); g.lineWidth = 9 * (1 - q) + 2; g.strokeStyle = r.c || '#ff8a98'; g.stroke(); g.globalAlpha = 1; }
    if (o.role === 'girl' && s.phase === 'play' && s.girl.cd <= 0) { ell(g, s.girl.x, s.girl.y - 4, nagR(s), nagR(s) * 0.94); g.setLineDash([5, 9]); g.lineDashOffset = -t * 14; fs(g, 'rgba(255,125,140,.07)', 'rgba(226,90,109,.42)', 2); g.setLineDash([]); }
    if (o.role === 'man' && s.map === 'living' && s.phase === 'play' && s.man.cd <= 0) { ell(g, s.man.x, s.man.y - 4, SHAKE.r, SHAKE.r * 0.94); g.setLineDash([5, 9]); fs(g, 'rgba(143,211,245,.1)', 'rgba(79,176,221,.5)', 2); g.setLineDash([]); }
    g.restore();
    this.guide(s, o.role);
    // 바닥에서 가까운 순서로
    const L = [];
    for (const q of s.trash) L.push([q.age < FLY ? H + q.id % 100 : q.y - 6, () => this.oneTrash(q)]);
    for (const it of s.items) if (it.t > 0) L.push([it.y, () => this.oneItem(it, o.role)]);
    if (s.map === 'room') { const T = MAPS.room.solid[2], b = MAPS.room.bin; L.push([T[1] + T[3], () => table(g, T, t)], [b.y, () => { g.save(); g.translate(b.x, b.y); bin(g, this.open, t); g.restore(); }]); }
    else RACKS.forEach((r, i) => L.push([r.y, () => this.rack(s, r, i)]));
    if (s.robot) L.push([s.robot.y, () => { shadow(g, s.robot.x, s.robot.y + 4, 15); g.save(); g.translate(s.robot.x, s.robot.y - 4); if (s.robot.t < 1.2) g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 24); robot(g, t); g.restore(); }]);
    if (s.pet >= 0) { const p = petAt(s.map, s.pet), n = petAt(s.map, s.pet + 0.02), q = Math.min(1, (1 - s.pet) * 8); L.push([p.y, () => { g.save(); g.globalAlpha = q; g.translate(p.x, p.y); s.map === 'room' ? runner(g, 'cat', t, n.x < p.x ? -1 : 1, (c) => { rr(c, -5, -4, 11, 9, 3); fs(c, '#fff', C.line, 1.7); ell(c, 0.5, 0.5, 1.8, 1.8); fs(c, '#d9c9b2', C.line, 1); }) : runner(g, 'shiba', t, 1, s.petN > 0 ? (c) => { c.scale(0.7, 0.7); cloth(c, 2, t); } : null); g.restore(); }]); }
    L.push([s.man.y, () => this.actor(s, 'man')], [s.girl.y, () => this.actor(s, 'girl')]);
    L.sort((a, b) => a[0] - b[0]).forEach((q) => q[1]());
    for (const f of this.folds) { const q = f.t / 0.3; g.save(); g.globalAlpha = 1 - q * 0.7; g.translate(f.x + (s.girl.x - f.x) * q, f.y - 54 + (s.girl.y - 34 - f.y + 54) * q); g.scale(1 - q * 0.5, 1 - q * 0.7); g.rotate(q * 1.4); cloth(g, f.k); g.restore(); }
    for (const p of this.parts) {
      g.globalAlpha = Math.min(1, (1 - p.t / p.d) * 1.6); g.fillStyle = p.col;
      if (p.k === 'heart') { heart(g, p.x, p.y, p.s); fs(g, p.col, C.line, 1); } else if (p.k === 'star') { star(g, p.x, p.y, p.s + 1, p.t * 5); fs(g, p.col, C.line, 1); } else if (p.k === 'drop') drop(g, p.x, p.y, p.s); else { ell(g, p.x, p.y, p.s * (0.6 + p.t / p.d), p.s * (0.6 + p.t / p.d)); g.fill(); }
    }
    g.globalAlpha = 1;
    if (this.sunny > 0) { g.save(); rr(g, 5, 5, W - 10, H - 10, 36); g.clip(); g.globalAlpha = Math.min(1, this.sunny) * 0.4; g.fillStyle = '#ffe98a'; g.fillRect(0, 0, W, H); g.restore(); }
    for (const p of this.pops) { const q = Math.min(1, p.t / 0.1), a = Math.min(1, (0.85 - p.t) * 5); g.save(); g.globalAlpha = a; g.translate(p.x, Math.max(16, p.y) - p.t * 16); g.rotate(p.r); g.scale(q * (1.2 - 0.2 * q), q); this.outlined(p.text, 0, 0, p.size, p.col); g.restore(); }
    if (o.role && (s.phase === 'count' || (s.phase === 'play' && s.time > ROUND - 4))) this.marker(s[o.role]);
    for (const r of ['man', 'girl']) if (this.bubs[r]) this.bubble(s[r], this.bubs[r]);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.banner && s.phase === 'play') this.strip(this.banner);
    if (s.phase === 'count') this.count(s, o.role);
    if (s.phase === 'play' && s.time > ROUND - 0.8) this.big(o.role === 'man' ? (s.map === 'room' ? '어질러!' : '널자!') : s.map === 'room' ? '치우자!' : '개자!', (ROUND - s.time) / 0.8);
    if (s.phase === 'over') this.over(s, o.role);
  }
  guide(s, role) { // 다음에 갈 곳을 콕 짚어 줘요
    if (s.phase === 'over' || !role) return;
    const { g, t } = this, c = s[role], b = Math.sin(t * 6) * 4, arrow = (x, y) => { g.save(); g.translate(x, y + b); g.beginPath(); g.moveTo(0, 13); g.lineTo(-11, 0); g.lineTo(-4.5, 0); g.lineTo(-4.5, -11); g.lineTo(4.5, -11); g.lineTo(4.5, 0); g.lineTo(11, 0); g.closePath(); fs(g, '#ff7d8c', '#fff', 4.5); fs(g, '#ff7d8c', C.line, 1.8); g.restore(); };
    if (role === 'girl' && s.map === 'room' && c.n >= cap(s, 'girl') - 1) arrow(MAPS.room.bin.x, MAPS.room.bin.y - 66);
    if (role === 'girl' && s.map === 'living' && c.n >= cap(s, 'girl')) arrow(MAPS.living.drawer.x - 14, 72);
    if (role === 'man' && s.map === 'living' && c.n === 0) arrow(MAPS.living.washer.x, 66);
  }
  oneTrash(q) {
    const { g } = this, f = clamp(q.age / FLY, 0, 1), up = Math.sin(f * Math.PI) * 54, x = q.x0 + (q.x - q.x0) * f, y = q.y0 + (q.y - q.y0) * f, land = q.age - FLY, sq = land > 0 && land < 0.22 ? Math.sin((land / 0.22) * Math.PI) * 0.22 : 0;
    shadow(g, x, y + 8, f < 1 ? 8 : 12);
    g.save(); g.translate(x, y - up - (f < 1 ? 8 : 0)); g.rotate(f < 1 ? f * 7 : ((q.id * 37) % 9 - 4) * 0.07); g.scale(1 + sq, 1 - sq); trash(g, q.k, 0.98); g.restore();
  }
  oneItem(it, role) {
    const { g, t } = this; if (it.t < 2.5 && Math.sin(it.t * 18) < -0.2) return;
    if (role === it.z) { g.globalAlpha = 0.55 + Math.sin(t * 5) * 0.2; ell(g, it.x, it.y - 6, 24, 24); fs(g, '#fff7c9', null); g.globalAlpha = 1; } else g.globalAlpha = 0.62;
    shadow(g, it.x, it.y + 10, 12); g.save(); g.translate(it.x, it.y - 8 + Math.sin(t * 4 + it.id) * 2.5); item(g, it.k, t, 0.95); g.restore(); g.globalAlpha = 1;
  }
  rack(s, r, i) {
    const { g, t } = this; g.lineCap = g.lineJoin = 'round'; rackBack(g, r);
    for (let j = i * PER; j < i * PER + PER; j++) {
      const p = s.pegs[j], x = pegX(j), y = pegY(j) - 54;
      if (!p) { ell(g, x, y, 2, 2); fs(g, '#8fb4c0', null); continue; }
      const push = Math.max(0, 1 - Math.hypot(s.man.x - x, (s.man.y - r.y) * 2) / 26, 1 - Math.hypot(s.girl.x - x, (s.girl.y - r.y) * 2) / 26); // 지나가면 펄럭
      g.save(); g.translate(x, y); g.rotate(push * Math.sin(t * 12 + j) * 0.3); g.scale(1.04, 1.04); cloth(g, p.k, t + j, p.wet); g.restore();
      if (p.wet > 0) { const q = (t * 1.1 + j * 0.3) % 1; drop(g, x - 4 + (j % 3) * 4, y + 32 + q * 20, 2.8, 1 - q); drop(g, x + 8, y + 12, 3.2, 0.95); } else if (s.phase === 'play' && (t * 0.7 + j * 0.37) % 1 < 0.22) { star(g, x + 8, y + 9, 3.6, t); fs(g, '#fff', C.line, 0.9); }
    }
  }
  actor(s, r) {
    const { g, t } = this, c = s[r], v = Math.hypot(c.vx, c.vy), over = s.phase === 'over', won = s.winner === r, mv = v > 16 && c.stun <= 0, fly = c.perk === 'fly' && mv ? 9 + Math.sin(t * 9) * 2 : 0;
    shadow(g, c.x, c.y, 16);
    g.save(); g.translate(c.x, c.y - fly); g.scale(CHAR, CHAR);
    const p = { t, wear: c.wear, props: c.props, moving: mv, walk: c.walk, fx: c.fx, blink: (t * 0.9 + (r === 'man' ? 0 : 1.3)) % 3 < 0.12, puff: 0.35 };
    const lift = s.map === 'living' ? c.n : 0;
    if (over) p.mood = won ? 'win' : 'sad';
    if (r === 'girl' && over && !won) p.mood = 'cover';
    if (r === 'man') {
      if (!over && c.stun > 0) { p.mood = 'sad'; p.la = 2.6; p.ra = -2.6; }
      else if (!over && c.kick > 0.3) { p.la = 1.75; p.ra = -1.75; p.mood = 'chew'; }
      else if (!over && lift) { p.la = 0.95; p.ra = -0.95; }
      else if (!over && s.map === 'room') { p.mood = 'chew'; p.la = 0.9; p.ra = -1.1 + Math.sin(t * 9) * 0.25; }
      const hop = mv ? Math.abs(Math.sin(c.walk)) * 3 : 0;
      const spare = (front) => { if (!over && s.map === 'room') for (let i = 0; i < Math.floor(c.ammo); i++) { const a = t * 2.2 + (i / ammoMax(c)) * TAU; if (Math.sin(a) > 0 !== front) continue; g.save(); g.translate(Math.cos(a) * 29, -17 + Math.sin(a) * 8 - hop); trash(g, (c.shot + i * 3) % 8, 0.46); g.restore(); } }; // 얼굴을 가리지 않게 허리 둘레로
      spare(false); drawMan(g, p); spare(true);
      if (lift && !over) { g.save(); g.translate(0, -21 - hop); heap(g, c.n, t); g.restore(); }
      if (c.buds > 0 && !over) { const q = (t * 1.2) % 1; g.globalAlpha = 1 - q; g.font = `16px ${FONT}`; g.fillStyle = '#ff7d8c'; g.textAlign = 'center'; g.fillText('♪', 30 + Math.sin(t * 5) * 4, -78 - q * 18); g.fillText('♫', -30, -72 - ((q + 0.5) % 1) * 18); g.globalAlpha = 1; }
    } else {
      if (!over && c.stun > 0) p.mood = 'ouch';
      else if (!over && c.kick > 0.25) { p.mood = 'scared'; p.la = 2.2; p.ra = -2.2; }
      else if (!over && lift) { p.la = 0.95; p.ra = -0.95; p.mood = 'happy'; }
      const hop = mv ? Math.abs(Math.sin(c.walk)) * 3 : 0;
      drawCrew(g, p.mood === 'scared' && !mv ? { ...p, mood: '' } : p);
      if (!over && s.map === 'room') { g.save(); g.translate(20, -3 - hop); bag(g, c.n / cap(s, 'girl'), t); g.restore(); }
      if (!over && lift) { g.save(); g.translate(0, -13 - hop); stack(g, c.n, t); g.restore(); }
      if (c.mega > 0 && !over) { g.save(); g.translate(28, -88 + Math.sin(t * 5) * 2); item(g, 'mega', t, 0.7); g.restore(); }
    }
    if (c.stun > 0 && !over) { g.save(); g.translate(0, -90); if (r === 'man') { for (const d of [-1, 0, 1]) line(g, [d * 13, -7, d * 19, -17], 4.6, '#ff5f74'); } else dizzyStars(g, t, 22); g.restore(); }
    if (c.hot > 0 && !over) for (const d of [-1, 1]) { const q = (t * 2 + d * 0.25 + 1) % 1; g.globalAlpha = 1 - q; star(g, d * 25, -44 - q * 30, 5, t * 4); fs(g, '#ffd84d', C.line, 1.2); g.globalAlpha = 1; }
    g.restore();
  }
  marker(c) {
    const { g, t } = this, y = Math.max(28, c.y - 104 * CHAR - 6 + Math.sin(t * 6) * 3);
    g.font = `15px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    rr(g, c.x - 15, y - 11, 30, 20, 10); fs(g, '#ff5f74', '#fff', 2); g.beginPath(); g.moveTo(c.x - 5, y + 9); g.lineTo(c.x + 5, y + 9); g.lineTo(c.x, y + 15); g.fillStyle = '#ff5f74'; g.fill(); g.fillStyle = '#fff'; g.fillText('나', c.x, y);
  }
  bubble(c, b) {
    const { g } = this, q = Math.min(1, b.t / 0.12) * Math.min(1, (b.d - b.t) / 0.12); if (q <= 0) return;
    g.font = `15px ${FONT}`;
    const w = g.measureText(b.text).width + 20, x = clamp(c.x, w / 2 + 9, W - w / 2 - 9), y = Math.max(18, c.y - 112 * CHAR - 6), tx = clamp(c.x - x, -w / 2 + 12, w / 2 - 12);
    g.save(); g.translate(x, y); g.scale(q, q);
    g.beginPath(); g.moveTo(tx - 5, 10); g.lineTo(tx + 5, 10); g.lineTo(tx, 18); g.closePath(); fs(g, '#fff', C.line, 2);
    rr(g, -w / 2, -13, w, 25, 12.5); fs(g, '#fff', C.line, 2); g.beginPath(); g.moveTo(tx - 4, 10); g.lineTo(tx + 4, 10); g.lineTo(tx, 15.5); g.closePath(); fs(g, '#fff', null);
    g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 0.5); g.restore();
  }
  outlined(txt, x, y, size, fill = '#ff5f74', outer = '#fff') {
    const { g } = this;
    g.font = `${size}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.strokeStyle = outer; g.lineWidth = size * 0.36; g.strokeText(txt, x, y); g.strokeStyle = C.line; g.lineWidth = size * (size < 32 ? 0.14 : 0.19); g.strokeText(txt, x, y); g.fillStyle = fill; g.fillText(txt, x, y);
  }
  strip(b) {
    const { g } = this, q = Math.min(1, b.t / 0.15) * Math.min(1, (b.d - b.t) / 0.2), y = this.oy + 150 * this.k; if (q <= 0) return;
    g.save(); g.translate(this.vw / 2, y); g.scale(q, q); g.font = `20px ${FONT}`; const w = g.measureText(b.text).width + 36; rr(g, -w / 2, -20, w, 40, 20); fs(g, '#ffe27a', C.line, 3); g.fillStyle = C.line; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(b.text, 0, 1); g.restore();
  }
  count(s, role) {
    const { g } = this, pt = Math.min(s.pt, 3), n = Math.max(1, Math.ceil(pt - 0.001)), q = 1 - (pt - Math.floor(pt - 0.001)), cx = this.vw / 2, cy = this.oy + H * this.k * 0.6;
    if (role) {
      const room = s.map === 'room', T = role === 'man' ? ['끝날 때', `${room ? '쓰레기' : '널린 빨래'} ${s.goal + 1}개부터 승리!`] : ['끝날 때', `${room ? '쓰레기' : '널린 빨래'} ${s.goal}개까지 승리!`];
      const h = role === 'man' ? (room ? '끌어서 움직이고, 휙! 어지르기' : '세탁기에서 꺼내 빨래대에 널어요') : room ? '밟으면 쏙! 가득 차면 쓰레기통으로' : '마른 빨래를 개서 서랍에 넣어요';
      g.font = `25px ${FONT}`; const k = Math.min(1, (this.vw - 28) / (g.measureText(T[1]).width + 44));
      g.save(); g.translate(cx, cy - 108); g.scale(k, k); const w = g.measureText(T[1]).width + 44; rr(g, -w / 2, -40, w, 76, 24); fs(g, '#fff8ec', C.line, 3.5); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = C.line; g.font = `17px ${FONT}`; g.fillText(T[0], 0, -20); g.fillStyle = '#d8455d'; g.font = `25px ${FONT}`; g.fillText(T[1], 0, 10); g.restore();
      g.font = `17px ${FONT}`; const hw = g.measureText(h).width + 30; rr(g, cx - hw / 2, cy + 56, hw, 34, 17); fs(g, 'rgba(90,52,54,.86)', null); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(h, cx, cy + 74);
    }
    g.save(); g.translate(cx, cy); const z = 1.35 - 0.35 * Math.min(1, q * 5); g.scale(z, z); this.outlined(String(n), 0, 0, 84); g.restore();
  }
  big(txt, q) { const { g } = this; g.save(); g.globalAlpha = Math.min(1, (1 - q) * 3); g.translate(this.vw / 2, this.oy + H * this.k * 0.54); const s = 0.6 + Math.min(1, q * 6) * 0.5; g.scale(s, s); this.outlined(txt, 0, 0, 66); g.restore(); }
  // 땡! 하나 둘 셋… 세어 보기
  over(s) {
    const { g, vw, vh, t } = this, el = t - (this.overT ?? t), q = Math.min(vw / 390, vh / 480, 1.7), inn = out3(el / 0.25), n = count(s), up = clamp((el - 0.45) / 1.1, 0, 1), now = Math.round(n * up), done = up >= 1, man = s.winner === 'man';
    g.fillStyle = `rgba(90,52,54,${0.34 * inn})`; g.fillRect(0, 0, vw, vh);
    const bh = 250 * q * inn; g.save(); g.translate(vw / 2, this.oy + H * this.k * 0.5);
    g.save(); g.rotate(-0.05); g.beginPath(); g.rect(-vw, -bh / 2, vw * 2, bh); g.clip(); g.fillStyle = done && man ? '#ffe3c2' : '#d9f3e6'; g.fillRect(-vw, -bh, vw * 2, bh * 2);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU + t * 0.15; g.fillStyle = i % 2 ? 'rgba(255,255,255,.65)' : 'rgba(255,255,255,0)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * vw * 1.4, Math.sin(a) * vw * 1.4); g.lineTo(Math.cos(a + 0.13) * vw * 1.4, Math.sin(a + 0.13) * vw * 1.4); g.fill(); } g.restore();
    g.save(); g.rotate(-0.05); g.fillStyle = C.line; g.fillRect(-vw, -bh / 2 - 4 * q, vw * 2, 6 * q); g.fillRect(-vw, bh / 2 - 2 * q, vw * 2, 6 * q); g.restore();
    const side = (1 - inn) * vw * 0.6;
    g.save(); g.translate(-110 * q - side, 34 * q); crewHead(g, 47 * q, { wear: s.girl.wear, props: s.girl.props, t, eye: !done ? 'normal' : man ? 'cry' : 'happy', mo: !done ? 'o' : man ? 'sad' : 'tongue', puff: 0.5, fx: 0.5 }); g.restore();
    g.save(); g.translate(112 * q + side, 36 * q); manHead(g, 45 * q, { wear: s.man.wear, t, eye: !done ? 'normal' : man ? 'happy' : 'cry', mo: !done ? 'cat' : man ? 'cat' : 'sad', fx: -0.5 }); g.restore();
    this.outlined('치웠어?', -112 * q - side, -78 * q, 25 * q, '#ff7d8c');
    if (done) { const z = clamp((el - 1.55) / 0.1, 0, 1); g.save(); g.translate(108 * q, -78 * q); g.scale(z * (1.3 - 0.3 * z) || 0.01, z || 0.01); this.outlined(man ? '안 치웠어~' : '치웠어!', 0, 0, 25 * q, man ? '#ff9f43' : '#59c3b5'); g.restore(); }
    if (inn > 0.6) { this.outlined(String(now), 0, 14 * q, 62 * q, now > s.goal ? '#ff9f43' : '#59c3b5'); this.outlined(`목표 ${s.goal}개`, 0, 66 * q, 18 * q, '#fff8ec', 'rgba(0,0,0,0)'); }
    g.restore();
  }
  backdrop(map) {
    const { g, dpr, vw, vh, t } = this;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = g.lineJoin = 'round';
    const gr = g.createLinearGradient(0, 0, 0, vh), c = map === 'living' ? ['#ffe3b3', '#fff1d6', '#d3efe4'] : ['#bfdff5', '#e3f1f7', '#ffe9d2']; c.forEach((q, i) => gr.addColorStop(i / 2, q)); g.fillStyle = gr; g.fillRect(0, 0, vw, vh);
    for (let i = 0; i < 9; i++) { const y = ((((i * 0.618 + t * (0.012 + (i % 3) * 0.005)) % 1) + 1) % 1) * (vh + 80) - 40, x = ((i * 0.37 + 0.05) % 1) * vw; g.globalAlpha = 0.6; ell(g, x + Math.sin(t + i) * 10, vh - y, 8 + (i % 4) * 5, 8 + (i % 4) * 5); fs(g, 'rgba(255,255,255,.5)', '#fff', 2); ell(g, x + Math.sin(t + i) * 10 - 4, vh - y - 5, 3, 2, -0.6); fs(g, '#fff', null); } g.globalAlpha = 1; // 비눗방울
  }

  // ───────────── 첫 화면 ─────────────
  title(logo, floor) { // floor: 버튼이 시작하는 높이. 발이 버튼에 가리지 않게 그 위에 세워요
    const { g, vh, t } = this; this.backdrop('room');
    const vw = this.wide ? this.vw * 0.55 : this.vw, s = Math.min(vw / 390, vh / (this.wide ? 420 : 760), 1.5), top = Math.max(vh * 0.12, 66 * s), y0 = vh * (this.wide ? 0.88 : 0.6), y = floor && !this.wide ? Math.min(y0, Math.max(floor - 46 * s, top + 292 * s)) : y0, cx = vw / 2;
    ell(g, cx, y + 4 * s, 182 * s, 38 * s); fs(g, '#ffe7ea', C.line, 3 * s); ell(g, cx, y + 3 * s, 164 * s, 29 * s); g.setLineDash([9 * s, 8 * s]); fs(g, null, '#ffb3bd', 2.4 * s); g.setLineDash([]);
    const c = (t % 2.4) / 2.4, toss = (n) => ((Math.floor(t / 2.4) + n) * 3) % 8;
    for (const [i, x, yy] of [[0, -150, 6], [7, -118, 20], [3, 14, 24], [6, -20, 30], [4, 140, 18], [2, 162, 0], [1, 100, 28]]) { shadow(g, cx + x * s, y + (yy + 8) * s, 13 * s); g.save(); g.translate(cx + x * s, y + yy * s); g.rotate(i * 0.13 - 0.3); trash(g, i, 1.12 * s); g.restore(); }
    shadow(g, cx - 72 * s, y, 32 * s); shadow(g, cx + 74 * s, y, 30 * s);
    g.save(); g.translate(cx - 72 * s, y); g.scale(1.72 * s, 1.72 * s); drawMan(g, { t, fx: 0.4, blink: (t + 1) % 3.1 < 0.12, la: 0.9, ra: c < 0.12 ? -1.7 : c > 0.62 ? -1.2 : -1.1 + Math.sin(t * 9) * 0.2 }); if (c > 0.62) { const z = Math.min(1, (c - 0.62) * 9); g.translate(33, -29); g.scale(z, z); trash(g, toss(1), 0.62); } g.restore();
    g.save(); g.translate(cx + 74 * s, y); g.scale(1.72 * s, 1.72 * s); drawCrew(g, { t, fx: -0.4, mood: c > 0.55 ? 'taunt' : '', puff: 0.8, la: 0.5, ra: -0.5 }); g.translate(20, -3); bag(g, 0.6, t); g.restore();
    if (c < 0.42) { const f = c / 0.42; g.save(); g.translate(cx + (-14 + f * 52) * s, y - (54 + Math.sin(f * Math.PI) * 66 - f * 58) * s); g.rotate(f * 6); trash(g, toss(0), 1.05 * s); g.restore(); } // 얼굴 옆이 아니라 손끝에서 휙
    if (!logo) return;
    const sz = 58 * s, rows = [['치웠어?', ['#59c3b5', '#59c3b5', '#59c3b5', '#ffb347'], -28], ['안치웠어?', ['#ff7d8c', '#ff7d8c', '#ff7d8c', '#ff7d8c', '#ffb347'], 26]];
    const put = []; rows.forEach(([w, col, dx], r) => { const L = [...w], ww = 57 * s; L.forEach((ch, i) => put.push([ch, cx + dx * s + (i - (L.length - 1) / 2) * ww, top + r * 74 * s + Math.sin(t * 2.4 + i * 0.7 + r) * 4 * s, [-0.08, 0.05, -0.04, 0.07, 0.1][i], col[i]])); });
    g.font = `${sz}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const each = (fn) => put.forEach(([ch, x, yy, a, col]) => { g.save(); g.translate(x, yy); g.rotate(a); fn(ch, col); g.restore(); });
    for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((ch) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); });
    each((ch, col) => { g.fillStyle = col; g.fillText(ch, 0, 0); });
    const sub = '어지르는 남친, 치우는 여친'; g.font = `${19 * s}px ${FONT}`; g.lineWidth = 6 * s; g.strokeStyle = '#fff'; g.strokeText(sub, cx, top + 128 * s); g.fillStyle = C.line; g.fillText(sub, cx, top + 128 * s);
  }
}

// ───────────── 카드 속 작은 그림 ─────────────
export function fit(cv) {
  const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2.5); if (!r.width) return null;
  const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, r.width, r.height); g.lineCap = g.lineJoin = 'round'; return { g, w: r.width, h: r.height };
}
export function portrait(cv, role, kit, map, t, live) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / (kit.wear === 'bunny' ? 132 : 118); if (!live) t *= 0.3;
  g.translate(w / 2, h - 9 * s); g.scale(s, s); shadow(g, 0, 0, 17);
  const p = { t, wear: kit.wear, props: kit.props, fx: Math.sin(t * 1.2) * 0.3, blink: t % 3 < 0.12, puff: 0.4 };
  if (role === 'man') { drawMan(g, map === 'room' ? { ...p, la: 0.9, ra: -1.1 + Math.sin(t * 9) * 0.25 } : { ...p, la: 0.95, ra: -0.95 }); if (map === 'room') { g.translate(-34, -7); trash(g, Math.floor(t / 1.5) % 8, 0.8); } else { g.translate(0, -21); heap(g, 4, t); } }
  else { drawCrew(g, map === 'room' ? p : { ...p, mood: 'happy', la: 0.95, ra: -0.95 }); if (map === 'room') { g.translate(21, -3); bag(g, 0.55, t); } else { g.translate(0, -13); stack(g, 4, t); } }
}
export function thumb(cv, map, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, s = h / 78; g.fillStyle = map === 'room' ? '#cfe6f7' : '#ffe9c9'; g.fillRect(0, 0, w, h); g.fillStyle = map === 'room' ? '#f4d9b4' : '#ecd3b8'; g.fillRect(0, h * 0.42, w, h); g.fillStyle = C.line; g.globalAlpha = 0.5; g.fillRect(0, h * 0.42, w, 1.6); g.globalAlpha = 1;
  g.translate(w / 2, h); g.scale(s, s);
  if (map === 'room') { for (const [k, x, y] of [[5, 20, -34], [7, -36, -30], [0, -10, -19], [3, 42, -20], [6, 14, -11], [4, -48, -11], [1, 34, -44]]) { shadow(g, x, y + 8, 10); g.save(); g.translate(x, y + Math.max(0, Math.sin(t * 3 + k)) * -2); trash(g, k, 0.82); g.restore(); } }
  else { g.translate(-62, -9); g.scale(0.88, 0.88); rackBack(g, { x: 0, y: 0, w: 140 }); for (let i = 0; i < 5; i++) { g.save(); g.translate(14 + i * 28, -54); cloth(g, [0, 2, 4, 5, 7][i], t + i); g.restore(); } }
}
export function resultPic(cv, s, t) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, k = h / 132, man = s.winner === 'man'; g.translate(w / 2, h - 10 * k); g.scale(k, k);
  if (man) { const L = s.map === 'room' ? [[-92, -2, 0], [-76, -14, 7], [92, -2, 4], [-104, -14, 3], [76, 2, 6], [106, -12, 2]] : []; for (const [x, y, i] of L) { g.save(); g.translate(x, y); trash(g, i, 0.95); g.restore(); } }
  else for (let i = 0; i < 6; i++) { const u = (t * 0.45 + i / 6) % 1; g.globalAlpha = Math.sin(u * Math.PI); star(g, [-96, 88, -72, 104, -110, 70][i], -20 - i * 14, 5.4, t); fs(g, '#ffe27a', C.line, 1.3); } g.globalAlpha = 1;
  const p = { t, puff: 0.4 };
  g.save(); g.translate(-40, 0); shadow(g, 0, 0, 18); drawMan(g, { ...p, wear: s.man.wear, props: s.man.props, fx: 0.3, mood: man ? 'win' : 'sad' }); g.restore();
  g.save(); g.translate(40, 0); shadow(g, 0, 0, 17); drawCrew(g, { ...p, wear: s.girl.wear, props: s.girl.props, fx: -0.3, mood: man ? 'cover' : 'win' }); g.restore();
  if (s.map === 'living') { g.save(); g.translate(man ? -88 : 88, 2); man ? (g.translate(0, -14), heap(g, 7, t)) : stack(g, 9, t); g.restore(); }
}
// 위쪽 눈금: 지금 몇 개인지, 목표 깃발, 이기고 있는 사람
export function meter(cv, s, t, bump) {
  const q = fit(cv); if (!q) return; const { g, w, h } = q, n = count(s), man = n > s.goal, x0 = 25, x1 = w - 6, max = s.goal * 2, X = (v) => x0 + 20 + (x1 - x0 - 24) * clamp(v / max, 0, 1), y = h / 2 + 3, col = man ? '#ffab5c' : '#6fd0c0';
  rr(g, x0, y - 13, x1 - x0, 26, 13); fs(g, '#fff8ec', C.line, 3); g.save(); rr(g, x0 + 1.5, y - 11.5, x1 - x0 - 3, 23, 11.5); g.clip(); g.fillStyle = col; g.fillRect(x0, y - 13, X(n) - x0, 26); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x0, y - 9, X(n) - x0, 5); g.restore();
  const gx = X(s.goal) + (X(1) - X(0)) / 2; line(g, [gx, y - 21, gx, y + 12], 2.6); g.beginPath(); g.moveTo(gx, y - 22); g.lineTo(gx + 15, y - 17); g.lineTo(gx, y - 11); g.closePath(); fs(g, '#ff5f74', C.line, 1.8); // 이 깃발을 넘으면 남친 승
  g.save(); g.translate(23, y + 1); const z = 1 + bump * 0.6; g.scale(z, z); (man ? manHead : crewHead)(g, 15.5, { t: 0, eye: 'happy', wear: (man ? s.man : s.girl).wear, props: (man ? s.man : s.girl).props }); g.restore();
  g.font = `19px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#fff8ec'; g.lineWidth = 5; g.strokeText(`${n}`, 47, y + 1); g.fillStyle = C.line; g.fillText(`${n}`, 47, y + 1);
  g.font = `13px ${FONT}`; g.textAlign = 'right'; g.lineWidth = 4; const T = `목표 ${s.goal}`; g.strokeText(T, x1 - 9, y + 1); g.fillText(T, x1 - 9, y + 1);
}
