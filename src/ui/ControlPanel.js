import { tr, isChem } from '../core/Experiments.js';
import { layers, anatomyParts } from '../graphics/Anatomy.js';
import { t } from '../i18n/index.js';
import { icon, button } from './AppShell.js';

import { protocol, allowed, conclusion } from '../core/Activities.js';
import { audio } from '../core/AudioEngine.js';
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

function ppe(s) {
  return `<div class="ppe">${[
    ['goggles', tr('Ko‘zoynak', 'Очки'), 'glasses'],
    ['gloves', tr('Qo‘lqop', 'Перчатки'), 'hand'],
    ['coat', tr('Xalat', 'Халат'), 'shirt'],
  ]
    .map(
      ([key, title, sym]) =>
        `<label><input type="checkbox" data-safety="${key}" ${s.safety[key] ? 'checked' : ''}>${icon(sym, 22)}${title}${icon('check', 12)}</label>`,
    )
    .join('')}</div>`;
}
const markers = ['A', 'B', 'C', 'D'];
export function controls(lab) {
  const s = lab.state,
    p = lab.panel,
    id = s.id,
    na = isChem(id),
    all = protocol(s);
  const a = all[s.step],
    key = a?.key;
  const end = s.complete,
    blocked = s.expired || s.broke,
    waiting = !!s.motion || s.phase === 'react';
  const ready = lab.ready && !waiting && !blocked;
  const part = lab.bio && s.part != null ? anatomyParts(s)[s.part] : null;
  const title = blocked
    ? t('common.reset')
    : end
      ? tr('Tajriba yakunlandi', 'Опыт завершён')
      : tr('Qadam', 'Шаг') + ' ' + Math.min(s.step + 1, all.length) + ' / ' + all.length;
  const prompt = s.expired
    ? t('common.timeUp')
    : s.broke
      ? tr('Idish shikastlandi. Tajribani qayta boshlang.', 'Стакан повреждён. Начните опыт заново.')
      : end
        ? conclusion(s)
        : s.phase === 'react'
          ? tr(
              'Pufakchalar chiqishini va pH o‘zgarishini kuzating.',
              'Наблюдайте за пузырьками и изменением pH.',
            )
          : a?.prompt;
  const fields = ranges(id).filter(([k]) => (end ? !na && id !== 'titration' : a?.keys?.includes(k)));
  const canToggle = end && ['ohms-law', 'human-heart', 'gas-pressure'].includes(id);
  const label = na ? (s.report ? t('quiz.pdf') : t('lab.quiz')) : tr('Boshqa tajriba', 'Другой опыт');
  const buttonText = blocked
    ? t('common.reset')
    : end
      ? label
      : !lab.ready
        ? tr('Yuklanmoqda…', 'Загрузка…')
        : s.phase === 'react'
          ? tr('Reaksiya ketmoqda', 'Идёт реакция')
          : key === 'indicator' && s.params.indicator === 'none'
            ? tr('Indikatorsiz davom etish', 'Без индикатора')
            : a?.label;
  const action = blocked ? 'reset' : end ? (na ? 'quiz' : 'catalog') : key;
  p.dataset.step = action || 'observe';
  p.innerHTML = `<div class="row split panel-head"><h2>${icon(end ? 'circle-check' : 'clipboard-list', 20)}${title}</h2>
 ${na && key === 'protect' ? button('btn-random', 'dice-5', t('common.rnd')) : ''}${button('btn-reset', 'rotate-ccw', t('common.reset'))}</div>
 <div class="progress-track" aria-hidden="true">${all.map((_, i) => `<i class="${i < s.step ? 'past' : i === s.step ? 'now' : ''}"></i>`).join('')}</div>
 <div class="instruction" aria-live="polite">${prompt}</div>
 ${['take', 'cut', 'lift', 'indicator', 'red', 'black'].includes(key) && !waiting && !blocked && lab.view && s.params.indicator !== 'none' ? `<div class="row drag-help">${icon('move-3d', 17)}${tr('Belgini sudrang yoki bosing', 'Перетащите метку или нажмите')}</div>` : ''}
 ${part ? `<p class="finding"><strong>${part[0]}</strong> · ${part[1]}</p>` : ''}
 ${!blocked && key === 'protect' ? ppe(s) : ''}
 ${
   fields.length && !blocked
     ? `<div class="inputs">${fields
         .map(([k, title, min, max, inc, unit]) => {
           const v = s.params[k];
           return `<label class="range"><span class="row split">${title}<output>${v} ${unit}</output></span>
 <input type="range" min="${min}" max="${max}" step="${inc}" id="param-${k}" data-key="${k}" data-unit="${unit}" value="${v}" style="--fill:${(100 * (v - min)) / (max - min)}%" ${!ready ? 'disabled' : ''}></label>`;
         })
         .join('')}</div>`
     : ''
 }
 ${
   key === 'indicator' && na && !blocked
     ? `<label class="indicator">${tr('Indikator', 'Индикатор')}<select id="indicator" ${waiting ? 'disabled' : ''}>
 ${[
   ['phenol', t('tools.ff')],
   ['universal', t('tools.ui')],
   ['none', tr('Indikatorsiz', 'Без индикатора')],
 ]
   .map(
     ([v, name]) =>
       `<option value="${v}" ${s.params.indicator === v ? 'selected' : ''}>${name}</option>`,
   )
   .join('')}</select></label>`
     : ''
 }
 ${na && (key === 'protect' || s.phase === 'react') && !blocked ? `<div class="row protections">${[key === 'protect' ? 'shield' : 'lid'].map((k) => `<label class="row"><input type="checkbox" role="switch" data-option="${k}" ${s.params[k] ? 'checked' : ''}>${t('tools.' + k)}</label>`).join('')}</div>` : ''}
 ${id === 'titration' && s.indicated ? `<p class="finding">${tr('Fenolftalein', 'Фенолфталеин')} · ${s.pink ? tr('pushti', 'розовый') : tr('rangsiz', 'бесцветный')}<br>NaOH · ${(s.volume + (s.pending || 0)).toFixed(1)} mL</p>` : ''}
 ${
   id === 'frog-anatomy'
     ? end
       ? `<select id="layer" aria-label="${tr('Qatlam', 'Слой')}">${layers()
           .map((l, i) => `<option value="${i}" ${i === s.layer ? 'selected' : ''}>${l}</option>`)
           .join('')}</select>`
       : `<h3>${s.layer + 1} / 4 · ${layers()[s.layer]}</h3>`
     : ''
 }
 ${!blocked && key === 'choose' ? `<div class="answers">${a.answers.map((v, i) => `<button data-answer="${i}">${v}</button>`).join('')}</div>` : ''}
 ${
   lab.bio && (key === 'find' || end)
     ? `<div class="markers ${end ? 'review' : ''}">${anatomyParts(s)
         .map(
           ([v], i) =>
             `<button data-part="${i}" class="${s.seen.includes(i) ? 'selected' : ''}">${end ? v : markers[i]}</button>`,
         )
         .join('')}</div>`
     : ''
 }
 <p class="hint" role="status" hidden></p>${end ? `<a href="#/profile" class="row accent open-book">${icon('notebook-pen', 16)}${tr('Daftarni ochish', 'Открыть журнал')}${icon('arrow-up-right', 16)}</a>` : ''}
 ${s.log.length ? `<div class="journal"><h3>${icon('notebook-pen', 17)}${tr('Kuzatuv daftari', 'Журнал')} · ${s.log.length}</h3><ol>${s.log.map((row) => `<li>${row.values}</li>`).join('')}</ol></div>` : ''}
 ${canToggle ? `<button id="toggle">${icon(s.running ? 'pause' : 'play')}${s.running ? tr('To‘xtatish', 'Остановить') : tr('Ishga tushirish', 'Запустить')}</button>` : ''}
 ${end && id === 'ohms-law' && s.running ? `<button id="short">${tr('Qisqa tutashuvni sinash', 'Проверить защиту')}</button>` : ''}
 ${end && id === 'titration' && s.volume < 50 ? `<button id="extra">${tr('Yana bir porsiya', 'Ещё порция')}</button>` : ''}
 ${buttonText ? `<div class="actions"><button class="primary" id="btn-${action}" data-action ${blocked || end || (ready && allowed(s, a)) ? '' : 'disabled'}>${icon(blocked ? 'rotate-ccw' : key === 'record' ? 'notebook-pen' : waiting ? 'timer' : 'arrow-right', 18)}${buttonText}</button></div>` : ''}`;
  const ol = p.querySelector('ol');
  if (ol) ol.scrollTop = ol.scrollHeight;
  const update = () => {
    const btn = p.querySelector('[data-action]');
    if (btn && !end && !blocked) btn.disabled = !ready || !allowed(s, a);
  };
  p.oninput = (e) => {
    const el = e.target,
      k = el.dataset.key;
    if (!k || !ready) return;
    const v = Number(el.value);
    if (na) s.setParams({ [k]: v });
    else {
      s.params[k] = v;
      s.compute();
    }
    el.previousElementSibling.querySelector('output').textContent = v + ' ' + el.dataset.unit;
    el.style.setProperty('--fill', (100 * (v - el.min)) / (el.max - el.min) + '%');
    update();
    lab.refresh();
  };
  p.onchange = (e) => {
    const el = e.target;
    if (el.dataset.safety) {
      s.safety[el.dataset.safety] = el.checked;
      audio.play('click');
      update();
    }
    if (el.dataset.option) s.params[el.dataset.option] = el.checked;
    if (el.id === 'indicator') {
      s.params.indicator = el.value;
      controls(lab);
    }
    if (el.id === 'layer') {
      s.layer = +el.value;
      s.part = null;
      s.seen = [];
      controls(lab);
    }
    lab.refresh();
  };
  p.onclick = (e) => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    if (el.id === 'btn-reset') return lab.reset();
    if (el.id === 'btn-random') {
      s.randomize();
      s.params.indicator = 'phenol';
    } else if (el.dataset.answer !== undefined) return lab.respond(+el.dataset.answer);
    else if (el.dataset.part !== undefined) return lab.respond(+el.dataset.part);
    else if (el.hasAttribute('data-action')) return lab.act(action);
    else if (el.id === 'toggle') s.act();
    else if (el.id === 'short') {
      s.running = false;
      s.short = true;
      s.compute();
      audio.play('arc');
      lab.shell.showToast(tr('Himoya zanjirni uzdi', 'Защита разомкнула цепь'));
    } else if (el.id === 'extra') {
      s.complete = false;
      s.step = all.findIndex((a) => a.key === 'dose');
      s.params.dose = 0.1;
    }
    controls(lab);
    lab.refresh();
  };
  lab.target =
    ready && a?.target && allowed(s, a) && !(key === 'indicator' && s.params.indicator === 'none')
      ? a.target
      : null;
  lab.bindPiston();
  const hot = lab.$('.hotspot');
  hot.hidden = true;
  if (lab.target) {
    hot.title = buttonText;
    hot.setAttribute('aria-label', buttonText);
    lab.bindTool(action);
    lab.positionTarget();
  }
}
