// 이 게임의 소리. 전부 코드로 만들어요 (파일 다운로드 없음). 소리 켜고 끄기는 모든 게임이 같이 써요.
let ac = null, master = null, bus = null, timer = null, step = 0, nextT = 0, tempo = 150, playing = false, muted = false;
try { muted = localStorage.getItem('cheekbite:mute') === '1'; } catch { /* 무시 */ }
export const isMuted = () => muted;
export function setMuted(m) { muted = m; try { localStorage.setItem('cheekbite:mute', m ? '1' : '0'); } catch { /* 무시 */ } if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ac.currentTime, 0.02); }
export function unlock() { // 첫 터치 때 불러야 iOS에서 소리가 나요
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  if (!ac) { ac = new AC(); master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; const c = ac.createDynamicsCompressor(); master.connect(c); c.connect(ac.destination); bus = ac.createGain(); bus.gain.value = 0.24; bus.connect(master); }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else { nextT = 0; ac.resume().catch(() => {}); } });

function tone(f0, f1, dur, { type = 'triangle', vol = 0.3, at = 0, out = master } = {}) {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03);
}
let nb = null;
function noise(dur, { f = 1200, q = 1, vol = 0.25, at = 0, to = f, out = master } = {}) {
  if (!ac || ac.state !== 'running') return;
  if (!nb) { nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t); s.stop(t + dur);
}
const seq = (n, gap, dur, o) => n.forEach((f, i) => tone(f, f, dur, { ...o, at: i * gap }));

export const sfx = {
  tap: () => tone(620, 880, 0.09, { vol: 0.25 }),
  count: () => tone(520, 520, 0.16, { vol: 0.35 }),
  go: () => { tone(780, 1040, 0.35, { vol: 0.4 }); tone(1170, 1560, 0.3, { vol: 0.15, at: 0.03 }); },
  lane: () => noise(0.09, { f: 1400, to: 2600, vol: 0.13 }),
  jump: () => tone(330, 760, 0.2, { vol: 0.28 }),
  bump: () => { tone(280, 90, 0.2, { type: 'square', vol: 0.16 }); noise(0.1, { f: 300, vol: 0.4 }); tone(700, 500, 0.12, { vol: 0.16, at: 0.14 }); },
  item: () => seq([784, 988, 1319], 0.06, 0.14, { vol: 0.25 }),
  jersey: () => { seq([659, 784, 988, 1319], 0.055, 0.16, { vol: 0.24 }); noise(0.25, { f: 3000, to: 7000, vol: 0.08 }); },
  flower: () => seq([1047, 1319, 1568, 2093], 0.08, 0.3, { type: 'sine', vol: 0.18 }),
  send: () => { tone(880, 1320, 0.1, { type: 'sine', vol: 0.24 }); noise(0.2, { f: 900, to: 2600, vol: 0.1, at: 0.05 }); },
  nag: () => { for (const a of [0, 0.13, 0.26]) tone(1175, 1175, 0.09, { type: 'square', vol: 0.09, at: a }); tone(400, 260, 0.25, { vol: 0.2, at: 0.36 }); }, // 띠링띠링
  wave: () => { for (let i = 0; i < 4; i++) tone(i % 2 ? 660 : 880, i % 2 ? 660 : 880, 0.11, { type: 'sawtooth', vol: 0.12, at: i * 0.11 }); noise(0.5, { f: 200, to: 90, vol: 0.4, at: 0.1 }); },
  boom: () => { tone(200, 50, 0.4, { type: 'square', vol: 0.18 }); noise(0.3, { f: 160, vol: 0.5 }); },
  dodge: () => noise(0.14, { f: 2200, to: 4800, vol: 0.12 }),
  mute: () => seq([1319, 1568, 1319], 0.1, 0.12, { type: 'sine', vol: 0.14 }),
  door: () => { for (let i = 0; i < 5; i++) tone(1568, 1568, 0.07, { type: 'sine', vol: 0.12, at: i * 0.14 }); },
  board: () => { seq([523, 659, 784, 1047], 0.07, 0.2, { vol: 0.28 }); noise(0.35, { f: 700, to: 250, vol: 0.2, at: 0.3 }); },
  miss: () => { seq([494, 440, 392], 0.16, 0.26, { vol: 0.24 }); noise(0.9, { f: 400, to: 120, vol: 0.18 }); },
  hide: () => seq([330, 349, 330, 311, 330], 0.13, 0.14, { vol: 0.22 }),
  pick: () => tone(520, 700, 0.1, { vol: 0.25 }),
  drum: () => { for (let i = 0; i < 11; i++) noise(0.05, { f: 220, vol: 0.16 + i * 0.02, at: i * 0.055 }); },
  caught: () => { tone(988, 1480, 0.25, { type: 'square', vol: 0.12 }); tone(300, 120, 0.4, { vol: 0.3, at: 0.25 }); },
  safe: () => seq([659, 784, 988], 0.09, 0.2, { type: 'sine', vol: 0.26 }),
  tick: () => tone(1320, 1320, 0.05, { type: 'square', vol: 0.05 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, f, 0.24, { vol: 0.3, at: [0, 0.12, 0.24, 0.36, 0.52, 0.64][i] })),
  lose: () => seq([523, 494, 466, 392], 0.2, 0.3, { vol: 0.26 }),
};

// 허겁지겁 달리는 배경음악 (8마디 반복)
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const MEL = [
  69, 0, 72, 76, 0, 76, 74, 72, 74, 0, 76, 74, 0, 72, 71, 0, 69, 0, 72, 76, 0, 76, 77, 76, 74, 72, 71, 72, 74, 0, 0, 0,
  77, 0, 76, 77, 0, 81, 79, 77, 76, 0, 74, 76, 0, 79, 77, 76, 74, 0, 72, 74, 0, 77, 76, 74, 76, 0, 71, 0, 76, 0, 0, 0,
];
const CH = [[45, 57, 60], [43, 55, 59], [45, 57, 60], [40, 56, 59], [41, 57, 60], [43, 55, 60], [38, 53, 57], [40, 56, 59]];
function sched() {
  if (!playing || !ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.25) {
    const d = 60 / tempo / 2, i = step % MEL.length, at = nextT - ac.currentTime, c = CH[(i / 8) | 0];
    if (MEL[i]) { tone(N(MEL[i]), N(MEL[i]), d * 1.3, { vol: 0.5, at, out: bus }); tone(N(MEL[i] + 12), N(MEL[i] + 12), d * 0.5, { type: 'sine', vol: 0.12, at, out: bus }); }
    if (i % 2 === 0) tone(N(c[0] + (i % 4 ? 7 : 0)), N(c[0] + (i % 4 ? 7 : 0)), d * 1.1, { vol: 0.66, at, out: bus });
    else { for (const k of [1, 2]) tone(N(c[k]), N(c[k]), d * 0.55, { vol: 0.24, at, out: bus }); noise(0.04, { f: 6000, vol: 0.12, at, out: bus }); }
    nextT += d; step++;
  }
}
export function music(on, fast = false) { tempo = fast ? 188 : 150; if (on === playing) return; playing = on; clearInterval(timer); if (on) { step = 0; nextT = 0; timer = setInterval(sched, 60); } }
export const buzz = (p) => { if (!muted) navigator.vibrate?.(p); };
