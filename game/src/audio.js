// Ember Clash — synthesized sound effects.
// One job: every noise the game makes, built from raw oscillators and noise
// buffers so the game ships zero audio files. Created lazily on the first
// user gesture (browsers block audio before one); M mutes, and a muted game
// never creates a context at all.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.35;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.35;
    return this.muted;
  }

  tone(freq, dur, type = 'square', vol = 0.5, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(this.master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  noise(dur, vol = 0.5, lowpass = 3000) {
    const ctx = this.ensure();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
  }

  swing() { this.noise(0.09, 0.25, 5200); }
  hit() { this.noise(0.12, 0.7, 1800); this.tone(140, 0.12, 'square', 0.5, 55); }
  heavyHit() { this.noise(0.2, 0.9, 1200); this.tone(95, 0.22, 'sawtooth', 0.6, 38); }
  block() { this.tone(620, 0.07, 'triangle', 0.4, 420); this.noise(0.05, 0.3, 6000); }
  fireball() { this.tone(300, 0.28, 'sawtooth', 0.35, 900); this.noise(0.2, 0.25, 2500); }
  ko() { this.tone(220, 0.7, 'sawtooth', 0.6, 40); this.noise(0.5, 0.8, 900); }
  round() { this.tone(660, 0.12, 'square', 0.4); setTimeout(() => this.tone(880, 0.18, 'square', 0.4), 120); }
  select() { this.tone(520, 0.07, 'square', 0.35, 780); }
  jump() { this.tone(280, 0.1, 'sine', 0.3, 520); }
}
