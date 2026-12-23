import { createState, isChem, tr } from '../core/Experiments.js';
import { audio } from '../core/AudioEngine.js';
import { Storage } from '../core/Storage.js';
import { t } from '../i18n/index.js';
import { Renderer } from '../graphics/Renderer.js';
import { usingTap } from '../core/WaterTap.js';
import { freeAction, applyFree } from '../core/FreeMode.js';
import { benches } from '../graphics/Benches.js';
import { Pupil } from '../graphics/Pupil.js';
import { gas, circuit } from '../graphics/Physics.js';
import { allowed, commit, protocol } from '../core/Activities.js';
import { notebookKey } from './Home.js';
import { Anatomy, anatomyParts } from '../graphics/Anatomy.js';
import { icon, button } from './AppShell.js';
import { Hands, gestureAdvice } from './Hands.js';
import { controls } from './ControlPanel.js';
import { InfoPanel, plot } from './InfoPanel.js';
import { QuizModal } from './QuizModal.js';
import { PDFModal } from './PDFModal.js';

export class Laboratory {
  constructor(shell, info, back, task) {
    this.shell = shell;
    this.info = info;
    this.back = back;
    this.state = createState(info.id);
    this.task = task;
    this.mode = task?.mode === 'exam' ? 'exam' : 'guided';
    this.started = false;
    this.bio = ['human-heart', 'frog-anatomy'].includes(info.id);
    this.flat = this.bio || info.id === 'pupil';
  }
  $(selector) {
    return this.shell.app.querySelector(selector);
  }
  mount() {
    const id = this.info.id;
    this.shell.app.innerHTML = `<section class="lab">
      <div class="title"></div>
      <div class="workspace">
        <div class="viewer">
          <div class="stage ${this.flat ? 'anatomy' : ''} ${isChem(id) ? 'sodium' : ''}">
            <canvas id="lab-canvas"></canvas><div hidden class="desk-hint"></div><output hidden class="desk-tip"></output>
            <button class="piston-handle" hidden>${icon('sliders-horizontal', 18)}</button><div class="dropzone" hidden>${icon('target', 30)}</div><button class="hotspot" hidden>${icon('mouse-pointer-click', 20)}</button><div class="hud"></div>
          </div>
          <div hidden class="worktray"></div><div class="readings"></div>
          ${['gas-pressure', 'titration', 'human-heart'].includes(id) ? '<canvas id="curve" width="800" height="235"></canvas>' : ''}
        </div>
        <aside class="panel control"></aside>
      </div>
      <div class="notes"></div>
    </section>`;
    this.panel = this.$('.control');
    this.gauges = new InfoPanel(this.$('.readings'), this.state);
    this.canvas = this.$('#lab-canvas');
    this.hands = new Hands(this, controls);
    this.translate();
    this.initScene();
    this.tick = (now) => {
      if (this.stopped) return;
      const elapsed = Math.min(0.5, (now - this.last) / 1000);
      this.last = now;
      if (!document.hidden) this.advance(elapsed, now);
      this.frame = requestAnimationFrame(this.tick);
    };
    this.last = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }
  async initScene() {
    try {
      this.view = this.bio
        ? new Anatomy(this.canvas)
        : this.flat
          ? new Pupil(this.canvas)
          : new Renderer(this.canvas);
      const id = this.info.id;
      await this.view.init(id, this.state, { 'gas-pressure': gas, 'ohms-law': circuit, ...benches }[id]);
      if (this.stopped) return;
      this.ready = true;
      this.view.state = this.state;
      if (this.bio)
        this.view.onSelect = (i) => {
          const s = this.state;
          if (s.free || protocol(s)[s.step]?.key === 'find') this.respond(i);
        };
      else {
        if (!this.flat) this.cameraEvents();
      }
      this.view.afterDraw = () => {
        this.positionTarget();
        this.hands.locate();
      };
      controls(this);
      this.refresh();
    } catch (err) {
      if (this.stopped) return;
      console.error(err);
      this.view?.dispose();
      this.view = null;
      this.canvas.hidden = true;
      this.ready = true;
      controls(this);
      this.$('.stage').classList.add('fallback');
      this.$('.stage').insertAdjacentHTML(
        'beforeend',
        '<span class="unavailable">WebGL 2 · ' + tr('3D ochilmadi', '3D недоступно') + '</span>',
      );
    }
  }
  cameraEvents() {
    const c = this.canvas;
    c.onpointerdown = (e) => {
      if (!this.view || !this.canvas.dataset.ready || !e.isPrimary || this.hands.drag) return;
      c.setPointerCapture(e.pointerId);
      const { clientX, clientY } = e;
      const { pitch, yaw } = this.view;
      c.onpointermove = (m) => {
        this.view.yaw = Math.max(-0.22, Math.min(0.22, yaw + (clientX - m.clientX) * 0.002));
        this.view.pitch = Math.max(-0.68, Math.min(1.4, pitch + (m.clientY - clientY) * 0.009));
        this.view.draw();
      };
    };
    c.onlostpointercapture = () => (c.onpointermove = null);
  }
  translate() {
    const sodium = isChem(this.info.id);
    const title = tr(...this.info.name);
    document.title = title + ' · VirtualLab';
    this.eventCount = -1;
    this.$('.title').innerHTML = `<div class="row name">
      <a class="icon" href="#/${this.back}" aria-label="${t('common.back')}">${icon('arrow-left', 20)}</a>
      <h1>${title}</h1><span class="subject">${icon(this.info.icon, 15)}${t('common.' + this.info.subject)}</span></div>
      <div class="row options">
        <button id="guide">${icon('book-open', 17)}${tr('Yo‘riqnoma', 'Инструкция')}</button>
      </div>`;
    this.$('#guide').onclick = () =>
      this.shell.showModal(`<div class="modal"><h2>${title}</h2>
      <code>${this.info.formula}</code><p>${tr(...this.info.guide)}</p>
      ${this.state.desk ? `<p>${gestureAdvice(this.state)}</p>${this.info.subject === 'chem' ? `<p>${tr('Miqdorni tanlash uchun asbobni idish ustida tutib turing. Ko‘rsatilgan qiymatga yetganda qo‘yib yuboring. Tez qo‘yib yuborsangiz, tanlangan porsiya to‘liq ishlatiladi.', 'Для дозирования удерживайте инструмент над сосудом. Отпустите на нужной отметке. Быстрое отпускание использует всю заданную порцию.')}</p>` : ''}` : ''}
      ${sodium ? `<p>${tr('Imtihon uchun 5 daqiqa beriladi. Reaksiyadan keyin 5 ta savolga javob bering.', 'На опыт отводится 5 минут. После реакции ответьте на 5 вопросов.')}</p>` : ''}
      <button class="primary" data-close>${t('common.back')}</button></div>`);
    this.$('.hud').innerHTML =
      `<div class="row status"><span class="light"></span><span id="phase"></span><time></time></div>
      <div class="row view-tools">${button('capture', 'camera', t('common.png'))}${button('full', 'maximize', tr('To‘liq ekran', 'Полный экран'))}</div>
      <code class="formula">${this.info.formula}</code>
      ${this.flat ? '' : `<div class="zoom">${button('minus', 'minus', tr('Uzoqlashtirish', 'Отдалить'))}${button('center', 'rotate-ccw', tr('Kamerani tiklash', 'Сбросить камеру'))}${button('plus', 'plus', tr('Yaqinlashtirish', 'Приблизить'))}</div>`}`;
    this.$('#capture').onclick = () => {
      if (!this.canvas.dataset.ready) {
        this.shell.showToast(tr('Sahna hali tayyor emas', 'Сцена ещё не готова'));
        return;
      }
      const link = document.createElement('a');
      link.download = this.info.id + '.png';
      link.href = this.canvas.toDataURL();
      link.click();
    };
    this.$('#full').onclick = async () => {
      const stage = this.$(this.state.desk ? '.viewer' : '.stage');
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await stage.requestFullscreen();
      } catch {
        stage.classList.toggle('wide');
      }
    };
    this.$('.zoom')
      ?.querySelectorAll('button')
      .forEach(
        (el) =>
          (el.onclick = () => {
            if (!this.view || !this.canvas.dataset.ready) return;
            const v = this.view;
            if (el.id === 'center') {
              v.yaw = v.pitch = 0;
              v.zoom = 1;
            } else v.zoom = Math.min(1.65, Math.max(0.9, v.zoom + (el.id === 'plus' ? 0.13 : -0.13)));
            v.draw();
          }),
      );
    this.gauges.mount();
    controls(this);
    this.refresh();
  }
  begin() {
    if (!this.ready || this.started) return;
    this.started = true;
    this.start = this.last = performance.now();
    this.state.free = this.mode === 'free';
    audio.play('click');
    controls(this);
    this.refresh();
    if (matchMedia('(max-width:760px)').matches) this.$('.stage').scrollIntoView({ block: 'start' });
  }
  reset(trial = false) {
    this.hands.tap?.sink.cancel();
    this.hands.abortDrag();
    this.$('.viewer').classList.remove('wide');
    const last = this.state;
    this.state = createState(this.info.id);
    this.started = trial;
    if (trial) {
      this.state.free = true;
      this.mode = 'free';
      this.state.log = last.log;
      this.state.protected = last.protected;
      this.state.safety = { ...last.safety };
    } else if (this.task) this.mode = this.task.mode === 'exam' ? 'exam' : 'guided';
    this.target = null;
    this.notes = '';
    this.$('.notes').replaceChildren();
    this.$('time').textContent = '';
    this.$('.dropzone').hidden = true;
    if (this.view) this.view.state = this.state;
    this.start = performance.now();
    audio.setFizz(0);
    this.gauges = new InfoPanel(this.$('.readings'), this.state);
    this.translate();
  }
  sceneTools(tools) {
    this.$('.stage')
      .querySelectorAll('.aux-tool')
      .forEach((el) => el.remove());
    const first = this.$('.hotspot');
    first.hidden = true;
    this.handles = [];
    this.target = null;
    if (!this.view?.project) return;
    const items = tools.filter((a) => a?.target);
    for (const tool of items) {
      const handle = this.handles.length ? first.cloneNode(true) : first;
      if (handle !== first) {
        handle.classList.add('aux-tool');
        this.$('.stage').append(handle);
      }
      handle.title = tool.label;
      handle.dataset.scene = tool.key;
      handle.setAttribute('aria-label', tool.label);
      handle.innerHTML = icon(
        {
          sample: 'pipette',
          indicator: 'pipette',
          fill: 'droplets',
          cut: 'scissors',
          lift: 'move-3d',
          positive: 'plus',
          negative: 'minus',
          power: 'zap',
          release: 'play',
          stopWatch: 'timer',
          stir: 'move-3d',
          inhale: 'wind',
          exhale: 'wind',
        }[tool.key] || 'mouse-pointer-click',
        19,
      );
      this.target = tool.target;
      this.handles.push({ handle, tool });
      this.bindTool(tool.key, handle);
    }
    this.positionTarget();
  }
  bindTool(key, handle) {
    const dest = this.$('.dropzone');
    const end = {
      draw: [1.11, 1.5, 0],
      inhale: [0, 0.22, 0.8],
      exhale: [0, 1.23, 0.8],
      sample: [-1.32, 2.21, 0.08],
      dispense: [0, 1.71, 0],
      dilute: [0, 1.5, 0],
      funnel: [0.65, 2.34, 0],
      decant: [0.65, 2.54, 0],
      hang: [0, 1.85, 0],
      reload: [0, 1.85, 0],
      bob: [0, 2.92 - this.state.params.length * 0.023, 0],
      left: [-0.56, 2, 0],
      right: [0.56, 2, 0],
      indicator: [0.18, 1.91, 0.14],
      cut: [-1.64, 0.18, 1.25],
      take: [-1.61, 0.18, 1.25],
      lift: [-0.12, 2.6, 0],
      red: [0.64, 0.15, 0.73],
      black: [-0.64, 0.15, 0.73],
    }[key];
    handle.onpointerdown = null;
    handle.onclick = () => this.act(key);
    dest.hidden = true;
    if (!end) return;
    handle.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      handle.setPointerCapture(e.pointerId);
      const rect = this.canvas.getBoundingClientRect();
      const [x, y] = this.view.project(end);
      const toX = rect.left + (rect.width * x) / 100;
      const toY = rect.top + (rect.height * y) / 100;
      let dragged = false;
      const move = (m) => {
        if (!dragged && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 7) return;
        dragged = true;
        dest.hidden = false;
        dest.style.left = x + '%';
        dest.style.top = y + '%';
        handle.style.left = m.clientX - rect.left + 'px';
        handle.style.top = m.clientY - rect.top + 'px';
        dest.classList.toggle('inside', Math.hypot(toX - m.clientX, toY - m.clientY) < 49);
      };
      const release = (m) => {
        handle.onpointermove = handle.onpointerup = handle.onpointercancel = null;
        dest.hidden = true;
        if (!dragged) return;
        this.positionTarget();
        handle.onclick = null;
        if (m.type === 'pointerup' && Math.hypot(toX - m.clientX, toY - m.clientY) < 49) this.act(key);
        else {
          requestAnimationFrame(() => {
            if (this.target && (this.panel.dataset.step === key || this.state.free))
              handle.onclick = () => this.act(key);
          });
          this.shell.showToast(
            tr(
              'Belgini nishonga olib boring yoki bir marta bosing.',
              'Перетащите метку к цели или нажмите на неё.',
            ),
          );
        }
      };
      handle.onpointermove = move;
      handle.onpointerup = handle.onpointercancel = release;
    };
  }
  bindPiston() {
    const handle = this.$('.piston-handle');
    const range = this.$('#param-litres');
    handle.hidden = !range || !this.view?.project;
    if (handle.hidden) return;
    const s = this.state;
    const title = tr('Hajmni o‘zgartirish', 'Изменить объём');
    handle.title = title;
    handle.setAttribute('aria-label', title);
    handle.onclick = () => range.focus();
    handle.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      handle.setPointerCapture(e.pointerId);
      const rect = this.canvas.getBoundingClientRect();
      const y = (l) =>
        (this.view.project([
          s.desk?.placed.chamber?.x || 0,
          0.25 + 0.13 * l,
          s.desk?.placed.chamber?.z || 0,
        ])[1] *
          rect.height) /
        100;
      const pixels = (y(20) - y(5)) / 15;
      const initial = s.params.litres;
      handle.onpointermove = (m) => {
        const volume = Math.round(initial + (m.clientY - e.clientY) / pixels);
        if (volume === s.params.litres) return;
        range.value = volume;
        range.dispatchEvent(new Event('input', { bubbles: true }));
      };
      handle.onlostpointercapture = () => (handle.onpointermove = null);
    };
  }
  positionTarget() {
    const piston = this.$('.piston-handle');
    if (piston && !piston.hidden && this.view?.project) {
      const p =
        this.state.desk?.held?.key === 'chamber'
          ? this.state.desk.held.pos
          : this.state.desk?.placed.chamber;
      const [x, y] = this.view.project([p?.x || 0, 0.25 + 0.13 * this.state.params.litres, p?.z || 0]);
      piston.style.left = x + '%';
      piston.style.top = y + '%';
      piston.textContent = this.state.params.litres + ' L';
    }
    if (!this.target || !this.view?.project) return;
    const used = [];
    for (const { handle, tool } of this.handles) {
      const s = this.state;
      let point = tool.target;
      if (s.id === 'pendulum' && ['draw', 'release'].includes(tool.key)) {
        const angle = (s.swing * Math.PI) / 180,
          length = s.params.length * 0.023;
        point = [Math.sin(angle) * length, 2.89 - Math.cos(angle) * length, 0.06];
      }
      if (s.id === 'spring' && tool.key === 'unhang') point = [0, 1.64 - 0.05 * s.extension, 0];
      const [x, y] = this.view.project(point);
      const overlap = used.some(
        ([xx, yy]) =>
          Math.hypot(
            ((xx - x) * this.canvas.clientWidth) / 100,
            ((yy - y) * this.canvas.clientHeight) / 100,
          ) < 42,
      );
      handle.hidden = x < 3 || x > 97 || y < 4 || y > 96 || overlap;
      if (!handle.hidden) used.push([x, y]);
      handle.style.left = x + '%';
      handle.style.top = y + '%';
    }
  }
  respond(i) {
    const s = this.state,
      a = protocol(s)[s.step];
    if (!this.started || !this.ready || s.motion || s.expired) return;
    if (s.free && this.bio) {
      s.part = i;
      s.focus = null;
      if (!s.seen.includes(i)) s.seen.push(i);
      controls(this);
      this.refresh();
      return;
    }
    if (!a || !['choose', 'find'].includes(a.key)) return;
    const finding = a.key === 'find';
    if (i !== (finding ? a.part : a.correct)) {
      const hint = this.$('.hint');
      hint.textContent = finding
        ? tr('Bu boshqa tuzilma. ', 'Это другая структура. ') + anatomyParts(s)[i].join(' · ')
        : a.hint;
      hint.hidden = false;
      audio.play('safety');
      return;
    }
    audio.play('ok');
    this.finishStep(a.key, i);
  }
  act(key) {
    const s = this.state;
    if (key === 'reset') return this.reset();
    if (key === 'catalog') {
      location.hash = '#/' + this.back;
      return;
    }
    if (key === 'quiz' && s.complete) {
      if (s.report) return new PDFModal(this.shell).show(s.report);
      return this.quiz();
    }
    const a = s.free ? freeAction(s, key) : protocol(s)[s.step];
    if (
      !this.started ||
      !this.ready ||
      !a ||
      (!s.free && !allowed(s, a)) ||
      a.key !== key ||
      ['choose', 'find'].includes(key)
    )
      return;
    audio.play(['fill', 'burette', 'charge'].includes(key) ? 'pour' : key === 'dose' ? 'drop' : 'click');
    if (!a.duration || (key === 'indicator' && s.params.indicator === 'none'))
      return this.finishStep(key);
    const tap = usingTap(s, key);
    s.motion = { key, t: 0, duration: tap ? 4 : a.duration, tap };
    controls(this);
    this.refresh();
    if (matchMedia('(max-width:760px)').matches && this.canvas.getBoundingClientRect().top < 0)
      this.$('.stage').scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  finishStep(key, answer) {
    const s = this.state;
    s.motion = null;
    if (s.free) {
      applyFree(s, key);
      if (key === 'record' || key === 'measure') this.save();
      if (key === 'short') {
        audio.play('arc');
        this.shell.showToast(tr('Himoya zanjirni uzdi', 'Защита разомкнула цепь'));
      }
    } else {
      commit(s, key, answer);
      if (s.step === protocol(s).length && s.phase !== 'react') this.complete();
      else if (key === 'record' || key === 'measure') this.save();
    }
    controls(this);
    this.refresh();
  }
  complete() {
    const s = this.state;
    if (s.complete) return;
    s.complete = true;
    audio.play('ok');
    s.free = true;
    this.save();
    if (this.mode === 'exam') this.quiz();
  }
  save() {
    const s = this.state;
    const key = notebookKey();
    const book = Storage.get(key, {});
    const prev = book[s.id];
    const saved = Storage.set(key, {
      ...book,
      [s.id]: { date: Date.now(), log: s.log, guided: s.complete || !!(prev && prev.guided !== false) },
    });
    if (!saved)
      this.shell.showToast(
        tr('Brauzer natijani saqlay olmadi.', 'Браузер не сохранил результат.'),
        'error',
      );
  }
  advance(dt, now) {
    if (!this.started) return;
    const s = this.state;
    if (this.mode === 'exam' && !s.expired && !s.complete && now - this.start >= 300000) {
      s.expired = true;
      s.motion = null;
      s.burning = false;
      audio.setFizz(0);
      controls(this);
      this.refresh();
    }
    if (s.expired) {
      const timer = this.$('time');
      if (timer.textContent !== '00:00') timer.textContent = '00:00';
      return;
    }
    const time =
      this.mode === 'exam'
        ? Math.max(0, 300 - Math.floor((now - this.start) / 1000))
        : Math.floor((now - this.start) / 1000);
    if (this.mode !== 'exam' || !s.complete || !this.$('time').textContent) {
      const text = [Math.floor(time / 60), time % 60].map((v) => String(v).padStart(2, '0')).join(':');
      if (text !== this.$('time').textContent) this.$('time').textContent = text;
    }
    if (s.motion) {
      s.motion.t = Math.min(1, s.motion.t + Math.min(dt, 0.2) / s.motion.duration);
      const progress = this.$('.motion-progress');
      if (progress) progress.value = s.motion.t;
      if (s.motion.t >= 1) this.finishStep(s.motion.key);
      else this.refresh();
      return;
    }
    if (!s.running && s.phase !== 'react') return;
    if (s.id === 'ohms-law') {
      s.update(dt);
      return;
    }
    if (isChem(this.info.id)) {
      while (dt > 0 && s.phase === 'react') {
        const delta = Math.min(dt, 1 / 60);
        s.update(delta);
        dt -= delta;
      }
      audio.setFizz(s.rate / 75);
      if (s.phase !== 'react') {
        controls(this);
      }
    } else {
      const previous = s.beat,
        cycles = s.cycles;
      s.update(dt);
      if (s.id === 'pendulum' && !cycles && s.cycles) controls(this);
      if (s.beat < previous) audio.play('thump');
    }
    this.refresh();
  }
  refresh() {
    const s = this.state;
    if (this.canvas.dataset.ready) this.view?.draw();
    this.gauges.update();
    const curve = this.$('#curve');
    if (curve) plot(curve, s);
    this.$('.readings').hidden = !this.started || !this.$('.readings').children.length;
    if (!this.started) {
      this.$('time').textContent = this.mode === 'exam' ? '05:00' : '';
    }
    const phase = !this.started
      ? tr('Tayyor', 'Готово')
      : s.free && s.phase !== 'react' && !s.broke
        ? tr('Erkin rejim', 'Свободно')
        : s.complete
          ? tr('Yakunlandi', 'Завершено')
          : s.expired
            ? t('common.timeUp')
            : s.broke
              ? tr('Idish sindi', 'Стакан разбит')
              : s.phase === 'done'
                ? tr('Natija tayyor', 'Есть результат')
                : s.phase === 'react' || s.running
                  ? tr('Jarayonda', 'В процессе')
                  : s.motion
                    ? tr('Jarayonda', 'В процессе')
                    : tr('Tayyor', 'Готово');
    const label = this.$('#phase');
    if (label.textContent !== phase) label.textContent = phase;
    if (s.events && this.eventCount !== s.events.length) {
      this.eventCount = s.events.length;
      const lid = this.$('[data-option="lid"]');
      if (lid) lid.checked = s.params.lid;
      const notes = this.$('.notes');
      const events = {
        reactionStart: tr(
          'Natriy suv bilan reaksiyaga kirishib, ishqor va vodorod hosil qiladi.',
          'Натрий реагирует с водой с образованием щёлочи и водорода.',
        ),
        melted: tr('Mahalliy qizish natriyni eritadi.', 'Локальный нагрев плавит натрий.'),
        ignited: tr(
          'Natriy bug‘lari alangani sariqqa bo‘yaydi.',
          'Пары натрия окрашивают пламя в жёлтый цвет.',
        ),
        explosion: tr(
          'Gazning tez kengayishi bosimni oshirdi.',
          'Быстрое расширение газа вызвало скачок давления.',
        ),
        phenolPink: tr(
          'Ishqoriy muhitda fenolftalein pushti rangga kiradi.',
          'В щелочной среде фенолфталеин становится розовым.',
        ),
        reactionComplete: tr(
          'Natriy tugadi. Eritmada NaOH qoldi.',
          'Натрий израсходован. В растворе остался NaOH.',
        ),
      };
      const html = s.events
        .filter((e) => events[e.title])
        .map((e) => `<p><code>${e.time.toFixed(1)} s</code>${events[e.title]}</p>`)
        .join('');
      if (html !== this.notes) {
        notes.innerHTML = html;
        this.notes = html;
      }
    }
  }
  async quiz() {
    const state = this.state;
    const result = await new QuizModal(state, this.shell).show();
    if (!result || this.stopped || state !== this.state) return;
    const session = Storage.getSession();
    const data = {
      ...state.getResults(),
      ...session,
      id: Storage.uid(),
      name: session?.name || t('profile.guest'),
      assignment: this.task?.code,
      labSlug: this.info.id,
      mode: this.mode,
      createdAt: new Date().toISOString(),
      score: result.score,
      answers: result.answers,
      quizCorrect: result.correct,
    };
    state.report = data;
    Storage.saveResult(data);
    controls(this);
    new PDFModal(this.shell).show(data);
  }
  dispose() {
    this.stopped = true;
    this.hands.dispose();
    cancelAnimationFrame(this.frame);
    audio.setFizz(0);
    this.view?.dispose();
  }
}
