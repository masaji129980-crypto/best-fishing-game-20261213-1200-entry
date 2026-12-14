// All sound is synthesised with WebAudio — no audio files, no network.
// A splash is filtered noise, a bite is a short pluck, a catch is a little
// rising arpeggio, and a soft pad hums under the water while you fish.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.pad = null;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new Ctx();
      this.startPad();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend();
    if (!this.muted && this.ctx) this.ctx.resume();
    return this.muted;
  }

  tone(freq, dur, type, gain, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain, filterFreq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter).connect(g).connect(this.ctx.destination);
    src.start(t0);
  }

  startPad() {
    if (!this.ctx) return;
    const g = this.ctx.createGain();
    g.gain.value = 0.025;
    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.value = 110;
    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.value = 164.8;
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.012;
    lfo.connect(lfoGain).connect(g.gain);
    osc1.connect(g);
    osc2.connect(g);
    g.connect(this.ctx.destination);
    osc1.start();
    osc2.start();
    lfo.start();
    this.pad = { osc1, osc2, lfo, g };
  }

  cast() { this.noise(0.25, 0.12, 900); this.tone(320, 0.18, 'sine', 0.05); }
  splash() { this.noise(0.35, 0.25, 1400); }
  nibble() { this.tone(660, 0.07, 'triangle', 0.08); }
  bite() { this.tone(880, 0.12, 'square', 0.09); this.tone(1320, 0.16, 'square', 0.07, 0.08); }
  hook() { this.tone(520, 0.1, 'triangle', 0.12); }
  snap() { this.noise(0.2, 0.3, 2400); this.tone(180, 0.3, 'sawtooth', 0.12); }
  escape() { this.tone(420, 0.25, 'sine', 0.08); this.tone(300, 0.3, 'sine', 0.07, 0.15); }
  coin() { this.tone(988, 0.1, 'triangle', 0.1); this.tone(1319, 0.18, 'triangle', 0.1, 0.09); }
  catchFanfare() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => this.tone(n, 0.22, 'triangle', 0.11, i * 0.09));
  }
  buy() { this.tone(740, 0.09, 'triangle', 0.1); this.tone(988, 0.14, 'triangle', 0.1, 0.08); }
  denied() { this.tone(220, 0.18, 'square', 0.07); }
}
