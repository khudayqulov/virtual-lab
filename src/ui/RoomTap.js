import { tr } from '../core/Experiments.js';
import { catalog, label } from '../core/Inventory.js';
import { volume } from '../core/Mixture.js';
import { outlet, vesselForTap } from '../core/WaterTap.js';
import { TapControls } from './TapControls.js';

export class RoomTap {
  constructor(ui) {
    this.ui = ui;
    this.room = ui.room;
    this.controls = new TapControls(
      ui.$('.free-scene'),
      () => this.press(),
      () => this.remove(),
    );
    this.onHide = () => {
      if (document.hidden && this.flow) this.finish();
    };
    document.addEventListener('visibilitychange', this.onHide);
  }
  candidate() {
    const selected = this.room.find(this.ui.selected);
    if (selected && vesselForTap(selected.key) && volume(selected) < catalog[selected.key].capacity)
      return selected;
    return this.room.state.items.find((a) => vesselForTap(a.key) && volume(a) < catalog[a.key].capacity);
  }
  render() {
    if (!this.ui.started || !this.ui.ready) {
      this.controls.hide();
      return;
    }
    const docked = this.room.docked;
    const item = docked || this.candidate();
    const amount = docked ? volume(docked) : 0;
    const limit = docked ? catalog[docked.key].capacity : null;
    this.controls.render({
      docked,
      open: !!this.flow,
      amount,
      limit,
      full: !!docked && limit - amount < 1e-7,
      name: docked ? label(docked) : null,
      place: item ? label(item) + tr(' → kran', ' → кран') : tr('Stakan qo‘yish', 'Поставить стакан'),
    });
  }
  dock(key, id) {
    const ui = this.ui;
    if (!vesselForTap(key)) {
      ui.refresh(
        tr(
          'Kran ostiga stakan, menzurka yoki probirka qo‘ying.',
          'Поставьте под кран стакан, мензурку или пробирку.',
        ),
      );
      return;
    }
    if (this.room.docked) {
      ui.refresh(tr('Avval kran ostidagi idishni oling.', 'Сначала уберите сосуд из-под крана.'));
      return;
    }
    if (id) this.room.dock(id);
    else this.room.add(key, outlet);
    ui.selected = this.room.docked?.id;
    ui.refresh(
      tr(
        '«Suvni ochish»ni bosing. Kerakli hajmda kranni yoping.',
        'Нажмите «Открыть воду». Закройте кран при нужном объёме.',
      ),
    );
  }
  remove() {
    if (!this.room.undock()) {
      this.ui.status(tr('Stolda joy bo‘shating.', 'Освободите место на столе.'));
      return;
    }
    this.ui.refresh();
  }
  press() {
    if (!this.ui.started || !this.ui.ready || this.ui.hands?.hold) return;
    if (this.flow) return this.finish();
    const a = this.room.docked;
    if (!a) {
      const next = this.candidate();
      return this.dock(next?.key || 'cup', next?.id);
    }
    const flow = this.room.openTap();
    if (!flow) return;
    this.ui.selected = a.id;
    this.ui.refresh(
      tr('Kerakli hajmda «Suvni yopish»ni bosing.', 'Когда воды достаточно, нажмите «Закрыть воду».'),
    );
    this.ui.view.filling = a;
    this.flow = flow;
    this.render();
    const capacity = catalog[a.key].capacity;
    const values = this.ui.$('.bench-values');
    let last = performance.now(),
      carry = 0;
    // One tick is capped so an inactive tab or a slow GPU never causes a sudden flood.
    const tick = (now) => {
      if (this.flow !== flow) return;
      carry += (Math.min(250, Math.max(0, now - last)) * capacity) / 5200;
      last = now;
      const ml = Math.floor(carry * 10) / 10;
      if (ml > 0) {
        carry -= ml;
        if (!flow.advance(ml)) return this.finish();
        this.controls.meter(volume(a), capacity);
        values.firstElementChild.textContent = this.controls.out.textContent;
        this.ui.view.draw();
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() {
    if (!this.flow) return;
    cancelAnimationFrame(this.frame);
    this.flow.close();
    this.flow = null;
    this.ui.view.filling = null;
  }
  finish() {
    const a = this.room.docked;
    this.stop();
    this.ui.refresh(
      a
        ? label(a) +
            ' · ' +
            Number(volume(a).toFixed(1)) +
            ' ml · ' +
            tr('Kran yopildi.', 'Кран закрыт.')
        : undefined,
    );
  }
  dispose() {
    this.stop();
    document.removeEventListener('visibilitychange', this.onHide);
  }
}
