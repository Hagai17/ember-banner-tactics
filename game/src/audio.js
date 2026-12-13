// Synthesized sound: tiny WebAudio chimes, no audio files, silent until first input.
let ctx = null;
export function unlockAudio() {
  if (!ctx && typeof AudioContext !== 'undefined') ctx = new AudioContext();
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'triangle', gain = 0.08, slide = 0) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(); osc.stop(ctx.currentTime + dur);
}
export function sfxSelect() { tone(660, 0.07); }
export function sfxMove() { tone(330, 0.09, 'sine', 0.05, 120); }
export function sfxHit(crit = false) { tone(crit ? 180 : 240, 0.16, 'square', 0.06, -140); if (crit) tone(880, 0.2, 'triangle', 0.07); }
export function sfxMiss() { tone(520, 0.14, 'sine', 0.05, -260); }
export function sfxHeal() { tone(523, 0.18); setTimeout(() => tone(784, 0.22), 90); }
export function sfxKo() { tone(392, 0.3, 'triangle', 0.09, -200); }
export function sfxVictory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.32), i * 130)); }
export function sfxTurn() { tone(440, 0.1); setTimeout(() => tone(587, 0.14), 80); }
