// audio.js — every sound is synthesized with WebAudio oscillators, so the
// game ships no audio files and loads nothing over the network.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // Browsers only let audio start after a user gesture; call from the
  // first keydown / pointerdown and it becomes a no-op afterwards.
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.context = new AC();
      this.startMusic();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short oscillator blip with a pitch slide and a quick fade.
  blip(freqFrom, freqTo, seconds, type, volume) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freqFrom, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(freqTo, 1), now + seconds);
    gain.gain.setValueAtTime(volume || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain);
    gain.connect(this.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  // A burst of filtered noise: impacts, shatters, the nova.
  noise(seconds, volume, filterFreq) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const len = Math.floor(this.context.sampleRate * seconds);
    const buffer = this.context.createBuffer(1, len, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume || 0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.context.destination);
    src.start(now);
  }

  // Eating a mote: the pitch climbs with the chain, so a hot streak
  // literally sounds hotter.
  eat(chain) {
    const base = 420 + Math.min(chain, 8) * 55;
    this.blip(base, base * 1.6, 0.1, 'triangle', 0.14);
  }

  shatter() {
    this.noise(0.16, 0.2, 2400);
    this.blip(220, 60, 0.16, 'square', 0.08);
  }

  hurt() {
    this.blip(300, 55, 0.45, 'sawtooth', 0.16);
    this.noise(0.3, 0.18, 700);
  }

  nova() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 1.01, 0.22, 'sine', 0.13), i * 70);
    });
    this.noise(0.5, 0.1, 4000);
  }

  waveUp() {
    [392, 523, 659].forEach((f, i) => {
      setTimeout(() => this.blip(f, f, 0.14, 'triangle', 0.11), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.blip(f, f * 0.94, 0.3, 'sawtooth', 0.1), i * 160);
    });
  }

  dash() {
    this.noise(0.12, 0.08, 3200);
  }

  // A slow two-note bass pulse under everything. Quiet on purpose.
  startMusic() {
    if (!this.context || this.musicTimer) return;
    const notes = [110, 0, 130.8, 0, 98, 0, 146.8, 0];
    this.musicTimer = setInterval(() => {
      if (this.muted || !this.context) return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      if (freq) this.blip(freq, freq, 0.5, 'sine', 0.035);
    }, 340);
  }
}
