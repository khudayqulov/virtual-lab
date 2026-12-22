import { workshops, initWork, computeWork, tickWork, workMeasures, isWorkshop } from './Workshop.js';
import { ChemEngine } from './ChemEngine.js';
import { i18n, t } from '../i18n/index.js';
export const tr = (uz, ru) => (i18n.getLocale() === 'ru' ? ru : uz);
export const labs = [
  {
    id: 'sodium-water',
    subject: 'chem',
    icon: 'flask-conical',
    tiers: ['school', 'abit'],
    name: ['Natriy va suv', 'Натрий и вода'],
    formula: '2Na + 2H₂O → 2NaOH + H₂↑',
    guide: [
      'Himoya vositalarini tanlang. Natriy miqdori va suv parametrlarini belgilang. Virtual skalpel va pinset yordamida namunani suvga tushiring. pH, harorat va gaz hajmini kuzating.',
      'Выберите средства защиты и параметры опыта. Отрежьте образец виртуальным скальпелем, возьмите пинцетом и опустите в воду. Следите за pH, температурой и объёмом газа.',
    ],
  },
  {
    id: 'titration',
    subject: 'chem',
    icon: 'pipette',
    tiers: ['abit', 'stud'],
    name: ['Kislota va ishqorni titrlash', 'Кислотно-основное титрование'],
    formula: 'HCl + NaOH → NaCl + H₂O',
    guide: [
      '25 ml HCl ga byuretkadan NaOH qo‘shing. pH keskin o‘zgaradigan ekvivalentlik nuqtasini toping. Grafikdagi har bir nuqta qo‘shilgan ishqorning yangi hajmiga mos keladi.',
      'Добавляйте NaOH из бюретки к 25 мл HCl. Найдите точку эквивалентности по скачку pH. Каждая точка графика соответствует новому объёму щёлочи.',
    ],
  },
  {
    id: 'ohms-law',
    subject: 'phys',
    icon: 'zap',
    tiers: ['school', 'abit', 'stud'],
    name: ['Om qonuni', 'Закон Ома'],
    formula: 'I = U / R   ·   P = U × I',
    guide: [
      'Kuchlanish va qarshilikni tanlang, zanjirni ulang. Tok kuchini amperda va quvvatni vattda solishtiring. Qisqa tutashuvda himoya zanjirni uzadi.',
      'Выберите напряжение и сопротивление, замкните цепь. Сравните ток и мощность. При коротком замыкании срабатывает защита.',
    ],
  },
  {
    id: 'gas-pressure',
    subject: 'phys',
    icon: 'gauge',
    tiers: ['school', 'abit'],
    name: ['Gaz bosimi', 'Давление газа'],
    formula: 'pV = nRT',
    guide: [
      'Ideal gaz modelida haroratni oshiring va hajmni o‘zgartiring. Molekulalar tezligi va bosimga ta’sirini solishtiring. Gaz miqdori doimiy.',
      'Изменяйте температуру и объём идеального газа. Сравнивайте скорость молекул и давление при неизменном количестве вещества.',
    ],
  },
  {
    id: 'human-heart',
    subject: 'bio',
    icon: 'heart-pulse',
    tiers: ['school', 'stud'],
    name: ['Odam yuragi', 'Сердце человека'],
    formula: 'Q = HR × SV',
    guide: [
      'Yurak kameralarini tanlang. Qisqarishlar tezligini o‘zgartiring va klapanlar, EKG hamda minutlik qon hajmini kuzating.',
      'Выберите камеру сердца. Измените частоту сокращений и наблюдайте за клапанами, ЭКГ и минутным объёмом крови.',
    ],
  },
  {
    id: 'frog-anatomy',
    subject: 'bio',
    icon: 'rabbit',
    tiers: ['school', 'stud'],
    name: ['Qurbaqa anatomiyasi', 'Анатомия лягушки'],
    formula: 'Rana temporaria',
    guide: [
      'Tashqi tuzilishdan skeletgacha to‘rtta qatlamni oching. Tuzilmalarni tanlab, vazifalarini o‘rganing.',
      'Откройте четыре слоя от кожи до скелета. Выберите структуры, чтобы узнать их функции.',
    ],
  },
  ...workshops,
];
export const isChem = (id) => id === 'sodium-water';

