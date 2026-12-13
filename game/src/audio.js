// Ashgrove Banner — tiny synthesised WebAudio sounds, no audio files.
// A soft pluck for moving, a thud for hits, a whoosh for misses, a
// two-note chime for victory. M toggles mute; nothing plays pre-click.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureContext() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (muted) return;
  const ac = ensureContext();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function soundSelect() { tone(660, 0.07, 'triangle', 0.06); }
export function soundMove() { tone(330, 0.12, 'triangle', 0.07, 440); }
export function soundHit() { tone(160, 0.18, 'square', 0.10, 70); tone(90, 0.22, 'sine', 0.14, 55); }
export function soundMiss() { tone(900, 0.16, 'sine', 0.05, 300); }
export function soundHeal() { tone(523, 0.16, 'sine', 0.08); tone(784, 0.22, 'sine', 0.08, null, 0.1); }
export function soundDeath() { tone(300, 0.4, 'sawtooth', 0.06, 60); }
export function soundAbility() { tone(880, 0.14, 'triangle', 0.08, 1320); }
export function soundTurn() { tone(494, 0.1, 'triangle', 0.07); tone(659, 0.14, 'triangle', 0.07, null, 0.09); }
export function soundVictory() {
  [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', 0.1, null, i * 0.13));
}
export function soundDefeat() {
  [392, 330, 262].forEach((f, i) => tone(f, 0.35, 'triangle', 0.09, null, i * 0.16));
}
