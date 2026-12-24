import { tr } from '../core/Experiments.js';
import { t } from '../i18n/index.js';
import { icon, escape } from './AppShell.js';
import { subjects, notebookKey } from './Home.js';
import { Storage } from '../core/Storage.js';
import { catalog, shelves, name, label } from '../core/Inventory.js';
import { Sandbox, readout, mechanics, circuit } from '../core/Sandbox.js';
import { volume, round } from '../core/Mixture.js';
import { RoomView, PlanView } from '../graphics/RoomView.js';
import { loadAtlas, specimen } from '../graphics/Specimens.js';
import { vesselForTap } from '../core/WaterTap.js';
import { RoomTap } from './RoomTap.js';
import { device, connected } from '../core/Wiring.js';
import { RoomHands } from './RoomHands.js';

import { WalkLab } from './WalkLab.js';
import { LabFoley } from '../core/LabFoley.js';

const rooms = new Map();
const title = () => tr('Erkin laboratoriya', 'Свободная лаборатория');
const subjectName = (k) => t('common.' + k);
const tips = () => ({
  chem: tr(
    'Stakanga suv va qum soling. Ikkinchi stakanga filtr qo‘yib, aralashmani unga quying.',
    'Добавьте в стакан воду и песок. Установите фильтр на второй стакан и перелейте смесь.',
  ),
  phys: tr(
    'Ikkita lampochkani avval birin-ketin, so‘ng har birini batareyaning ikkala qutbiga ulang. Yorqinlik va quvvatni solishtiring.',
    'Соедините две лампы сначала последовательно, затем каждую с обоими полюсами батареи. Сравните яркость и мощность.',
  ),
  bio: tr(
    'Ikki barg oling. Ularga turlicha yorug‘lik va namlik berib, ko‘rsatkichlarni solishtiring.',
    'Возьмите два листа. Сравните их при разной освещённости и влажности.',
  ),
});
const info = () => ({
  chem: tr(
    'Idishni nishon ustiga sudrang. Qo‘yib yubormasdan yuqoriga surib eging, pastga surib tiklang. Sichqoncha g‘ildiragi ham ishlaydi. Idishni kran ostiga olib boring va suvni oching. To‘lganda kran avtomatik yopiladi. Rakovinada idishni yuqoriga surib suvni to‘king. Bo‘sh idishni kran ostida aylantirib yuving. Aralashmalarni «Chiqindiga» tugmasi bilan ajrating. Bo‘sh pipetkani idishga olib borib, suyuqlik torting. Keyin boshqa idishga quying. Filtr erimagan qoldiqni tutadi. pH modeli suyultirilgan kuchli kislota va ishqor uchun. Bu virtual mashq. Haqiqiy moddalar bilan faqat o‘qituvchi nazoratida ishlang.',
    'Поднесите сосуд к цели. Не отпуская, ведите вверх для наклона, вниз для остановки. Работает и колесо мыши. Поставьте сосуд под кран и откройте воду. Полный сосуд автоматически остановит поток. Потяните сосуд вверх над раковиной, чтобы слить воду. Вращайте пустой сосуд под краном для промывки. Для смесей выберите «В отходы». Пустой пипеткой наберите жидкость из одного сосуда и перенесите в другой. Фильтр задерживает осадок. Модель pH рассчитана на разбавленные сильные кислоту и щёлочь. Реальные опыты проводите только с учителем.',
  ),
  phys: tr(
    'Simni javondan yoki bevosita kontaktdan torting. Bir kontaktga bir nechta sim ulanadi. Ketma-ket ulash uchun + dan birinchi lampochkaga, undan ikkinchisiga va so‘ng − ga sim torting. Parallel ulash uchun har bir lampochkaning bir uchini + ga, ikkinchisini − ga ulang. Simni ajratish uchun rangli simni stolga torting yoki kontaktga tegib, ro‘yxatdan kerakli simni torting. Lampochka quvvati P = U × I. Batareya qutblarini bevosita tutashtirmang. Kalit dastasiga teging. Buyumni nomidan ushlab suring yoki javonga qaytaring. Qiymatni asbob ustida yuqoriga yoki pastga tortib sozlang. Yukni osing va tortib qo‘yib yuboring. O‘lchov asbobini mos qurilmaga olib boring.',
    'Тяните провод с полки или от контакта. К контакту можно подключать несколько проводов. Последовательно соедините +, первую лампу, вторую и −. Для параллельной схемы подключите каждую лампу к обоим полюсам. Чтобы отключить провод, потяните его за цветную часть или коснитесь контакта и вытяните провод из списка. Мощность лампы P = U × I. Не соединяйте полюса батареи напрямую. Коснитесь рычага ключа. Перемещайте за подпись, регулируйте движением вверх и вниз. Подвесьте, оттяните и отпустите груз. Подносите измерительные приборы к моделям.',
  ),
  bio: tr(
    'Lupani namuna bo‘ylab suring. Datchikni yurak yoki o‘pka ustiga olib boring. Yoritgichni ko‘z yoki bargga, yuklamani yurak yoki o‘pkaga, iqlim kamerasini bargga olib boring. Sozlash uchun asbobning ustini tik yo‘nalishda suring. Qurbaqa qatlamlarini ham shu tarzda almashtiring. Suvni barg ustida yuqoriga tortib quying. Natijalar taxminiy.',
    'Ведите лупой по модели. Поднесите датчик к сердцу или лёгким. Перетащите лампу на глаз или лист, нагрузку на сердце или лёгкие, климатическую камеру на лист. Для настройки или смены слоя лягушки потяните вверх или вниз. Поднимите бутылку над листом для полива. Значения условны.',
  ),
});
function control(cmd, sym, text, compact = false) {
  return `<button data-cmd="${cmd}" title="${text}" aria-label="${text}">${icon(sym, 17)}${compact ? '' : '<span>' + text + '</span>'}</button>`;
}
export class FreeLab {
  constructor(shell, subject) {
    this.shell = shell;
    this.subject = subject;
    this.key = 'free_' + subject + '_' + notebookKey();
    if (!rooms.has(this.key)) rooms.set(this.key, new Sandbox(subject));
    this.room = rooms.get(this.key);
    this.started = false;
    this.category = '';
    this.$ = (s) => this.el.querySelector(s);
  }
  mount() {
    const s = this.subject;
    this.foley = new LabFoley();
    this.shell.app.innerHTML = `<section class="free-lab" data-subject="${s}">
    <div class="free-heading"><div><a href="#/catalog?subject=${s}">${icon('arrow-left', 16)}${tr('Tajribalar', 'Опыты')}</a><h1>${title()}</h1></div>
    <nav aria-label="${tr('Fanlar', 'Предметы')}">${Object.keys(subjects)
      .map(
        (k) =>
          `<a href="#/free?subject=${k}" aria-current="${k === s ? 'page' : 'false'}">${icon(subjects[k], 17)}${subjectName(k)}</a>`,
      )
      .join('')}</nav></div>
    <div class="free-grid">
    <aside class="free-shelf"><h2>${icon('layout-grid')}${tr('Javon', 'Полка')} <small>${shelves[s].length}</small></h2>
      <div class="stock-tools"><select aria-label="${tr('Toifa', 'Группа')}"><option value="">${tr('Hammasi', 'Все')}</option>${[...new Set(shelves[s].map((k) => catalog[k].group))].map((group) => `<option value="${group}">${name(group)}</option>`).join('')}</select>
      <input type="search" aria-label="${tr('Javondan izlash', 'Поиск на полке')}" placeholder="${tr('Izlash…', 'Поиск…')}"></div>
      <div class="stock-grid"></div>
      <div class="shelf-turn">${control('prev', 'chevron-left', tr('Oldingi qator', 'Предыдущий ряд'), true)}<small></small>${control('next', 'chevron-right', tr('Keyingi qator', 'Следующий ряд'), true)}</div>
    </aside>
    <section class="free-bench">
     <div class="bench-bar"><strong>${icon('move-3d', 18)}${subjectName(s)}</strong>
     <div><button data-cmd="walk" hidden></button>${control('undo', 'rotate-ccw', tr('Ortga', 'Отменить'))}${control('clear', 'trash-2', tr('Tozalash', 'Очистить'))}${control('book', 'notebook-pen', tr('Daftar', 'Журнал'))}${control('help', 'book-open', tr('Yordam', 'Помощь'), true)}</div></div>
     <div class="free-scene">
       <canvas aria-label="${subjectName(s)}"></canvas><div class="object-tags"></div>
       <div class="free-start">
         <div><i>${icon(subjects[s], 26)}</i><h2>${subjectName(s)} · ${shelves[s].length} ${tr('xil buyum', 'предметов')}</h2>
         <p>${tr('Javondan asboblarni oling va o‘z tajribangizni tuzing.', 'Берите приборы с полки и создавайте свои опыты.')}</p>
         <button class="primary" data-cmd="start" disabled>${icon('play', 16)}${tr('Tajribani boshlash', 'Начать опыт')}</button></div>
       </div>
       <div class="free-hint"></div>
       ${s === 'phys' ? '<div hidden class="circuit-live"></div>' : ''}
     </div>
     <div class="free-status" role="status"></div>
    </section>
    <section class="free-inspect"></section>
    </div></section>`;
    this.el = this.shell.app.firstElementChild;
    this.tap = s === 'chem' ? new RoomTap(this) : null;
    this.el.onclick = (e) => this.click(e);
    this.el.oninput = (e) => this.input(e);
    this.el.onchange = (e) => {
      if (this.hands?.hold) return;
      if (e.target.matches('[data-setting]')) {
        this.room.change(this.selected, 'set', Number(e.target.value));
        this.refresh();
      }
    };
    this.$('select').value = this.category;
    const grid = this.$('.stock-grid');
    this.pager = new ResizeObserver(() => this.turn());
    this.pager.observe(grid);
    grid.onscroll = () => this.turn();
    this.drawStock();
    this.refresh();
    this.initView();
  }
  async initView() {
    const el = this.el;
    const canvas = this.$('canvas');
    let view;
    try {
      if (this.subject === 'bio') this.images = await loadAtlas();
      if (this.el !== el || this.disposed) return;
      view = new RoomView(canvas);
      view.preparing = true;
      view.hasTap = !!this.tap;
      this.view = view;
      await view.start(this.room.state, this.images);
    } catch (error) {
      if (this.el !== el || this.disposed) return;
      console.warn('Plan view', error);
      view?.dispose();
      const newCanvas = canvas.cloneNode(false);
      canvas.replaceWith(newCanvas);
      view = new PlanView(newCanvas);
      view.hasTap = !!this.tap;
      this.view = view;
      view.start(this.room.state, this.images);
    }
    if (this.el !== el || this.disposed) return;
    this.ready = true;
    this.hands = new RoomHands(this);
    view.afterDraw = () => this.positions();
    this.refresh();
    if (view instanceof RoomView) {
      try {
        this.walk = new WalkLab(this);
        view.preparing = false;
        this.walk.mode(this.inRoom ?? true);
        if (this.started) this.foley.enable();
      } catch (error) {
        view.preparing = false;
        console.warn('3D room', error);
        this.walk?.dispose();
        this.walk = null;
        view.walk = null;
        this.el.classList.remove('walking');
        this.$('[data-cmd=walk]').hidden = true;
        this.refresh();
      }
    }
    this.$('canvas').dataset.ready = 'true';
  }
  drawStock() {
    const q = this.$('[type=search]').value.trim().toLowerCase();
    const list = shelves[this.subject].filter(
      (k) =>
        (!this.category || catalog[k].group === this.category) &&
        (name(k) + ' ' + (catalog[k].formula || '')).toLowerCase().includes(q),
    );
    this.$('.stock-grid').innerHTML =
      list
        .map((k) => {
          const d = catalog[k];
          return `<button data-stock="${k}" ${this.started && this.ready ? '' : 'disabled'}><i style="color:${d.tint || 'var(--room)'}">${icon(d.icon, 21)}</i><span>${name(k)}</span>${d.capacity || d.formula ? `<small>${d.formula || d.capacity + ' ml'}</small>` : ''}</button>`;
        })
        .join('') || `<p>${tr('Topilmadi', 'Нет результатов')}</p>`;
    this.turn();
  }
  turn(step = 0) {
    const grid = this.$('.stock-grid'),
      items = grid.querySelectorAll('button');
    const pager = this.$('.shelf-turn');
    pager.hidden = !(items.length && grid.scrollHeight > grid.clientHeight + 1);
    if (pager.hidden) return;
    const row = items[0].offsetHeight + parseFloat(getComputedStyle(grid).rowGap);
    if (step) grid.scrollTop += step * row * 2;
    const r = grid.getBoundingClientRect();
    const nums = Array.from(items, (item, i) => {
      const rect = item.getBoundingClientRect();
      return rect.top < r.bottom - 8 && rect.bottom > r.top + 8 ? i + 1 : 0;
    }).filter(Boolean);
    pager.querySelector('small').textContent = nums[0] + '–' + nums.at(-1) + ' / ' + items.length;
    this.$('[data-cmd=prev]').disabled = grid.scrollTop < 1;
    this.$('[data-cmd=next]').disabled = grid.scrollTop + grid.clientHeight >= grid.scrollHeight - 1;
  }
  input(e) {
    const el = e.target;
    if (el.matches('select,[type=search]')) {
      this.category = this.$('select').value;
      this.drawStock();
      this.$('.stock-grid').scrollTop = 0;
    }
    if (el.matches('[data-setting]')) {
      const item = this.room.find(this.selected);
      this.$('.free-param output').textContent = el.value + ' ' + catalog[item.key].param.unit;
      if (device(item) && !this.hands?.hold) this.previewCircuit(item, Number(el.value));
    }
  }
  previewCircuit(item, value) {
    const state = this.room.state;
    const preview = item.key === 'switch' ? { ...item, on: value } : { ...item, value };
    const old = this.view.state.items.find((a) => a.id === item.id);
    if (old && old.value === preview.value && old.on === preview.on) return;
    const trial = { ...state, items: state.items.map((a) => (a === item ? preview : a)) };
    this.view.sync(trial, item.id);
    if (!this.hands.hold) this.status(readout(preview, trial).join(' · '));
  }
  status(text) {
    this.$('.free-status').textContent =
      text ||
      tr(
        'Buyum nomidan ushlab suring. Sozlash uchun asbobning yuqori qismini tepaga yoki pastga torting.',
        'Перемещайте предмет за подпись. Для настройки тяните верхнюю часть прибора вверх или вниз.',
      );
  }
  guide() {
    if (!this.started) return;
    const a = this.room.find(this.selected);
    if (this.tap && !this.room.docked)
      return tr(
        'Idishni boshqa idish yoki rakovina ustiga olib boring. ↑ Eging, ↓ tiklang.',
        'Поднесите сосуд к другому сосуду или раковине. ↑ Наклоните, ↓ выпрямите.',
      );
    if (this.subject === 'bio') {
      if (a?.key === 'frog')
        return tr(
          'Qatlamlarni ko‘rish uchun qurbaqa ustida yuqoriga yoki pastga suring.',
          'Проведите вверх или вниз по лягушке для смены слоя.',
        );
      if (a?.key === 'moisture')
        return tr(
          'Suvni bargga olib boring va qo‘yib yubormasdan yuqoriga surib eging.',
          'Поднесите воду к листу и потяните вверх для полива.',
        );
      return tr(
        'Lupa yoki datchikni modelga olib boring. Sozlash uchun asbob yuzasini yuqoriga yoki pastga suring.',
        'Поднесите лупу или датчик к модели. Для настройки тяните по прибору вверх или вниз.',
      );
    }
    if (this.subject !== 'phys') return;
    if (['spring', 'pendulum'].includes(a?.key))
      return tr(
        'Yukni osing, torting va qo‘yib yuboring. Ajratish uchun yuk nomidan torting.',
        'Подвесьте груз, оттяните и отпустите. Для снятия потяните за подпись груза.',
      );
    if (a?.key === 'switch')
      return (
        readout(a, this.room.state).slice(0, 2).join(' · ') +
        ' · ' +
        tr(
          'Dastani pastga surib ulang, yuqoriga surib uzing.',
          'Опустите рычаг для замыкания, поднимите для размыкания.',
        )
      );
    if (device(a) && this.room.state.edges.filter((pair) => pair.includes(a.id)).length >= 2)
      return (
        readout(a, this.room.state).join(' · ') +
        tr(' · Simni tanlash uchun kontaktga teging.', ' · Коснитесь контакта для выбора провода.')
      );
    if (!a || device(a))
      return (
        (a ? readout(a, this.room.state).slice(0, 2).join(' · ') + ' · ' : '') +
        tr(
          'Simni javondan yoki kontaktdan torting. Bir kontaktga bir nechta sim ulanadi.',
          'Тяните провод с полки или от контакта. К контакту можно подключать несколько проводов.',
        )
      );
  }
  refresh(message) {
    const { items, leads } = this.room.state;
    if (this.hands?.board) {
      this.hands.board.armed = null;
      this.hands.board.expanded = null;
    }
    if (!this.room.find(this.selected)) this.selected = items.at(-1)?.id;
    this.stop();
    this.tap?.stop();
    this.$('.free-start').hidden = this.started;
    this.$('[data-cmd=start]').disabled = !this.ready;
    this.$('[data-cmd=undo]').disabled = !this.started || !this.room.undoStack.length;
    this.$('[data-cmd=clear]').disabled = !this.started || !(items.length || leads.length);
    for (const btn of this.el.querySelectorAll('[data-stock]'))
      btn.disabled = !this.started || !this.ready;
    this.$('.free-hint').hidden = !this.started || items.length > 0 || leads.length > 0;
    this.$('.free-hint').innerHTML =
      icon('hand', 18) + tr('Javondan buyum oling', 'Возьмите предмет с полки');
    this.$('.object-tags').innerHTML = items
      .map(
        (a) =>
          `<button data-item="${a.id}" data-key="${a.key}" ${device(a) ? 'class="electrical"' : ''} aria-pressed="${a.id === this.selected}" title="${label(a)}">${label(a)}</button>`,
      )
      .join('');
    this.status(message || this.guide());
    this.inspect();
    this.tap?.render();
    if (this.ready) this.view.sync(this.room.state, this.selected);
  }
  meters() {
    const state = this.view.state;
    const lamps = state.items.filter((a) => a.key === 'lamp');
    const box = this.$('.circuit-live');
    let sample;
    for (const a of lamps) {
      const values = circuit(a, state);
      const tag = this.$('[data-item="' + a.id + '"]');
      if (!tag) continue;
      const n = round(values.power, 3);
      const watts = n === 0 && values.power > 0 ? '<0.001' : String(n);
      if (tag.dataset.power !== watts) {
        tag.dataset.power = watts;
        tag.innerHTML =
          '<span>' +
          label(a) +
          '</span><span class="lamp-short">L' +
          a.id +
          '</span><b>' +
          escape(watts) +
          ' W</b>';
        tag.classList.toggle('lit', values.power > 0);
        tag.setAttribute('aria-label', label(a) + ' · ' + watts + ' W');
      }
      if (values.layout && (!sample || a.id === this.selected)) sample = values;
    }
    const chosen = state.items.find((a) => a.id === this.selected && device(a));
    if (chosen) sample = circuit(chosen, state);
    box.hidden = !sample?.layout || !!this.hands?.board?.expanded;
    if (box.hidden) return;
    const layout =
      sample.layout === 'parallel'
        ? tr('Parallel', 'Параллельно')
        : sample.layout === 'series'
          ? tr('Ketma-ket', 'Последовательно')
          : tr('Aralash', 'Смешанно');
    const text =
      layout +
      (sample.total != null
        ? '  ·  IΣ ' + round(sample.total, 3) + ' A  ·  RΣ ' + round(sample.ohms, 2) + ' Ω'
        : '');
    if (box.textContent !== text) box.textContent = text;
  }
  positions() {
    if (this.walk?.active) return;
    this.tap?.controls.position(this.view);
    this.hands?.board?.draw();
    if (this.subject === 'phys' && this.started) this.meters();
    this.hands?.instrument?.draw();
    const drag = this.view.drag;
    for (const tag of this.el.querySelectorAll('[data-item]')) {
      const id = Number(tag.dataset.item),
        a = id === drag?.id ? drag : this.room.find(id);
      if (!a) continue;
      if (a.key === 'weight' && a.target) {
        const parent = drag?.id === a.target ? drag : this.room.find(a.target);
        const [x, y] = this.view.project([parent.x, 0, parent.z]);
        tag.style.left = x + '%';
        tag.style.top = 'calc(' + y + '% + 26px)';
        tag.classList.add('load');
        tag.hidden = false;
        continue;
      }
      tag.hidden = (this.view.sink && id === this.room.docked?.id) || id === this.view.manual?.a.id;
      const liquid = this.view.manual?.b;
      if (liquid?.id === id)
        tag.textContent =
          liquid.key === 'leaf'
            ? Math.round(liquid.moisture ?? 50) + '%'
            : Number(volume(liquid).toFixed(1)) + ' ml';
      const [x, y] = this.view.project([a.x, 0, a.z]);
      tag.style.left = x + '%';
      tag.style.top = y + '%';
      tag.classList.toggle('aimed', id === drag?.over);
    }
  }
  inspect() {
    const a = this.room.find(this.selected),
      state = this.room.state;
    const host = this.$('.free-inspect');
    if (!a || !this.started) {
      host.innerHTML = `<div class="free-tip">${icon('orbit', 26)}<div><strong>${tr('Sinab ko‘ring', 'Попробуйте')}</strong><p>${tips()[this.subject]}</p></div></div>`;
      return;
    }
    const d = catalog[a.key],
      param = d.param;
    const links = [];
    for (const b of state.items) {
      if (device(a) && device(b)) continue;
      const op = this.room.action(a, b);
      if (op)
        links.push(
          `<button data-use="${b.id}">${op.verb} ${icon('arrow-right', 14)} ${label(b)}</button>`,
        );
    }
    const leads = state.leads.filter(connected);
    const connections = state.edges
      .map(([i, j], n) =>
        [i, j].includes(a.id)
          ? `<button data-wire="${n}">${icon('x', 14)} ${name('wire')} ${-leads[n].id} · ${label(this.room.find(i === a.id ? j : i))}</button>`
          : '',
      )
      .join('');
    const attached = a.target || state.items.some((b) => b.target === a.id);
    const isMotion = ['pendulum', 'spring'].includes(a.key) && mechanics(a, state.items);
    const related = shelves[this.subject]
      .filter((key) => this.room.action(a, { key }) || this.room.action({ key }, a))
      .slice(0, 4);
    host.innerHTML = `<div class="bench-items">${state.items.map((b) => `<button data-pick="${b.id}" aria-pressed="${b === a}">${icon(catalog[b.key].icon, 15)}${label(b)}</button>`).join('')}</div>
   <div class="free-detail">
    <div><h2>${icon(d.icon)}${label(a)}</h2>
    <div class="bench-values">${readout(a, state)
      .map((line) => `<span>${escape(line)}</span>`)
      .join('')}</div>
    ${
      param
        ? `<label class="free-param">${d.capacity && a.key !== 'pipette' ? tr('Tugma bilan quyish miqdori', 'Порция по кнопке') : tr(param.uz, param.ru)}<output>${a.value} ${param.unit}</output>
    <input data-setting type="range" min="${param.min}" max="${param.max}" step="${param.step}" value="${a.value}"></label>`
        : ''
    }</div>
    ${this.subject !== 'chem' ? '<details class="other-input"><summary>' + tr('Klaviatura bilan boshqarish', 'Управление с клавиатуры') + '</summary>' : ''}
    <div class="compatible">
    ${a.key === 'switch' ? control('toggle', 'zap', a.on ? tr('Kalitni ochish', 'Разомкнуть') : tr('Kalitni yopish', 'Замкнуть')) : ''}
    ${isMotion ? control('motion', 'play', tr('Tebratish', 'Запустить колебания')) : ''}
    ${a.key === 'lens' && a.target ? control('enlarge', 'zoom-in', tr('Lupada ko‘rish', 'Под лупой')) : ''}
    ${device(a) ? '<p>' + tr('Kontaktni tanlash va ulash uchun Tab va Enter tugmalaridan foydalaning.', 'Для выбора и соединения контактов используйте Tab и Enter.') + '</p>' : ''}
    ${links.join('') || `<p>${tr('Mos buyumlar', 'Совместимы')} · ${related.map(name).join(', ')}</p>`}
    ${connections}
    ${attached ? control('disconnect', 'x', tr('Ajratish', 'Отсоединить')) : ''}
    ${
      a.key === 'pipette'
        ? control('empty', 'droplets', tr('Bo‘shatish', 'Опустошить'))
        : this.tap && vesselForTap(a.key) && !this.room.docked
          ? control('dock', 'droplets', tr('Rakovinaga', 'К раковине'))
          : ''
    }
    </div>
    ${this.subject !== 'chem' ? '</details>' : ''}
    <div class="trial-tools">${control('save', 'notebook-pen', tr('Natijani yozish', 'Записать'))}${control('remove', 'rotate-ccw', tr('Javonga qaytarish', 'На полку'))}</div>
   </div>`;
    const picked = this.$('.bench-items [aria-pressed=true]');
    if (picked)
      picked.parentElement.scrollLeft = picked.offsetLeft - picked.parentElement.offsetLeft - 28;
  }
  add(key, point) {
    const item = this.room.add(key, point);
    if (!item)
      return this.status(
        tr('Stolda joy yetmadi. Biror buyumni javonga qaytaring.', 'Освободите место на столе.'),
      );
    this.foley.place(key);
    if (key === 'wire') {
      this.refresh(
        tr(
          'Har bir sim uchini alohida ushlab kontaktga torting.',
          'Перетащите каждый конец провода на контакт.',
        ),
      );
      return item;
    }
    this.selected = item.id;
    this.refresh(
      key === 'water'
        ? tr(
            'Shishani idish ustiga sudrang. Qo‘yib yubormay yuqoriga suring, suv oqa boshlaydi.',
            'Поднесите бутылку к сосуду. Не отпуская, потяните вверх, чтобы полилась вода.',
          )
        : null,
    );
    return item;
  }
  use(id, target) {
    const a = this.room.find(id),
      b = this.room.find(target);
    const before = volume(b);
    const error = this.room.use(id, target);
    if (error) {
      this.refresh(error);
      return;
    }
    this.selected = a.id;
    this.showReading(a, b, before);
  }
  showReading(a, b, before = 0) {
    const reading = readout(a.target || device(a) ? a : b, this.room.state);
    if (a.target && (catalog[a.key].group === 'factors' || a.key === 'heater'))
      reading.push(...readout(b, this.room.state).slice(0, 1));
    const amount = volume(b) - before;
    this.refresh(
      label(a) +
        ' → ' +
        label(b) +
        ' · ' +
        (Math.abs(amount) > 0.001
          ? (amount > 0 ? '+' : '') + Number(amount.toFixed(2)) + ' ml · '
          : '') +
        reading.join(' · '),
    );
    if (amount && this.view.pour && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.view.pour(a, b, this.room.undoStack.at(-1));
    }
  }
  click(e) {
    if (e.target.closest('.walk-hud,.wire-board')) return;
    if (this.tap?.controls.busy || this.hands?.hold) return;
    const btn = e.target.closest('button');
    if (!btn || btn.disabled || this.hands?.suppress(e)) return;
    const { cmd, stock, item, pick, use, wire } = btn.dataset;
    if (this.tap?.flow) this.tap.finish();
    if (cmd === 'prev' || cmd === 'next') return this.turn(cmd === 'next' ? 1 : -1);
    if (cmd === 'help') return this.help();
    if (cmd === 'book') return this.book();
    if (!this.ready) return;
    if (cmd === 'start') {
      this.started = true;
      this.foley.enable();
      if (this.walk) return this.walk.mode(this.walk.active);
      this.refresh();
      return;
    }
    if (!this.started) return;
    if (cmd === 'walk') return this.walk?.mode(!this.walk.active);
    if (cmd === 'toggle') this.foley.play('click');
    if (cmd === 'dock') return this.tap.dock(this.room.find(this.selected).key, this.selected);
    if (stock) return this.add(stock);
    if (item || pick) {
      this.selected = Number(item || pick);
      this.refresh();
      return;
    }
    if (use) return this.use(this.selected, Number(use));
    if (wire != null) this.room.change(this.selected, 'unwire', Number(wire));
    else if (cmd === 'undo') this.room.undo();
    else if (cmd === 'save') return this.save();
    else if (cmd === 'enlarge') return this.magnify(this.room.find(this.selected));
    else if (cmd === 'motion') return this.motion(btn);
    else if (cmd) this.room.change(this.selected, cmd);
    this.refresh();
  }
  motion(btn, amplitude = 1) {
    if (this.frame) {
      this.stop();
      this.view.draw();
      btn.innerHTML = icon('play') + tr('Tebratish', 'Запустить колебания');
      return;
    }
    this.view.released = performance.now();
    this.view.amplitude = amplitude;
    this.view.animateId = this.selected;
    btn.innerHTML = icon('pause') + tr('To‘xtatish', 'Стоп');
    let last = 0;
    const tick = (now) => {
      if (now - last > 33) {
        this.view.draw();
        last = now;
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() {
    if (!this.frame) return;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.view.animateId = null;
  }
  magnify(a) {
    const model = this.room.find(a.target);
    this.shell.showModal(
      `<div class="modal"><h2>${label(model)} · ${a.value}×</h2><canvas class="specimen" width="640" height="640"></canvas><p>${readout(model, this.room.state).join(' · ')}</p><button data-close>${tr('Yopish', 'Закрыть')}</button></div>`,
    );
    const c = this.shell.modal.querySelector('canvas');
    const draw = (pos) => specimen(c.getContext('2d'), model, this.images, a.value, pos);
    draw();
    c.onpointermove = (e) => {
      const r = c.getBoundingClientRect();
      draw(
        [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height].map(
          (x) => 0.5 / a.value + x * (1 - 1 / a.value),
        ),
      );
    };
  }
  help() {
    this.shell.showModal(`<div class="modal"><h2>${subjectName(this.subject)} · ${title()}</h2>
   <p>${tr('Buyumni javondan stolga sudrang yoki bosing. Bir buyumdan bir nechta oling. Miqdorni sozlang va boshqa buyum ustiga sudrang yoki pastdagi amalni tanlang.', 'Перетащите или нажмите на предмет на полке. Можно взять несколько одинаковых. Настройте значение и перенесите предмет на другой или выберите действие внизу.')}</p>
   <p>${info()[this.subject]}</p><p>${tips()[this.subject]}</p>
   <button data-close>${tr('Tushunarli', 'Понятно')}</button></div>`);
  }
  save() {
    const state = this.room.state;
    const rows = state.items.map((a) => label(a) + ' · ' + readout(a, state).join(' · '));
    for (const w of state.leads) {
      const ends = w.ends.map((p) =>
        p.id == null
          ? tr('Bo‘sh', 'Свободно')
          : label(this.room.find(p.id)) + ' (' + (p.side > 0 ? '+' : '−') + ')',
      );
      rows.push(name('wire') + ' ' + -w.id + ' · ' + ends.join(' ↔ '));
    }
    const entries = Storage.get(this.key, []);
    entries.unshift({ date: Date.now(), rows });
    const saved = Storage.set(this.key, entries.slice(0, 40));
    this.status(
      saved
        ? tr('Natija ushbu fan daftariga yozildi.', 'Результат сохранён в журнал предмета.')
        : tr('Saqlash uchun joy yo‘q.', 'Не удалось сохранить.'),
    );
  }
  book() {
    const entries = Storage.get(this.key, []);
    this.shell
      .showModal(`<div class="modal room-notes"><h2>${icon('notebook-pen')}${subjectName(this.subject)} · ${tr('Daftar', 'Журнал')}</h2>
     <p>${tr('Shu brauzerda oxirgi 40 ta natija saqlanadi.', 'В браузере остаются 40 последних записей.')}</p>
     ${entries.map((e, i) => `<details ${!i ? 'open' : ''}><summary>№ ${entries.length - i} · ${Storage.formatDate(e.date)}</summary><ul>${e.rows.map((row) => `<li>${escape(row)}</li>`).join('')}</ul></details>`).join('') || tr('Hozircha yozuv yo‘q.', 'Записей пока нет.')}
     <button data-close>${tr('Yopish', 'Закрыть')}</button></div>`);
  }
  translate() {
    this.dispose();
    this.disposed = false;
    this.mount();
  }
  dispose() {
    this.inRoom = this.walk?.active;
    this.walk?.dispose();
    this.walk = null;
    this.hands?.dispose();
    this.tap?.dispose();
    this.foley?.dispose();
    this.pager?.disconnect();
    this.disposed = true;
    this.ready = false;
    this.stop();
    this.hands = null;
    this.view?.dispose();
    this.view = null;
    this.shell.hideModal();
  }
}
