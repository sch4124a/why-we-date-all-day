// 방구 소리. 공용 효과음(audio.js)에 없는 것만 여기서 만들어요.
import { isMuted } from '../../js/audio.js';
let ac = null, out = null, nb = null;
export function unlock() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!ac) { ac = new AC(); setup(ac); }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
function setup(c) {
  out = c.createGain(); out.gain.value = 0.8; const k = c.createDynamicsCompressor(); out.connect(k); k.connect(c.destination);
  nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else ac.resume().catch(() => {}); });

// 입으로 부는 '푸르르' 소리: 톱니파를 잘게 떨어요. fs: 음높이가 지나가는 점들
function brr(at, dur, freqs, { vol = 0.5, cut = 900, flut = 0.5 } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(), env = ac.createGain();
  o.type = 'sawtooth'; f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 5;
  const n = Math.max(3, Math.round(dur / 0.018));
  for (let i = 0; i <= n; i++) {
    const q = i / n, p = q * (freqs.length - 1), a = Math.floor(p), b = Math.min(freqs.length - 1, a + 1), hz = freqs[a] + (freqs[b] - freqs[a]) * (p - a);
    o.frequency.setValueAtTime(hz * (0.93 + Math.random() * 0.14), t + q * dur);
    g.gain.setValueAtTime(1 - flut * Math.random(), t + q * dur);
  }
  env.gain.setValueAtTime(0.0001, t); env.gain.exponentialRampToValueAtTime(vol, t + 0.012); env.gain.setValueAtTime(vol, t + dur * 0.6); env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f); f.connect(g); g.connect(env); env.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function hiss(at, dur, f0, f1, vol, q = 0.8) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = nb; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur);
}
const FART = {
  potato: (p) => brr(0, 0.55 + p * 0.45, [105, 78, 70, 82, 120], { vol: 0.6, cut: 760, flut: 0.6 }),
  beans: () => [0, 0.11, 0.22].forEach((a, i) => brr(a, 0.085, [230 + i * 45, 290 + i * 50], { vol: 0.42, cut: 1500, flut: 0.2 })),
  egg: (p) => brr(0, 0.4 + p * 0.25, [130, 100, 92, 74], { vol: 0.55, cut: 820, flut: 0.85 }),
  soda: () => { brr(0, 0.11, [330, 620], { vol: 0.42, cut: 2200, flut: 0.1 }); hiss(0.05, 0.3, 5200, 7600, 0.16); },
  tteok: () => [0, 0.07, 0.14, 0.21, 0.28].forEach((a, i) => brr(a, 0.055, [170 + i * 14, 150 + i * 14], { vol: 0.5, cut: 1200, flut: 0.3 })),
  milk: () => brr(0, 0.34, [140, 150, 210, 330], { vol: 0.48, cut: 1100, flut: 0.25 }),
  pizza: () => { brr(0, 0.2, [190, 150], { vol: 0.5, cut: 1000, flut: 0.6 }); [0.24, 0.31, 0.38].forEach((a) => brr(a, 0.05, [240, 280], { vol: 0.34, cut: 1500, flut: 0.2 })); },
  stew: () => { hiss(0, 0.65, 900, 420, 0.3, 1.4); brr(0.5, 0.09, [90, 76], { vol: 0.12, cut: 500 }); },
};
const on = () => ac && ac.state === 'running' && !isMuted();
export const fart = (k, p = 0.6, big = 0) => { if (!on()) return; FART[k]?.(p); if (big) brr(0.02, 0.9, [70, 58, 52, 60, 84], { vol: 0.5, cut: 520, flut: 0.7 }); };
export const nom = () => { if (!on()) return; for (const a of [0, 0.13]) { hiss(a, 0.07, 1500, 900, 0.4, 1.5); brr(a, 0.05, [180, 130], { vol: 0.16, cut: 700, flut: 0 }); } };
export const rumble = () => { if (!on()) return; brr(0, 0.9, [62, 90, 58, 110, 66, 84], { vol: 0.32, cut: 330, flut: 0.35 }); };
export const wind = () => { if (on()) hiss(0, 0.7, 500, 3800, 0.45, 0.7); };
export const sniff = () => { if (!on()) return; hiss(0, 0.16, 2600, 4200, 0.25, 1.2); hiss(0.2, 0.16, 2600, 4400, 0.25, 1.2); };
export const boing = () => { if (on()) brr(0, 0.1, [200, 320], { vol: 0.14, cut: 1600, flut: 0 }); };
