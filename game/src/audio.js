// Procedural offline Web Audio synthesizer: granite pebble roar, rhythmic bristled broom scrub,
// Ailsa Craig stone clack, brass bell chimes, soft crowd swell, and oak-click UI ticks.

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.noiseBuffer = null;
    this.roarGain = null;
    this.roarFilter = null;
    this.scrubGain = null;
    this.scrubFilter = null;
    this.unlocked = false;
  }

  unlock() {
    if (this.unlocked || this.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      const sr = this.ctx.sampleRate;
      const len = sr * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
      const data = this.noiseBuffer.getChannelData(0);
      let prev = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        prev = (prev + 0.04 * white) / 1.04;
        data[i] = prev * 2.6 + white * 0.25;
      }

      // Continuous granite pebble-roar node
      const roarSrc = this.ctx.createBufferSource();
      roarSrc.buffer = this.noiseBuffer;
      roarSrc.loop = true;
      this.roarFilter = this.ctx.createBiquadFilter();
      this.roarFilter.type = 'bandpass';
      this.roarFilter.frequency.value = 180;
      this.roarFilter.Q.value = 0.85;
      this.roarGain = this.ctx.createGain();
      this.roarGain.gain.value = 0;
      roarSrc.connect(this.roarFilter).connect(this.roarGain).connect(this.ctx.destination);
      roarSrc.start();

      // Continuous rhythmic broom-scrub node
      const scrubSrc = this.ctx.createBufferSource();
      scrubSrc.buffer = this.noiseBuffer;
      scrubSrc.loop = true;
      this.scrubFilter = this.ctx.createBiquadFilter();
      this.scrubFilter.type = 'highpass';
      this.scrubFilter.frequency.value = 1900;
      this.scrubGain = this.ctx.createGain();
      this.scrubGain.gain.value = 0;
      scrubSrc.connect(this.scrubFilter).connect(this.scrubGain).connect(this.ctx.destination);
      scrubSrc.start();

      this.unlocked = true;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.muted && this.roarGain && this.scrubGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.roarGain.gain.setTargetAtTime(0, now, 0.03);
      this.scrubGain.gain.setTargetAtTime(0, now, 0.03);
    }
    return this.muted;
  }

  updateSlideAudio(speed, sweepHeat, scrubPhase) {
    if (!this.ctx || !this.roarGain || this.muted) return;
    const now = this.ctx.currentTime;
    const normSpd = Math.min(1, speed / 640);
    const roarVol = normSpd > 0.02 ? normSpd * 0.14 : 0;
    this.roarGain.gain.setTargetAtTime(roarVol, now, 0.04);
    this.roarFilter.frequency.setTargetAtTime(110 + normSpd * 290, now, 0.05);

    const osc = 0.5 + 0.5 * Math.sin(scrubPhase);
    const scrubVol = sweepHeat > 0.05 ? sweepHeat * (0.04 + osc * 0.07) : 0;
    this.scrubGain.gain.setTargetAtTime(scrubVol, now, 0.025);
    this.scrubFilter.frequency.setTargetAtTime(1600 + osc * 1100, now, 0.025);
  }

  playGraniteClack(intensity = 0.8) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const gain = Math.min(0.45, 0.14 + intensity * 0.28);

    // Dual resonant granite overtones
    [540, 1480, 2940].forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq * (0.94 + Math.random() * 0.12), now);
      osc.frequency.exponentialRampToValueAtTime(freq * 0.68, now + 0.09);
      g.gain.setValueAtTime(gain / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11 + idx * 0.02);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });

    // Sharp transient noise crack
    const crack = this.ctx.createBufferSource();
    crack.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 1800;
    const cg = this.ctx.createGain();
    cg.gain.setValueAtTime(gain * 0.9, now);
    cg.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    crack.connect(hp).connect(cg).connect(this.ctx.destination);
    crack.start(now);
    crack.stop(now + 0.05);
  }

  playBrassBell() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    [587.3, 1174.6, 1760].forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.11 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + 1.1 - i * 0.2);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.15);
    });
  }

  playClick() {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.04);
    g.gain.setValueAtTime(0.07, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}
