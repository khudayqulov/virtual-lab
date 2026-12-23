import { tr } from '../core/Experiments.js';
import { outlet } from '../core/WaterTap.js';
import { icon } from './AppShell.js';
import { SinkControl } from './SinkControl.js';

export class TapControls {
  constructor(stage, action, remove, beginSink) {
    this.stage = stage;
    this.pin = document.createElement('button');
    this.pin.className = 'tap-pin';
    this.bar = document.createElement('div');
    this.bar.className = 'tap-panel';
    this.bar.innerHTML = `<div class="tap-name">${icon('droplets', 18)}<strong></strong><output></output></div>
    <button class="tap-action"></button><button class="sink-action" hidden></button><button class="tap-remove"></button>`;
    this.sink = new SinkControl(this, beginSink);
    this.bar.hidden = this.pin.hidden = true;
    stage.append(this.pin);
    stage.after(this.bar);
    this.button = this.bar.querySelector('.tap-action');
    this.out = this.bar.querySelector('output');
    this.remove = this.bar.querySelector('.tap-remove');
    for (const button of [this.pin, this.button])
      button.onclick = (e) => {
        e.stopPropagation();
        action();
      };
    this.remove.onclick = (e) => {
      e.stopPropagation();
      remove();
    };
  }
  get busy() {
    return !!this.sink.job;
  }
  hide() {
    this.sink.cancel();
    this.pin.hidden = this.bar.hidden = true;
  }
  render({ name, amount, limit, docked, open, disabled, full, metered, place, sink }) {
    if (this.busy) return;
    this.sink.render(docked && (open && sink === 'wash' ? 'drain' : sink), disabled || open);
    this.pin.hidden = this.bar.hidden = false;
    const tap = tr('Kran', 'Кран');
    const text = open
      ? tr('Suvni yopish', 'Закрыть воду')
      : !docked
        ? place
        : full
          ? metered
            ? tr('O‘lchandi', 'Отмерено')
            : tr('To‘ldi', 'Наполнено')
          : tr('Suvni ochish', 'Открыть воду');
    this.pin.innerHTML = icon('droplets', 14) + (open ? tr('Yopish', 'Закрыть') : tap);
    this.pin.title = this.pin.ariaLabel = text;
    this.pin.classList.toggle('running', open);
    this.button.textContent = text;
    this.button.dataset.flow = open ? 'on' : docked ? 'off' : 'place';
    this.button.disabled = this.pin.disabled = !!disabled || !!full;
    this.bar.querySelector('strong').textContent = name || tap;
    this.remove.hidden = !docked;
    this.remove.disabled = !!disabled || !!open;
    this.remove.textContent = tr('Olish', 'Убрать');
    this.meter(amount, limit);
  }
  meter(amount, limit) {
    this.out.hidden = limit == null;
    if (limit != null) this.out.textContent = Number(amount.toFixed(1)) + ' / ' + limit + ' ml';
  }
  position(view, height = 2.16) {
    if (this.pin.hidden) return;
    const { x, z } = outlet;
    const [u, v] = view.project([x, height + 0.64, z]);
    const [, bottom] = view.project([x, 0, z]);
    this.pin.style.left = 'clamp(42px,' + u + '%,calc(100% - 42px))';
    this.pin.style.top = 'clamp(19px,' + (v - 5) + '%,calc(100% - 19px))';
    this.u = u;
    this.top = v;
    this.bottom = bottom;
  }
  hit(e) {
    if (this.pin.hidden) return false;
    const box = this.stage.getBoundingClientRect(),
      pin = this.pin.getBoundingClientRect();
    if (
      e.clientX >= pin.left &&
      e.clientX <= pin.right &&
      e.clientY >= pin.top &&
      e.clientY <= pin.bottom
    )
      return true;
    const dx = e.clientX - box.left - (box.width * this.u) / 100,
      dy = ((e.clientY - box.top) / box.height) * 100;
    const width = Math.max(25, box.height * 0.173);
    return dx >= -width * 1.25 && dx < width && dy >= this.top - 4 && dy <= this.bottom + 10;
  }
}
