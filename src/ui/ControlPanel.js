import { tr, isChem } from '../core/Experiments.js';
import { layers, anatomyParts } from '../graphics/Anatomy.js';
import { t } from '../i18n/index.js';
import { icon, button } from './AppShell.js';

function ranges(id) {
  switch (id) {
    case 'titration':
      return [
        ['acid', 'HCl', 0.05, 0.2, 0.01, 'M'],
        ['base', 'NaOH', 0.1, 0.2, 0.01, 'M'],
        ['dose', tr('Bir marta qo‘shish', 'Объём порции'), 0.1, 5, 0.1, 'mL'],
      ];
    case 'ohms-law':
      return [
        ['volts', tr('Kuchlanish', 'Напряжение'), 0, 12, 0.5, 'V'],
        ['ohms', tr('Qarshilik', 'Сопротивление'), 2, 100, 1, 'Ω'],
      ];
    case 'gas-pressure':
      return [
        ['kelvin', tr('Harorat', 'Температура'), 100, 800, 5, 'K'],
        ['litres', tr('Hajm', 'Объём'), 5, 20, 1, 'L'],
      ];
    case 'human-heart':
      return [
        ['bpm', tr('Yurak urishi', 'Пульс'), 45, 160, 1, 'bpm'],
        ['stroke', tr('Zarba hajmi', 'Ударный объём'), 40, 110, 5, 'mL'],
      ];
    case 'frog-anatomy':
      return [];
    default:
      return [
        ['mass', t('units.mass'), 10, 1000, 5, 'mg'],
        ['water', t('units.water'), 30, 500, 10, 'mL'],
        ['temp', t('units.temp'), 5, 80, 5, '°C'],
      ];
  }
}
function switches(state) {
  const items = [
    ['goggles', tr('Ko‘zoynak', 'Очки'), 'glasses'],
    ['gloves', tr('Qo‘lqop', 'Перчатки'), 'hand'],
    ['coat', tr('Xalat', 'Халат'), 'shirt'],
  ];
  return `<label class="indicator">${tr('Indikator', 'Индикатор')}
    <select id="indicator">
      ${[
        ['none', tr('Indikatorsiz', 'Без индикатора')],
        ['phenol', t('tools.ff')],
        ['universal', t('tools.ui')],
      ]
        .map(
          ([v, name]) =>
            `<option value="${v}" ${v === state.params.indicator ? 'selected' : ''}>${name}</option>`,
        )
        .join('')}
    </select></label>
    <div class="safety">
      <h3>${icon('shield-check', 18)}${tr('Xavfsizlik', 'Безопасность')}</h3>
      <div class="ppe">${items
        .map(
          ([id, name, sym]) => `<label>
        <input type="checkbox" id="safety-${id}" data-safety="${id}" ${state.safety[id] ? 'checked' : ''}>
        ${icon(sym, 21)}${name}${icon('check', 11)}</label>`,
        )
        .join('')}</div>
      <div class="row split protections">${['shield', 'lid'].map((key) => `<label class="row"><input type="checkbox" role="switch" data-option="${key}" ${state.params[key] ? 'checked' : ''}>${t('tools.' + key)}</label>`).join('')}</div>
    </div>`;
}
function action(s) {
  switch (s.id) {
    case 'titration':
      return ['pipette', tr('NaOH qo‘shish', 'Добавить NaOH')];
    case 'frog-anatomy':
      return ['arrow-right', layers()[(s.layer + 1) % 4]];
    case 'ohms-law':
      return [
        'zap',
        s.running ? tr('Zanjirni uzish', 'Разомкнуть цепь') : tr('Zanjirni ulash', 'Замкнуть цепь'),
      ];
    case 'gas-pressure':
    case 'human-heart':
      return s.running ? ['pause', tr('Pauza', 'Пауза')] : ['play', tr('Boshlash', 'Запустить')];
    default:
      if (s.report) return ['file-text', t('quiz.pdf'), 'quiz'];
      if (s.phase === 'done') return ['clipboard-check', t('lab.quiz'), 'quiz'];
      if (s.phase === 'broke' || s.expired) return ['rotate-ccw', t('common.reset'), 'reset'];
      if (s.phase === 'react') return ['activity', tr('Reaksiya ketmoqda', 'Идёт реакция'), 'react'];
      if (s.took) return ['droplets', t('tools.drop'), 'drop'];
      if (s.prepped) return ['move-3d', t('tools.take'), 'take'];
      return ['scissors', tr('Natriyni kesish', 'Разрезать натрий'), 'cut'];
  }
}

