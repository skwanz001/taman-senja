// Taman Senja — all sound is synthesised with WebAudio. No audio files,
// no network: a pluck for planting, a splash for watering, a chime for
// harvest, a soft pad when the day ends.
let ctx = null;
let muted = false;
let padNodes = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, when, dur, type, vol, slideTo = null) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + when);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + when + dur);
  gain.gain.setValueAtTime(0, ac.currentTime + when);
  gain.gain.linearRampToValueAtTime(vol, ac.currentTime + when + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + when);
  osc.stop(ac.currentTime + when + dur + 0.05);
}

function noise(when, dur, vol, filterFreq) {
  const ac = audio();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(vol, ac.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + when + dur);
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(ac.currentTime + when);
}

/** Play a named effect. Unknown names are silent, never an error. */
export function play(name) {
  switch (name) {
    case 'plant': tone(392, 0, 0.18, 'triangle', 0.16); tone(523, 0.07, 0.22, 'triangle', 0.12); break;
    case 'water': noise(0, 0.35, 0.22, 1400); tone(660, 0.05, 0.12, 'sine', 0.05, 440); break;
    case 'harvest': tone(523, 0, 0.16, 'triangle', 0.16); tone(659, 0.08, 0.16, 'triangle', 0.16); tone(784, 0.16, 0.3, 'triangle', 0.16); break;
    case 'compost': noise(0, 0.2, 0.14, 500); tone(220, 0.05, 0.2, 'sine', 0.1, 160); break;
    case 'squash': tone(300, 0, 0.12, 'square', 0.08, 120); break;
    case 'buy': tone(880, 0, 0.1, 'sine', 0.12); tone(1174, 0.08, 0.16, 'sine', 0.1); break;
    case 'error': tone(180, 0, 0.18, 'sawtooth', 0.06, 140); break;
    case 'day': tone(262, 0, 0.5, 'sine', 0.1); tone(330, 0.1, 0.5, 'sine', 0.08); tone(392, 0.2, 0.7, 'sine', 0.08); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.4, 'triangle', 0.15)); break;
    default: break;
  }
}

/** A quiet dusk pad that starts on the first interaction. */
export function startPad() {
  const ac = audio();
  if (!ac || muted || padNodes) return;
  const gain = ac.createGain();
  gain.gain.value = 0.035;
  gain.connect(ac.destination);
  const oscs = [130.81, 196.0, 246.94].map((freq) => {
    const osc = ac.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(gain);
    osc.start();
    return osc;
  });
  padNodes = { gain, oscs };
}

export function stopPad() {
  if (!padNodes) return;
  try { padNodes.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5); } catch { /* pad already gone */ }
  const nodes = padNodes;
  padNodes = null;
  setTimeout(() => { for (const o of nodes.oscs) { try { o.stop(); } catch { /* already stopped */ } } }, 600);
}
