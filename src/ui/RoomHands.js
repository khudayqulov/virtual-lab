import { tr } from '../core/Experiments.js';
import { clamp, addStroke } from '../core/Desk.js';
import { bounded, readout, mechanics } from '../core/Sandbox.js';
import { device } from '../core/Wiring.js';
import { InstrumentView } from './InstrumentView.js';
import { WireBoard } from './WireBoard.js';
import { RoomPour } from './RoomPour.js';
import { atOutlet } from '../core/WaterTap.js';
import { label, name, catalog } from '../core/Inventory.js';

export class RoomHands {
  constructor(ui) {
    this.ui = ui;
    this.el = ui.el;
    this.scene = ui.$('.free-scene');
    this.view = ui.view;
    this.pour = new RoomPour(this);
    if (ui.subject === 'phys') this.board = new WireBoard(this);
    if (ui.subject !== 'chem') this.instrument = new InstrumentView(this);
    this.controller = new AbortController();
    const options = { signal: this.controller.signal };
    for (const type of [
      'pointerdown',
      'pointermove',
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ]) {
      this.el.addEventListener(type, (e) => this.event(e), options);
    }
    window.addEventListener('blur', () => this.cancel(), options);
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden) this.cancel();
      },
      options,
    );
    document.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape') this.cancel();
      },
      options,
    );
    this.el.addEventListener('wheel', (e) => this.pour.wheel(e, this.hold), {
      ...options,
      passive: false,
    });
  }
  coords(e, ignore) {
    const r = this.scene.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) return {};
    const point = this.view.table(u, v);
    // The moving tag can cover a small receiver on a touch screen. Keep
    // the stationary labels as grab and drop targets, including their edges.
    if (ignore) {
      for (const tag of this.scene.querySelectorAll('[data-item]')) {
        const id = Number(tag.dataset.item);
        if (id === ignore || tag.hidden) continue;
        const box = tag.getBoundingClientRect();
        if (
          e.clientX >= box.left - 3 &&
          e.clientX <= box.right + 3 &&
          e.clientY >= box.top - 3 &&
          e.clientY <= box.bottom + 3
        )
          return { point, over: id };
      }
    }
    let over;
    let closest = Infinity;
    for (const a of this.ui.room.state.items) {
      if (a.id === ignore || (a.key === 'weight' && a.target)) continue;
      const [x, y] = this.view.project([a.x, 0.35, a.z]);
      const distance = Math.hypot((x / 100 - u) * r.width, (y / 100 - v) * r.height);
      if (distance < closest && distance < clamp(r.width * 0.057, 23, 58)) {
        closest = distance;
        over = a.id;
      }
    }
    over ??= this.view.hit(u, v, ignore);
    return { point, over };
  }
  scrollStock(e, h) {
    if (!this.overShelf(e) || Math.abs(e.clientY - h.startY) < 20) return;
    const grid = this.ui.$('.stock-grid');
    grid.scrollTop += h.startY - e.clientY;
  }
  overShelf(e) {
    const box = this.ui.$('.free-shelf').getBoundingClientRect();
    return (
      e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom
    );
  }
  event(e) {
    if (this.ui.walk?.active || !this.ui.started || !e.isPrimary || this.ui.tap?.controls.busy) return;
    const ui = this.ui;
    if (this.hold && e.pointerId === this.hold.pointer && e.type === 'pointermove') {
      const r = this.scene.getBoundingClientRect();
      this.view.pointer = { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height };
    } else this.view.pointer = null;
    if (this.board?.event(e)) return;
    if (e.type === 'pointerdown') {
      if (this.hold || e.button !== 0) return;
      this.dragged = false;
      const el = e.target.closest('[data-stock],[data-item],canvas');
      if (!el) return;
      const key = el.dataset.stock;
      const id = Number(el.dataset.item) || this.coords(e).over;
      if (!key && !id) {
        if (ui.tap?.flow) ui.tap.finish();
        else if (ui.tap?.controls.hit(e)) ui.tap.press();
        return;
      }
      if (ui.tap?.flow) ui.tap.stop();
      const a = ui.room.find(id);
      if (!a && !key) return;
      this.hold = {
        id,
        key: key || a.key,
        direct: el.tagName === 'CANVAS' && this.direct(a, e),
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        sample: key ? ui.room.pickup(key) : null,
        el,
        x: e.clientX,
        y: e.clientY,
        progress: 0,
      };
      el.setPointerCapture(e.pointerId);
      return;
    }
    const h = this.hold;
    if (!h || e.pointerId !== h.pointer) return;
    if (e.type === 'pointercancel' || e.type === 'lostpointercapture') {
      this.cancel();
      return;
    }
    const up = e.type === 'pointerup';
    if (!h.moved && Math.hypot(e.clientX - h.x, e.clientY - h.y) < 6) {
      if (up) {
        this.hold = null;
        if (h.el.tagName === 'CANVAS') {
          ui.selected = h.id;
          if (h.key === 'switch') {
            ui.room.change(h.id, 'toggle');
            ui.foley.play('click');
          }

          ui.refresh();
        }
      }
      return;
    }
    if (!h.moved) {
      ui.foley.play('lift');
      ui.stop();
      this.view.stopPour?.();
      this.ghost = document.createElement('span');
      this.ghost.className = 'carry-tag';
      this.el.append(this.ghost);
    }
    h.moved = true;
    if (h.direct && this.operate(h, e, up)) return;
    const { point, over } = this.coords(e, h.id || h.sample?.id);
    const source = ui.room.find(h.id) || h.sample;
    if (!source) return this.cancel();
    if (point && h.sample && !h.preview) {
      h.preview = true;
      const state = ui.room.state;
      this.view.sync({ ...state, items: [...state.items, source] }, ui.selected);
      ui.$('.free-hint').hidden = true;
    }
    const target = ui.room.find(over);
    const tap = !!(point && ui.tap && (!ui.room.docked || atOutlet(source)) && ui.tap.controls.hit(e));
    if (this.pour.move(e, h, source, target, tap, up)) {
      h.x = e.clientX;
      h.y = e.clientY;
      return;
    }
    const pair = device(source) && device(target);
    const op = target && !pair && ui.room.action(source, target);
    const stir = h.key === 'rod' && op;
    if (h.over !== over) h.progress = 0;
    else if (stir) addStroke(h, e.clientX - h.x, e.clientY - h.y, this.scene.clientWidth * 0.04);
    h.x = e.clientX;
    h.y = e.clientY;
    h.over = over;
    this.ghost.style.left = h.x + 'px';
    this.ghost.style.top = h.y + 'px';
    this.ghost.textContent =
      (tap
        ? name(h.key) + tr(' → Kran', ' → Кран')
        : op
          ? op.verb + ' → ' + label(target)
          : name(h.key)) + (stir ? ' · ' + Math.floor(100 * h.progress) + '%' : '');
    if (
      op &&
      [
        'ph',
        'thermometer',
        'balance',
        'voltmeter',
        'gauge',
        'timer',
        'ruler',
        'monitor',
        'lens',
      ].includes(h.key)
    ) {
      this.ghost.textContent =
        label(target) + ' · ' + readout({ ...source, target: target.id }, ui.room.state)[0];
    }
    if (ui.subject === 'bio' && op && !up) {
      this.ghost.hidden = true;
      ui.status(
        label(source) +
          ' → ' +
          label(target) +
          ' · ' +
          (h.key === 'lens'
            ? tr('Lupani namuna ustida suring.', 'Двигайте лупу над образцом.')
            : tr('Biriktirish uchun qo‘yib yuboring.', 'Отпустите для подключения.')),
      );
    } else this.ghost.hidden = false;
    this.view.drag = point
      ? {
          ...bounded(point),
          id: source.id,
          over,
          tap,
          turn: clamp((e.clientX - h.startX) * -0.001, -0.18, 0.18),
        }
      : null;
    if (!up) return this.paint();
    this.dragged = true;
    this.cleanup();
    if (!point) {
      if (h.sample) this.scrollStock(e, h);
      if (h.id && this.overShelf(e) && ui.subject !== 'chem') ui.room.change(h.id, 'remove');
      ui.refresh();
      return;
    }
    if (tap && !target) {
      if (atOutlet(source)) return ui.refresh();
      return ui.tap.dock(h.key, h.id);
    }
    if (pair) {
      if (!h.id) ui.add(h.key, point);
      return ui.refresh(
        tr('Simni oling va uchlarini kontaktlarga ulang.', 'Возьмите провод и соедините контакты.'),
      );
    }
    if (target && !op) {
      ui.refresh(
        tr(
          'Bu buyumlar birga ishlamaydi. Bo‘sh joyga qo‘ying.',
          'Предметы несовместимы. Выберите свободное место.',
        ),
      );
      return;
    }
    if (stir && h.progress < 1) {
      ui.refresh(
        tr(
          'Tayoqchani idish ichida aylantirib, 100% ga yetkazing.',
          'Ведите палочкой по кругу до 100%.',
        ),
      );
      return;
    }
    if (!h.id && target && ui.subject !== 'chem') {
      const result = ui.room.putOn(h.key, target.id);
      if (result.error) return ui.refresh(result.error);
      ui.selected = result.item.id;
      ui.showReading(result.item, target);
      return;
    }
    if (!h.id) {
      const item = ui.add(h.key, target ? undefined : point);
      if (!item || !target) return;
      h.id = item.id;
    }
    if (target) ui.use(h.id, target.id);
    else {
      ui.room.change(h.id, 'move', point);
      ui.foley.place(h.key);
      ui.selected = h.id;
      ui.refresh();
    }
  }
  // A name tag always moves the whole item. Pull the plunger, instrument
  // scale or attached load on the model itself to operate it in place.
  direct(a, e) {
    if (!a) return;
    const spec = catalog[a.key];
    if (a.key === 'switch') return 'switch';
    if (!spec.param || ['stocks', 'vessels'].includes(spec.group) || a.key === 'moisture') return;
    if (['spring', 'pendulum'].includes(a.key) && mechanics(a, this.ui.room.state.items))
      return 'motion';
    const box = this.scene.getBoundingClientRect();
    const [, base] = this.view.project([a.x, 0, a.z]);
    return e.clientY < box.top + (box.height * base) / 100 - 9 ? 'adjust' : null;
  }
  operate(h, e, up) {
    const dx = e.clientX - h.startX,
      dy = e.clientY - h.startY;
    const ui = this.ui,
      view = this.view;
    const source = ui.room.find(h.id);
    const spec = catalog[h.key].param;
    const motion = h.direct === 'motion';
    const lever = h.direct === 'switch';
    if (!h.operating && !motion && Math.abs(dx) > Math.abs(dy) * 0.72) {
      h.direct = null;
      return false;
    }
    h.operating = true;
    const px = clamp(this.scene.clientHeight * 0.35, 90, 160);
    const stroke = clamp((h.key === 'pendulum' ? dx : dy) / (px * 0.48), -1, 1);
    const value = motion
      ? source.value
      : lever
        ? dy > 0
        : clamp(
            Math.round((source.value - ((spec.max - spec.min) * dy) / px) / spec.step) * spec.step,
            spec.min,
            spec.max,
          );
    if (up) {
      this.dragged = true;
      this.cleanup();
      ui.selected = h.id;
      if (lever) {
        if (value !== !!source.on) {
          ui.room.change(h.id, 'toggle');
          ui.foley.play('click');
        }
      } else if (!motion && value !== source.value) ui.room.change(h.id, 'set', value);
      ui.refresh();
      if (motion && Math.abs(stroke) > 0.04) ui.motion(ui.$('[data-cmd=motion]'), stroke);
      return true;
    }
    const a = lever ? { ...source, on: value } : { ...source, value };
    this.ghost.style.left = clamp(e.clientX, 80, innerWidth - 80) + 'px';
    this.ghost.style.top = e.clientY + 'px';
    const description = lever
      ? value
        ? tr('Kalit yopiq', 'Ключ замкнут')
        : tr('Kalit ochiq', 'Ключ разомкнут')
      : motion
        ? tr('Qo‘yib yuboring', 'Отпустите')
        : readout(a, {
            ...ui.room.state,
            items: ui.room.state.items.map((item) => (item === source ? a : item)),
          }).join(' · ');
    this.ghost.textContent = description;
    ui.status(name(h.key) + ' · ' + description);
    view.grip = { id: h.id, stroke, value };
    this.paint();
    return true;
  }
  paint() {
    if (!this.frame)
      this.frame = requestAnimationFrame(() => {
        this.frame = 0;
        const grip = this.view.grip;
        const source = this.ui.room.find(grip?.id);
        if (device(source)) {
          this.ui.previewCircuit(source, grip.value);
        } else this.view.draw();
      });
  }
  suppress(e) {
    return e.detail > 0 && this.dragged;
  }
  cleanup() {
    this.view.pointer = null;
    this.pour.stop(this.hold);
    this.hold = null;
    this.ghost?.remove();
    this.ghost = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.view.grip = null;
    this.view.drag = null;
  }
  cancel() {
    if (this.board?.armed || this.board?.expanded) {
      this.board.armed = null;
      this.board.expanded = null;
      this.board.draw();
      this.ui.status(this.ui.guide());
    }
    if (!this.hold) return;
    this.cleanup();
    this.ui.refresh();
  }
  dispose() {
    this.cleanup();
    this.instrument?.hide();
    this.controller.abort();
  }
}
