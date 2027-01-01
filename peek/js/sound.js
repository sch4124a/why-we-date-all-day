// 살금살금 음악과 이 게임에만 있는 소리. 공용 효과음(audio.js)에 없는 것만 여기서 만들어요.
import { isMuted } from '../../js/audio.js';
let ac = null, out = null, nb = null, box = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  if (!ac) {
    ac = new AC(); out = ac.createGain(); out.gain.value = 0.7; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    box = ac.createGain(); box.gain.value = 0.4; box.connect(out);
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

// 직접 만든 까치발 음악 (4박자, 4마디 반복). 화면을 보는 동안만 나오고 휙 돌면 뚝 멈춰요. 무궁화 꽃 노래처럼요
const N = (n) => 440 * Math.pow(2, (n - 69) / 12);
const MEL = [57, 0, 60, 0, 64, 0, 60, 0, 63, 0, 60, 0, 57, 0, 0, 0, 57, 0, 60, 0, 65, 0, 64, 0, 60, 0, 59, 0, 57, 0, 0, 0, 62, 0, 65, 0, 69, 0, 65, 0, 68, 0, 65, 0, 62, 0, 0, 0, 64, 0, 63, 0, 62, 0, 59, 0, 57, 0, 56, 0, 57, 0, 69, 0];
const BASS = [45, 40, 45, 40, 45, 40, 45, 40, 50, 45, 50, 45, 40, 44, 45, 45];
let timer = null, i = 0, nextT = 0, d = 0.17;
export function tiptoe(play, fast = false) {
  d = fast ? 0.115 : 0.17; if (play === !!timer) return; clearInterval(timer); timer = null;
  if (play) { nextT = 0; timer = setInterval(sched, 50); }
}
export const rewind = () => { i = 0; };
function sched() {
  if (!ac || ac.state !== 'running') return; if (nextT < ac.currentTime) nextT = ac.currentTime + 0.03;
  while (nextT < ac.currentTime + 0.14) {
    const at = nextT - ac.currentTime, m = MEL[i % 64], b = BASS[((i % 64) / 4) | 0];
    if (!isMuted()) { if (m) { tone(N(m + 12), N(m + 12), 0.13, 0.5, at, 'triangle', box); tone(N(m + 24), N(m + 24), 0.06, 0.13, at, 'sine', box); } if (i % 4 === 0) tone(N(b), N(b), 0.2, 0.62, at, 'triangle', box); if (i % 4 === 2) hiss(5200, 6200, 0.035, 0.05, at, 2); }
    nextT += d; i++;
  }
}

export const step = (v) => { if (on()) { hiss(420 + Math.random() * 160, 240, 0.07, 0.12 + v * 0.42, 0, 1.4); if (v > 0.75 && Math.random() < 0.3) tone(230, 330, 0.12, 0.05 + v * 0.05, 0.02, 'sawtooth'); } };
export const alert = () => { if (on()) { tone(1320, 1760, 0.09, 0.34, 0, 'square'); hiss(700, 3600, 0.22, 0.4, 0.02, 0.8); } };
export const grab = () => { if (on()) { for (const k of [0, 0.05, 0.11, 0.16]) hiss(2400 + Math.random() * 2200, 1500, 0.05, 0.42, k, 1.6); hiss(600, 3000, 0.22, 0.3, 0.05, 0.8); } }; // 바스락, 휙
export const toss = () => { if (on()) { hiss(500, 2600, 0.3, 0.5, 0, 0.9); tone(330, 760, 0.3, 0.1, 0, 'sine'); } };
export const thud = () => { if (on()) { hiss(900, 400, 0.08, 0.5); tone(190, 90, 0.1, 0.3); } };
export const bonk = () => { if (on()) { hiss(1700, 600, 0.09, 0.8); tone(760, 300, 0.13, 0.5); tone(1568, 2093, 0.25, 0.16, 0.05, 'sine'); } };
let rolling = null;
export function roll(play) { if (play === !!rolling) return; clearInterval(rolling); rolling = null; if (play) rolling = setInterval(() => { if (on()) tone(150, 120, 0.05, 0.13, 0, 'triangle'); }, 62); } // 두구두구. 게이지가 움직이는 동안
export const heartbeat = (v) => { if (on()) { tone(95, 55, 0.12, 0.3 + v * 0.4, 0, 'sine'); tone(80, 48, 0.14, 0.2 + v * 0.3, 0.14, 'sine'); } };
export const stiff = () => { if (on()) { tone(240, 180, 0.08, 0.2, 0, 'square'); } };
export const itch = () => { if (on()) { tone(700, 520, 0.07, 0.16); tone(640, 480, 0.07, 0.14, 0.1); } };
export const click = () => { if (on()) { tone(1900, 160, 0.17, 0.3, 0, 'square'); hiss(3000, 900, 0.08, 0.3); } };
let typing = null;
export function type(play) { clearInterval(typing); typing = null; if (play) typing = setInterval(() => { if (on()) hiss(1700 + Math.random() * 1500, 1200, 0.035, 0.34, Math.random() * 0.03, 2); }, 85); }
export const work = () => { if (on()) [880, 1175].forEach((f, k) => tone(f, f, 0.16, 0.26, k * 0.1)); };
export const smack = () => { if (on()) { hiss(1500, 500, 0.09, 0.95, 0, 0.7); tone(420, 120, 0.12, 0.6); tone(1568, 1568, 0.3, 0.12, 0.04, 'sine'); } };
export const meow = () => { if (on()) { tone(620, 980, 0.16, 0.28); tone(980, 560, 0.3, 0.28, 0.15); } };
