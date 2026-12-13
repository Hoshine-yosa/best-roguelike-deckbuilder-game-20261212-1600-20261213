// Synthesized sound: every noise in the tower is a struck bell, a plucked
// rope or floodwater, generated with WebAudio. No audio files at all.
// Bells are inharmonic partial stacks (1, 2.76, 5.4, 8.9) with a fast
// attack and a long bronze decay, which reads instantly as "bell".

let ctx = null;
let master = null;
let muted = false;
let ambientNodes = null;
let activeVoices = 0;
let noiseBuffer = null;
const MAX_VOICES = 36;

export function audioMuted() { return muted; }
export function setMuted(value) {
  muted = !!value;
  if (master) master.gain.value = muted ? 0 : 0.5;
  if (!muted) startAmbient();
  return muted;
}

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try { ctx = new AC(); } catch { return null; }
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

// Called from real user gestures. Resuming is fire-and-forget: on
// systems with no audio device the promise may never settle, and the
// game must never wait on sound. While the context is not actually
// running we create no nodes at all — a suspended context never
// retires scheduled oscillators, so piling them up can stall a page.
export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') { try { c.resume(); } catch { /* silence is fine */ } }
}

function audioReady() {
  return !muted && ctx && ctx.state === 'running' && activeVoices < MAX_VOICES;
}

function bellTone(freq, seconds, gain, when) {
  if (!audioReady()) return;
  const t0 = ctx.currentTime + (when || 0);
  const partials = [[1, 1], [2.76, 0.55], [5.4, 0.28], [8.9, 0.12]];
  for (const [ratio, amp] of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * ratio;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain * amp, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(g); g.connect(master);
    activeVoices++;
    osc.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
    osc.start(t0); osc.stop(t0 + seconds + 0.05);
  }
}

function noiseBurst(seconds, gain, filterFreq, type) {
  if (!audioReady()) return;
  if (!noiseBuffer) {
    const len = Math.floor(ctx.sampleRate * 0.6);
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer;
  const filter = ctx.createBiquadFilter();
  filter.type = type || 'bandpass'; filter.frequency.value = filterFreq; filter.Q.value = 0.9;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
  src.connect(filter); filter.connect(g); g.connect(master);
  activeVoices++;
  src.onended = () => { activeVoices = Math.max(0, activeVoices - 1); };
  src.start();
  src.stop(ctx.currentTime + seconds + 0.02);
}

// A minor pentatonic ladder so random chimes always harmonize.
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 880];
let scaleStep = 3;
function nextNote(up) {
  scaleStep = Math.max(0, Math.min(SCALE.length - 1, scaleStep + (up ? 1 : -1)));
  return SCALE[scaleStep];
}

export const sfx = {
  cardPlay() { bellTone(nextNote(true), 1.1, 0.16); noiseBurst(0.08, 0.05, 2400, 'highpass'); },
  cardDraw() { noiseBurst(0.06, 0.04, 1800, 'highpass'); },
  hit() { noiseBurst(0.14, 0.22, 700, 'lowpass'); bellTone(196, 0.7, 0.14); },
  bigHit() { noiseBurst(0.25, 0.3, 420, 'lowpass'); bellTone(130.81, 1.6, 0.26); bellTone(196, 1.2, 0.16, 0.03); },
  block() { bellTone(523.25, 0.8, 0.12); bellTone(784, 0.6, 0.07, 0.02); },
  hurt() { bellTone(164.81, 1.0, 0.2); noiseBurst(0.18, 0.18, 500, 'lowpass'); },
  echo() { bellTone(659.25, 0.9, 0.12); bellTone(659.25, 0.9, 0.07, 0.16); bellTone(659.25, 0.9, 0.04, 0.32); },
  downbeat() { bellTone(110, 1.8, 0.28); bellTone(220, 1.4, 0.18, 0.02); bellTone(440, 1.0, 0.1, 0.05); },
  gold() { bellTone(1318.5, 0.5, 0.1); bellTone(1568, 0.6, 0.08, 0.07); },
  heal() { bellTone(392, 1.2, 0.12); bellTone(523.25, 1.2, 0.12, 0.12); bellTone(659.25, 1.4, 0.1, 0.24); },
  victory() { [261.63, 329.63, 392, 523.25, 659.25].forEach((f, i) => bellTone(f, 2.2, 0.16, i * 0.16)); },
  defeat() { [392, 329.63, 261.63, 196].forEach((f, i) => bellTone(f, 2.4, 0.16, i * 0.3)); },
  click() { bellTone(880, 0.35, 0.05); },
  enemyDie() { noiseBurst(0.4, 0.2, 900, 'bandpass'); bellTone(146.83, 1.4, 0.16, 0.05); },
  splash() { noiseBurst(0.5, 0.12, 600, 'lowpass'); },
};

// A low drone + slow water noise under everything, started on first input.
export function startAmbient() {
  if (!ensureContext() || ambientNodes || ctx.state !== 'running') return;
  const drone = ctx.createOscillator();
  drone.type = 'sine'; drone.frequency.value = 55;
  const drone2 = ctx.createOscillator();
  drone2.type = 'triangle'; drone2.frequency.value = 82.41;
  const g = ctx.createGain(); g.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain); lfoGain.connect(g.gain);
  drone.connect(g); drone2.connect(g); g.connect(master);
  drone.start(); drone2.start(); lfo.start();
  ambientNodes = { drone, drone2, g, lfo };
}
