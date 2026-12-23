import { catalog, name } from './Inventory.js';
import { tr } from './Experiments.js';

export const round = (v, d = 2) => Number(v.toFixed(d));
export const volume = (a) =>
  Object.entries(a.mix).reduce((v, [key, n]) => (catalog[key].unit === 'ml' ? v + n : v), 0);
export const mass = (a) => Object.values(a.mix).reduce((v, n) => v + n, 0);
export function acidity(a) {
  const v = volume(a);
  if (!v) return null;
  const c = (((a.mix.acid || 0) - (a.mix.base || 0)) * 0.01) / v;
  // Include water autoionization near the equivalence point.
  const log = -Math.log10((Math.abs(c) + Math.hypot(c, 2e-7)) / 2);
  return c < 0 ? 14 - log : log;
}
export function tint(a) {
  const { redDye: r = 0, blueDye: b = 0, yellowDye: y = 0, indicator } = a.mix;
  if (r + b + y) {
    // A simple artist's palette. Dilution lightens all three channels.
    const white = volume(a) * 0.002;
    const colors = [
      [244, 34, 82],
      [36, 88, 239],
      [255, 211, 8],
    ];
    const rgb = colors[0].map((_, i) =>
      Math.round(
        (r * colors[0][i] + b * colors[1][i] + y * colors[2][i] + white * 245) / (r + b + y + white),
      ),
    );
    return '#' + rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
  }
  if (indicator) {
    const p = acidity(a);
    return p < 3
      ? '#ea354a'
      : p < 5
        ? '#ff9425'
        : p < 6.5
          ? '#f7e040'
          : p < 7.5
            ? '#54cd6a'
            : p < 9
              ? '#1dbdc7'
              : p < 11
                ? '#4264ff'
                : '#8624ce';
  }
  return '#79cdec';
}

export function sediment(a) {
  const v = volume(a);
  const m = a.mix;
  return {
    sand: m.sand || 0,
    salt: Math.max(0, (m.salt || 0) - (a.stirred ? v * 0.36 : 0)),
    sugar: Math.max(0, (m.sugar || 0) - (a.stirred ? v * 2 : 0)),
  };
}
const nonempty = (a) => mass(a) > 1e-7;
const full = () =>
  tr('Idish sig‘imi yetmaydi. Miqdorni kamaytiring.', 'Недостаточно места. Уменьшите дозу.');
const empty = () => tr('Avval idishga modda soling.', 'Сначала добавьте вещество.');
const liquid = () => tr('Suyuqlik kerak.', 'Нужна жидкость.');
// All quantities are tracked per vessel. Suspended solids follow a bulk pour,
// while an aspirating pipette and a paper filter retain the sediment.
export function transfer(from, to, amount) {
  const v = volume(from);
  if (!v) return liquid();
  const n = Math.min(v, amount);
  if (volume(to) + n > catalog[to.key].capacity + 1e-7) return full();
  const ratio = n / v;
  const rest = sediment(from);
  const old = mass(to);
  for (const [key, q] of Object.entries(from.mix)) {
    const keep = to.filtered || to.key === 'pipette' ? rest[key] || 0 : 0;
    const delta = (q - keep) * ratio;
    if (delta > 1e-9) to.mix[key] = (to.mix[key] || 0) + delta;
    from.mix[key] -= delta;
    if (from.mix[key] < 1e-8) delete from.mix[key];
  }
  to.care = 'used';
  const next = mass(to);
  to.temp = (to.temp * old + from.temp * (next - old)) / next;
  if (!old) to.stirred = from.stirred;
  if (!nonempty(from)) {
    from.care = 'drained';
    from.temp = 22;
    from.stirred = false;
  }
}

export function chemistry(a, b) {
  if (!catalog[b.key].capacity) return;
  if (catalog[a.key].group === 'stocks' && b.key !== 'pipette') {
    return {
      verb: tr('Qo‘shish', 'Добавить'),
      run() {
        const { unit } = catalog[a.key];
        if (unit === 'ml' && volume(b) + a.value > catalog[b.key].capacity + 1e-7) return full();
        if (unit === 'g' && b.filtered) return tr('Avval filtrni oling.', 'Снимите фильтр.');
        if (unit === 'g' && mass(b) - volume(b) + a.value > catalog[b.key].capacity) return full();
        b.care = 'used';
        const prev = mass(b);
        b.temp = (prev * b.temp + a.value * 22) / (prev + a.value);
        b.mix[a.key] = (b.mix[a.key] || 0) + a.value;
        if (unit === 'g') b.stirred = false;
      },
    };
  }
  if (catalog[a.key].capacity) {
    if (a.key === 'pipette' && !volume(a))
      return { verb: tr('Tortib olish', 'Набрать'), run: () => transfer(b, a, a.value) };
    return { verb: tr('Quyish', 'Перелить'), run: () => transfer(a, b, a.value) };
  }
  switch (a.key) {
    case 'filter':
      if (b.key !== 'pipette')
        return {
          verb: b.filtered
            ? tr('Filtrni olish', 'Снять фильтр')
            : tr('Filtr qo‘yish', 'Установить фильтр'),
          run() {
            b.filtered = !b.filtered;
          },
        };
      break;
    case 'rod':
      if (b.key !== 'pipette')
        return {
          verb: tr('Aralashtirish', 'Перемешать'),
          run() {
            if (!volume(b)) return liquid();
            b.stirred = true;
          },
        };
      break;
    case 'bath':
      return {
        verb: tr('Haroratni tenglashtirish', 'Выровнять температуру'),
        run() {
          if (!nonempty(b)) return empty();
          b.temp = a.value;
        },
      };
    case 'ph':
    case 'balance':
    case 'thermometer':
      return {
        verb: tr('O‘lchash', 'Измерить'),
        run() {
          if (a.key === 'ph' && !volume(b)) return liquid();
          if (a.key === 'thermometer' && !nonempty(b)) return empty();
          a.target = b.id;
        },
      };
  }
}
export function composition(a) {
  const v = volume(a);
  const rows = [round(v) + ' / ' + catalog[a.key].capacity + ' ml'];
  for (const [key, n] of Object.entries(a.mix)) {
    const d = catalog[key];
    rows.push(
      (key === 'acid' || key === 'base' ? d.formula.split(' ')[0] : name(key)) +
        ' · ' +
        (n < 0.005 ? '<0.005' : round(n)) +
        ' ' +
        d.unit,
    );
  }
  if (a.care === 'drained' && a.key !== 'pipette') rows.push(tr('Yuvilmagan', 'Не промыто'));
  if (a.care === 'washed') rows.push(tr('Yuvilgan', 'Промыто'));
  if (a.filtered) rows.push(tr('Filtr o‘rnatilgan', 'Фильтр установлен'));
  if (a.stirred) rows.push(tr('Aralashtirildi', 'Перемешано'));
  const residue = Object.values(sediment(a)).reduce((x, y) => x + y, 0);
  if (residue > 1e-6) rows.push(tr('Erimagan', 'Остаток') + ' · ' + round(residue) + ' g');
  if (a.mix.acid && a.mix.base) rows.push('H⁺ + OH⁻ → H₂O');
  if (a.mix.indicator) rows.push('pH ≈ ' + round(acidity(a), 1));
  return rows;
}
