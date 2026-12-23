import { tr } from '../core/Experiments.js';
import { freeAction, applyFree, needsPPE } from '../core/FreeMode.js';
import {
  startDesk,
  assembly,
  position,
  onTable,
  put,
  pairs,
  portion,
  pourSpec,
  stirring,
  addStroke,
  clamp,
} from '../core/Desk.js';
import { icon } from './AppShell.js';
import { lessonTaps, outlet, atOutlet } from '../core/WaterTap.js';
import { lessonSink, finishLessonSink, sinkFrame } from '../core/Sink.js';
import { TapControls } from './TapControls.js';

const title = (a) => tr(a.uz, a.ru);
const instructions = () =>
  tr('Asbobni stolga sudrang yoki ustiga bosing.', 'Перетащите инструмент на стол или нажмите на него.');
const noTouch = (s) => s.motion || s.expired || s.broke || s.phase === 'react';
const advice = {
  dilution: [
    'Dozatorni eritmaga, so‘ng stakanga olib boring. Suvni silindrda o‘lchang. Tayoqchani stakan ichida aylantiring.',
    'Перенесите дозатор к раствору, затем к стакану. Отмерьте воду в цилиндре. Водите палочкой по кругу в стакане.',
  ],
  filtration: [
    'Suv va qumni stakanga quying. Tayoqchani aylantiring. Voronka va filtrni qabul idishiga o‘rnating.',
    'Добавьте воду и песок в стакан. Перемешайте круговыми движениями. Установите воронку и фильтр над приёмником.',
  ],
  titration: [
    'Eritmalarni o‘z idishlariga olib boring. Byuretkani stakan ustida ushlab, porsiyani tanlang. Tayoqchani stakan ichida aylantiring.',
    'Перенесите растворы в нужные сосуды. Задержите бюретку над стаканом для дозировки. Вращайте палочку в стакане.',
  ],
  'sodium-water': [
    'Faqat virtual modelda ishlang. Suvni stakanga olib boring. Asbobni namuna ustiga, so‘ng belgilangan idishga suring.',
    'Работайте только в модели. Перенесите воду к стакану. Подведите инструмент к образцу, затем к нужному сосуду.',
  ],
  'ohms-law': [
    'Har bir simni avval manbaga, so‘ng lampochkaga olib boring. Kalitni bosing.',
    'Перетащите каждый провод к источнику, затем к лампе. Нажмите на ключ.',
  ],
  'gas-pressure': [
    'Ballonni silindrga olib boring, porshenni joylang va hajm belgisini yuqoriga yoki pastga suring.',
    'Перенесите баллон к цилиндру, поставьте поршень и потяните метку объёма вверх или вниз.',
  ],
  pendulum: [
    'Ip va sharchani shtativga olib boring. Sharchani chetga tortib qo‘yib yuboring. Vaqtni sekundomerga bosib o‘lchang.',
    'Перетащите нить и шарик к штативу. Оттяните шарик в сторону и отпустите. Нажмите на секундомер для замера.',
  ],
  spring: [
    'Prujina va shkalani shtativga olib boring. Yukni osing, yechish uchun stolga torting.',
    'Установите пружину и линейку на штативе. Подвесьте груз. Потяните его на стол, чтобы снять.',
  ],
  breathing: [
    'Qismlarni idishga olib boring. Membranani pastga torting yoki yig‘ilgan modelni bosing.',
    'Перенесите детали к колбе. Потяните мембрану вниз или нажмите на собранную модель.',
  ],
  'human-heart': [
    'Puls o‘lchagichni yurakka olib boring. Kameralarga bosib, ularning vazifasini ko‘ring.',
    'Поднесите пульсометр к сердцу. Нажимайте на камеры, чтобы узнать их функции.',
  ],
  'frog-anatomy': [
    'Lupani modelga olib boring va barmoq bilan yurgizing. Qatlamni almashtirish uchun qatlamlar asbobini bosing.',
    'Поднесите лупу к модели и ведите пальцем. Нажмите на инструмент слоёв для смены слоя.',
  ],
  pupil: [
    'Shkala va chiroqni ko‘z modeliga olib boring. Chiroqni yoqish yoki o‘chirish uchun ustiga bosing.',
    'Поднесите шкалу и фонарь к модели глаза. Включайте и выключайте фонарь нажатием.',
  ],
};
export function gestureAdvice(s) {
  return tr(...advice[s.id]);
}
function tapped(s, key) {
  switch (key) {
    case 'lamp':
    case 'switch':
      return 'power';
    case 'burette':
      return 'dose';
    case 'timer':
      return 'stopWatch';
    case 'stand':
      return s.running ? 'halt' : s.setup.draw ? 'release' : 'draw';
    case 'receiver':
      return 'drain';
    case 'chamber':
      return 'toggle';
    case 'sensor':
      return 'toggle';
    case 'jar':
      return s.inhaling ? 'exhale' : 'inhale';
    case 'lens':
      return 'lens';
    case 'layers':
      return 'nextLayer';
    case 'forceps':
      return 'drop';
    case 'light':
      return s.setup.lightOn ? 'lightOff' : 'lightOn';
  }
}
export class Hands {
  constructor(lab, repaint) {
    this.lab = lab;
    this.repaint = repaint;
    const $ = (sel) => lab.$(sel);
    this.stage = $('.stage');
    this.tray = $('.worktray');
    this.supply = lessonTaps[this.state.id];
    if (this.supply)
      this.tap = new TapControls(
        this.stage,
        () => this.valve(),
        () => this.take(this.supply.key, this.getItem(this.supply.key)),
        (action) => this.sink(action),
      );
    this.canvas = lab.canvas;
    this.hint = $('.desk-hint');
    this.tip = $('.desk-tip');
    this.abort = new AbortController();
    const listen = (node, event, fn) => node.addEventListener(event, fn, { signal: this.abort.signal });
    for (const node of [this.canvas, this.tray]) {
      listen(node, 'pointerdown', (e) => this.down(e));
      listen(node, 'pointermove', (e) => this.move(e));
      listen(node, 'pointerup', (e) => this.end(e));
      listen(node, 'pointercancel', (e) => this.cancel(e));
      listen(node, 'lostpointercapture', (e) => this.cancel(e));
    }
    listen(window, 'blur', () => this.cancel());
    listen(document, 'keydown', (e) => {
      if (e.key === 'Escape') {
        this.cancel();
        if (this.lab.state.desk) this.select(null);
      }
    });
    listen(this.tray, 'click', (e) => {
      const el = e.target.closest('[data-item]');
      if (el && e.detail === 0) this.take(el.dataset.item);
    });
  }
  get state() {
    return this.lab.state;
  }
  get d() {
    return this.state.desk;
  }
  get view() {
    return this.lab.view;
  }
  get space() {
    return this.view.flatDesk || this.view.deskScene;
  }
  get keys() {
    return Object.keys(this.d.placed);
  }
  getItem(key) {
    return this.d.kit.find((a) => a.key === key);
  }
  draw() {
    if (!this.drawId)
      this.drawId = requestAnimationFrame(() => {
        this.drawId = null;
        if (!this.lab.stopped) this.view?.draw();
      });
  }
  render() {
    const s = this.state;
    const enabled = !!(s.free && this.view && this.lab.started && this.lab.ready);
    this.stage.classList.toggle('hands', enabled);
    this.stage.closest('.workspace').classList.toggle('workbench', enabled);
    this.tray.hidden = !enabled;
    this.hint.hidden = this.tip.hidden = true;
    if (!enabled) {
      this.abortDrag();
      this.tap?.hide();
      return;
    }
    startDesk(s);
    const d = this.d;
    const count = this.keys.length;
    if (this.tap) {
      const { key, field } = this.supply;
      const open = s.motion?.tap;
      const docked = atOutlet(d.placed[key]);
      const full =
        s.id === 'dilution' ? !!s.measured : s.id === 'filtration' ? !!s.setup.water : !!s.filled;
      const item = title(this.getItem(key));
      this.tap.render({
        docked,
        open,
        disabled: noTouch(s) && !open,
        full: docked && full,
        metered: true,
        sink: lessonSink(s),
        name: docked ? item : null,
        limit: docked ? s.params[field] : null,
        amount: full ? (s.id === 'dilution' ? s.measured : s.params[field]) : 0,
        place: item + tr(' → kran', ' → кран'),
      });
    }
    const help = needsPPE(s)
      ? tr('Avval himoya vositalarini tanlang.', 'Сначала выберите средства защиты.')
      : d.selected
        ? this.help(d.selected)
        : count
          ? tr('Surish uchun asbobni ushlab torting.', 'Зажмите и перемещайте предмет.')
          : instructions();
    this.hint.hidden = !!count || !!d.held;
    this.hint.innerHTML =
      icon('hand', 28) + '<strong>' + tr('Ish stoli', 'Рабочий стол') + '</strong>' + instructions();
    const signature = [
      s.id,
      count,
      d.selected,
      help,
      !!noTouch(s),
      title(d.kit[0]),
      this.keys.join(),
    ].join('|');
    if (!d.held && signature !== this.signature) {
      this.signature = signature;
      this.tray.innerHTML = `<div class="desk-heading"><strong>${icon('layout-grid', 16)}${tr('Asboblar', 'Оснащение')}</strong><span role="status">${help}</span></div><div class="rack">${d.kit.map((a) => `<button data-item="${a.key}" title="${title(a)}" class="${d.placed[a.key] ? 'on-table' : ''}" aria-pressed="${d.selected === a.key}" ${noTouch(s) ? 'disabled' : ''}>${icon(a.icon, 21)}<span>${title(a)}</span></button>`).join('')}</div>`;
    }
    this.locate();
  }
  sink(action) {
    const s = this.state,
      d = this.d;
    if (!d || this.drag || noTouch(s) || lessonSink(s) !== action) return;
    const limit = s.params[this.supply.field];
    this.tray.inert = this.lab.panel.inert = true;
    return {
      kind: s.id,
      amount: action === 'drain' ? (s.id === 'dilution' ? s.measured : limit) : 0,
      limit,
      paint: (f) => {
        d.sink = f;
        this.view.draw();
      },
      finish: (done) => {
        d.sink = null;
        this.tray.inert = this.lab.panel.inert = false;
        if (s !== this.state || this.lab.stopped) return;
        if (done && finishLessonSink(s, action))
          this.lab.shell.showToast(
            action === 'wash'
              ? tr(
                  'Idish yuvildi. Yana suv solishingiz mumkin.',
                  'Сосуд промыт. Можно снова набрать воду.',
                )
              : tr('Suv to‘kildi. Endi idishni yuving.', 'Вода слита. Теперь промойте сосуд.'),
          );
        this.redraw();
      },
    };
  }
  valve() {
    if (!this.d || this.drag || !this.state.free) return;
    const s = this.state,
      { key, action } = this.supply;
    if (s.motion?.tap) {
      const { name, amount } = portion(s, action, s.motion.t);
      if (s.setParams) s.setParams({ [name]: amount });
      else s.params[name] = amount;
      return this.lab.finishStep(action);
    }
    if (noTouch(s)) return;
    if (!atOutlet(this.d.placed[key])) return this.take(key, outlet);
    if (needsPPE(s))
      return this.lab.shell.showToast(
        tr('Avval himoya vositalarini tanlang.', 'Сначала выберите средства защиты.'),
      );
    if (!freeAction(s, action))
      return this.lab.shell.showToast(
        tr('Hajmni kamaytiring yoki yangi sinovni boshlang.', 'Уменьшите объём или начните новый опыт.'),
      );
    this.lab.act(action);
  }
  help(k) {
    const a = this.getItem(k),
      s = this.state;
    if (!a) return instructions();
    if (assembly(s, k) !== k) return title(a) + ' · ' + tr('O‘rnatildi', 'Установлено');
    const pair = pairs[s.id].find(([from, to, action]) => from === k && freeAction(s, action));
    if (pair)
      return (
        title(a) +
        ' → ' +
        title(this.getItem(pair[1])) +
        ' · ' +
        (stirring(pair[2]) ? tr('Aylantiring', 'Перемешайте') : freeAction(s, pair[2]).label)
      );
    const tap = tapped(s, k);
    if (tap && freeAction(s, tap)) return title(a) + ' · ' + freeAction(s, tap).label;
    return title(a) + ' · ' + tr('Stoldagi joyini tanlang.', 'Выберите место на столе.');
  }
  project(x, y, z) {
    const [u, v] = this.view.flatDesk ? this.space.project([x, y, z]) : this.view.project([x, y, z]);
    return [(u * this.canvas.clientWidth) / 100, (v * this.canvas.clientHeight) / 100];
  }
  center(a) {
    const s = this.state,
      key = assembly(s, a.key);
    const p = position(s, key);
    if (!p) return;
    let { x, z } = p,
      y = this.getItem(key)?.h * 0.48 || 0;
    if (a.key === 'bob' && key === 'stand') {
      const L = s.params.length * 0.023,
        A = (s.swing * Math.PI) / 180;
      x += 0.66 + L * Math.sin(A);
      z += 0.3;
      y = 2.89 - L * Math.cos(A);
    }
    if (a.key === 'weight' && key === 'stand') {
      x += 0.66;
      z += 0.24;
      y = 1.64 - 0.05 * s.extension;
    }
    if (a.key === 'membrane' && key === 'jar') {
      y = 0.72 - (s.inhaling ? 0.11 * s.params.depth : 0);
      z += 0.5;
    }
    return this.project(x, y, z);
  }
  locate() {
    if (!this.d || !this.state.free || this.tray.hidden) return;
    if (this.tap) {
      this.tap.position(this.view, this.supply.height);
      if (this.state.motion?.tap) {
        const limit = this.state.params[this.supply.field];
        this.tap.meter(limit * this.state.motion.t, limit);
      }
    }
    for (const a of this.d.kit) {
      const p = this.center(a),
        el = this.tray.querySelector('[data-item="' + a.key + '"]');
      if (!p || !el) continue;
      // Keep the projected centers available for the keyboard placement cursor.
      const cx = Math.round(p[0]),
        cy = Math.round(p[1]);
      if (+el.dataset.cx !== cx) el.dataset.cx = cx;
      if (+el.dataset.cy !== cy) el.dataset.cy = cy;
    }
  }
  coords(e) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    const u = x / r.width,
      v = y / r.height;
    return {
      inside: u >= 0 && u <= 1 && v >= 0 && v <= 1,
      ...this.space.table(u, v, this.view.camera),
      sx: x,
      sy: y,
      u,
      v,
    };
  }
  hit(q, ignore) {
    const s = this.state;
    if (!q.inside) return;
    // Give each instrument a small grip even when a transparent vessel overlaps it.
    // The larger receiving area keeps the tip inside the glass during circular strokes.
    let grip,
      nearest = Math.max(11, this.canvas.clientWidth * 0.022);
    let best;
    let score = 1.06;
    for (const a of this.d.kit) {
      if (a.key === ignore || !this.d.placed[a.key]) continue;
      const parent = assembly(s, a.key);
      if (parent !== a.key && !['weight', 'bob', 'membrane'].includes(a.key)) continue;
      const [cx, cy] = this.center(a);
      const px = this.d.placed[a.key];
      const unit = Math.abs(this.project(px.x + 1, 0, px.z)[0] - this.project(px.x, 0, px.z)[0]);
      const rx = Math.max(20, unit * a.r),
        ry = Math.max(20, unit * (a.h * 0.4 + a.r * 0.62));
      const distance = Math.hypot(q.sx - cx, q.sy - cy);
      if (distance < nearest) {
        grip = a.key;
        nearest = distance;
      }
      const dist = Math.hypot((q.sx - cx) / rx, (q.sy - cy) / (a.key === 'atlas' ? rx : ry));
      if (ignore && dist <= 1.07 && this.pair(ignore, a.key)) return a.key;
      if (dist < score) {
        best = a.key;
        score = dist;
      }
    }
    if (grip) return grip;
    const raw = this.space.hit?.(q.u, q.v, this.view.camera, ignore);
    if (raw && this.d.placed[raw] && raw !== ignore) {
      if (raw === 'funnel' && s.setup.funnel) return 'receiver';
      return raw;
    }
    return best;
  }
  select(key) {
    if (!this.d) return;
    this.d.selected = key;
    this.render();
    this.draw();
  }
  redraw() {
    this.d.version++;
    this.repaint(this.lab);
    this.lab.refresh();
  }
  take(key, point) {
    if (!this.d || noTouch(this.state)) return;
    if (this.d.placed[key] && !point) {
      this.select(key === this.d.selected ? null : key);
      return;
    }
    put(this.state, this.getItem(key), point);
    if (
      this.state.id === 'pupil' &&
      this.state.setup.align &&
      ['light', 'atlas'].includes(key) &&
      point
    ) {
      const { light, atlas } = this.d.placed;
      this.state.params.distance = clamp(
        Math.round((Math.hypot(light.x - atlas.x, light.z - atlas.z) - 1) * 5) * 5,
        10,
        100,
      );
      this.state.compute();
    }
    this.d.selected = key;
    this.redraw();
  }
  pair(key, other) {
    return pairs[this.state.id].find(
      ([from, to, action]) => from === key && other === to && freeAction(this.state, action),
    )?.[2];
  }
  show(q, text, fill) {
    const el = this.tip;
    el.hidden = false;
    el.textContent = text;
    el.style.left = clamp(q.sx, 93, this.canvas.clientWidth - 93) + 'px';
    el.style.top = clamp(q.sy - 64, 16, this.canvas.clientHeight - 60) + 'px';
    el.style.setProperty('--mix', 100 * (fill || 0) + '%');
  }
  down(e) {
    if (!this.d || this.tap?.busy || this.drag || !e.isPrimary || e.button !== 0 || noTouch(this.state))
      return;
    const btn = e.target.closest('[data-item]'),
      q = this.coords(e);
    if (!btn && this.tap?.hit(e) && !atOutlet(this.d.placed[this.supply.key])) {
      e.preventDefault();
      e.stopImmediatePropagation();
      this.valve();
      return;
    }
    const raw = btn?.dataset.item || this.hit(q);
    let key = raw;
    const s = this.state;
    let special;
    if (!btn && raw) {
      const parent = assembly(s, raw);
      if (parent !== raw && ['bob', 'weight', 'membrane'].includes(raw)) special = raw;
      else key = parent;
      if (s.lens && key === 'atlas') special = 'focus';
      if (s.cables[raw] && ['black', 'red'].includes(raw) && !s.running) special = 'disconnect';
    }
    if (!key && !this.d.selected) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const from = this.d.placed[key];
    const pointer = e.currentTarget;
    pointer.setPointerCapture(e.pointerId);
    this.drag = {
      id: e.pointerId,
      source: pointer,
      key,
      special,
      btn: !!btn,
      q,
      delta: !btn && from ? [from.x - q.x, from.z - q.z] : [0, 0],
      original: { angle: s.params.angle, depth: s.params.depth, swing: s.swing },
      moved: false,
    };
  }
  move(e) {
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId || !this.d) return;
    const q = this.coords(e),
      { key, btn, special } = drag;
    if (!drag.moved && Math.hypot(q.sx - drag.q.sx, q.sy - drag.q.sy) < 5) return;
    drag.moved = true;
    if (!key) return;
    const s = this.state,
      a = this.getItem(key);
    const dx = q.sx - drag.q.sx,
      dy = q.sy - drag.q.sy;
    if (special === 'focus') {
      s.focus = this.space.local(s, q);
      this.draw();
      return;
    }
    if (special === 'bob' && !s.running) {
      s.params.angle = clamp(Math.round((Math.abs(dx) * 240) / this.canvas.clientWidth), 5, 30);
      s.swing = Math.sign(dx || 1) * s.params.angle;
      this.show(q, s.params.angle + '° · ' + tr('Qo‘yib yuboring', 'Отпустите'));
      this.draw();
      return;
    }
    if (special === 'membrane') {
      s.params.depth = clamp(Math.round((Math.abs(dy) / this.canvas.clientHeight) * 42) / 2, 1, 5);
      drag.stretch = dy > 0 ? 'inhale' : 'exhale';
      if (freeAction(s, drag.stretch)) {
        this.d.held = { key, motion: { key: drag.stretch, t: clamp(Math.abs(dy) / 48, 0, 1) } };
        this.show(q, s.params.depth + ' cm');
        this.draw();
      }
      return;
    }
    if (special === 'weight' || special === 'bob') return;
    const held = this.d.held;
    if (held?.anchor) {
      const x = held.anchor.sx - q.sx;
      if (
        held.progress > 0 ||
        (Math.abs(x) < Math.max(36, this.canvas.clientWidth * 0.084) && q.sy < held.anchor.sy + 45)
      ) {
        held.tilt = clamp(
          (held.anchor.sy - q.sy - 6) / Math.max(52, this.canvas.clientHeight * 0.23),
          0,
          1,
        );
        this.show(held.anchor, tr('↑ Eging · ↓ Tiklang', '↑ Наклоните · ↓ Выпрямите'), held.tilt);
        return;
      }
      this.d.sink = null;
      this.d.held = null;
    }
    if (!q.inside) {
      this.d.held = null;
      this.hint.hidden = !!this.keys.length;
      this.tip.hidden = true;
      this.draw();
      return;
    }
    const item = assembly(s, key);
    if (item !== key && btn) {
      drag.linked = true;
      this.show(q, this.help(item));
      return;
    }
    this.hint.hidden = true;
    const h = (this.d.held ??= { key, progress: 0 });
    h.pos = onTable(a, q.x + drag.delta[0], q.z + drag.delta[1]);
    h.tap = key === this.supply?.key && this.tap.hit(e);
    if (h.tap) {
      h.action = null;
      h.over = null;
      h.motion = null;
      h.pos = outlet;
      if (lessonSink(s, true) === 'drain') {
        h.action = 'sink';
        this.pouring(atOutlet(this.d.placed[key]) ? drag.q : q);
        h.tilt = clamp((h.anchor.sy - q.sy - 6) / Math.max(52, this.canvas.clientHeight * 0.23), 0, 1);
      }
      this.show(
        q,
        h.anchor
          ? tr('↑ Eging · ↓ Tiklang', '↑ Наклоните · ↓ Выпрямите')
          : tr('Kran ostiga qo‘yish', 'Подставить под кран'),
      );
      this.draw();
      return;
    }
    const other = this.hit(q, key);
    const action = this.pair(key, other);
    if (special === 'disconnect') {
      this.show(q, tr('Simni uzish', 'Отсоединить провод'));
      this.draw();
      return;
    }
    if (action !== h.action) {
      h.progress = 0;
      h.motion = null;
      h.stroke = null;
      h.since = performance.now();
      h.last = null;
      h.action = action;
      if (action && (pourSpec(s, action) || action === 'dilute')) this.pouring(q);
    }
    h.over = action ? other : null;
    if (stirring(action)) {
      const [cx, cy] = this.center(this.getItem(other));
      const r = Math.max(16, this.canvas.clientWidth * 0.072);
      if (h.last) addStroke(h, q.sx - h.last.sx, q.sy - h.last.sy, r);
      h.last = q;
      h.stroke = { x: clamp((q.sx - cx) / r, -1, 1) * 0.35, z: clamp((q.sy - cy) / r, -1, 1) * 0.34 };
      h.motion = { key: action, t: Math.min(0.995, Math.max(0.015, h.progress)) };
      this.show(
        q,
        (h.progress >= 1 ? tr('Tayyor', 'Готово') : tr('Aylantiring', 'Перемешайте')) +
          ' · ' +
          Math.floor(100 * h.progress) +
          '%',
        h.progress,
      );
    } else if (action) {
      this.show(q, freeAction(s, action).label + (h.anchor ? tr(' · ↑ Eging', ' · ↑ Наклоните') : ''));
    } else this.show(q, needsPPE(s) ? tr('Himoyani tanlang', 'Выберите защиту') : title(a));
    this.draw();
  }
  pouring(q) {
    const h = this.d.held,
      s = this.state,
      key = h.action;
    h.anchor = q;
    h.tilt = 0;
    const drain = key === 'sink';
    const spec = drain ? this.supply.action : key;
    const limit = drain
      ? s.id === 'dilution'
        ? s.measured
        : s.params[this.supply.field]
      : key === 'dilute'
        ? s.measured
        : s.params[pourSpec(s, key)[0]];
    let last = performance.now(),
      prev = 0;
    const pulse = (now) => {
      if (this.lab.stopped || this.d?.held !== h || !this.drag) return;
      const rate = clamp((h.tilt - 0.13) / 0.87, 0, 1);
      const dt = clamp(now - last, 0, 190);
      last = now;
      if (h.tilt !== prev || rate > 0) {
        prev = h.tilt;
        h.progress = clamp(h.progress + (rate * dt) / 2300, 0, 1);
        const t = h.progress;
        let amount =
          t === 0
            ? 0
            : key === 'dilute' || (drain && s.id === 'dilution')
              ? Math.min(limit, Math.max(1, Math.round(limit * t)))
              : portion(s, spec, t).amount;
        if (drain) {
          const [, min] = pourSpec(s, spec);
          if (s.id !== 'dilution' && amount > 0 && limit - amount < min) amount = limit;
          const f = sinkFrame(s.id, 'drain', limit, 0.27 * h.tilt + 0.42 * t);
          this.d.sink = { ...f, stream: rate > 0 && amount < limit ? f.stream : 0 };
          this.tap.meter(limit - amount, limit);
        } else
          h.motion = { key, t: Math.min(0.999, t), tilt: h.tilt, manual: true, flow: rate > 0 && t < 1 };
        h.amount = amount;
        this.tip.textContent =
          (drain ? tr('Qoldi ', 'Осталось ') : '') +
          (drain ? limit - amount : amount) +
          (key === 'sand' ? ' g' : ' ml') +
          ' · ↑ ↓';
        this.tip.style.setProperty('--mix', t * 100 + '%');
        this.draw();
      }
      if (h.progress < 1) requestAnimationFrame(pulse);
    };
    requestAnimationFrame(pulse);
  }
  end(e) {
    const drag = this.drag;
    if (!drag || drag.id !== e.pointerId || !this.d) return;
    const s = this.state,
      d = this.d,
      h = d.held,
      q = this.coords(e);
    const { key, btn, special, moved } = drag;
    this.abortDrag();
    if (noTouch(s)) return;
    if (!moved) {
      if (btn) return this.take(key);
      if (!key && d.selected && q.inside) return this.take(assembly(s, d.selected), q);
      if (!key) return;
      const click = d.selected && d.selected !== key && this.pair(d.selected, key);
      if (click) return this.lab.act(click);
      if (key === 'atlas' && this.lab.bio) {
        const [x, y] = this.space.local(s, q);
        const distances = this.view.positions.map(([px, py]) => Math.hypot(px - x, py - y));
        const min = Math.min(...distances);
        if (min < 53) return this.lab.respond(distances.indexOf(min));
      }
      const action = tapped(s, key);
      if (action && freeAction(s, action)) return this.lab.act(action);
      return this.select(key === d.selected ? null : key);
    }
    if (special === 'bob' && !s.running) {
      const direction = Math.sign(s.swing) || 1;
      if (applyFree(s, 'draw')) {
        s.swing *= direction;
        s.swingSign = direction;
        return this.lab.act('release');
      }
    }
    if (
      special === 'disconnect' &&
      q.inside &&
      applyFree(s, key === 'red' ? 'removepositive' : 'removenegative')
    )
      return this.take(key, q);
    if (special === 'weight' && freeAction(s, 'unhang')) {
      put(s, this.getItem(key), q);
      return this.lab.act('unhang');
    }
    if (special === 'membrane' && drag.stretch && freeAction(s, drag.stretch))
      return this.lab.finishStep(drag.stretch);
    if (special === 'membrane') s.params.depth = drag.original.depth;
    if (h?.anchor && h.action === 'sink') {
      put(s, this.getItem(key), outlet);
      if (h.amount > 0 && lessonSink(s) === 'drain') {
        const field = this.supply.field;
        const rest = (s.id === 'dilution' ? s.measured : s.params[field]) - h.amount;
        if (rest <= 0) finishLessonSink(s, 'drain');
        else if (s.id === 'dilution') s.measured = rest;
        else if (s.setParams) s.setParams({ [field]: rest });
        else s.params[field] = rest;
      }
      return this.redraw();
    }
    if (h?.anchor && !h.amount) {
      this.lab.shell.showToast(
        tr('Quyish uchun idishni yuqoriga surib eging.', 'Для переливания ведите сосуд вверх.'),
      );
      return this.redraw();
    }
    if (special || !key || drag.linked || (!q.inside && !h?.anchor) || !h?.pos) return this.redraw();
    if (!h.anchor && key === this.supply?.key && this.tap.hit(e)) return this.take(key, outlet);
    if (h.action) {
      if (!d.placed[key]) put(s, this.getItem(key));
      d.selected = null;
      if (stirring(h.action)) {
        if (h.progress < 1) {
          this.lab.shell.showToast(
            tr(
              'Tayoqchani idish ichida aylantirib, 100% ga yetkazing.',
              'Водите палочкой внутри стакана до 100%.',
            ),
          );
          return this.redraw();
        }
        return this.lab.finishStep(h.action);
      }
      if (h.action === 'dilute' && h.amount > 0 && freeAction(s, 'dilute')) {
        const rest = s.measured - h.amount;
        s.measured = h.amount;
        applyFree(s, 'dilute');
        s.measured = rest;
        s.setup.waterDose = rest > 0;
        s.compute();
        return this.redraw();
      }
      if (h.progress > 0 && pourSpec(s, h.action)) {
        const { name, amount } = portion(s, h.action, h.progress);
        if (s.setParams) s.setParams({ [name]: amount });
        else s.params[name] = amount;
        return this.lab.finishStep(h.action);
      }
      if (h.action === 'lens' || h.action === 'nextLayer') s.focus = this.space.local(s, q);
      return this.lab.act(h.action);
    }
    this.take(key, h.pos);
  }
  abortDrag() {
    const a = this.drag;
    this.drag = null;
    if (this.d) {
      this.d.held = null;
      if (a) this.d.sink = null;
    }
    this.tip.hidden = true;
    if (a?.source.hasPointerCapture(a.id)) a.source.releasePointerCapture(a.id);
  }
  cancel(e) {
    if (!this.drag || (e && this.drag.id !== e.pointerId)) return;
    const s = this.state,
      orig = this.drag.original;
    if (this.drag.special === 'bob') {
      s.swing = orig.swing;
      s.params.angle = orig.angle;
    }
    if (this.drag.special === 'membrane') s.params.depth = orig.depth;
    this.abortDrag();
    if (this.d) this.redraw();
  }
  dispose() {
    this.tap?.sink.cancel();
    this.abortDrag();
    this.abort.abort();
    cancelAnimationFrame(this.drawId);
  }
}
