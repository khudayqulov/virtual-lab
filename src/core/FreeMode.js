import { equipped } from './Desk.js';
import { tr } from './Experiments.js';
import { protocol, perform, note } from './Activities.js';
import { workAllowed } from './Workshop.js';

const ideas = {
  'sodium-water': [
    '«Yangi sinov»da suv hajmini o‘zgartiring. Oxirgi pH ni oldingi natija bilan solishtiring.',
    'В новом опыте измените объём воды. Сравните итоговый pH с предыдущим результатом.',
  ],
  titration: [
    '«Yangi sinov»da porsiyani kichraytiring. Rang qaysi hajmda o‘zgaradi?',
    'В новом опыте уменьшите порцию. При каком объёме меняется цвет?',
  ],
  'ohms-law': [
    'Tokni yoqing. Kuchlanishni o‘zgartirmay qarshilikni ikki baravar oshiring. Tok kuchi qanday o‘zgaradi?',
    'Подайте питание. Удвойте сопротивление при том же напряжении. Что произойдёт с силой тока?',
  ],
  'gas-pressure': [
    'Hajm va haroratni birga o‘zgartirib, bosimni 250 kPa ga yaqinlashtiring.',
    'Меняя объём и температуру, добейтесь давления около 250 кПа.',
  ],
  'human-heart': [
    'Puls va zarba hajmini sozlang. Bir daqiqada 6 litr qon haydaydigan ikki xil holat toping.',
    'Меняйте пульс и ударный объём. Найдите два сочетания, при которых сердце перекачивает 6 л в минуту.',
  ],
  'frog-anatomy': [
    'Ichki a’zolar qatlamini tanlang. Lupa yordamida yurak va o‘pkani toping.',
    'Выберите слой внутренних органов. Найдите сердце и лёгкие под лупой.',
  ],
  dilution: [
    'Suvni yana o‘lchab, qo‘shing va aralashtiring. Modda miqdori o‘zgardimi?',
    'Отмерьте ещё воду, добавьте и размешайте. Изменилось ли количество вещества?',
  ],
  filtration: [
    'Idishlarni tozalang. Boshqa filtr bilan sinab, o‘tgan qum massasini solishtiring.',
    'Очистите посуду. Поставьте другой фильтр и сравните массу прошедшего песка.',
  ],
  pendulum: [
    'Oyda g ≈ 1,6 m/s². Shu qiymatni tanlab, ayni ip bilan tebranish vaqtini qayta o‘lchang.',
    'На Луне g ≈ 1,6 м/с². Установите это значение и повторите замер с той же нитью.',
  ],
  spring: [
    'Yukni osing. Bir xil yukda ikki xil bikrlikni sinab, cho‘zilishni solishtiring.',
    'Подвесьте груз. Сравните удлинение при двух значениях жёсткости с тем же грузом.',
  ],
  breathing: [
    'Havo sizishini 50% ga qo‘ying. Membranani yana pastga torting. Sharlar qanchalik kengaydi?',
    'Установите утечку 50%. Ещё раз потяните мембрану вниз. Насколько раздулись шарики?',
  ],
  pupil: [
    'Chiroqni yoqing. Masofani o‘zgartirib, qorachiq diametrini ikki marta o‘lchang.',
    'Включите лампу. Меняя расстояние, дважды измерьте диаметр зрачка.',
  ],
};
export function suggestion(s) {
  return s.complete
    ? tr(...ideas[s.id])
    : tr(
        'Asbob tanlang, sozlamalarni o‘zgartiring yoki yangi sinov boshlang.',
        'Выбирайте инструменты, меняйте настройки или начните новый замер.',
      );
}
const chem = ['sodium-water', 'titration', 'filtration', 'dilution'];
export function needsPPE(s) {
  return chem.includes(s.id) && !s.protected;
}
export function freeControls(s) {
  const actions = [],
    fields = [];
  const b = s.setup || {},
    c = s.cables;
  const available = protocol(s);
  const add = (key, condition, label, target) => {
    if (!condition || !equipped(s, key)) return;
    const a = available.find((item) => item.key === key) || { key, duration: 0 };
    actions.push({ ...a, label: label ? tr(...label) : a.label, target: target || a.target });
  };
  const record = (ok) => add('record', ok, ['Daftarga yozish', 'Записать в журнал']);
  const play = () =>
    add('toggle', true, s.running ? ['Pauza', 'Пауза'] : ['Ishga tushirish', 'Запустить']);
  if (needsPPE(s)) {
    add('protect', true);
    return { actions, fields };
  }
  switch (s.id) {
    case 'sodium-water':
      if (!s.filled) fields.push('water', 'temp');
      if (!s.prepped && s.phase === 'idle') fields.push('mass');
      add('fill', !s.filled);
      add('indicator', s.filled && s.phase !== 'react' && s.params.indicator !== 'none');
      add('cut', !s.prepped && s.phase === 'idle');
      add('take', s.prepped && !s.took);
      add('lift', s.took && !s.lifted && s.filled);
      add('drop', s.took && s.lifted);
      add('putDown', s.took, ['Patnisga qaytarish', 'Вернуть на поднос']);
      record(s.filled && s.phase !== 'react');
      break;
    case 'titration':
      if (!s.filled) fields.push('acid');
      if (!s.loaded) fields.push('base');
      if (!s.pending && s.volume < 50) fields.push('dose');
      add('fill', !s.filled);
      add('burette', !s.loaded);
      add('indicator', s.filled && !s.indicated);
      add('dose', s.loaded && s.filled && !s.pending && s.volume < 50);
      add('mix', s.pending && !s.mixed);
      add('measure', s.mixed);
      record(s.filled && !s.pending);
      break;
    case 'ohms-law':
      fields.push('volts', 'ohms');
      for (const [plug, lead, sym] of [
        ['positive', 'red', '+'],
        ['negative', 'black', '−'],
      ]) {
        add(plug, !s.running && !c[plug]);
        add(lead, !s.running && c[plug] && !c[lead]);
        add('remove' + plug, !s.running && c[plug], [sym + ' simni uzish', 'Снять провод ' + sym]);
      }
      add(
        'power',
        c.red && c.black,
        s.running ? ['Tokni o‘chirish', 'Отключить питание'] : ['Tokni yoqish', 'Включить питание'],
      );
      add('short', s.running, ['Himoyani sinash', 'Проверить защиту']);
      record(c.red && c.black);
      break;
    case 'gas-pressure':
      fields.push('kelvin');
      add('charge', !s.charged);
      add('seal', s.charged && !s.sealed);
      if (s.sealed) {
        fields.push('litres');
        play();
        record(true);
        add('vent', true, ['Gazni chiqarish', 'Выпустить газ']);
      }
      break;
    case 'human-heart':
      fields.push('bpm', 'stroke');
      play();
      record(true);
      break;
    case 'frog-anatomy':
      if (s.desk) add('nextLayer', true, ['Keyingi qatlam', 'Следующий слой']);
      add('lens', true, s.lens ? ['Lupani yopish', 'Закрыть лупу'] : ['Lupa', 'Лупа']);
      record(s.part != null);
      break;
    case 'dilution':
      if (!s.prepared) fields.push('sample');
      if (!s.amount && !s.prepared) fields.push('stock');
      if (!s.measured) fields.push('waterDose');
      add('sample', !s.prepared && s.volume + s.params.sample + (s.measured || 0) <= 500);
      add('dispense', s.prepared);
      add('waterDose', !s.measured && s.volume + s.params.waterDose + s.prepared <= 500);
      add('dilute', s.measured);
      add('stir', s.volume > 0);
      record(s.volume && !s.unmixed);
      break;
    case 'filtration':
      if (!b.water) fields.push('batch');
      if (!b.sand) fields.push('sand');
      if (!b.paper) fields.push('pore');
      add('water', !b.water);
      add('sand', !b.sand);
      add('suspend', b.water && b.sand && !b.decant);
      add('funnel', !b.funnel);
      add('paper', b.funnel && !b.paper);
      add('decant', b.paper && b.suspend && !b.decant);
      add('drain', b.decant && !b.drain);
      record(b.drain);
      add('removePaper', b.paper && !b.decant, ['Filtrni olish', 'Снять фильтр']);
      add('clean', b.drain, ['Idishlarni tozalash', 'Очистить посуду']);
      break;
    case 'pendulum':
      if (!s.running) {
        fields.push('length', 'gravity', 'angle');
        add('thread', !b.thread);
        add('bob', b.thread && !b.bob);
        add('draw', b.bob);
        add('release', b.draw);
        record(s.cycles > 0);
      } else {
        add('stopWatch', true);
        add('halt', true, ['Yukni ushlash', 'Поймать груз']);
      }
      break;
    case 'spring':
      fields.push('stiffness', 'weight');
      add('spring', !b.spring);
      add('zero', b.spring && !b.zero);
      add('hang', b.spring && b.zero && !b.hang);
      add('unhang', b.hang);
      record(b.zero);
      break;
    case 'breathing':
      fields.push('depth', 'leak');
      add('tube', !b.tube);
      add('left', b.tube && !b.left);
      add('right', b.tube && !b.right);
      add('diaphragm', !b.diaphragm);
      if (b.tube && b.left && b.right && b.diaphragm) {
        add(s.inhaling ? 'exhale' : 'inhale', true);
        record(true);
      }
      break;
    case 'pupil':
      fields.push('light', 'distance', 'ambient');
      add('ruler', !b.ruler);
      add('align', !b.align);
      add(b.lightOn ? 'lightOff' : 'lightOn', b.align);
      record(b.ruler);
      break;
  }
  return { actions, fields };
}
export function freeAction(s, key) {
  if (s.motion || s.expired || s.broke || s.phase === 'react') return;
  if (key === 'protect' && !Object.values(s.safety).every(Boolean)) return;
  if (key === 'stopWatch' && !workAllowed(s, key)) return;
  return freeControls(s).actions.find((a) => a.key === key);
}
export function applyFree(s, key) {
  if (!freeAction(s, key)) return false;
  switch (key) {
    case 'vent':
      s.sealed = s.charged = s.running = false;
      s.params.litres = 10;
      s.compute();
      break;
    case 'putDown':
      s.lifted = s.took = false;
      break;
    case 'removepositive':
      s.cables.red = s.cables.positive = false;
      break;
    case 'removenegative':
      s.cables.black = s.cables.negative = false;
      break;
    case 'short':
      s.running = false;
      s.short = true;
      s.compute();
      break;
    case 'nextLayer':
      s.layer = (s.layer + 1) % 4;
      s.part = null;
      s.seen = [];
      s.focus = null;
      break;
    case 'lens':
      s.lens = !s.lens;
      break;
    case 'removePaper':
      s.setup.paper = false;
      break;
    case 'clean':
      s.setup = { funnel: true };
      s.compute();
      break;
    case 'toggle':
      s.act();
      break;
    case 'halt':
      s.running = false;
      s.setup.draw = false;
      s.swing = 0;
      break;
    case 'record':
      note(s);
      break;
    default:
      perform(s, key);
  }
  return true;
}
