import { gestureAdvice } from './Hands.js';
import { tr, isChem } from '../core/Experiments.js';
import { layers, anatomyParts } from '../graphics/Anatomy.js';
import { t } from '../i18n/index.js';
import { icon, button } from './AppShell.js';

import { protocol, allowed, conclusion } from '../core/Activities.js';
import { audio } from '../core/AudioEngine.js';
import { freeControls, freeAction, suggestion } from '../core/FreeMode.js';
import { isWorkshop, parameters } from '../core/Workshop.js';
function ranges(id) {
  if (isWorkshop(id)) return parameters(id);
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
const labelMode = (key) =>
  key === 'guided'
    ? tr('Bosqichma-bosqich', 'По шагам')
    : key === 'free'
      ? tr('Erkin tajriba', 'Свободный опыт')
      : tr('Imtihon', 'Экзамен');
function entrance(lab, all) {
  const p = lab.panel;
  const modes = lab.task ? [lab.mode] : ['guided', 'free', ...(isChem(lab.info.id) ? ['exam'] : [])];
  p.dataset.step = 'welcome';
  lab.$('time').textContent = lab.mode === 'exam' ? '05:00' : '';
  p.oninput = p.onchange = null;
  lab.sceneTools([]);
  lab.$('.hotspot').hidden = lab.$('.piston-handle').hidden = true;
  p.innerHTML = `<div class="row panel-head"><h2>${icon('book-open')}${tr('Tajriba oldidan', 'Перед опытом')}</h2></div>
 <p class="intro-lab">${tr(...lab.info.guide)}</p>
 <div class="paths">${modes
   .map(
     (key) => `<button data-mode="${key}" aria-pressed="${lab.mode === key}">
 ${icon(key === 'free' ? 'move-3d' : key === 'exam' ? 'timer' : 'clipboard-list', 20)}
 <span><strong>${labelMode(key)}</strong><small>${key === 'guided' ? tr(all.length + ' qadam va savollar', all.length + ' шагов с вопросами') : key === 'free' ? tr('Asboblarni o‘zingiz tanlang', 'Вы сами выбираете инструменты') : tr('5 daqiqa · 5 savol', '5 минут · 5 вопросов')}</small></span>${lab.mode === key ? icon('circle-dot', 17) : ''}</button>`,
   )
   .join('')}</div>
 <button class="primary" id="btn-begin" ${lab.ready ? '' : 'disabled'}>${icon('play')}${tr('Tajribani boshlash', 'Начать опыт')}</button>
 ${lab.ready ? '' : `<small role="status">${tr('Sahna yuklanmoqda…', 'Загрузка сцены…')}</small>`}`;
  p.onclick = (e) => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    if (btn.dataset.mode) {
      lab.mode = btn.dataset.mode;
      entrance(lab, all);
    }
    if (btn.id === 'btn-begin') lab.begin();
  };
}

