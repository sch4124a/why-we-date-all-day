// 자장가와 깨우는 소리. 공용 효과음(audio.js)에 없는 것만 여기서 만들어요.
import { isMuted } from '../../js/audio.js';
let ac = null, out = null, nb = null, box = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC(); out = ac.createGain(); out.gain.value = 0.7; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    box = ac.createGain(); box.gain.value = 0.42; box.connect(out);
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

// 직접 만든 오르골 자장가 (3박자, 8마디 반복). 마지막 10초에는 빨라져요
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [76, 0, 79, 84, 0, 0, 83, 0, 79, 76, 0, 0, 74, 0, 77, 81, 0, 0, 79, 0, 0, 0, 0, 0, 76, 0, 79, 88, 0, 86, 84, 0, 81, 77, 0, 0, 79, 0, 76, 74, 0, 79, 72, 0, 0, 0, 0, 0];
const BASS = [48, 52, 50, 55, 48, 53, 55, 48];
let timer = null, i = 0, nextT = 0, d = 0.21;
export function lullaby(play, fast = false) {
  d = fast ? 0.12 : 0.21;
  if (play === !!timer) return; clearInterval(timer); timer = null;
  if (play) { i = 0; nextT = 0; timer = setInterval(sched, 60); }
}
function sched() {
  if (!ac || ac.state !== 'running') return;
  if (nextT < ac.currentTime) nextT = ac.currentTime + 0.05;
  while (nextT < ac.currentTime + 0.25) {
    const at = nextT - ac.currentTime, m = MEL[i % 48], b = BASS[((i % 48) / 6) | 0];
    if (!isMuted()) { if (m) { tone(N(m), N(m), 0.9, 0.34, at, 'sine', box); tone(N(m + 12), N(m + 12), 0.5, 0.1, at, 'sine', box); } if (i % 6 === 0) tone(N(b), N(b), 0.8, 0.4, at, 'triangle', box); else if (i % 2 === 0) tone(N(b + (i % 6 === 2 ? 7 : 16)), N(b + (i % 6 === 2 ? 7 : 16)), 0.5, 0.16, at, 'sine', box); }
    nextT += d; i++;
  }
}

let lastG = 0;
export const giggle = () => { if (!on() || ac.currentTime - lastG < 0.17) return; lastG = ac.currentTime; const f = 640 + Math.random() * 380; tone(f, f * 1.35, 0.08, 0.2); hiss(2200, 3400, 0.05, 0.1); };
export const rustle = () => { if (on()) { hiss(900, 500, 0.2, 0.3, 0, 0.8); hiss(700, 1100, 0.16, 0.22, 0.12, 0.8); } };
export const hug = () => { if (on()) { tone(240, 420, 0.16, 0.36); [659, 784, 988].forEach((f, k) => tone(f, f, 0.2, 0.2, 0.12 + k * 0.08, 'sine')); } };
export const yank = () => { if (on()) { hiss(500, 4200, 0.34, 0.6, 0, 0.7); tone(300, 1200, 0.26, 0.34, 0, 'sawtooth'); } };
export const wind = () => { if (on()) { tone(330, 330, 0.14, 0.26); tone(392, 392, 0.14, 0.28, 0.34); } };
export const ring = () => { if (on()) for (let k = 0; k < 7; k++) { tone(1980, 1980, 0.05, 0.2, k * 0.085, 'square'); tone(2480, 2480, 0.05, 0.13, k * 0.085 + 0.04, 'square'); } };
export const card = () => { if (on()) { hiss(1800, 3200, 0.07, 0.26); tone(880, 988, 0.1, 0.2, 0.02); } };
export const right = () => { if (on()) [784, 988, 1175, 1568].forEach((f, k) => tone(f, f, 0.24, 0.3, k * 0.1)); };
export const wrong = () => { if (on()) { tone(1320, 1320, 0.5, 0.34, 0, 'triangle'); tone(196, 150, 0.4, 0.3, 0.1, 'sawtooth'); } };
export const snore = () => { if (on()) { hiss(140, 260, 0.6, 0.5, 0, 2.5); hiss(900, 500, 0.5, 0.07, 0.75, 3); } };
export const meow = () => { if (on()) { tone(620, 980, 0.16, 0.24); tone(980, 560, 0.3, 0.24, 0.15); } };
export const up = () => { if (on()) { tone(260, 1050, 0.3, 0.4); hiss(600, 3000, 0.25, 0.3); [1047, 1319, 1568].forEach((f, k) => tone(f, f, 0.2, 0.24, 0.32 + k * 0.08)); } };
