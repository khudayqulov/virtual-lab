import { atOutlet, lessonTaps, vesselForTap } from './WaterTap.js';

// Keep the general bench and the water-only steps of the individual practices
// on the same rules. Other liquids and solids belong in designated waste.
export function sinkAction(item) {
  if (!item || !vesselForTap(item.key) || item.filtered) return;
  if (Object.entries(item.mix).some(([key, n]) => n > 0 && key !== 'water')) return 'waste';
  return item.mix.water > 0 ? 'drain' : 'wash';
}

export function lessonSink(s, held = false) {
  const spec = lessonTaps[s.id];
  if (
    !spec ||
    !s.free ||
    !s.protected ||
    !(
      atOutlet(s.desk?.placed[spec.key]) ||
      (held && s.desk?.held?.key === spec.key && atOutlet(s.desk.held.pos))
    ) ||
    s.broke ||
    s.expired
  )
    return;
  if (s.id === 'filtration' && (s.setup.sand || s.setup.decant)) return;
  if (s.id === 'sodium-water' && (s.phase !== 'idle' || s.drops || s.took || s.params.lid)) return;
  const filled = s.id === 'dilution' ? s.measured : s.id === 'filtration' ? s.setup.water : s.filled;
  return filled ? 'drain' : 'wash';
}
export function finishLessonSink(s, action) {
  if (!action || lessonSink(s) !== action) return false;
  if (s.id === 'dilution') {
    s.measured = 0;
    s.setup.waterDose = false;
  } else if (s.id === 'filtration') {
    s.setup.water = false;
    s.setup.suspend = false;
  } else s.filled = false;
  return true;
}

export const dimensions = {
  cup: [0.53, 1.23, 250],
  cylinder: [0.33, 1.78, 100],
  tube: [0.23, 1.18, 25],
  dilution: [0.32, 1.91, 150],
  filtration: [0.64, 1.47, 250],
  'sodium-water': [1.09, 2.76, 600],
};
const smooth = (t) => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

// Mean water depth over the circular base for a level surface in a tilted
// cylinder. At high angles the dry part of the base must be excluded.
export function meanDepth(line, rise) {
  if (line >= rise) return line;
  if (line <= -rise) return 0;
  const c = line / rise;
  const edge = Math.sqrt(1 - c * c);
  const area = Math.acos(-c) + c * edge;
  return (line * area + (2 * rise * edge ** 3) / 3) / Math.PI;
}
export function spillAngle(depth, radius, height) {
  if (depth <= 0) return Math.PI / 2;
  if (depth >= height / 2) return Math.atan2(height - depth, radius);
  let lo = 0,
    hi = Math.PI / 2;
  for (let i = 0; i < 18; i++) {
    const angle = (lo + hi) / 2;
    const rise = radius * Math.tan(angle);
    if (meanDepth(height - rise, rise) > depth) lo = angle;
    else hi = angle;
  }
  return (lo + hi) / 2;
}
export function surface(depth, rise) {
  if (depth >= rise) return depth;
  let lo = -rise,
    hi = depth;
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (meanDepth(mid, rise) > depth) hi = mid;
    else lo = mid;
  }
  return (lo + hi) / 2;
}

// The draining angle is determined by the current water line, so a nearly
// empty cylinder tips farther before the first water reaches its lip.
export function sinkFrame(kind, action, amount, t, limit = Infinity) {
  const [r, h, capacity] = dimensions[kind];
  const wash = action === 'wash';
  const rinse = wash ? Math.min(40, capacity * 0.26, limit) : amount;
  const startingDepth = ((h - 0.15) * rinse) / capacity;
  const phase = wash ? (t - 0.46) / 0.54 : t;
  const tip = smooth(phase / 0.27);
  const stream = smooth((phase - 0.27) / 0.42);
  const back = 1 - smooth((phase - 0.73) / 0.27);
  const swirl = wash ? Math.sin(t * 39) * 0.165 * smooth((t - 0.13) * 10) * smooth((0.46 - t) * 13) : 0;
  const lift = smooth(phase / 0.22) * back;
  const fill = wash ? smooth(t / 0.22) : 1;
  const left = fill * (1 - stream);
  const depth = startingDepth * left;
  const radius = r - 0.044;
  const angle =
    swirl + (tip * spillAngle(depth, radius, h - 0.08) + 0.23 * smooth((phase - 0.69) / 0.06)) * back;
  const rise = radius * Math.abs(Math.tan(angle));
  const line = depth > 0 ? Math.min(h - rise, 0.08 + surface(depth, rise)) : 0.08;
  const x = lift * (h * Math.sin(angle) + r * Math.cos(angle) - 0.24);
  const y = 0.045 + lift * (Math.max(0.6, r + 0.18) + 0.32 * (1 - Math.cos(angle)));
  const lipX = x - r * Math.cos(angle) - h * Math.sin(angle);
  const lipY = y - r * Math.sin(angle) + h * Math.cos(angle);
  return {
    kind,
    action,
    t,
    r,
    h,
    angle,
    x,
    y,
    lipX,
    lipY,
    depth,
    line,
    amount: rinse * left,
    jet: wash && t < 0.22,
    swirl,
    stream: stream > 0 && stream < 1 ? Math.sqrt(Math.sin(stream * Math.PI)) : 0,
  };
}
