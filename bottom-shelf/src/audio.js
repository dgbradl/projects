// Tiny WebAudio synth: UI blips, a generative jukebox loop and crowd murmur.
// No samples — every sound is an oscillator or filtered noise.

let ac = null, master = null, musicGain = null, crowdGain = null, crowdSrc = null;
let muted = false, musicOn = false, nextBeat = 0, beat = 0, timer = null, seed = 1;

const SCALE = [0, 3, 5, 7, 10, 12, 15, 17];
const PROG = [0, 0, 5, 3, 0, 7, 5, 0];

function ensure() {
  if (ac) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  try {
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
    musicGain = ac.createGain(); musicGain.gain.value = 0; musicGain.connect(master);
    crowdGain = ac.createGain(); crowdGain.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'bandpass'; lp.frequency.value = 420; lp.Q.value = 0.6;
    const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = buf.getChannelData(0);
    let v = 0;
    for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = v; }
    crowdSrc = ac.createBufferSource(); crowdSrc.buffer = buf; crowdSrc.loop = true;
    crowdSrc.connect(lp); lp.connect(crowdGain); crowdGain.connect(master);
    crowdSrc.start();
  } catch { ac = null; return false; }
  return true;
}

function tone(freq, t0, dur, type = 'sine', vol = 0.2, dest = master, slide = 0) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest);
  o.start(t0); o.stop(t0 + dur + 0.03);
}

function noise(t0, dur, vol = 0.2, freq = 1200) {
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ac.createBufferSource(); s.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ac.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t0);
}

const SFX = {
  click: (t) => tone(660, t, 0.05, 'square', 0.05),
  place: (t) => { tone(140, t, 0.12, 'triangle', 0.3, master, 0.5); noise(t, 0.06, 0.12, 500); },
  sell: (t) => { tone(520, t, 0.08, 'triangle', 0.14); tone(390, t + 0.07, 0.1, 'triangle', 0.14); },
  cash: (t) => { tone(1320, t, 0.09, 'square', 0.06); tone(1760, t + 0.07, 0.16, 'square', 0.06); },
  error: (t) => tone(110, t, 0.16, 'sawtooth', 0.1, master, 0.8),
  open: (t) => { tone(880, t, 0.5, 'sine', 0.14); tone(1108, t + 0.14, 0.6, 'sine', 0.12); },
  event: (t) => { [311, 370, 466].forEach((f, i) => tone(f, t + i * 0.09, 0.7, 'triangle', 0.1)); },
  brawl: (t) => { noise(t, 0.25, 0.35, 300); tone(90, t, 0.2, 'sawtooth', 0.2, master, 0.5); },
  good: (t) => { [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.08, 0.3, 'triangle', 0.12)); },
  tier: (t) => { [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.11, 0.5, 'square', 0.07)); },
  close: (t) => { tone(660, t, 0.3, 'sine', 0.12); tone(440, t + 0.2, 0.6, 'sine', 0.12); },
};

export function sfx(name) {
  if (muted || !ensure()) return;
  if (ac.state === 'suspended') ac.resume();
  const fn = SFX[name];
  if (fn) fn(ac.currentTime + 0.005);
}

function schedule() {
  if (!ac || !musicOn) return;
  const step = 60 / 104 / 2;
  while (nextBeat < ac.currentTime + 0.25) {
    const bar = Math.floor(beat / 8) % PROG.length, i = beat % 8;
    const root = 110 * Math.pow(2, PROG[bar] / 12);
    if (i === 0 || i === 3 || i === 6) tone(root / 2, nextBeat, 0.3, 'triangle', 0.22, musicGain);
    const h = (seed * 9301 + beat * 49297) % 233280 / 233280;
    if (h > 0.3) tone(root * 2 * Math.pow(2, SCALE[Math.floor(h * SCALE.length)] / 12), nextBeat, 0.16, 'square', 0.035, musicGain);
    if (i % 2 === 1) noise(nextBeat, 0.03, 0.02, 6000);
    if (i === 4) noise(nextBeat, 0.09, 0.05, 1800);
    nextBeat += step; beat++;
  }
}

/** Keep the background sound in step with the game: music on/off and how busy it is. */
export function setAmbience({ music = false, crowd = 0, tune = 1 } = {}) {
  if (!ac) return;
  const t = ac.currentTime;
  crowdGain.gain.setTargetAtTime(Math.min(0.5, crowd * 0.5), t, 0.5);
  musicGain.gain.setTargetAtTime(music ? 0.5 : 0, t, 0.4);
  if (music && !musicOn) { musicOn = true; seed = tune; nextBeat = t + 0.1; beat = 0; timer = setInterval(schedule, 90); }
  if (!music && musicOn) { musicOn = false; clearInterval(timer); }
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
}
export const isMuted = () => muted;
/** Call from a user gesture so the browser lets us make noise. */
export function unlock() { if (ensure() && ac.state === 'suspended') ac.resume(); }