const markers = ['A', 'B', 'C', 'D'];
export function controls(lab) {
  const s = lab.state,
    p = lab.panel,
    id = s.id,
    na = isChem(id),
    all = protocol(s);
  lab.hands.render();
  if (!lab.started) return entrance(lab, all);
  const free = s.free,
    blocked = s.expired || s.broke,
    waiting = !!s.motion || s.phase === 'react',
    ready = lab.ready && !waiting && !blocked;
  const menu = free ? freeControls(s) : null;
  const a = free ? menu.actions[0] : all[s.step],
    key = a?.key;
  const fields = ranges(id).filter(([k]) => (free ? menu.fields : a?.keys)?.includes(k));
  const part = lab.bio && s.part != null ? anatomyParts(s)[s.part] : null;
  const prompt = s.expired
    ? t('common.timeUp')
    : s.broke
      ? tr('Idish shikastlandi. Yangi sinovni boshlang.', 'Стакан повреждён. Начните новый опыт.')
      : s.phase === 'react'
        ? tr('Pufakchalar, rang va haroratni kuzating.', 'Следите за пузырьками, цветом и температурой.')
        : free && key !== 'protect'
          ? ''
          : a?.prompt;
  const text =
    key === 'indicator' && s.params.indicator === 'none'
      ? tr('Indikatorsiz davom etish', 'Без индикатора')
      : a?.label;
  const title = free
    ? labelMode('free')
    : tr('Qadam', 'Шаг') + ' ' + Math.min(s.step + 1, all.length) + ' / ' + all.length;
  const can = (k) => ready && (free ? !!freeAction(s, k) : allowed(s, a));
  const headings = free
    ? ''
    : `<div class="progress-track">${all.map((_, i) => `<i class="${i < s.step ? 'past' : i === s.step ? 'now' : ''}"></i>`).join('')}</div>`;
  p.dataset.step = blocked ? 'reset' : free ? 'free' : key || 'observe';
  p.innerHTML = `<div class="row split panel-head"><h2>${icon(free ? 'move-3d' : 'clipboard-list', 20)}${title}</h2>
 ${na && key === 'protect' ? button('btn-random', 'dice-5', t('common.rnd')) : ''}${button('btn-reset', 'rotate-ccw', t('common.reset'))}</div>
 ${headings}
 ${s.complete ? `<div class="completed"><strong>${tr('Amaliyot yakunlandi', 'Практика завершена')}</strong>${conclusion(s)}</div>` : ''}
 ${free && key !== 'protect' && !blocked ? `<p class="free-caption">${s.desk && !s.complete ? gestureAdvice(s) : suggestion(s)}</p>` : ''}
 ${prompt ? `<div class="instruction" aria-live="polite">${prompt}</div>` : ''}
 ${free && s.lens ? `<p class="finding">${tr('Lupani tasvir ustida yurgizing yoki a’zoni tanlang.', 'Ведите лупу по изображению или выберите орган.')}</p>` : ''}
 ${s.motion ? `<progress class="motion-progress" max="1" value="${s.motion.t}"></progress>` : s.phase === 'react' ? '<progress class="reaction-progress"></progress>' : ''}
 ${part ? `<p class="finding"><strong>${part[0]}</strong> · ${part[1]}</p>` : ''}
 ${key === 'protect' && !blocked ? ppe(s) : ''}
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
   na && !blocked && (key === 'indicator' || (free && s.filled))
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
 ${id === 'titration' && s.indicated ? `<p class="finding">${tr('Fenolftalein', 'Фенолфталеин')} · ${s.pink ? tr('pushti', 'розовый') : tr('rangsiz', 'бесцветный')} · ${(s.volume + (s.pending || 0)).toFixed(1)} mL</p>` : ''}
 ${
   id === 'frog-anatomy' && (!s.desk || (s.desk.placed.atlas && s.desk.placed.layers))
     ? free
       ? `<select id="layer" aria-label="${tr('Qatlam', 'Слой')}">${layers()
           .map((l, i) => `<option value="${i}" ${i === s.layer ? 'selected' : ''}>${l}</option>`)
           .join('')}</select>`
       : `<h3>${s.layer + 1} / 4 · ${layers()[s.layer]}</h3>`
     : ''
 }
 ${!blocked && key === 'choose' ? `<div class="answers">${a.answers.map((v, i) => `<button data-answer="${i}">${v}</button>`).join('')}</div>` : ''}
 ${
   lab.bio && (key === 'find' || (free && (!s.desk || s.desk.placed.atlas)))
     ? `<div class="markers ${free ? 'review' : ''}">${anatomyParts(s)
         .map(
           ([v], i) =>
             `<button data-part="${i}" class="${s.part === i || (!free && s.seen.includes(i)) ? 'selected' : ''}">${free ? v : markers[i]}</button>`,
         )
         .join('')}</div>`
     : ''
 }
 <p class="hint" role="status" hidden></p>
 ${!free && ['resize', 'reload', 'stopWatch'].includes(key) ? `<p class="condition">${key === 'stopWatch' ? tr('Bir to‘liq tebranishni kuting.', 'Дождитесь полного колебания.') : tr('Qiymatni o‘zgartiring.', 'Измените значение.')}</p>` : ''}
 ${!blocked && free ? `<div class="tool-grid">${menu.actions.map((tool) => `<button class="${tool.key === key ? 'primary' : ''}" id="btn-${tool.key}" data-tool="${tool.key}" ${can(tool.key) ? '' : 'disabled'}>${icon(tool.key === 'record' ? 'notebook-pen' : tool.key === 'protect' ? 'shield-check' : 'circle-dot', 16)}${tool.label}</button>`).join('')}</div>` : ''}
 ${!free && !blocked && text ? `<button class="primary" id="btn-${key}" data-tool="${key}" data-action ${can(key) ? '' : 'disabled'}>${icon(waiting ? 'timer' : key === 'record' ? 'notebook-pen' : 'arrow-right', 18)}${text}</button>` : ''}
 ${s.complete && na ? `<button id="btn-quiz">${icon('clipboard-check')}${s.report ? t('quiz.pdf') : t('lab.quiz')}</button>` : ''}
 ${free || blocked ? `<button id="fresh" ${waiting ? 'disabled' : ''}>${icon('rotate-ccw')}${tr('Yangi sinov', 'Новый опыт')}</button>` : ''}
 ${!free && !lab.task && lab.mode !== 'exam' && !blocked ? `<button class="link-mode" id="go-free" ${waiting ? 'disabled' : ''}>${icon('move-3d', 16)}${tr('Erkin rejimga o‘tish', 'Перейти в свободный режим')}</button>` : ''}
 ${free ? `<button class="link-mode" id="guided" ${s.motion ? 'disabled' : ''}>${icon('clipboard-list', 16)}${tr('Bosqichma-bosqich qayta boshlash', 'Начать заново по шагам')}</button>` : ''}
 ${s.log.length ? `<div class="journal"><h3>${icon('notebook-pen', 17)}${tr('Kuzatuv daftari', 'Журнал')} · ${s.log.length}</h3><ol>${s.log.map((row) => `<li>${row.values}</li>`).join('')}</ol></div>` : ''}
 ${s.complete || s.log.length ? `<a href="#/profile" class="row accent open-book">${icon('notebook-pen', 16)}${tr('Daftarni ochish', 'Открыть журнал')}${icon('arrow-up-right', 16)}</a>` : ''}
 ${free ? `<a href="#/${lab.back}">${tr('Boshqa tajriba', 'Другой опыт')}${icon('arrow-right', 16)}</a>` : ''}`;
  const ol = p.querySelector('ol');
  if (ol) ol.scrollTop = ol.scrollHeight;
  const update = () => {
    p.querySelectorAll('[data-tool]').forEach((el) => (el.disabled = !can(el.dataset.tool)));
    const msg = p.querySelector('.condition');
    if (msg) msg.hidden = can(key);
  };
  update();
  p.oninput = (e) => {
    const el = e.target,
      k = el.dataset.key;
    if (!k || !ready) return;
    const v = Number(el.value);
    if (na) s.setParams({ [k]: v });
    else {
      s.params[k] = v;
      if (id === 'pendulum') {
        s.cycles = 0;
        if (s.setup.draw) s.swing = s.params.angle;
      }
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
      s.drops = 0;
      s.pink = false;
      controls(lab);
    }
    if (el.id === 'layer') {
      s.layer = +el.value;
      s.part = null;
      s.focus = null;
      s.seen = [];
      controls(lab);
    }
    if (free && ['dilution', 'pendulum'].includes(id) && el.dataset.key) controls(lab);
    if (!free && el.dataset.key && a?.target) lab.sceneTools(can(key) ? [a] : []);
    lab.refresh();
  };
  p.onclick = (e) => {
    const el = e.target.closest('button');
    if (!el || el.disabled) return;
    if (el.id === 'btn-reset') return lab.reset();
    if (el.id === 'fresh') return lab.reset(free);
    if (el.id === 'go-free') {
      s.free = true;
      lab.mode = 'free';
    } else if (el.id === 'guided') {
      lab.mode = 'guided';
      return lab.reset();
    } else if (el.id === 'btn-quiz') return lab.act('quiz');
    else if (el.id === 'btn-random') {
      s.randomize();
      s.params.indicator = 'phenol';
    } else if (el.dataset.answer !== undefined) return lab.respond(+el.dataset.answer);
    else if (el.dataset.part !== undefined) return lab.respond(+el.dataset.part);
    else if (el.dataset.tool) return lab.act(el.dataset.tool);
    controls(lab);
    lab.refresh();
  };
  lab.bindPiston();
  lab.sceneTools(
    ready && !s.desk
      ? (free ? menu.actions : [a]).filter(
          (tool) =>
            tool?.target &&
            can(tool.key) &&
            !(tool.key === 'indicator' && s.params.indicator === 'none'),
        )
      : [],
  );
}
