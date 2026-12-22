import { createState, isChem, tr } from '../core/Experiments.js';
import { audio } from '../core/AudioEngine.js';
import { Storage } from '../core/Storage.js';
import { t } from '../i18n/index.js';
import { Renderer } from '../graphics/Renderer.js';
import { gas, circuit } from '../graphics/Physics.js';
import { Anatomy } from '../graphics/Anatomy.js';
import { icon, button } from './AppShell.js';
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
    this.mode = task?.mode || 'free';
    this.start = performance.now();
    this.bio = info.subject === 'bio';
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
          <div class="stage ${this.bio ? 'anatomy' : ''} ${isChem(id) ? 'sodium' : ''}">
            <canvas id="lab-canvas"></canvas>
            <div class="hud"></div>
          </div>
          <div class="readings"></div>
          ${['gas-pressure', 'titration', 'human-heart'].includes(id) ? '<canvas id="curve" width="800" height="235"></canvas>' : ''}
        </div>
        <aside class="panel control"></aside>
      </div>
      <div class="notes"></div>
    </section>`;
    this.panel = this.$('.control');
    this.gauges = new InfoPanel(this.$('.readings'), this.state);
    this.canvas = this.$('#lab-canvas');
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
      this.view = this.bio ? new Anatomy(this.canvas) : new Renderer(this.canvas);
      const id = this.info.id;
      await this.view.init(id, this.state, { 'gas-pressure': gas, 'ohms-law': circuit }[id]);
      if (this.stopped) return;
      if (this.bio) {
        this.view.onSelect = (i) => {
          this.state.part = i;
          controls(this);
          this.refresh();
        };
        return;
      }
      this.view.state = this.state;
      this.cameraEvents();
      this.refresh();
    } catch (err) {
      if (this.stopped) return;
      console.error(err);
      this.view?.dispose();
      this.view = null;
      this.canvas.hidden = true;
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
      if (!this.view || !this.canvas.dataset.ready) return;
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
        ${sodium ? `<div class="mode">${['free', 'exam'].map((m) => `<button data-mode="${m}" aria-pressed="${this.mode === m}" ${this.task || this.state.phase !== 'idle' ? 'disabled' : ''}>${icon(m === 'free' ? 'flask-conical' : 'clipboard-check', 16)}${t('common.' + m)}</button>`).join('')}</div>` : ''}
        <button id="guide">${icon('book-open', 17)}${tr('Yo‘riqnoma', 'Инструкция')}</button>
      </div>`;
    this.$('#guide').onclick = () =>
      this.shell.showModal(`<div class="modal"><h2>${title}</h2>
      <code>${this.info.formula}</code><p>${tr(...this.info.guide)}</p>
      ${sodium ? `<p>${tr('Imtihon uchun 5 daqiqa beriladi. Reaksiyadan keyin 5 ta savolga javob bering.', 'На опыт отводится 5 минут. После реакции ответьте на 5 вопросов.')}</p>` : ''}
      <button class="primary" data-close>${t('common.back')}</button></div>`);
    this.$('.mode')
      ?.querySelectorAll('button')
      .forEach(
        (el) =>
          (el.onclick = () => {
            if (this.mode === el.dataset.mode) return;
            this.mode = el.dataset.mode;
            this.start = performance.now();
            this.translate();
          }),
      );
    this.$('.hud').innerHTML =
      `<div class="row status"><span class="light"></span><span id="phase"></span><time></time></div>
      <div class="row view-tools">${button('capture', 'camera', t('common.png'))}${button('full', 'maximize', tr('To‘liq ekran', 'Полный экран'))}</div>
      <code class="formula">${this.info.formula}</code>
      ${this.bio ? '' : `<div class="zoom">${button('minus', 'minus', tr('Uzoqlashtirish', 'Отдалить'))}${button('center', 'rotate-ccw', tr('Kamerani tiklash', 'Сбросить камеру'))}${button('plus', 'plus', tr('Yaqinlashtirish', 'Приблизить'))}</div>`}`;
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
      const stage = this.$('.stage');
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
  reset() {
    this.state = createState(this.info.id);
    if (this.view) this.view.state = this.state;
    this.start = performance.now();
    audio.setFizz(0);
    this.gauges = new InfoPanel(this.$('.readings'), this.state);
    this.translate();
  }
  act(step) {
    const s = this.state;
    if (step === 'reset') return this.reset();
    if (step === 'quiz') {
      if (s.report) return new PDFModal(this.shell).show(s.report);
      return this.quiz();
    }
    audio.ensure();
    if (step === 'cut') s.cut();
    else if (step === 'take') s.take('forceps');
    else if (step === 'drop') {
      if (s.drop() !== 'ok') {
        this.shell.showToast(t('safety.safetyRequired'), 'error');
        return;
      }
      this.$('.mode')
        .querySelectorAll('button')
        .forEach((el) => (el.disabled = true));
    } else s.act();
    if ((step === 'drop' || s.running) && matchMedia('(max-width: 760px)').matches) {
      this.$('.viewer').scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    controls(this);
    this.refresh();
  }
  advance(dt, now) {
    const s = this.state;
    if (this.mode === 'exam' && !s.expired && s.phase !== 'done' && now - this.start >= 300000) {
      s.expired = true;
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
        : Math.floor(s.time);
    if (this.mode !== 'exam' || s.phase !== 'done' || !this.$('time').textContent) {
      const text = [Math.floor(time / 60), time % 60].map((v) => String(v).padStart(2, '0')).join(':');
      if (text !== this.$('time').textContent) this.$('time').textContent = text;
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
        if (s.phase === 'done' && this.mode === 'exam') this.quiz();
      }
    } else s.update(dt);
    this.refresh();
  }
  refresh() {
    const s = this.state;
    if (this.canvas.dataset.ready) this.view?.draw();
    this.gauges.update();
    const curve = this.$('#curve');
    if (curve) plot(curve, s);
    const phase = s.expired
      ? t('common.timeUp')
      : s.broke
        ? tr('Idish sindi', 'Стакан разбит')
        : s.phase === 'done'
          ? tr('Yakunlandi', 'Завершено')
          : s.phase === 'react' || s.running
            ? tr('Jarayonda', 'В процессе')
            : s.took
              ? t('tools.drop')
              : s.prepped
                ? t('tools.take')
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
    cancelAnimationFrame(this.frame);
    audio.setFizz(0);
    this.view?.dispose();
  }
}
