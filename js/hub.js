// 첫 화면: 게임 고르기. 새 게임은 아래 GAMES에 한 줄 더하면 카드가 생겨요.
import { C, cloud, shadow, heart, rr, manHead, crewHead, drawMan, drawCrew } from './art.js';

export const SITE = '오래 사귀는 이유를 맞춰봐';
let hair = []; // 샵에서 고른 여자친구 머리 모양. 첫 화면 그림에도 바로 보여요

// id: 기록과 접속 채널에서 게임을 구분하는 이름 (한 번 정하면 바꾸지 않기)
// screen: 이 페이지 안의 화면 / href: 별도 폴더의 게임
// ready: false면 '만드는 중'으로 보이고 열리지 않아요
// pre: 이름이 길면 앞부분을 똑같이 적어요. 카드에서 작은 글씨로 윗줄에 나와서 3x3 칸에 이름이 다 들어가요 (name은 온전한 이름 그대로). 줄이 어색하게 나뉘면 붙어 있을 자리에 빈칸 대신 \u00a0를 써요
// pic(g, t): 100×100 칸에 그리는 카드 그림. 작게 보이니 얼굴이나 물건 하나 둘만 크게. 칸을 넘으면 뚝 잘려 보이니 (사용자 의견) 여자친구가 긴 머리(hair-long, hair-curl)일 때도 칸 안에 다 들어가는지 봐요
export const GAMES = [
  {
    id: 'bite', name: '볼깨물기 게임', sub: '앙! 찹쌀떡 볼을 지켜라', screen: 'title', ready: true,
    pic(g, t) {
      const st = 0.22 + Math.max(0, Math.sin(t * 2.2)) * 0.26;
      g.translate(6, 4); g.scale(0.9, 0.9); // 긴 머리도 칸 안에 다 들어가게
      g.save(); g.translate(70, 60); crewHead(g, 25, { props: hair, eye: 'squeeze', mo: 'eek', t: 0, stretch: st, puff: 0.6 }); g.restore();
      g.save(); g.translate(28 - st * 10, 58); g.rotate(0.06); manHead(g, 24, { eye: 'happy', mo: 'open', fx: 0.9, t: 0 }); g.restore();
    },
  },
  {
    id: 'where', name: '어디야? 대체\u00a0언제와?', sub: '지각이다! 잔소리를 피해 뛰어라', href: 'where/', ready: true,
    pic(g, t) {
      g.save(); g.translate(40, 98); g.scale(0.82, 0.82); g.rotate(0.1); shadow(g, 0, 0, 16);
      drawMan(g, { t, moving: true, walk: t * 13, fx: 0.7 }); g.restore();
      const s = 1 + Math.sin(t * 5) * 0.05;
      g.save(); g.translate(76, 28); g.scale(s, s);
      g.beginPath(); g.moveTo(-10, 10); g.lineTo(-17, 22); g.lineTo(-2, 13); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = C.line; g.lineWidth = 2.4; g.fill(); g.stroke();
      rr(g, -22, -14, 42, 28, 13); g.fill(); g.stroke();
      g.fillStyle = '#d8455d'; g.font = '14px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('어디야', -1, 1);
      g.restore();
    },
  },
  {
    id: 'fart', name: '방구 피하기', sub: '뿡! 냄새 구름을 피해라', href: 'fart/', ready: true,
    pic(g, t) {
      g.save(); g.translate(70, 98); g.scale(0.74, 0.74); shadow(g, 0, 0, 16); drawMan(g, { t, fx: -0.6, mood: 'win' }); g.restore();
      for (let i = 0; i < 3; i++) {
        const q = (t * 0.35 + i / 3) % 1;
        g.globalAlpha = Math.min(1, q * 5, (1 - q) * 2.5) * 0.9;
        cloud(g, 44 - q * 26, 84 - q * 34 - (i % 2) * 8, 0.36 + q * 0.3, i % 2 ? '#c9e08a' : '#dceba8');
      }
      g.globalAlpha = 1;
      g.fillStyle = '#6f8a2f'; g.font = '19px Jua, sans-serif'; g.textAlign = 'center'; g.save(); g.translate(26, 30); g.rotate(-0.14 + Math.sin(t * 6) * 0.05); g.fillText('뿡!', 0, 0); g.restore();
    },
  },
  {
    id: 'lunch', name: '변덕쟁이 남자친구의 점심 메뉴를 맞춰라', pre: '변덕쟁이 남자친구의', sub: '중식이냐 아니냐, 카드를 외워라!', href: 'lunch/', ready: true,
    pic(g, t) {
      g.save(); g.translate(31, 66); manHead(g, 25, { eye: 'sparkle', mo: 'open', fx: 0.6, t: 0, blink: t % 3 < 0.12 }); g.restore();
      const line = (w) => { g.strokeStyle = C.line; g.lineWidth = w; g.stroke(); }, q = Math.min(1, Math.max(0, ((t * 0.4) % 1) * 8 - 3)) - Math.min(1, Math.max(0, ((t * 0.4) % 1) * 8 - 7)); // 카드가 뒤집혔다 돌아와요
      const card = (x, y, a, up) => {
        g.save(); g.translate(x, y); g.rotate(a); g.scale(Math.max(0.05, Math.abs(up * 2 - 1)), 1); const on = up > 0.5; rr(g, -15, -18, 30, 36, 7); g.fillStyle = on ? '#ffd5ca' : '#ff9fab'; g.fill(); line(2.4); rr(g, -11.5, -14.5, 23, 29, 4.5); g.strokeStyle = on ? '#dd4a3f' : '#ffd3d9'; g.lineWidth = 2; g.stroke();
        if (on) { g.beginPath(); g.ellipse(0, -2, 9, 3.6, 0, 0, 7); g.fillStyle = '#5a3a2c'; g.fill(); line(1.8); g.beginPath(); g.moveTo(-9, -2); g.quadraticCurveTo(-8, 8.5, 0, 8.5); g.quadraticCurveTo(8, 8.5, 9, -2); g.quadraticCurveTo(0, 4, -9, -2); g.fillStyle = '#fff'; g.fill(); line(1.8); } // 짜장면
        else { g.beginPath(); g.arc(0, 4, 8, Math.PI, 0); g.closePath(); g.fillStyle = '#fff6e4'; g.fill(); line(1.8); g.beginPath(); g.arc(0, -6, 2, 0, 7); g.fillStyle = '#ffd84d'; g.fill(); line(1.4); }
        g.restore();
      };
      card(82, 66, 0.12, 0); card(68, 30, -0.1, q);
    },
  },
  {
    id: 'clean', name: '치웠어? 안치웠어?', sub: '어지르는 남친, 치우는 여친', href: 'clean/', ready: true,
    pic(g, t) {
      const q = (t * 0.55) % 1, line = (w) => { g.strokeStyle = C.line; g.lineWidth = w; g.stroke(); };
      g.save(); g.translate(70, 97); g.scale(0.8, 0.8); shadow(g, 0, 0, 16); drawCrew(g, { t, props: hair, fx: -0.6, mood: q > 0.6 ? 'taunt' : '', puff: 0.6 }); g.restore();
      g.save(); g.translate(25, 60); manHead(g, 21, { eye: 'happy', mo: 'cat', fx: 0.6, t: 0 }); g.restore();
      const sock = (x, y, a, k) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k); g.beginPath(); g.moveTo(-5, -12); g.lineTo(5, -12); g.lineTo(5, 0); g.quadraticCurveTo(13, 2, 12, 8); g.quadraticCurveTo(10, 12, 2, 11); g.quadraticCurveTo(-6, 10, -5, 0); g.closePath(); g.fillStyle = '#9fd6c0'; g.fill(); line(2.2); g.beginPath(); g.moveTo(-4, -7); g.lineTo(4, -7); g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.stroke(); g.restore(); };
      sock(18, 90, 0.2, 0.72); sock(41, 91, -0.5, 0.62);
      if (q < 0.6) sock(34 + q * 48, 34 - Math.sin((q / 0.6) * Math.PI) * 20, q * 9, 0.8); // 양말이 휙
    },
  },
  {
    id: 'wake', name: '일어나 이 뙈지야!', sub: '7분 14초만 더 잘래~', href: 'wake/', ready: true,
    pic(g, t) {
      const on = t % 3 > 1.9, line = (w, c = C.line) => { g.strokeStyle = c; g.lineWidth = w; g.stroke(); };
      rr(g, 6, 34, 70, 48, 14); g.fillStyle = '#d3e6fb'; g.fill(); line(2.2);
      g.save(); g.translate(41, 55); g.rotate(on ? Math.sin(t * 40) * 0.05 : 0); manHead(g, 23, { eye: on ? 'squeeze' : 'closed', mo: on ? 'eek' : 'o', t: 0 }); g.restore();
      g.beginPath(); g.moveTo(3, 79); g.quadraticCurveTo(41, 70, 79, 79); g.lineTo(81, 99); g.lineTo(1, 99); g.closePath(); g.fillStyle = '#b9defb'; g.fill(); line(2.2); // 꼬마 펭귄 이불 (게임 속 이불과 같은 색)
      for (const x of [20, 62]) { g.beginPath(); g.arc(x, 77, 4.6, 0, 7); g.fillStyle = C.skin; g.fill(); line(1.8); }
      const dot = (x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
      for (const [x, hat] of [[41, '#ff8fa5'], [17, '#ffc94d'], [65, '#8fd6c2']]) { const y = x === 41 ? 88.5 : 90.5; dot(x, y - 5.6, 6.2, 4.6, hat); dot(x, y - 10.4, 1.9, 1.9, '#fff'); dot(x, y, 7.4, 6.4, '#5f86d6'); dot(x - 2.5, y + 0.6, 3.4, 3.7, '#fff'); dot(x + 2.5, y + 0.6, 3.4, 3.7, '#fff'); dot(x, y + 2.8, 4.8, 3, '#fff'); dot(x, y - 5, 7, 1.5, '#fff'); for (const d of [-1, 1]) dot(x + d * 2.7, y + 0.4, 0.95, 1.2, '#3a3350'); dot(x, y + 2.4, 1.7, 1.1, '#ffa53d'); }
      g.fillStyle = '#8d9ae0'; g.textAlign = 'center';
      if (!on) for (let i = 0; i < 2; i++) { const u = (t * 0.45 + i / 2) % 1; g.globalAlpha = Math.sin(u * Math.PI); g.font = `${11 + u * 8}px Jua, sans-serif`; g.fillText('Z', 58 + u * 14, 30 - u * 14); } g.globalAlpha = 1;
      g.save(); g.translate(82, 50 + (on ? -Math.abs(Math.sin(t * 24)) * 4 : 0)); if (on) g.rotate(Math.sin(t * 60) * 0.16); // 알람 시계
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 7, -11, 5.4, 4, s * 0.6, 0, 7); g.fillStyle = '#ffd84d'; g.fill(); line(1.8); }
      g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = '#ff7d8c'; g.fill(); line(2.2); g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fillStyle = '#fffdf7'; g.fill(); line(1.5);
      g.beginPath(); g.moveTo(0, -5); g.lineTo(0, 0); g.lineTo(3.6, 2); line(1.7); g.restore();
    },
  },
  {
    id: 'hit', name: '변덕쟁이 남자친구는 몇 번\u00a0옷을 갈아입을까?', pre: '변덕쟁이 남자친구는', sub: '다섯 명까지! 한 벌 더? 그만?', href: 'hit/', ready: true,
    pic(g, t) { // 모자를 자꾸 바꿔 써요
      const n = Math.floor(t / 1.6), q = (t / 1.6) % 1, wear = ['bear', '', 'lion', 'bunny'][n % 4], y = wear === 'bunny' ? 66 : 58;
      g.save(); g.translate(50, y - Math.sin(Math.min(1, q * 3) * Math.PI) * 5); manHead(g, wear === 'bunny' ? 27 : 32, { wear, eye: n % 2 ? 'sparkle' : 'happy', mo: 'open', t: 0 }); g.restore();
      if (q < 0.3) { g.globalAlpha = 1 - q / 0.3; for (let i = 0; i < 7; i++) { const a = i * 0.9, d = 26 + q * 60; cloud(g, 50 + Math.cos(a) * d, 54 + Math.sin(a) * d, 0.3 - q * 0.4, '#fff'); } g.globalAlpha = 1; } // 뿅
    },
  },
  {
    id: 'bed', name: '자는데 찌부해서 백룸에\u00a0가뒀어', pre: '자는데 찌부해서', sub: '침대가 좁아! 밀어서 독차지', href: 'bed/', ready: true,
    pic(g, t) { // 둘이 번갈아 밀어내요 (사용자 결정): 여자친구가 벽에 찌부됐다가, 뽀글이가 침대 끝에서 떨어질락 말락 했다가. 어떤 머리 모양이어도 칸 안에 다 들어가요
      const a = Math.tanh(3.2 * Math.sin(t * 2.1)), p = 0.5 + a / 2, wob = Math.sin(t * 17), w = 0.54 + p * 0.44, line = (l, c = C.line) => { g.strokeStyle = c; g.lineWidth = l; g.stroke(); }; // p 0: 여자친구가 찌부, 1: 뽀글이가 침대 끝
      const girl = p < 0.4, man = p > 0.6; // 지금 밀리는 사람
      rr(g, 9, 24, 67, 68, 12); g.fillStyle = '#fffdf7'; g.fill(); line(2.2); rr(g, 17, 30, 53, 40, 11); g.fillStyle = '#ffd6dd'; g.fill(); line(2); // 침대와 베개
      g.save(); g.translate(15 + 20.5 * w, 58); if (!girl) g.rotate(0.1 * p); g.scale(w * (girl ? 1 + wob * 0.02 : 1), 1.14 - p * 0.14); crewHead(g, 18, { props: hair, eye: girl ? 'squeeze' : 'happy', mo: girl ? 'eek' : 'cat', t: 0 }); g.restore();
      g.beginPath(); g.moveTo(9, 79); g.quadraticCurveTo(27, 73, 45, 78); g.quadraticCurveTo(60, 82, 72, 78); g.quadraticCurveTo(77, 77, 77, 81); g.lineTo(77, 90); g.quadraticCurveTo(77, 98, 69, 98); g.lineTo(9, 98); g.closePath(); g.fillStyle = '#bcdcfb'; g.fill(); line(2.2); // 이불
      for (const x of [27, 44, 61]) { heart(g, x, 89, 3.2); g.fillStyle = '#fff'; g.fill(); }
      g.save(); g.translate(56 + p * 20, 57 + p * 4); g.rotate(-0.08 + p * 0.38 + (man ? wob * 0.035 : 0)); manHead(g, 18.5, { eye: man ? 'scared' : 'happy', mo: man ? 'eek' : 'cat', fx: man ? 0 : -0.3, t: 0 }); g.restore();
      rr(g, 2, 8, 13, 90, 4); g.fillStyle = '#f0dc84'; g.fill(); line(2.2); g.beginPath(); for (let y = 18; y < 94; y += 13) { g.moveTo(5, y + 3); g.lineTo(8.5, y); g.lineTo(12, y + 3); } line(1.6, '#d9bb58'); // 백룸 벽
    },
  },
  {
    id: 'peek', name: '이상한거 봤어 안봤어', sub: '작은 점을 콕! 쓰레기를 휙', href: 'peek/', ready: true,
    pic(g, t) { // 눈치 보는 뽀글이와 19 화면. 살색은 뜻 없는 네모 무늬예요
      const u = t % 3.2 > 1.7, line = (w) => { g.strokeStyle = C.line; g.lineWidth = w; g.stroke(); }, skin = ['#f6c7a8', '#eeb08f', '#ffd9c2', '#e79f7f', '#f9b9a6', '#ffe6d6'];
      rr(g, 38, 8, 60, 44, 8); g.fillStyle = '#3d3f5c'; g.fill(); line(2.2);
      for (let i = 0; i < 40; i++) { g.fillStyle = skin[(i * 7 + (i % 5) * 3 + Math.floor(t * 2 + i * 0.37)) % 6]; g.fillRect(42 + (i % 8) * 6.5, 12 + ((i / 8) | 0) * 7.2, 6.8, 7.4); }
      g.beginPath(); g.arc(68, 30, 14, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#ee3f4d'; g.lineWidth = 3.6; g.stroke(); g.fillStyle = '#3a2226'; g.font = '17px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('19', 68, 31.5);
      g.save(); g.translate(36, 64); g.rotate(u ? Math.sin(t * 30) * 0.03 : 0); manHead(g, 27, { eye: u ? 'scared' : 'normal', mo: u ? 'eek' : 'o', fx: u ? -0.7 : 0.8, fy: u ? 0.2 : -0.6, t: 0 }); g.restore();
      g.save(); g.translate(77, 71); crewHead(g, 16, { props: hair, eye: u ? 'closed' : 'happy', mo: 'smile', fx: -0.7, t: 0, puff: 0.5 }); g.restore();
    },
  },
];