export function controls(lab) {
  const s = lab.state,
    id = lab.info.id;
  const [sym, text, step] = action(s);
  const locked = s.phase !== 'idle' || s.expired;
  const bio = lab.info.subject === 'bio';
  const p = lab.panel;
  p.innerHTML = `<div class="row split panel-head"><h2>${icon('sliders-horizontal', 20)}${tr('Boshqaruv', 'Управление')}</h2>
    ${isChem(id) ? button('btn-random', 'dice-5', t('common.rnd')) : ''}</div>
    <div class="inputs">${ranges(id)
      .map(([key, title, min, max, inc, unit]) => {
        const value = s.params[key];
        const disabled = locked || (s.volume && id === 'titration' && key !== 'dose');
        return `<label class="range"><span class="row split">${title}<output>${value} ${unit}</output></span>
      <input type="range" min="${min}" max="${max}" step="${inc}" id="param-${key}" data-key="${key}" data-unit="${unit}" value="${value}" style="--fill:${(100 * (value - min)) / (max - min)}%" ${disabled ? 'disabled' : ''}></label>`;
      })
      .join('')}</div>
    ${isChem(id) ? switches(s) : ''}
    ${id === 'ohms-law' ? `<button id="short">${tr('Qisqa tutashuv', 'Короткое замыкание')}</button>` : ''}
    ${
      id === 'frog-anatomy'
        ? `<select id="layer" aria-label="${tr('Qatlam', 'Слой')}">${layers()
            .map((name, i) => `<option value="${i}" ${i === s.layer ? 'selected' : ''}>${name}</option>`)
            .join('')}</select>`
        : ''
    }
    ${
      bio
        ? `<div class="parts">${anatomyParts(s)
            .map(
              ([name], i) =>
                `<button data-part="${i}" class="${i === s.part ? 'selected' : ''}">${name}</button>`,
            )
            .join('')}</div><p>${anatomyParts(s)[s.part][1]}</p>`
        : ''
    }
    <div class="actions">
    ${button('btn-reset', 'rotate-ccw', t('common.reset'))}
    <button class="primary" id="btn-${step || 'run'}" data-action ${step === 'react' || s.volume === 50 ? 'disabled' : ''}>${icon(sym)}${text}</button>
    </div>`;
  p.oninput = (e) => {
    const el = e.target,
      key = el.dataset.key;
    if (!key) return;
    const value = Number(el.value);
    s.params[key] = value;
    if (isChem(id)) s.setParams({ [key]: value });
    else s.compute();
    el.previousElementSibling.querySelector('output').textContent = value + ' ' + el.dataset.unit;
    el.style.setProperty('--fill', (100 * (value - el.min)) / (el.max - el.min) + '%');
    lab.refresh();
  };
  p.onchange = (e) => {
    const el = e.target;
    if (el.dataset.safety) s.setSafety({ [el.dataset.safety]: el.checked });
    if (el.dataset.option) s.params[el.dataset.option] = el.checked;
    if (el.id === 'indicator') {
      s.params.indicator = el.value;
      s.pink = false;
      s.drops = 0;
      if (el.value !== 'none') s.addIndicator(el.value);
    }
    if (el.id === 'layer') {
      s.layer = +el.value;
      s.part = 0;
      controls(lab);
    }
    lab.refresh();
  };
  p.querySelector('#btn-reset').onclick = () => lab.reset();
  p.querySelector('[data-action]').onclick = () => lab.act(step);
  p.querySelectorAll('[data-part]').forEach(
    (b) =>
      (b.onclick = () => {
        s.part = +b.dataset.part;
        controls(lab);
        lab.refresh();
      }),
  );
  if (isChem(id)) {
    p.querySelector('#btn-random').disabled = locked;
    p.querySelector('#btn-random').onclick = () => {
      s.randomize();
      controls(lab);
      lab.refresh();
    };
    p.querySelectorAll('[data-safety]').forEach((el) => (el.disabled = locked));
    p.querySelector('[data-option="shield"]').disabled = locked;
    p.querySelector('[data-option="lid"]').disabled = s.expired || s.broke || s.phase === 'done';
  }
  if (id === 'ohms-law')
    p.querySelector('#short').onclick = () => {
      s.running = false;
      s.short = true;
      s.compute();
      lab.shell.showToast(tr('Himoya zanjirni uzdi', 'Защита разомкнула цепь'));
      lab.refresh();
      controls(lab);
    };
}
