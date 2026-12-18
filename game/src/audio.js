// audio.js — tiny WebAudio synth: card snaps, hits, combo chimes. No audio files.

let ctx = null;
let muted = false;

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

function ac() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.16, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game */ }
}

function noise(dur, gain = 0.12, delay = 0) {
  if (muted) return;
  try {
    const a = ac(), t = a.currentTime + delay;
    const buf = a.createBuffer(1, a.sampleRate * dur, a.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const src = a.createBufferSource(); src.buffer = buf;
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1600;
    const g = a.createGain(); g.gain.value = gain;
    src.connect(f).connect(g).connect(a.destination);
    src.start(t);
  } catch { /* ignore */ }
}

export const sfx = {
  play() { noise(0.09, 0.14); tone(520, 0.09, 'triangle', 0.08, 760); },
  hit(big = false) { tone(big ? 90 : 130, 0.22, 'sine', 0.28, 45); noise(0.14, 0.16); },
  shield() { tone(880, 0.16, 'sine', 0.1, 1240); },
  heal() { tone(660, 0.18, 'sine', 0.1); tone(990, 0.22, 'sine', 0.1, null, 0.09); },
  combo(n) { [660, 880, 1100, 1320].slice(0, 1 + n).forEach((f, i) => tone(f, 0.16, 'triangle', 0.13, null, i * 0.07)); },
  turn() { tone(440, 0.1, 'triangle', 0.08, 560); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.16, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'sine', 0.15, null, i * 0.15)); },
};
