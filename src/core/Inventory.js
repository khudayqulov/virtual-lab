import { tr } from './Experiments.js';

export const groups = {
  vessels: ['Idishlar', 'Посуда'],
  stocks: ['Moddalar', 'Вещества'],
  tools: ['Asboblar', 'Приборы'],
  circuit: ['Elektr', 'Электричество'],
  mechanics: ['Mexanika', 'Механика'],
  gas: ['Gaz', 'Газ'],
  models: ['Modellar', 'Модели'],
  factors: ['Omillar', 'Факторы'],
};

export const shelves = { chem: [], phys: [], bio: [] };
export const catalog = {};
function add(subject, group, key, uz, ru, icon, options = {}) {
  catalog[key] = { subject, group, key, uz, ru, icon, ...options };
  shelves[subject].push(key);
}
const setting = (uz, ru, unit, min, max, value, step = 1) => ({
  param: { uz, ru, unit, min, max, value, step },
});
const dose = (max, value, unit = 'ml', step = 1) =>
  setting('Miqdor', 'Количество', unit, step, max, value, step);
for (const [key, uz, ru, icon, capacity] of [
  ['cup', 'Stakan', 'Стакан', 'beaker', 250],
  ['cylinder', 'Menzurka', 'Мензурка', 'flask-conical', 100],
  ['tube', 'Probirka', 'Пробирка', 'flask-round', 25],
  ['pipette', 'Pipetka', 'Пипетка', 'pipette', 5],
])
  add('chem', 'vessels', key, uz, ru, icon, {
    capacity,
    ...dose(capacity, Math.min(25, capacity), 'ml', capacity <= 25 ? 0.5 : 1),
  });
for (const [key, uz, ru, formula, tint, unit = 'ml', amount = 25] of [
  ['water', 'Suv', 'Вода', 'H₂O', '#77d7fa', 'ml', 50],
  ['salt', 'Osh tuzi', 'Поваренная соль', 'NaCl', '#f7fcff', 'g', 2],
  ['sand', 'Qum', 'Песок', 'SiO₂', '#cb9356', 'g', 4],
  ['sugar', 'Shakar', 'Сахар', 'C₁₂H₂₂O₁₁', '#ffefcf', 'g', 3],
  ['acid', 'Kislota', 'Кислота', 'HCl · 0.01 M', '#f5b775'],
  ['base', 'Ishqor', 'Щёлочь', 'NaOH · 0.01 M', '#55ccba'],
  ['indicator', 'Universal indikator', 'Индикатор', 'pH', '#78ce56', 'ml', 0.5],
  ['redDye', 'Qizil bo‘yoq', 'Краситель красный', 'R', '#ef265a', 'ml', 1],
  ['blueDye', 'Ko‘k bo‘yoq', 'Краситель синий', 'B', '#2360ec', 'ml', 1],
  ['yellowDye', 'Sariq bo‘yoq', 'Краситель жёлтый', 'Y', '#ffcc15', 'ml', 1],
])
  add('chem', 'stocks', key, uz, ru, unit === 'g' ? 'scale' : 'droplets', {
    formula,
    tint,
    unit,
    ...dose(unit === 'g' ? 20 : amount <= 1 ? 5 : 200, amount, unit, amount <= 4 ? 0.5 : 1),
  });
const tool = (subject, ...args) => add(subject, 'tools', ...args);
tool('chem', 'rod', 'Shisha tayoqcha', 'Палочка', 'pipette');
tool('chem', 'filter', 'Qog‘oz filtr', 'Фильтр', 'flask-conical');
tool('chem', 'ph', 'pH-metr', 'pH-метр', 'gauge');
tool('chem', 'balance', 'Tarozi', 'Весы', 'scale');
tool('chem', 'thermometer', 'Termometr', 'Термометр', 'thermometer');
tool(
  'chem',
  'bath',
  'Suv hammomi',
  'Водяная баня',
  'wind',
  setting('Harorat', 'Температура', '°C', 5, 75, 40),
);

