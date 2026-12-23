import { lessonTaps, outlet, clearOfTap, usingTap } from './WaterTap.js';
// Coordinates are measured in table space. Each item has a preferred spot for tap or keyboard placement.
const item = (key, uz, ru, icon, x, z, r, h) => ({ key, uz, ru, icon, x, z, r, h });
const cup = item('cup', 'Stakan', 'Стакан', 'beaker', 0, 0, 0.85, 1.8);
const water = item('water', 'Suv', 'Вода', 'droplets', -2.65, -1.15, 0.53, 1.72);
const rod = item('rod', 'Tayoqcha', 'Палочка', 'pipette', 0.12, 1.53, 0.55, 0.18);
const indicator = item('indicator', 'Indikator', 'Индикатор', 'pipette', 2.22, 0.94, 0.5, 0.2);
const stand = item('stand', 'Shtativ', 'Штатив', 'settings-2', -0.63, -0.52, 1.27, 3.1);
const atlas = item('atlas', 'Model', 'Модель', 'scan', -0.7, 0, 1.65, 0);
export const kits = {
  dilution: [
    cup,
    item('stock', 'Eritma', 'Раствор', 'flask-round', -2.21, -0.36, 0.63, 1.6),
    item('pipette', 'Dozator', 'Дозатор', 'pipette', -2.24, 1.25, 0.58, 0.22),
    { ...water, x: 3.15, z: -1.36 },
    item('cylinder', 'Silindr', 'Цилиндр', 'beaker', 2.4, 0.84, 0.49, 1.95),
    rod,
  ],
  filtration: [
    { ...cup, x: -1.57, r: 0.65, h: 1.5 },
    { ...water, x: -3.15, z: -0.98 },
    item('sand', 'Qum', 'Песок', 'flask-round', -3.04, 1, 0.48, 1),
    rod,
    item('receiver', 'Qabul idishi', 'Приёмник', 'beaker', 0.73, -0.31, 0.7, 1.25),
    item('funnel', 'Voronka', 'Воронка', 'settings-2', 2.67, -0.89, 0.84, 1.4),
    item('paper', 'Filtr', 'Фильтр', 'file-text', 2.73, 1, 0.58, 0.14),
  ],
  titration: [
    { ...cup, h: 2.05, z: 0.42 },
    item('acid', 'HCl', 'HCl', 'flask-round', -2.83, 0.23, 0.54, 1.7),
    { ...indicator, x: 2.7, z: 1.25 },
    item('burette', 'Byuretka', 'Бюретка', 'thermometer', -0.94, -1.13, 0.88, 5.3),
    item('base', 'NaOH', 'NaOH', 'flask-conical', 2.6, -0.97, 0.57, 1.7),
    { ...rod, x: -1.8, z: 1.6 },
    item('ph', 'pH metr', 'pH-метр', 'gauge', 0.63, 1.73, 0.57, 0.28),
  ],
  'sodium-water': [
    { ...cup, h: 2.76, r: 1.12 },
    water,
    indicator,
    item('tray', 'Na namunasi', 'Образец Na', 'flask-round', -2.58, 0.79, 0.83, 0.36),
    item('blade', 'Skalpel', 'Скальпель', 'scissors', 2.48, -0.72, 0.79, 0.19),
    item('forceps', 'Pinset', 'Пинцет', 'hand', -0.13, 1.75, 0.76, 0.2),
  ],
  'ohms-law': [
    item('source', 'Manba', 'Источник', 'zap', -2.51, -0.64, 0.93, 1.42),
    item('lamp', 'Lampochka', 'Лампа', 'circle-dot', 0, -0.37, 0.91, 2.55),
    item('red', 'Qizil sim', 'Красный провод', 'plus', -1.87, 1.22, 0.67, 0.26),
    item('black', 'Qora sim', 'Чёрный провод', 'minus', 0.52, 1.35, 0.67, 0.26),
    item('switch', 'Kalit', 'Ключ', 'play', 2.42, 0.04, 0.68, 0.45),
  ],
  'gas-pressure': [
    item('chamber', 'Silindr', 'Цилиндр', 'beaker', -0.56, 0, 1.46, 3),
    item('gas', 'Gaz balloni', 'Баллон', 'wind', -2.96, 0.42, 0.44, 1.62),
    item('piston', 'Porshen', 'Поршень', 'sliders-horizontal', 2.42, -0.28, 1.15, 1.47),
  ],
  pendulum: [
    stand,
    item('thread', 'Ip', 'Нить', 'orbit', -2.89, 1, 0.46, 0.57),
    item('bob', 'Sharcha', 'Шарик', 'circle-dot', 0.92, 1.05, 0.28, 0.56),
    item('timer', 'Sekundomer', 'Секундомер', 'timer', 2.52, -0.25, 0.8, 0.64),
  ],
  spring: [
    stand,
    item('spring', 'Prujina', 'Пружина', 'orbit', -2.9, 0.3, 0.4, 0.98),
    item('ruler', 'Shkala', 'Линейка', 'sliders-horizontal', -0.96, 1.45, 0.65, 0.16),
    item('weight', 'Yuk', 'Груз', 'scale', 1.27, 1.3, 0.38, 0.65),
    item('meter', 'Dinamometr', 'Динамометр', 'gauge', 2.53, -0.41, 0.77, 0.68),
  ],
  breathing: [
    item('jar', 'Idish', 'Колба', 'beaker', 0, -0.29, 1.29, 2.97),
    item('tube', 'Y nay', 'Трубка', 'wind', -2.45, -0.9, 0.63, 0.32),
    item('left', 'Chap shar', 'Левый шар', 'circle-dot', -2.47, 0.79, 0.35, 0.62),
    item('right', 'O‘ng shar', 'Правый шар', 'circle-dot', 2.52, 0.81, 0.35, 0.62),
    item('membrane', 'Membrana', 'Мембрана', 'circle-dot', 2.62, -0.86, 0.77, 0.23),
  ],
  'human-heart': [
    { ...atlas, uz: 'Yurak', ru: 'Сердце', icon: 'heart-pulse' },
    item('sensor', 'Puls o‘lchagich', 'Пульсометр', 'activity', 2.61, 0.04, 0.84, 0),
  ],
  'frog-anatomy': [
    { ...atlas, uz: 'Qurbaqa', ru: 'Лягушка', icon: 'rabbit' },
    item('lens', 'Lupa', 'Лупа', 'zoom-in', 2.61, -0.7, 0.69, 0),
    item('layers', 'Qatlamlar', 'Слои', 'scan', 2.68, 1.23, 0.68, 0),
  ],
  pupil: [
    { ...atlas, uz: 'Ko‘z', ru: 'Глаз', icon: 'eye' },
    item('ruler', 'Shkala', 'Шкала', 'sliders-horizontal', -0.65, 1.92, 0.72, 0),
    item('light', 'Chiroq', 'Фонарь', 'zap', 2.63, -0.64, 0.69, 0),
  ],
};
// Tool, receiving object, action. Reuse the same constraints for gestures and the accessible panel.
export const pairs = {
  dilution: [
    ['pipette', 'stock', 'sample'],
    ['pipette', 'cup', 'dispense'],
    ['water', 'cylinder', 'waterDose'],
    ['cylinder', 'cup', 'dilute'],
    ['rod', 'cup', 'stir'],
  ],
  filtration: [
    ['water', 'cup', 'water'],
    ['sand', 'cup', 'sand'],
    ['rod', 'cup', 'suspend'],
    ['funnel', 'receiver', 'funnel'],
    ['paper', 'receiver', 'paper'],
    ['cup', 'receiver', 'decant'],
  ],
  titration: [
    ['acid', 'cup', 'fill'],
    ['indicator', 'cup', 'indicator'],
    ['base', 'burette', 'burette'],
    ['burette', 'cup', 'dose'],
    ['rod', 'cup', 'mix'],
    ['ph', 'cup', 'measure'],
  ],
  'sodium-water': [
    ['water', 'cup', 'fill'],
    ['indicator', 'cup', 'indicator'],
    ['blade', 'tray', 'cut'],
    ['forceps', 'tray', 'take'],
    ['forceps', 'tray', 'putDown'],
    ['forceps', 'cup', 'lift'],
    ['forceps', 'cup', 'drop'],
  ],
  'ohms-law': [
    ['red', 'source', 'positive'],
    ['black', 'source', 'negative'],
    ['red', 'lamp', 'red'],
    ['black', 'lamp', 'black'],
  ],
  'gas-pressure': [
    ['gas', 'chamber', 'charge'],
    ['piston', 'chamber', 'seal'],
  ],
  pendulum: [
    ['thread', 'stand', 'thread'],
    ['bob', 'stand', 'bob'],
  ],
  spring: [
    ['spring', 'stand', 'spring'],
    ['ruler', 'stand', 'zero'],
    ['weight', 'stand', 'hang'],
  ],
  breathing: [
    ['tube', 'jar', 'tube'],
    ['left', 'jar', 'left'],
    ['right', 'jar', 'right'],
    ['membrane', 'jar', 'diaphragm'],
  ],
  'human-heart': [['sensor', 'atlas', 'toggle']],
  'frog-anatomy': [
    ['lens', 'atlas', 'lens'],
    ['layers', 'atlas', 'nextLayer'],
  ],
  pupil: [
    ['ruler', 'atlas', 'ruler'],
    ['light', 'atlas', 'align'],
  ],
};
const required = {
  'ohms-law': { power: ['switch'], short: ['switch'], record: ['source', 'lamp'] },
  'human-heart': { record: ['atlas', 'sensor'] },
  'frog-anatomy': { record: ['atlas'], lens: ['lens', 'atlas'], nextLayer: ['layers', 'atlas'] },
  pendulum: { stopWatch: ['timer'], record: ['timer'] },
  spring: { record: ['meter'] },
  filtration: { drain: ['receiver'] },
  pupil: { lightOn: ['light'], lightOff: ['light'] },
};
export function needs(s, key) {
  const pair = pairs[s.id].find((p) => p[2] === key);
  return pair ? pair.slice(0, 2) : required[s.id]?.[key] || [];
}
export function equipped(s, key) {
  return !s.desk || usingTap(s, key) || needs(s, key).every((k) => position(s, k));
}
export function assembly(s, k) {
  const b = s.setup || {};
  if (s.id === 'filtration' && ((k === 'funnel' && b.funnel) || (k === 'paper' && b.paper)))
    return 'receiver';
  if (s.id === 'breathing' && b[k === 'membrane' ? 'diaphragm' : k]) return 'jar';
  if (s.id === 'gas-pressure' && k === 'piston' && s.sealed) return 'chamber';
  if (s.id === 'pendulum' && b[k]) return 'stand';
  if (s.id === 'spring' && (k === 'weight' ? b.hang : k === 'ruler' ? b.zero : b[k])) return 'stand';
  if (s.id === 'pupil' && k === 'ruler' && b.ruler) return 'atlas';
  return k;
}
export function startDesk(s) {
  if (s.desk) return;
  const kit = kits[s.id],
    placed = {};
  // Continuing after a lesson keeps the actual equipment in use on the bench.
  if (s.step || s.complete) for (const a of kit) placed[a.key] = { x: a.x, z: a.z };
  s.desk = { kit, placed, held: null, selected: null, version: 1 };
  if (lessonTaps[s.id])
    for (const a of kit) {
      if (placed[a.key] && !clearOfTap(a, Math.min(0.96, a.r))) put(s, a);
    }
}
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export function onTable(a, x, z) {
  const r = Math.min(0.93, a.r);
  return { x: clamp(x, -4.11 + r, 4.11 - r), z: clamp(z, -2.49 + r * 0.6, 2.49 - r * 0.6) };
}
export function position(s, k) {
  const d = s.desk;
  if (!d) return;
  if (d.held?.key === k && d.held.pos) return d.held.pos;
  return d.placed[k];
}
export function put(s, a, point = a) {
  const d = s.desk;
  const tap = lessonTaps[s.id];
  if (tap?.key === a.key && point === outlet) return (d.placed[a.key] = { ...outlet });
  const p = onTable(a, point.x, point.z);
  // Preserve a user's drop point, moving it only as far as necessary to clear another base.
  const clear = (q) =>
    (!tap || clearOfTap(q, Math.min(0.96, a.r))) &&
    d.kit.every((other) => {
      if (other.key === a.key || assembly(s, other.key) !== other.key) return true;
      const there = d.placed[other.key];
      return !there || Math.hypot(there.x - q.x, there.z - q.z) >= a.r + other.r + 0.025;
    });
  if (clear(p)) return (d.placed[a.key] = p);
  for (let i = 1; i < 450; i++) {
    const angle = i * 2.399963,
      r = 0.138 * Math.sqrt(i);
    const q = onTable(a, p.x + Math.cos(angle) * r, p.z + Math.sin(angle) * r);
    if (clear(q)) return (d.placed[a.key] = q);
  }
  return d.placed[a.key] ?? (d.placed[a.key] = onTable(a, a.x, a.z));
}
export const stirring = (k) => ['mix', 'stir', 'suspend'].includes(k);
export const metered = {
  waterDose: ['waterDose', 10, 10],
  water: ['batch', 50, 10],
  dose: ['dose', 0.1, 0.1],
  sand: ['sand', 5, 5],
  sample: ['sample', 20, 10],
};
export function pourSpec(s, key) {
  return key === 'fill' && s.id === 'sodium-water' ? ['water', 30, 10] : metered[key];
}
export function portion(s, key, t) {
  const spec = pourSpec(s, key);
  if (!spec) return;
  const [name, min, step] = spec;
  const amount = clamp(Math.round((s.params[name] * t) / step) * step, min, s.params[name]);
  return { name, amount: +amount.toFixed(2) };
}
export function addStroke(hold, dx, dy, r) {
  // Ignore jitter and teleports. Scale distance by the rendered vessel radius.
  const delta = Math.hypot(dx, dy) / Math.max(12, r);
  if (delta > 0.045) hold.progress = clamp(hold.progress + Math.min(0.75, delta) / 5.4, 0, 1);
  return hold.progress;
}
