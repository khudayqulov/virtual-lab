import { tr } from '../core/Experiments.js';
import { clamp, addStroke } from '../core/Desk.js';
import { bounded } from '../core/Sandbox.js';
import { label, name } from '../core/Inventory.js';

export class RoomHands {
  constructor(ui) {
    this.ui = ui;
    this.el = ui.el;
    this.scene = ui.$('.free-scene');
    this.view = ui.view;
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
  }
  coords(e, ignore) {
    const r = this.scene.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height;
    if (u < 0 || u > 1 || v < 0 || v > 1) return {};
    const point = this.view.table(u, v);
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
  event(e) {
    if (!this.ui.started || !e.isPrimary || this.ui.tap?.controls.busy) return;
    const ui = this.ui;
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
      this.hold = {
        id,
        key: key || a.key,
        pointer: e.pointerId,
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
          ui.refresh();
        }
      }
      return;
    }
    if (!h.moved) {
      ui.stop();
      this.view.stopPour?.();
      this.ghost = document.createElement('span');
      this.ghost.className = 'carry-tag';
      this.el.append(this.ghost);
    }
    h.moved = true;
    const { point, over } = this.coords(e, h.id);
    const tap = point && ui.tap && !ui.room.docked && ui.tap.controls.hit(e);
    const target = !tap && ui.room.find(over);
    const source = ui.room.find(h.id) || { key: h.key, mix: {} };
    const op = target && ui.room.action(source, target);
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
    this.view.drag = point ? { ...bounded(point), id: h.id, over, tap } : null;
    if (!up) {
      if (!this.frame)
        this.frame = requestAnimationFrame(() => {
          this.frame = 0;
          this.view.draw();
        });
      return;
    }
    this.dragged = true;
    this.cleanup();
    if (!point) {
      ui.refresh();
      return;
    }
    if (tap) return ui.tap.dock(h.key, h.id);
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
    if (!h.id) {
      const item = ui.add(h.key, target ? undefined : point);
      if (!item || !target) return;
      h.id = item.id;
    }
    if (target) ui.use(h.id, target.id);
    else {
      ui.room.change(h.id, 'move', point);
      ui.selected = h.id;
      ui.refresh();
    }
  }
  suppress(e) {
    return e.detail > 0 && this.dragged;
  }
  cleanup() {
    this.hold = null;
    this.ghost?.remove();
    this.ghost = null;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.view.drag = null;
  }
  cancel() {
    if (!this.hold) return;
    this.cleanup();
    this.ui.refresh();
  }
  dispose() {
    this.cleanup();
    this.controller.abort();
  }
}
