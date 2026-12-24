import { audio } from './AudioEngine.js';
import { catalog } from './Inventory.js';

const clips = {
  step1: 0.36,
  step2: 0.32,
  door: 0.56,
  lift: 0.15,
  place: 0.41,
  glass: 0.37,
  click: 0.38,
  water: 0.42,
};
const buffers = new Map();
let loading;
async function load() {
  await audio.ensure();
  if (!audio.ctx) return;
  if (!loading)
    loading = Promise.allSettled(
      Object.keys(clips).map(async (key) => {
        const response = await fetch('./assets/foley/' + key + '.wav');
        if (!response.ok) return;
        const buffer = await audio.ctx.decodeAudioData(await response.arrayBuffer());
        buffers.set(key, buffer);
      }),
    );
  await loading;
}
export class LabFoley {
  constructor() {
    this.active = new Set();
    this.left = false;
  }
  enable() {
    return load().catch(() => {});
  }
  play(key, rate = 1, repeat = false) {
    const ctx = audio.ctx,
      buffer = buffers.get(key);
    if (!ctx || !buffer || audio.muted || document.hidden || this.disposed) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const sound = ctx.createBufferSource(),
      gain = ctx.createGain();
    gain.gain.value = clips[key];
    sound.buffer = buffer;
    sound.playbackRate.value = rate;
    sound.loop = repeat;
    sound.connect(gain);
    gain.connect(audio.masterGain);
    this.active.add(sound);
    sound.onended = () => {
      this.active.delete(sound);
      sound.disconnect();
      gain.disconnect();
    };
    sound.start();
    return { sound, gain };
  }
  step(speed) {
    this.left = !this.left;
    this.play(this.left ? 'step1' : 'step2', 0.94 + Math.min(0.15, speed * 0.06));
  }
  place(key) {
    const d = catalog[key];
    this.play(
      key === 'wire' || key === 'switch'
        ? 'click'
        : d?.capacity || d?.formula || key === 'moisture'
          ? 'glass'
          : 'place',
    );
  }
  liquid(on) {
    if (on && !this.loop) this.loop = this.play('water', 1, true);
    if (!on && this.loop) {
      const { gain, sound } = this.loop,
        t = audio.ctx.currentTime;
      gain.gain.setTargetAtTime(0, t, 0.022);
      sound.stop(t + 0.11);
      this.loop = null;
    }
  }
  dispose() {
    this.disposed = true;
    for (const s of this.active) s.stop();
    this.active.clear();
    this.loop = null;
  }
}
