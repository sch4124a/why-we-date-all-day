// 소리도 전부 코드로 만들어요. 파일 다운로드 없음.
let ac = null, master = null, musicBus = null, timer = null, step = 0, nextT = 0, tempo = 132, playing = false;
let muted = false;
try { muted = localStorage.getItem('cheekbite:mute') === '1'; } catch { /* 무시 */ }

export const isMuted = () => muted;
export function setMuted(m) {
  muted = m;
  try { localStorage.setItem('cheekbite:mute', m ? '1' : '0'); } catch { /* 무시 */ }
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ac.currentTime, 0.02);
}
// 첫 터치 때 불러야 iOS에서 소리가 나요
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85;
    const comp = ac.createDynamicsCompressor();
    master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = 0.26; musicBus.connect(master);
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => {
  if (!ac) return;
  if (document.hidden) ac.suspend().catch(() => {}); else { nextT = 0; ac.resume().catch(() => {}); }
});

function tone(f0, f1, dur, { type = 'sine', vol = 0.3, at = 0, bus = master, attack = 0.006 } = {}) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.03);
}
let nbuf = null;
function noise(dur, { f = 1200, q = 1, vol = 0.25, at = 0, to = f } = {}) {
  if (!ac || ac.state !== 'running') return;
  if (!nbuf) { nbuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nbuf; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(master);
  s.start(t); s.stop(t + dur);
}

export const sfx = {
  tap: () => tone(620, 880, 0.09, { type: 'triangle', vol: 0.25 }),
  count: () => tone(520, 520, 0.16, { type: 'triangle', vol: 0.35 }),
  go: () => { tone(780, 1040, 0.35, { type: 'triangle', vol: 0.4 }); tone(1170, 1560, 0.3, { vol: 0.15, at: 0.03 }); },
  dashM: () => { noise(0.25, { f: 500, to: 2200, vol: 0.3 }); tone(240, 520, 0.2, { type: 'triangle', vol: 0.22 }); },
  dashC: () => { noise(0.2, { f: 1800, to: 4200, vol: 0.18 }); tone(700, 1300, 0.16, { vol: 0.2 }); },
  bonk: () => { tone(300, 90, 0.18, { type: 'square', vol: 0.18 }); noise(0.1, { f: 300, vol: 0.4 }); },
  chomp: () => { noise(0.07, { f: 900, vol: 0.5 }); tone(420, 160, 0.13, { type: 'triangle', vol: 0.45 }); },
  stretch: () => { tone(260, 720, 0.8, { type: 'triangle', vol: 0.22, at: 0.12 }); },
  pop: () => { tone(1100, 240, 0.16, { type: 'triangle', vol: 0.45 }); noise(0.05, { f: 2400, vol: 0.4 }); },
  squeak: () => { tone(900, 1500, 0.1, { vol: 0.2 }); tone(1500, 1000, 0.14, { vol: 0.18, at: 0.1 }); },
  item: () => [784, 988, 1319].forEach((f, i) => tone(f, f, 0.14, { type: 'triangle', vol: 0.25, at: i * 0.06 })),
  mochi: () => { tone(320, 190, 0.22, { type: 'triangle', vol: 0.4 }); tone(190, 340, 0.2, { type: 'triangle', vol: 0.3, at: 0.18 }); },
  ding: () => { tone(988, 988, 0.6, { vol: 0.3 }); tone(784, 784, 0.8, { vol: 0.28, at: 0.32 }); },
  tram: () => [0, 0.2].forEach((at) => { tone(1568, 1568, 0.5, { vol: 0.24, at }); tone(3136, 3136, 0.25, { vol: 0.07, at }); }), // 딩딩!
  snow: () => [1319, 1568, 1976, 2637].forEach((f, i) => tone(f, f, 0.5, { vol: 0.13, at: i * 0.11 })),
  dress: () => [659, 784, 988, 1319, 1568].forEach((f, i) => tone(f, f * 1.02, 0.16, { type: 'triangle', vol: 0.24, at: i * 0.05 })),
  grow: () => tone(180, 620, 0.5, { type: 'triangle', vol: 0.34 }),
  shrink: () => tone(1200, 420, 0.42, { type: 'triangle', vol: 0.26 }),
  bubble: () => [420, 560, 760].forEach((f, i) => tone(f, f * 1.8, 0.13, { vol: 0.26, at: i * 0.09 })),
  slip: () => { tone(1300, 260, 0.55, { vol: 0.26 }); tone(200, 110, 0.12, { type: 'triangle', vol: 0.4, at: 0.5 }); },
  boing: () => { tone(150, 520, 0.12, { type: 'triangle', vol: 0.45 }); tone(520, 210, 0.16, { type: 'triangle', vol: 0.36, at: 0.12 }); tone(210, 380, 0.16, { type: 'triangle', vol: 0.24, at: 0.28 }); },
  rumble: () => noise(1.6, { f: 90, to: 140, q: 0.6, vol: 0.5 }),
  tick: () => tone(1320, 1320, 0.05, { type: 'square', vol: 0.05 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.22, { type: 'triangle', vol: 0.3, at: [0, 0.12, 0.24, 0.36, 0.52, 0.64][i] })),
  lose: () => [523, 494, 466, 392].forEach((f, i) => tone(f, f * 0.98, 0.3, { type: 'triangle', vol: 0.26, at: i * 0.2 })),
};

// 통통 튀는 배경음악 (8마디 반복)
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  plane: {
    mel: [
      76, 0, 79, 0, 84, 0, 79, 76, 77, 0, 81, 0, 79, 0, 0, 0,
      74, 0, 77, 0, 81, 0, 77, 74, 76, 0, 79, 0, 76, 0, 0, 0,
      76, 0, 79, 0, 84, 0, 88, 0, 86, 84, 81, 0, 84, 0, 0, 0,
      81, 0, 79, 0, 77, 0, 74, 0, 72, 0, 76, 79, 84, 0, 0, 0,
    ],
    bass: [48, 55, 53, 57, 50, 57, 48, 55, 48, 52, 53, 57, 55, 53, 48, 48],
  },
  campus: { // 행진하듯 씩씩하게
    mel: [
      79, 0, 79, 81, 79, 0, 76, 0, 77, 0, 79, 0, 74, 0, 0, 0,
      77, 0, 77, 79, 77, 0, 74, 0, 76, 0, 77, 0, 72, 0, 0, 0,
      79, 0, 84, 0, 83, 81, 79, 0, 81, 0, 86, 0, 84, 0, 81, 0,
      79, 81, 79, 77, 76, 0, 74, 0, 72, 0, 79, 0, 84, 0, 0, 0,
    ],
    bass: [48, 52, 53, 55, 50, 55, 48, 48, 48, 52, 53, 50, 55, 53, 55, 48],
  },
  market: { // 다섯 음으로 만든 밤거리 느낌
    mel: [
      81, 0, 84, 86, 88, 0, 86, 84, 81, 0, 79, 0, 81, 0, 0, 0,
      76, 0, 79, 81, 84, 0, 81, 79, 76, 0, 74, 0, 76, 0, 0, 0,
      81, 0, 84, 86, 88, 0, 91, 0, 88, 86, 84, 0, 86, 0, 0, 0,
      84, 0, 81, 0, 79, 81, 76, 0, 74, 76, 79, 0, 81, 0, 0, 0,
    ],
    bass: [45, 52, 53, 52, 48, 55, 45, 52, 45, 52, 53, 55, 50, 52, 45, 45],
    minor: true,
  },
};
let song = SONGS.plane;
function sched() {
  if (!playing || !ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.25) {
    const d = 60 / tempo / 2, i = step % song.mel.length, at = nextT - ac.currentTime;
    if (song.mel[i]) { tone(N(song.mel[i]), N(song.mel[i]), d * 1.5, { type: 'triangle', vol: 0.5, at, bus: musicBus }); tone(N(song.mel[i] + 12), N(song.mel[i] + 12), d * 0.6, { vol: 0.12, at, bus: musicBus }); }
    const b = song.bass[(i / 4) | 0], third = song.minor && b % 12 !== 5 && b % 12 !== 0 && b % 12 !== 7 ? 15 : 16;
    if (i % 4 === 0) tone(N(b), N(b), d * 1.8, { type: 'triangle', vol: 0.7, at, bus: musicBus });
    if (i % 4 === 2) { tone(N(b + 12), N(b + 12), d, { type: 'triangle', vol: 0.3, at, bus: musicBus }); tone(N(b + third), N(b + third), d, { type: 'triangle', vol: 0.25, at, bus: musicBus }); }
    nextT += d; step++;
  }
}
export function music(on, fast = false, map = 'plane') {
  tempo = fast ? 168 : 132;
  song = SONGS[map] || SONGS.plane;
  if (on === playing) return;
  playing = on;
  clearInterval(timer);
  if (on) { step = 0; nextT = 0; timer = setInterval(sched, 60); }
}
export const buzz = (p) => { if (!muted) navigator.vibrate?.(p); };
