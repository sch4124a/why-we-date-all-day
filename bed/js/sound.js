// 살금살금 자장가와 미는 소리. 공용 효과음(audio.js)에 없는 것만 여기서 만들어요.
import { isMuted } from '../../js/audio.js';
let ac = null, out = null, nb = null, box = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC(); out = ac.createGain(); out.gain.value = 0.7; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    box = ac.createGain(); box.gain.value = 0.36; box.connect(out);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else { nextT = 0; ac.resume().catch(() => {}); } });
const on = () => ac && ac.state === 'running' && !isMuted();
function tone(f0, f1, dur, vol, at = 0, type = 'triangle', bus = out) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(f0, f1, dur, vol, at = 0, q = 1) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur);
}

// 직접 만든 살금살금 자장가 (4박자, 8마디 반복). 막판에는 빨라져요
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 74, 0, 71, 0, 0, 0, 72, 0, 76, 0, 79, 0, 84, 0, 83, 81, 79, 0, 0, 0, 0, 0, 81, 0, 77, 0, 84, 0, 81, 0, 79, 0, 76, 0, 72, 0, 0, 0, 74, 0, 77, 0, 76, 0, 74, 0, 72, 0, 67, 0, 72, 0, 0, 0];
const BASS = [48, 55, 50, 55, 48, 52, 55, 55, 53, 57, 48, 52, 50, 55, 48, 48];
let timer = null, i = 0, nextT = 0, d = 0.17;
export function song(play, fast = false) {
  d = fast ? 0.115 : 0.17; if (play === !!timer) return; clearInterval(timer); timer = null;
  if (play) { i = 0; nextT = 0; timer = setInterval(sched, 60); }
}
function sched() {
  if (!ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.25) {
    const at = nextT - ac.currentTime, m = MEL[i % 64], b = BASS[((i % 64) / 4) | 0];
    if (!isMuted()) { if (m) { tone(N(m), N(m), 0.34, 0.3, at, 'triangle', box); tone(N(m + 12), N(m + 12), 0.2, 0.08, at, 'sine', box); } if (i % 4 === 0) tone(N(b), N(b), 0.22, 0.42, at, 'triangle', box); else if (i % 4 === 2) tone(N(b + 12), N(b + 12), 0.12, 0.16, at, 'sine', box); }
    nextT += d; i++;
  }
}

// 한 번 누를 때마다 '팍'. 내 것은 또렷하게, 상대 것은 작게. 누를수록 음이 조금씩 올라가요
export const pat = (mine, rate) => { if (!on()) return; const f = 300 + Math.min(12, rate) * 26 + Math.random() * 30; tone(f, f * 0.45, 0.07, mine ? 0.24 : 0.09); if (mine) hiss(900, 400, 0.05, 0.16, 0, 0.8); };
export const extra = () => { if (on()) { tone(1568, 1568, 0.1, 0.16, 0, 'sine'); tone(2093, 2093, 0.14, 0.13, 0.05, 'sine'); } }; // 옷이나 소품으로 한 번 더
let last = 0;
export const squeak = () => { if (!on() || ac.currentTime - last < 0.34) return; last = ac.currentTime; const f = 420 + Math.random() * 160; tone(f, f * 1.5, 0.2, 0.14, 0, 'triangle'); }; // 벽에 찌부, 침대 끝에 대롱대롱
export const poof = () => { if (on()) { tone(900, 160, 0.2, 0.34); hiss(700, 4200, 0.4, 0.4, 0.12, 0.7); [523, 494, 466].forEach((f, k) => tone(f, f * 0.97, 0.34, 0.16, 0.36 + k * 0.16, 'sine')); } }; // 백룸으로 뿅
export const fall = () => { if (on()) { tone(1100, 260, 0.4, 0.3, 0, 'sine'); hiss(180, 90, 0.3, 0.9, 0.42, 0.7); tone(130, 60, 0.28, 0.6, 0.42); } }; // 휘이이 쿵
export const cry = () => { if (on()) [0, 0.42, 0.84].forEach((at) => { tone(760, 520, 0.3, 0.15, at, 'triangle'); tone(520, 600, 0.09, 0.08, at + 0.3, 'triangle'); }); };
export const snore = () => { if (on()) { hiss(140, 260, 0.6, 0.45, 0, 2.5); hiss(900, 500, 0.5, 0.06, 0.75, 3); } };
