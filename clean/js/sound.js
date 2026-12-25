// 던지고 치우는 소리. 공용 효과음(audio.js)에 없는 것만 여기서 만들어요.
import { isMuted } from '../../js/audio.js';
let ac = null, out = null, nb = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) {
    ac = new AC(); out = ac.createGain(); out.gain.value = 0.7; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination);
    nb = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });
const on = () => ac && ac.state === 'running' && !isMuted();
function tone(f0, f1, dur, vol, at = 0, type = 'triangle') {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(f0, f1, dur, vol, at = 0, q = 1) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur);
}
const UP = [523, 587, 659, 698, 784, 880, 988, 1047, 1175, 1319]; // 모을수록 도레미가 올라가요
export const pick = (n) => { if (on()) { tone(UP[Math.min(n, 10) - 1] || 523, (UP[Math.min(n, 10) - 1] || 523) * 1.03, 0.13, 0.3); hiss(2400, 3600, 0.05, 0.12); } };
export const toss = () => { if (on()) { hiss(700, 2600, 0.16, 0.26); tone(420, 210, 0.12, 0.2, 0.3); } };
export const yell = () => { if (on()) { tone(520, 620, 0.1, 0.3, 0, 'sawtooth'); tone(620, 700, 0.1, 0.3, 0.11, 'sawtooth'); tone(700, 1250, 0.24, 0.3, 0.22, 'sawtooth'); } }; // 치 웠 어↗?