export function titrationPH(p, volume) {
  const excess = (25 * p.acid - volume * p.base) / (25 + volume);
  const h = (Math.abs(excess) + Math.sqrt(excess ** 2 + 4e-14)) / 2;
  return excess >= 0 ? -Math.log10(h) : 14 + Math.log10(h);
}
export class Experiment {
  constructor(id) {
    this.id = id;
    this.params = {
      acid: 0.1,
      base: 0.1,
      dose: 5,
      volts: 6,
      ohms: 12,
      kelvin: 300,
      litres: 10,
      bpm: 72,
      stroke: 70,
      lid: false,
      shield: false,
    };
    this.phase = 'idle';
    this.time = 0;
    this.volume = 0;
    this.layer = 0;
    this.part = null;
    this.beat = 0;
    this.short = false;
    this.running = false;
    this.curve = [];
    initWork(this);
    this.compute();
  }
  compute() {
    if (isWorkshop(this.id)) return computeWork(this);
    const p = this.params;
    switch (this.id) {
      case 'titration': {
        this.pH = titrationPH(p, this.volume);
        this.pink = this.pH > 8.2;
        this.equivalent = (25 * p.acid) / p.base;
        if (!this.volume) this.curve = [];
        if (this.curve.at(-1)?.[0] !== this.volume) this.curve.push([this.volume, this.pH]);
        break;
      }
      case 'ohms-law':
        this.current = this.running ? p.volts / p.ohms : 0;
        this.power = this.current * p.volts;
        break;
      case 'gas-pressure':
        this.pressure = (8.314 * p.kelvin) / p.litres;
        this.speed = Math.sqrt((3 * 8.314 * p.kelvin) / 0.028);
        break;
      case 'human-heart':
        this.output = (p.bpm * p.stroke) / 1000;
        break;
    }
  }
  update(dt) {
    if (!this.running) return;
    this.time += dt;
    tickWork(this, dt);
    if (this.id === 'human-heart') this.beat = (this.beat + (dt * this.params.bpm) / 60) % 1;
    if (this.id === 'gas-pressure') this.travel = (this.travel || 0) + dt * this.speed * 0.001;
  }
  act() {
    this.short = false;
    this.running = !this.running;
    this.compute();
  }
}
export function createState(id) {
  const state = isChem(id) ? new ChemEngine() : new Experiment(id);
  state.id = id;
  state.safety ??= { goggles: false, gloves: false, coat: false };
  if (isChem(id)) state.params.indicator = 'phenol';
  state.step = 0;
  state.log = [];
  state.motion = null;
  state.seen = [];
  state.complete = false;
  state.free = false;
  state.cables = { positive: false, negative: false, red: false, black: false };
  return state;
}
export function measurements(s) {
  if (isWorkshop(s.id)) return workMeasures(s);
  switch (s.id) {
    case 'titration':
      return [
        [tr('NaOH hajmi', 'Объём NaOH'), s.volume + (s.pending || 0), 'mL', 'pipette'],
        ['pH', s.pH, '', 'droplets'],
        [tr('Ekvivalent hajm', 'Экв. объём'), s.equivalent, 'mL', 'beaker'],
      ];
    case 'ohms-law':
      return [
        [tr('Kuchlanish', 'Напряжение'), s.params.volts, 'V', 'zap'],
        [tr('Tok kuchi', 'Сила тока'), s.current, 'A', 'activity'],
        [tr('Quvvat', 'Мощность'), s.power, 'W', 'gauge'],
      ];
    case 'gas-pressure':
      return [
        [tr('Harorat', 'Температура'), s.params.kelvin, 'K', 'thermometer'],
        [tr('Bosim', 'Давление'), s.pressure, 'kPa', 'gauge'],
        [tr('Tezlik (RMS)', 'Скорость (RMS)'), s.speed, 'm/s', 'wind'],
      ];
    case 'human-heart':
      return [
        [tr('Yurak urishi', 'Пульс'), s.params.bpm, 'bpm', 'heart-pulse'],
        [tr('Zarba hajmi', 'Ударный объём'), s.params.stroke, 'mL', 'droplets'],
        [tr('Qon oqimi', 'Кровоток'), s.output, 'L/min', 'activity'],
      ];
    case 'frog-anatomy':
      return [];
    default:
      return [
        [tr('Harorat', 'Температура'), s.T, '°C', 'thermometer'],
        [tr('pH darajasi', 'Уровень pH'), s.pH, '', 'droplets'],
        [t('units.h2'), s.h2ml(), 'mL', 'wind'],
      ];
  }
}
