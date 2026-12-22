import { Storage } from './Storage.js';
/**
 * AudioEngine — Procedural Web Audio API sounds
 * All sounds generated programmatically, no external files
 */
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.noiseBuffer = null;
    this.filter = null;
    this.fizzGain = null;
    this.muted = Storage.getSettings().sound === 'off';
    this.initialized = false;
  }

  async ensure() {
    if (this.initialized) {
      if (this.ctx?.state === 'suspended') await this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;

      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.8;
      this.masterGain.connect(this.ctx.destination);

      // White noise buffer (1.2 seconds)
      const n = Math.floor(this.ctx.sampleRate * 1.2);
      this.noiseBuffer = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;

      // Fizz (H₂ bubbles) — bandpass filtered noise loop
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      src.loop = true;
      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'bandpass';
      this.filter.frequency.value = 3200;
      this.fizzGain = this.ctx.createGain();
      this.fizzGain.gain.value = 0;
      src.connect(this.filter);
      this.filter.connect(this.fizzGain);
      this.fizzGain.connect(this.masterGain);
      src.start();

      this.initialized = true;
      if (this.ctx.state === 'suspended') await this.ctx.resume();
    } catch (e) {
      console.warn('AudioEngine init failed:', e);
    }
  }

  setMuted(muted) {
    this.muted = muted;
    Storage.saveSettings({ sound: muted ? 'off' : 'on' });
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.8, this.ctx.currentTime, 0.03);
    }
  }

  isMuted() { return this.muted; }

  // Fizz intensity (0-1) based on H₂ rate
  setFizz(intensity) {
    if (this.fizzGain && this.ctx) {
      this.fizzGain.gain.setTargetAtTime(Math.max(0, Math.min(1, intensity)) * 0.2, this.ctx.currentTime, 0.09);
    }
  }

  // Play a named sound effect
  play(name) {
    this.ensure();
    if (!this.initialized) return;

    const t0 = this.ctx.currentTime;
    const S = this;

    // Helper: filtered noise burst
    const noiseBurst = (dur, f0, f1, gain, type = 'lowpass') => {
      const src = S.ctx.createBufferSource();
      src.buffer = S.noiseBuffer;
      const filter = S.ctx.createBiquadFilter();
      filter.type = type;
      filter.frequency.setValueAtTime(f0, t0);
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t0 + dur);
      const gainNode = S.ctx.createGain();
      gainNode.gain.setValueAtTime(gain, t0);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(S.masterGain);
      src.start(t0);
      src.stop(t0 + dur + 0.05);
    };

    // Helper: tone
    const tone = (freq, dur, gain, type = 'sine', freqTo = null) => {
      const osc = S.ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqTo) osc.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
      const gainNode = S.ctx.createGain();
      gainNode.gain.setValueAtTime(gain, t0);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gainNode);
      gainNode.connect(S.masterGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    };

    try {
      switch (name) {
        case 'click':
          tone(1100, 0.05, 0.09, 'triangle');
          break;
        case 'cut':
          noiseBurst(0.13, 5200, 1100, 0.18, 'highpass');
          tone(320, 0.09, 0.06, 'sawtooth', 120);
          break;
        case 'drop':
          tone(300, 0.16, 0.22, 'sine', 90);
          noiseBurst(0.14, 2200, 500, 0.12);
          break;
        case 'pop':
          tone(620, 0.07, 0.14, 'sine', 900);
          break;
        case 'pour':
          noiseBurst(0.45, 1200, 400, 0.14, 'bandpass');
          tone(220, 0.4, 0.08, 'sine', 140);
          break;
        case 'thump':
          tone(60, 0.17, 0.32, 'sine', 32);
          noiseBurst(0.10, 180, 60, 0.10);
          break;
        case 'melt':
          tone(880, 0.25, 0.07, 'sine', 440);
          break;
        case 'ignite':
          noiseBurst(0.5, 900, 3800, 0.28, 'bandpass');
          tone(180, 0.4, 0.12, 'sawtooth', 60);
          break;
        case 'boom':
          noiseBurst(0.8, 2600, 60, 0.8);
          tone(58, 0.7, 0.6, 'sine', 30);
          break;
        case 'crack':
          noiseBurst(0.22, 6500, 1800, 0.4, 'highpass');
          break;
        case 'arc':
          noiseBurst(0.28, 4200, 800, 0.28, 'bandpass');
          tone(1800, 0.12, 0.08, 'square', 1200);
          break;
        case 'ok':
          tone(660, 0.14, 0.12, 'triangle');
          setTimeout(() => { try { tone(990, 0.2, 0.12, 'triangle'); } catch(e){} }, 130);
          break;
        case 'safety':
          tone(880, 0.08, 0.1, 'square', 660);
          setTimeout(() => { try { tone(660, 0.08, 0.1, 'square', 880); } catch(e){} }, 100);
          break;
        case 'bubble':
          tone(800 + Math.random() * 400, 0.08, 0.05, 'sine');
          break;
      }
    } catch (e) {
      console.warn(`AudioEngine.play(${name}) failed:`, e);
    }
  }

  // Cleanup
  destroy() {
    if (this.ctx) {
      this.ctx.close();
      this.ctx = null;
    }
  }
}

// Singleton
export const audio = new AudioEngine();