const electric = (...args) => add('phys', 'circuit', ...args);
electric(
  'battery',
  'Batareya',
  'Батарея',
  'zap',
  setting('Kuchlanish', 'Напряжение', 'V', 1, 12, 6, 0.5),
);
electric(
  'lamp',
  'Lampochka',
  'Лампочка',
  'circle-dot',
  setting('Qarshilik', 'Сопротивление', 'Ω', 2, 40, 12),
);
electric('wire', 'Sim', 'Провод', 'cable');
electric(
  'resistor',
  'Rezistor',
  'Резистор',
  'activity',
  setting('Qarshilik', 'Сопротивление', 'Ω', 1, 100, 8),
);
electric('switch', 'Kalit', 'Ключ', 'settings-2');
electric('ammeter', 'Ampermetr', 'Амперметр', 'gauge');
tool('phys', 'voltmeter', 'Voltmetr', 'Вольтметр', 'zap');
add(
  'phys',
  'mechanics',
  'pendulum',
  'Ip va shtativ',
  'Штатив с нитью',
  'orbit',
  setting('Ip uzunligi', 'Длина нити', 'cm', 20, 120, 80),
);
add(
  'phys',
  'mechanics',
  'spring',
  'Prujina',
  'Пружина',
  'move-3d',
  setting('Bikrlik', 'Жёсткость', 'N/m', 10, 100, 25),
);
add(
  'phys',
  'mechanics',
  'weight',
  'Yuk',
  'Груз',
  'scale',
  setting('Massa', 'Масса', 'g', 10, 500, 100, 10),
);
tool('phys', 'ruler', 'Chizg‘ich', 'Линейка', 'minus');
tool(
  'phys',
  'timer',
  'Sekundomer',
  'Секундомер',
  'timer',
  setting('Tebranishlar', 'Колебания', '×', 1, 20, 5),
);
add(
  'phys',
  'gas',
  'piston',
  'Gazli porshen',
  'Поршень с газом',
  'wind',
  setting('Hajm', 'Объём', 'ml', 50, 250, 100, 5),
);
add(
  'phys',
  'gas',
  'heater',
  'Termostat',
  'Термостат',
  'thermometer',
  setting('Harorat', 'Температура', '°C', 0, 100, 25),
);
tool('phys', 'gauge', 'Manometr', 'Манометр', 'gauge');

const bio = (...args) => add('bio', 'models', ...args);
bio('eye', 'Ko‘z', 'Глаз', 'eye');
bio('leaf', 'Barg', 'Лист', 'leaf');
bio('heart', 'Yurak', 'Сердце', 'heart-pulse');
bio('lungs', 'O‘pka', 'Лёгкие', 'wind');
bio('frog', 'Qurbaqa', 'Лягушка', 'rabbit', setting('Qatlam', 'Слой', '', 1, 4, 1));
const factor = (...args) => add('bio', 'factors', ...args);
factor(
  'light',
  'Yoritgich',
  'Светильник',
  'zap',
  setting('Yorug‘lik', 'Освещённость', 'lx', 0, 10000, 800, 100),
);
factor('moisture', 'Suv', 'Вода', 'droplets', setting('Namlik', 'Влажность', '%', 0, 100, 80, 5));
factor(
  'exercise',
  'Jismoniy yuklama',
  'Нагрузка',
  'activity',
  setting('Yuklama', 'Нагрузка', '%', 0, 100, 40, 5),
);
factor(
  'climate',
  'Iqlim kamerasi',
  'Климатическая камера',
  'thermometer',
  setting('Harorat', 'Температура', '°C', 0, 45, 25),
);
tool('bio', 'lens', 'Lupa', 'Лупа', 'zoom-in', setting('Kattalashtirish', 'Увеличение', '×', 1, 4, 2));
tool('bio', 'monitor', 'Datchik', 'Датчик', 'audio-lines');

export function name(key) {
  const d = catalog[key] || groups[key];
  return Array.isArray(d) ? tr(...d) : tr(d.uz, d.ru);
}
export const label = (a) => name(a.key) + ' ' + a.id;
