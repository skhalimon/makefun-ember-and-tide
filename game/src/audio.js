// audio.js — tiny WebAudio synth: card snaps, suit chimes, win/lose stings.
// Nothing is loaded; every sound is oscillators shaped on the spot.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(gain, t + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

const SUIT_NOTES = { ember: 523.25, tide: 392.0, grove: 329.63, star: 783.99 };

export const sfx = {
  deal() { tone(900, 0.07, 'triangle', 0.05, 0, 500); },
  pick() { tone(660, 0.06, 'triangle', 0.06); },
  play(suit) {
    tone(SUIT_NOTES[suit] || 440, 0.22, 'triangle', 0.14);
    tone((SUIT_NOTES[suit] || 440) * 2, 0.16, 'sine', 0.06, 0.03);
    tone(180, 0.1, 'square', 0.04, 0, 90);
  },
  breakWard() {
    tone(1180, 0.3, 'sawtooth', 0.07, 0, 240);
    tone(1568, 0.35, 'triangle', 0.12, 0.05);
  },
  guard() { tone(262, 0.25, 'sine', 0.12); tone(392, 0.25, 'sine', 0.08, 0.04); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, i * 0.09)); },
  hurt() { tone(160, 0.28, 'sawtooth', 0.1, 0, 70); },
  denied() { tone(196, 0.15, 'square', 0.06); tone(185, 0.18, 'square', 0.06, 0.1); },
  endTurn() { tone(440, 0.14, 'triangle', 0.08); tone(349, 0.2, 'triangle', 0.08, 0.1); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.55, 'sine', 0.12, i * 0.18)); },
};
