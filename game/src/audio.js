// audio.js — one job: WebAudio synth sounds (no audio files, no network).
let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ac() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol = 0.15, lowpass = 1200, delay = 0) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lowpass;
  const g = c.createGain(); g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(t0);
}

export const sfx = {
  click() { tone(660, 0.06, 'square', 0.05); },
  place() { tone(220, 0.09, 'triangle', 0.12, 140); noise(0.05, 0.05, 900); },
  snap() { noise(0.18, 0.2, 700); tone(90, 0.2, 'sawtooth', 0.1, 50); },
  boom() { noise(0.5, 0.3, 500); tone(70, 0.45, 'sine', 0.25, 30); },
  thud() { tone(120, 0.12, 'sine', 0.12, 60); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, null, i * 0.11)); },
  lose() { [330, 262, 196].forEach((f, i) => tone(f, 0.25, 'sawtooth', 0.08, null, i * 0.14)); },
  launch() { tone(180, 0.3, 'sawtooth', 0.1, 520); },
  pin() { tone(880, 0.07, 'square', 0.07); tone(1320, 0.07, 'square', 0.05, null, 0.06); },
};
