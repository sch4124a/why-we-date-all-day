// 첫 화면: 게임 고르기. 새 게임은 아래 GAMES에 한 줄 더하면 카드가 생겨요.
import { C, cloud, shadow, heart, rr, manHead, crewHead, drawMan, drawCrew } from './art.js';

export const SITE = '오래 사귀는 이유를 맞춰봐';

// id: 기록과 접속 채널에서 게임을 구분하는 이름 (한 번 정하면 바꾸지 않기)
// screen: 이 페이지 안의 화면 / href: 별도 폴더의 게임
// ready: false면 '만드는 중'으로 보이고 열리지 않아요
// pic(g, t): 100×100 칸에 그리는 카드 그림
export const GAMES = [
  {
    id: 'bite', name: '볼깨물기 게임', sub: '앙! 찹쌀떡 볼을 지켜라', screen: 'title', ready: true,
    pic(g, t) {
      const st = 0.22 + Math.max(0, Math.sin(t * 2.2)) * 0.26;
      g.save(); g.translate(70, 60); crewHead(g, 25, { eye: 'squeeze', mo: 'eek', t: 0, stretch: st, puff: 0.6 }); g.restore();
      g.save(); g.translate(28 - st * 10, 58); g.rotate(0.06); manHead(g, 24, { eye: 'happy', mo: 'open', fx: 0.9, t: 0 }); g.restore();
    },
  },
  {
    id: 'where', name: '어디야? 대체 언제와?', sub: '지각이다! 잔소리를 피해 뛰어라', href: 'where/', ready: false,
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
];

const $ = (s) => document.querySelector(s);
let pics = [];

// open(화면 이름), say(안내 문구)
export function initHub({ open, say }) {
  pics = GAMES.map((game) => {
    const b = document.createElement('button');
    b.className = 'gcard' + (game.ready ? '' : ' soon'); b.dataset.game = game.id;
    const cv = document.createElement('canvas'), txt = document.createElement('span'), n = document.createElement('b'), s = document.createElement('small');
    n.textContent = game.name; s.textContent = game.ready ? game.sub : '열심히 만드는 중이에요';
    txt.append(n, s); b.append(cv, txt);
    b.onclick = () => { if (!game.ready) say('곧 나와요! 조금만 기다려 주세요'); else if (game.href) location.href = game.href; else open(game.screen); };
    $('#games').append(b);
    return { cv, game };
  });
}

export function drawHub(view) {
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
  for (const [x, f] of [[-23, drawMan], [23, drawCrew]]) {
    g.save(); g.translate(cx + x * k, y); g.scale(k, k); shadow(g, 0, 0, 16);
    g.rotate(sway); f(g, { t, fx: x < 0 ? 0.35 : -0.35, mood: f === drawCrew ? 'happy' : '', puff: 0.35, blink: (t * 0.9 + x) % 3 < 0.12 });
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
    const w = Math.round(r.width * dpr);
    if (cv.width !== w) cv.width = cv.height = w;
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, w); c.scale(w / 100, w / 100);
    game.pic(c, t);
  }
}
