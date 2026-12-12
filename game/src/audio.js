// Tiny WebAudio synth: card snaps, hits, coins, a soft gamelan-ish pluck loop. No audio files.
let ctx = null;
let muted = false;
let musicTimer = null;

export function setMuted(value) {
  muted = value;
  if (muted) stopMusic();
}
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.14, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur = 0.12, gain = 0.08, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  card() { noise(0.07, 0.05); tone(620, 0.08, 'triangle', 0.06, 880); },
  hit() { noise(0.1, 0.11); tone(160, 0.16, 'square', 0.07, 70); },
  hurt() { tone(220, 0.22, 'sawtooth', 0.08, 110); },
  block() { tone(340, 0.12, 'triangle', 0.09, 240); noise(0.05, 0.04); },
  burn() { noise(0.25, 0.07); tone(520, 0.2, 'sine', 0.05, 900); },
  coin() { tone(1180, 0.09, 'sine', 0.08); tone(1560, 0.14, 'sine', 0.08, null, 0.07); },
  heal() { tone(523, 0.18, 'sine', 0.08); tone(784, 0.24, 'sine', 0.08, null, 0.1); },
  death() { tone(392, 0.3, 'triangle', 0.1, 98); noise(0.3, 0.06, 0.05); },
  victory() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.1, null, i * 0.13)); },
  defeat() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.09, null, i * 0.18)); },
  click() { tone(740, 0.05, 'triangle', 0.05); },
  turn() { tone(440, 0.1, 'triangle', 0.06, 660); },
};

const SCALE = [262, 294, 330, 392, 440, 523, 587];
export function startMusic() {
  if (muted || musicTimer) return;
  let step = 0;
  musicTimer = setInterval(() => {
    if (muted) return;
    const note = SCALE[(step * 3 + Math.floor(step / 4)) % SCALE.length];
    tone(note, 0.7, 'sine', 0.028);
    if (step % 4 === 0) tone(131, 1.4, 'sine', 0.035);
    if (step % 8 === 6) tone(note * 2, 0.4, 'triangle', 0.016);
    step++;
  }, 620);
}
export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
