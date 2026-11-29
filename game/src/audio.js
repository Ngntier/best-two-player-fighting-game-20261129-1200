// Synthesised sound effects and a quiet ambient loop, all WebAudio oscillators and
// filtered noise — no audio files, no network. Created lazily on the first user
// gesture so browsers allow it; silent until then.
let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;

function ensure() {
  if (ctx) return ctx;
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return null;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
  startMusic();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t);
}

export const sfx = {
  jab() { noise(0.08, 0.5, 2400); tone(180, 0.08, 'square', 0.22, 90); },
  heavy() { noise(0.14, 0.7, 1600); tone(120, 0.16, 'square', 0.3, 55); },
  kick() { noise(0.12, 0.6, 1200); tone(150, 0.12, 'triangle', 0.3, 60); },
  block() { tone(620, 0.07, 'square', 0.18, 480); noise(0.05, 0.25, 5000); },
  special() { noise(0.35, 0.6, 900); tone(220, 0.35, 'sawtooth', 0.2, 880); },
  jump() { tone(280, 0.12, 'sine', 0.15, 520); },
  dash() { noise(0.1, 0.3, 3000); },
  ko() { noise(0.6, 0.9, 700); tone(70, 0.6, 'sine', 0.5, 30); },
  bell() { tone(880, 0.5, 'sine', 0.3); tone(1318, 0.45, 'sine', 0.18); },
  select() { tone(520, 0.08, 'triangle', 0.25, 780); },
  round() { tone(440, 0.12, 'square', 0.2); tone(660, 0.2, 'square', 0.2); },
};

// A slow pentatonic pad loop, one soft note every 1.4 s, so the arena hums without
// ever sounding like a tune from another game.
const SCALE = [220, 261.63, 293.66, 329.63, 392, 440];
let musicStep = 0;
function startMusic() {
  if (!ctx || musicTimer !== null) return;
  musicTimer = window.setInterval(() => {
    if (muted || !ctx) return;
    const note = SCALE[musicStep % SCALE.length];
    musicStep += 1;
    tone(note, 1.2, 'sine', 0.05);
    if (musicStep % 4 === 0) tone(note / 2, 1.4, 'triangle', 0.04);
  }, 1400);
}
