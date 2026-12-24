import { tr } from '../core/Experiments.js';
import { catalog, label } from '../core/Inventory.js';
import { volume } from '../core/Mixture.js';
import { outlet, vesselForTap } from '../core/WaterTap.js';
import { sinkAction } from '../core/Sink.js';
import { TapControls } from './TapControls.js';

export class RoomTap {
  constructor(ui) {
    this.ui = ui;
    this.room = ui.room;
    this.controls = new TapControls(
      ui.$('.free-scene'),
      () => this.press(),
      () => this.remove(),
      (action) => this.sink(action),
    );
    this.onHide = () => {
      if (document.hidden && this.flow) this.finish();
    };
    document.addEventListener('visibilitychange', this.onHide);
  }
  candidate() {
    const selected = this.room.find(this.ui.selected);
    if (selected && vesselForTap(selected.key)) return selected;
    return this.room.state.items.find((a) => vesselForTap(a.key));
  }
  render() {
    if (this.ui.walk?.active || !this.ui.started || !this.ui.ready) {
      this.controls.hide();
      return;
    }
    const docked = this.room.docked;
    const item = docked || this.candidate();
    const amount = docked ? volume(docked) : 0;
    const limit = docked ? catalog[docked.key].capacity : null;
    this.controls.render({
      docked,
      sink: sinkAction(docked),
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
    const a = this.room.docked;
    if (!a) return ui.refresh(tr('Stolda joy bo‘shating.', 'Освободите место на столе.'));
    ui.selected = a.id;
    ui.foley.place(a.key);
    if (a.filtered)
      return ui.refresh(tr('Yuvishdan oldin filtrni oling.', 'Снимите фильтр перед промывкой.'));
    ui.refresh(
      sinkAction(a) === 'waste'
        ? tr(
            'Aralashmani alohida chiqindi idishiga quying.',
            'Слейте смесь в специальную ёмкость для отходов.',
          )
        : sinkAction(a) === 'drain'
          ? tr(
              'Suvni to‘kish uchun idishni ushlab yuqoriga suring. Pastga sursangiz oqim to‘xtaydi.',
              'Потяните сосуд вверх, чтобы слить воду. Ведите вниз для остановки.',
            )
          : tr(
              'Suv olish uchun kranga teging. Idishni yuvish uchun uni rakovinada aylantiring.',
              'Коснитесь крана для подачи воды. Для промывки вращайте сосуд в раковине.',
            ),
    );
  }
  waterMeter(a) {
    const values = this.ui.$('.bench-values');
    const water = document.createElement('span');
    const plain = sinkAction(a) !== 'waste';
    if (plain) values.replaceChildren(values.firstElementChild, water);
    return (amount) => {
      values.firstElementChild.textContent = this.controls.out.textContent;
      if (plain) water.textContent = tr('Suv', 'Вода') + ' · ' + Number(amount.toFixed(1)) + ' ml';
    };
  }
  sink(action) {
    const ui = this.ui,
      a = this.room.docked;
    if (!ui.started || !ui.ready || ui.hands?.hold || this.flow || !a || sinkAction(a) !== action)
      return;
    ui.selected = a.id;
    if (action === 'waste') {
      this.room.change(a.id, action);
      ui.refresh(
        tr(
          'Aralashma chiqindi idishiga quyildi. Endi idishni yuving.',
          'Смесь слита в ёмкость для отходов. Промойте сосуд.',
        ),
      );
      return;
    }
    ui.foley.liquid(true);
    const wash = action === 'wash';
    ui.refresh(
      wash
        ? tr('Idish toza suv bilan chayilyapti…', 'Промываем сосуд чистой водой…')
        : tr('Suv rakovinaga oqyapti…', 'Вода стекает в раковину…'),
    );
    const panels = ['.free-inspect', '.free-shelf', '.bench-bar', '.object-tags'].map((sel) =>
      ui.$(sel),
    );
    for (const p of panels) p.inert = true;
    const showVolume = this.waterMeter(a);
    return {
      kind: a.key,
      amount: volume(a),
      limit: catalog[a.key].capacity,
      paint: (frame) => {
        showVolume(frame.amount);
        ui.view.sink = frame;
        ui.view.draw();
      },
      finish: (done) => {
        ui.foley.liquid(false);
        for (const p of panels) p.inert = false;
        ui.view.sink = null;
        if (!done || this.room.docked !== a) return ui.refresh();
        this.room.change(a.id, action);
        ui.refresh(
          wash
            ? tr(
                'Idish yuvildi. Yana suv soling yoki idishni oling.',
                'Сосуд промыт. Налейте воду или заберите сосуд.',
              )
            : tr(
                'Suv to‘kildi. Idishni chayish uchun «Yuvish»ni bosing.',
                'Вода слита. Нажмите «Промыть».',
              ),
        );
      },
    };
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
    this.ui.foley.liquid(true);
    this.render();
    const capacity = catalog[a.key].capacity;
    const showVolume = this.waterMeter(a);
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
        showVolume(volume(a));
        this.ui.view.draw();
      }
      this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }
  stop() {
    if (!this.flow) return;
    cancelAnimationFrame(this.frame);
    this.ui.foley.liquid(false);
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
            (sinkAction(a) === 'drain'
              ? tr(
                  'Quyish uchun idishni nishon ustiga olib borib yuqoriga suring.',
                  'Для переливания поднесите сосуд к цели и потяните вверх.',
                )
              : tr('Kran yopildi.', 'Кран закрыт.'))
        : undefined,
    );
  }
  dispose() {
    this.controls.sink.cancel();
    this.stop();
    document.removeEventListener('visibilitychange', this.onHide);
  }
}