const $ = (s) => document.querySelector(s);
let pics = [];

// open(화면 이름), say(안내 문구)
export function initHub({ open, say }) {
  pics = GAMES.map((game) => {
    const b = document.createElement('button');
    b.className = 'gcard' + (game.ready ? '' : ' soon'); b.dataset.game = game.id;
    const cv = document.createElement('canvas'), txt = document.createElement('span'), n = document.createElement('b'), s = document.createElement('small');
    n.textContent = game.name.slice(game.pre?.length || 0).trim(); s.textContent = game.ready ? game.sub : '만드는 중이에요';
    if (game.pre) txt.append(Object.assign(document.createElement('i'), { textContent: game.pre }), ' ');
    txt.append(n, s); b.append(cv, txt);
    b.onclick = () => { if (!game.ready) say('곧 나와요! 조금만 기다려 주세요'); else if (game.href) location.href = game.href; else open(game.screen); };
    $('#games').append(b);
    return { cv, game };
  });
}

export function drawHub(view, h = []) {
  hair = h;
  const { g, dpr, vh, t } = view;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  view.drawSky();
  const vw = view.wide ? view.vw * 0.52 : view.vw;
  const s = Math.min(vw / 390, vh / (view.wide ? 420 : 720), 1.45), cx = vw / 2;
  const cards = $('#hub .stack').getBoundingClientRect().top; // 카드 바로 위에 둘을 세워요
  const y = view.wide ? vh * 0.9 : Math.min(cards - 26 * s, vh * 0.62), k = Math.min(1.75 * s, (y - 176 * s) / 88);
  cloud(g, cx, y + 20 * s, 5.2 * s); cloud(g, cx - 128 * s, y + 30 * s, 3 * s); cloud(g, cx + 122 * s, y + 28 * s, 3.1 * s);
  // 손잡고 나란히
  const sway = Math.sin(t * 1.6) * 0.03;
  if (k > 0.45) for (const [x, f] of [[-23, drawMan], [23, drawCrew]]) { // 아주 작은 화면에서는 자리가 없어서 제목만
    g.save(); g.translate(cx + x * k, y); g.scale(k, k); shadow(g, 0, 0, 16);
    g.rotate(sway); f(g, { t, ...(f === drawCrew ? { props: hair } : { wear: 'brown' }), // 뽀글이는 양복에 갈색 롱코트 (사용자 요청)
      fx: x < 0 ? 0.35 : -0.35, mood: f === drawCrew ? 'happy' : '', puff: 0.35, blink: (t * 0.9 + x) % 3 < 0.12 });
    g.restore();
  }
  // 물음표 하트
  for (let i = 0; i < 4; i++) {
    const q = (t * 0.28 + i / 4) % 1, side = i % 2 ? 1 : -1;
    const x = cx + side * (100 + (i > 1 ? 30 : 0) + Math.sin(t * 2 + i) * 5) * s, yy = y - (40 + q * 90) * s, r = (11 + (i % 3) * 2) * s;
    g.globalAlpha = Math.min(1, q * 6, (1 - q) * 3);
    heart(g, x, yy, r); g.fillStyle = i % 2 ? '#ff8a98' : '#ffb3bd'; g.fill(); g.strokeStyle = C.line; g.lineWidth = 2 * s; g.stroke();
    if (i % 2 === 0) { g.fillStyle = '#fff'; g.font = `${r * 1.15}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', x, yy - r * 0.02); }
  }
  g.globalAlpha = 1;
  // 제목
  const top = view.wide ? 44 * s : Math.max(64 * s, Math.min(vh * 0.1, y - 176 * s - 60 * s));
  view.outlined('오래 사귀는 이유를', cx, top, 37 * s, '#fff', '#fff');
  view.outlined('오래 사귀는 이유를', cx, top, 37 * s, '#ffe27a', 'rgba(0,0,0,0)');
  const L = [...'맞춰봐'], sz = 68 * s, col = ['#ff7d8c', '#ffb347', '#59c3b5'];
  const pos = L.map((_, i) => [cx + (i - 1) * 76 * s, top + 64 * s + Math.sin(t * 2.4 + i * 0.8) * 4 * s, [-0.07, 0.04, 0.08][i]]);
  g.font = `${sz}px Jua, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  const each = (fn) => L.forEach((ch, i) => { g.save(); g.translate(pos[i][0], pos[i][1]); g.rotate(pos[i][2]); fn(ch, i); g.restore(); });
  for (const [st, lw] of [['#fff', 0.42], [C.line, 0.2]]) each((ch) => { g.strokeStyle = st; g.lineWidth = sz * lw; g.strokeText(ch, 0, 0); });
  each((ch, i) => { g.fillStyle = col[i]; g.fillText(ch, 0, 0); });

  for (const { cv, game } of pics) {
    const r = cv.getBoundingClientRect();
    if (!r.width) continue;
    const w = Math.round(Math.min(r.width, r.height) * dpr);
    if (cv.width !== w) cv.width = cv.height = w;
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w); c.scale(w / 100, w / 100);
    game.pic(c, t);
  }
}
