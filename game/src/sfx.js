// The game's own sounds, synthesised in the browser: brass clicks, a wet hit, a flame's breath. No
// audio files, no network: every noise here is an oscillator and an envelope the page builds itself.

const SOUNDS = {
  click: { type: 'triangle', from: 620, to: 420, dur: 0.07, gain: 0.10 },
  card: { type: 'triangle', from: 340, to: 520, dur: 0.09, gain: 0.08 },
  draw: { type: 'triangle', from: 520, to: 760, dur: 0.06, gain: 0.06 },
  slash: { type: 'sawtooth', from: 900, to: 260, dur: 0.13, gain: 0.08, noise: 0.10 },
  cast: { type: 'sine', from: 440, to: 660, dur: 0.16, gain: 0.08 },
  hit: { type: 'square', from: 180, to: 90, dur: 0.12, gain: 0.07, noise: 0.12 },
  bighit: { type: 'square', from: 140, to: 60, dur: 0.2, gain: 0.1, noise: 0.2 },
  block: { type: 'triangle', from: 260, to: 180, dur: 0.13, gain: 0.09, noise: 0.06 },
  curse: { type: 'sine', from: 240, to: 120, dur: 0.24, gain: 0.07 },
  swing: { type: 'sawtooth', from: 300, to: 140, dur: 0.1, gain: 0.05, noise: 0.05 },
  buff: { type: 'sine', from: 300, to: 520, dur: 0.22, gain: 0.06 },
  heal: { type: 'sine', from: 520, to: 780, dur: 0.26, gain: 0.07 },
  death: { type: 'sine', from: 300, to: 70, dur: 0.5, gain: 0.09, noise: 0.12 },
  endturn: { type: 'triangle', from: 300, to: 220, dur: 0.14, gain: 0.08 },
};

/** A tiny WebAudio instrument; silent until a gesture lets the page make sound. */
export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  /** Browsers only allow sound after a gesture: the first click or key wakes the instrument. */
  wake() {
    if (this.ctx || this.muted) return;
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    const spec = SOUNDS[name];
    if (!spec) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = spec.type;
    osc.frequency.setValueAtTime(spec.from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, spec.to), now + spec.dur);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(spec.gain, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur);
    osc.connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + spec.dur + 0.02);
    if (spec.noise) this.noise(spec.noise, spec.dur);
  }

  /** A breath of filtered noise under an impact. */
  noise(gain, dur) {
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1400;
    const envelope = this.ctx.createGain();
    envelope.gain.value = gain;
    source.connect(filter).connect(envelope).connect(this.master);
    source.start();
  }
}
