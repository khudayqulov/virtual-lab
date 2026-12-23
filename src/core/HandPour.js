import { catalog } from './Inventory.js';
import { chemistry, mass, volume, transfer, tint } from './Mixture.js';
import { dimensions, meanDepth, sinkAction, spillAngle, surface } from './Sink.js';
import { outlet } from './WaterTap.js';

const clamp = (n, max = 1) => Math.max(0, Math.min(max, n));
const EPS = 1e-7;

// At this angle only the volume below the downhill rim can remain.
// Each tick is also flow-limited, so raising and lowering the hand meters a dose.
export function gravity(amount, capacity, r, h, tilt, seconds, rate) {
  if (!amount || !tilt || seconds <= 0) return 0;
  const angle = clamp(tilt) * Math.PI * 0.61;
  const rise = angle < Math.PI / 2 ? (r - 0.044) * Math.tan(angle) : 0;
  const retained = angle >= Math.PI / 2 ? 0 : (capacity * meanDepth(h - 0.08 - rise, rise)) / (h - 0.15);
  const excess = amount - retained;
  if (excess < EPS) return 0;
  const pressure = clamp(excess / (capacity * 0.35));
  return Math.min(excess, seconds * rate * (0.06 + 0.94 * Math.sqrt(pressure)) * (0.19 + 0.81 * tilt));
}

export function canPour(a, b) {
  if (!a) return false;
  if (!b) return sinkAction(a) === 'drain';
  if (a === b || a.id === b.id) return false;
  if (a.key === 'moisture') return b.key === 'leaf';
  if (!catalog[b.key].capacity) return false;
  if (catalog[a.key].group === 'stocks') return b.key !== 'pipette';
  return !!catalog[a.key].capacity && (a.key === 'pipette' || mass(a) > EPS);
}

// The preview owns cloned contents. Releasing commits one undoable change.
// Cancellation, lost capture, or a stale target cannot consume a dose.
export class HandPour {
  constructor(room, source, target) {
    if (!canPour(source, target)) throw new Error('Invalid pour');
    this.room = room;
    this.state = room.state;
    this.original = source;
    this.receiver = target;
    this.fromShelf = !room.find(source.id);
    this.history = room.undoStack.at(-1);
    const a = (this.a = structuredClone(source));
    const b = (this.b = target && structuredClone(target));
    this.target = target || outlet;
    this.drain = !b;
    this.stock = catalog[a.key].group === 'stocks';
    this.pipette = a.key === 'pipette';
    this.draw = this.pipette && !volume(a);
    this.plant = a.key === 'moisture';
    this.dry = this.stock ? catalog[a.key].unit === 'g' : !this.plant && !this.pipette && !volume(a);
    this.unit = this.plant ? '%' : this.dry ? 'g' : 'ml';
    this.source = this.draw ? b : a;
    this.dest = this.draw ? a : b;
    this.amount = 0;
    this.done = false;
    this.color = catalog[a.key].tint || tint(this.source);
    const [r, h, c] =
      dimensions[a.key] || (this.pipette ? [0.145, 1.4, 5] : [0.407, this.dry ? 0.85 : 1.22, 250]);
    this.r = r;
    this.h = h;
    this.capacity = c;
    this.rate = this.pipette
      ? 3
      : this.plant
        ? 26
        : this.dry
          ? 7
          : this.stock && catalog[a.key].param.value <= 5
            ? 1.8
            : Math.min(67, c * 0.47, (this.drain ? c : catalog[b.key].capacity) * 0.56);
    this.step(0, 0);
  }
  get available() {
    if (this.stock || this.plant) return Infinity;
    return this.dry ? mass(this.source) : volume(this.source);
  }
  get roomLeft() {
    if (this.drain) return Infinity;
    if (this.plant) return 100 - (this.dest.moisture ?? 50);
    const cap = catalog[this.dest.key].capacity;
    return Math.max(0, cap - (this.dry ? mass(this.dest) - volume(this.dest) : volume(this.dest)));
  }
  step(tilt, dt) {
    if (this.closed) return;
    this.stream = 0;
    this.tilt = clamp(tilt);
    const t = this.tilt;
    const seconds = clamp(dt, 0.2);
    const a = this.a,
      b = this.b;
    const liquid = this.stock || this.plant ? this.capacity * 0.73 : this.available;
    const portion = this.pipette
      ? seconds * t * t * this.rate
      : this.dry
        ? seconds * clamp((t - 0.38) / 0.62) * this.rate
        : gravity(liquid, this.capacity, this.r, this.h, t, seconds, this.rate);
    const n = Math.min(this.available, this.roomLeft, portion);
    if (n > EPS && !this.error) {
      if (this.drain) {
        a.mix.water -= n;
        if (a.mix.water < EPS) {
          a.mix = {};
          a.care = 'drained';
          a.stirred = false;
          a.temp = 22;
        }
      } else if (this.plant) b.moisture = Math.min(100, (b.moisture ?? 50) + n);
      else if (this.stock) this.error = chemistry({ key: a.key, value: n }, b).run();
      else if (this.dry) {
        if (b.filtered || b.key === 'pipette') this.error = 'filter';
        else {
          const ratio = n / mass(a);
          for (const [k, v] of Object.entries(a.mix)) {
            b.mix[k] = (b.mix[k] || 0) + v * ratio;
            a.mix[k] -= v * ratio;
            if (a.mix[k] < EPS) delete a.mix[k];
          }
          b.care = 'used';
          b.stirred = false;
          if (!mass(a)) {
            a.temp = 22;
            a.care = 'drained';
            a.stirred = false;
          }
        }
      } else this.error = transfer(this.source, this.dest, n);
      if (!this.error) {
        this.amount += n;
        this.stream = Math.sqrt(clamp(n / (seconds * this.rate)));
      }
    }
    this.full = this.roomLeft < EPS;
    this.done = this.full || this.available < EPS || !!this.error;
    if (this.done) this.stream = 0;
    const depth =
      this.stock || this.plant ? (this.h - 0.15) * 0.73 : ((this.h - 0.15) * volume(a)) / this.capacity;
    const r = this.r - 0.044;
    const angle = this.pipette
      ? 0.1 * t
      : this.dry || depth === 0
        ? t * 1.91
        : Math.min(t * Math.PI * 0.61, spillAngle(depth, r, this.h - 0.08));
    const rise = r * Math.tan(angle);
    this.angle = angle;
    this.depth = depth;
    this.line = depth > 0 ? Math.min(this.h - rise, 0.08 + surface(depth, rise)) : 0.08;
    return this.stream > 0;
  }
  commit() {
    const room = this.room;
    if (this.closed) return false;
    this.closed = true;
    if (
      !this.amount ||
      room.state !== this.state ||
      room.undoStack.at(-1) !== this.history ||
      (!this.fromShelf && room.find(this.a.id) !== this.original) ||
      (this.b && room.find(this.b.id) !== this.receiver)
    )
      return false;
    if (this.fromShelf) {
      const added = room.add(this.a.key);
      if (!added) return false;
      Object.assign(this.a, { x: added.x, z: added.z });
      Object.assign(added, this.a);
    } else {
      room.remember(structuredClone(this.state));
      Object.assign(this.original, this.a);
    }
    if (this.b) Object.assign(this.receiver, this.b);
    return true;
  }
}
