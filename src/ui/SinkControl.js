import { tr } from '../core/Experiments.js';
import { sinkFrame } from '../core/Sink.js';
import { icon } from './AppShell.js';

// A click plays a complete motion. Dragging the same control lets a student
// set the pace by hand. Commit only when the vessel is upright again.
export class SinkControl {
  constructor(tap, begin) {
    this.tap = tap;
    this.begin = begin;
    const button = (this.button = tap.bar.querySelector('.sink-action'));
    button.onclick = (e) => {
      e.stopPropagation();
      if (e.detail && this.dragged) return;
      if (this.start()) this.play();
    };
    button.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || this.job) return;
      this.dragged = false;
      if (button.dataset.sink === 'waste') return;
      this.press = { id: e.pointerId, x: e.clientX, y: e.clientY };
      button.setPointerCapture(e.pointerId);
    };
    button.onpointermove = (e) => {
      const p = this.press;
      if (p?.id !== e.pointerId) return;
      const step = Math.hypot(e.clientX - p.x, e.clientY - p.y);
      if (!this.dragged) {
        if (step < 6 || !this.start()) return;
        this.dragged = true;
      }
      p.x = e.clientX;
      p.y = e.clientY;
      this.progress = Math.min(0.995, this.progress + step / 210);
      if (!this.raf)
        this.raf = requestAnimationFrame(() => {
          this.raf = null;
          this.paint();
        });
    };
    button.onpointerup = (e) => {
      if (this.press?.id !== e.pointerId) return;
      this.press = null;
      if (this.dragged) this.play();
    };
    button.onlostpointercapture = button.onpointercancel = (e) => {
      if (this.press?.id === e.pointerId) this.cancel();
    };
  }
  render(action, disabled) {
    const b = this.button;
    b.hidden = !action;
    b.disabled = !!disabled;
    b.dataset.sink = action || '';
    if (!action) return;
    const waste = action === 'waste',
      wash = action === 'wash';
    b.innerHTML =
      icon(waste ? 'trash-2' : wash ? 'droplets' : 'beaker', 16) +
      (waste ? tr('Chiqindiga', 'В отходы') : wash ? tr('Yuvish', 'Промыть') : tr('To‘kish', 'Слить'));
    b.title = waste
      ? tr('Aralashmani chiqindi idishiga quying', 'Перелейте смесь в ёмкость для отходов')
      : tr('Bosing yoki tugmani ushlab suring', 'Нажмите или потяните кнопку');
  }
  start() {
    const b = this.button;
    if (this.job || b.hidden || b.disabled) return;
    this.action = b.dataset.sink;
    this.job = this.begin(this.action);
    if (!this.job) return;
    this.progress = 0;
    this.tap.pin.disabled = this.tap.button.disabled = this.tap.remove.disabled = true;
    this.tap.button.textContent = tr('Kran', 'Кран');
    this.tap.bar.setAttribute('aria-busy', 'true');
    b.setAttribute('aria-disabled', 'true');
    this.paint();
    return true;
  }
  paint() {
    const { kind, amount, limit, paint } = this.job;
    const frame = sinkFrame(kind, this.action, amount, this.progress, limit);
    this.button.style.setProperty('--done', Math.round(this.progress * 100) + '%');
    this.tap.meter(frame.amount, limit);
    paint(frame);
  }
  play() {
    cancelAnimationFrame(this.raf);
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 280
      : this.action === 'wash'
        ? 3200
        : 1950;
    let last = performance.now();
    const tick = (now) => {
      this.progress = Math.min(1, this.progress + Math.max(0, Math.min(230, now - last)) / duration);
      last = now;
      if (this.progress >= 1) return this.end(true);
      this.paint();
      this.raf = requestAnimationFrame(tick);
    };
    this.raf = requestAnimationFrame(tick);
  }
  end(done) {
    cancelAnimationFrame(this.raf);
    this.raf = null;
    this.press = null;
    const job = this.job;
    this.job = null;
    this.tap.bar.removeAttribute('aria-busy');
    this.button.removeAttribute('aria-disabled');
    this.button.style.removeProperty('--done');
    job?.finish(done);
  }
  cancel() {
    this.end(false);
  }
}
