// Synthesized WebAudio sound: no audio files, everything is oscillators.
// A soft night pad, footsteps in leaves, a brass key chime, a gate groan,
// a warden's low warning and a small moonrise arpeggio at the exit.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.padNodes = null;
  }

  ensure() {
    if (this.ctx || typeof window === "undefined") return;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    this.ctx = new AudioCtor();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, seconds, { type = "sine", gain = 0.16, slideTo = null, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.exponentialRampToValueAtTime(gain, t0 + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(env).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, { gain = 0.08, freq = 900, delay = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = freq;
    const env = this.ctx.createGain();
    env.gain.value = gain;
    source.connect(filter).connect(env).connect(this.master);
    source.start(t0);
  }

  step() { this.noise(0.07, { gain: 0.035, freq: 620 + Math.random() * 240 }); }
  bump() { this.noise(0.1, { gain: 0.07, freq: 300 }); this.tone(90, 0.12, { type: "triangle", gain: 0.08 }); }
  coin() { this.tone(1318, 0.12, { gain: 0.1 }); this.tone(1760, 0.18, { gain: 0.09, delay: 0.06 }); }
  key() { [880, 1174, 1568].forEach((f, i) => this.tone(f, 0.28, { gain: 0.11, delay: i * 0.09 })); }
  oil() { this.tone(523, 0.3, { type: "triangle", gain: 0.1, slideTo: 784 }); }
  gate() {
    this.tone(146, 0.7, { type: "sawtooth", gain: 0.05, slideTo: 98 });
    this.noise(0.6, { gain: 0.05, freq: 2400 });
    this.tone(1046, 0.4, { gain: 0.09, delay: 0.55 });
  }
  thorn() { this.tone(392, 0.22, { type: "square", gain: 0.05, slideTo: 262 }); }
  warden() { this.tone(110, 0.5, { type: "triangle", gain: 0.16, slideTo: 82 }); this.noise(0.4, { gain: 0.06, freq: 500 }); }
  hint() { [659, 880].forEach((f, i) => this.tone(f, 0.24, { gain: 0.08, delay: i * 0.1 })); }
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.55, { gain: 0.12, delay: i * 0.13 })); }
  click() { this.tone(740, 0.07, { type: "triangle", gain: 0.07 }); }

  startPad() {
    if (!this.ctx || this.padNodes) return;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.028;
    gain.connect(this.master);
    const oscs = [196, 294, 392].map((freq) => {
      const osc = this.ctx.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start();
      return osc;
    });
    this.padNodes = { gain, oscs };
  }
}
