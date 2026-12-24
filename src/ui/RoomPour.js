import { HandPour, canPour } from '../core/HandPour.js';
import { label, catalog } from '../core/Inventory.js';
import { tr } from '../core/Experiments.js';
import { clamp } from '../core/Desk.js';
import { atOutlet } from '../core/WaterTap.js';
import { sinkAction, sinkFrame } from '../core/Sink.js';
import { volume, round } from '../core/Mixture.js';

const hint = () => tr('↑ Eging · ↓ Tiklang', '↑ Наклоните · ↓ Выпрямите');
const number = (n) => round(n, 2);

// Aiming holds the mouth over the receiver. From there the same finger
// controls tilt. Moving away sideways with the glass upright releases the aim.
export class RoomPour {
  constructor(hands) {
    this.hands = hands;
    this.ui = hands.ui;
    this.view = hands.view;
  }
  move(e, h, source, target, tap, up) {
    const { ui, hands } = this;
    const x = e.clientX,
      y = e.clientY;
    const width = hands.scene.clientWidth;
    const reach = clamp(width * 0.083, 36, 72);
    if (h.washing) {
      if (Math.hypot(x - h.startX, y - h.startY) > reach * 1.45) {
        this.stop(h);
        h.leftSink = true;
      } else return this.wash(h, x, y, up);
    }
    if (h.pour) {
      const sideways = Math.abs(x - h.anchorX);
      if (h.pour.amount === 0 && (sideways > reach || y > h.anchorY + reach)) {
        this.stop(h);
      } else {
        if (up) return this.finish(h);
        h.tilt = clamp((h.anchorY - y - 6) / h.span, 0, 1);
        this.render(h);
        return true;
      }
    }
    const docked = atOutlet(source);
    if (!target && docked && tap && sinkAction(source) === 'wash' && !up && !h.leftSink) {
      h.washing = { distance: 0, turn: 0 };
      return this.wash(h, x, y, false);
    }
    if (!tap) h.leftSink = true;
    const sink = tap && !target;
    if ((!target && !sink) || !canPour(source, target)) return false;
    if (up) {
      if (sink) return false;
      this.finishSimple(h, hint());
      return true;
    }
    h.pour = new HandPour(ui.room, source, target);
    h.anchorX = docked && sink && !h.leftSink ? h.startX : x;
    h.anchorY = docked && sink && !h.leftSink ? h.startY : y;
    if (!docked || !sink) {
      const base = this.view.project([h.pour.target.x, 0, h.pour.target.z])[1];
      h.anchorY = Math.min(
        h.anchorY,
        hands.scene.getBoundingClientRect().top + (hands.scene.clientHeight * base) / 100 + 12,
      );
    }
    h.span = clamp(hands.scene.clientHeight * 0.255, 55, 104);
    h.tilt = clamp((h.anchorY - y - 6) / h.span, 0, 1);
    h.direction = sink || target.x < -1.5 ? 1 : target.x > 1.5 ? -1 : source.x > target.x ? 1 : -1;
    h.lastTime = performance.now();
    this.view.drag = { ...h.pour.target, id: source.id, over: target?.id, tap: sink };
    this.view.manual = h.pour;
    this.view.manual.side = h.direction;
    hands.ghost.classList.add('pour-hint');
    this.render(h);
    return true;
  }
  wheel(e, h) {
    if (!h?.pour) return;
    e.preventDefault();
    h.tilt = clamp(h.tilt - Math.sign(e.deltaY) * 0.08, 0, 1);
    h.anchorY = h.y + 6 + h.tilt * h.span;
    this.render(h);
  }
  render(h) {
    const p = h.pour;
    const now = performance.now();
    const dt = p.tilt > 0 && h.tilt > 0 ? Math.max(0, now - h.lastTime) / 1000 : 0;
    h.lastTime = now;
    p.step(h.tilt, dt);
    this.ui.foley.liquid(!!p.stream && !p.dry && !p.done);
    const amount = number(p.amount) + ' ' + p.unit;
    const prompt = p.draw
      ? tr('↑ Tortib oling', '↑ Наберите')
      : p.pipette
        ? tr('↑ Tomizing', '↑ Капайте')
        : hint();
    const status = p.error
      ? tr('Filtrni oling', 'Снимите фильтр')
      : p.full
        ? tr('To‘ldi', 'Наполнено')
        : p.done
          ? tr('Bo‘shadi', 'Пусто')
          : prompt;
    const into = p.drain ? tr('Rakovina', 'Раковина') : p.draw ? label(p.a) : label(p.b);
    const reading = p.drain
      ? tr('Qoldi ', 'Осталось ') + number(volume(p.a)) + ' ml'
      : p.plant
        ? number(p.b.moisture ?? 50) + ' %'
        : p.dry
          ? amount
          : number(volume(p.dest)) + ' / ' + catalog[p.dest.key].capacity + ' ml';
    this.tip(h, status + '  ·  ' + amount, h.tilt);
    this.ui.status(
      into +
        ' · ' +
        reading +
        (p.pipette ? '' : ' · ' + Math.round((p.angle * 180) / Math.PI) + '°') +
        (p.amount > 0 && !p.done
          ? tr(' · To‘xtatish uchun qo‘yib yuboring.', ' · Отпустите, чтобы остановить.')
          : ''),
    );
    for (const a of [p.a, p.b]) {
      if (!a || !catalog[a.key].capacity) continue;
      if (atOutlet(a)) this.ui.tap.controls.meter(volume(a), catalog[a.key].capacity);
      if (a.id === this.ui.selected) {
        const v = this.ui.$('.bench-values');
        if (v) v.textContent = number(volume(a)) + ' / ' + catalog[a.key].capacity + ' ml';
      }
    }
    this.view.draw();
    if (!h.loop && !p.done && h.tilt > 0 && (p.stream || dt === 0)) {
      h.loop = requestAnimationFrame(() => {
        h.loop = null;
        if (this.hands.hold === h && p === h.pour) this.render(h);
      });
    }
  }
  tip(h, text, fraction) {
    const g = this.hands.ghost;
    const box = this.hands.scene.getBoundingClientRect();
    g.textContent = text;
    g.style.setProperty('--level', fraction * 100 + '%');
    g.style.left = clamp(h.anchorX, box.left + 117, box.right - 117) + 'px';
    g.style.top = clamp(h.anchorY + 58, box.top + 38, box.bottom - 18) + 'px';
  }
  wash(h, x, y, up) {
    const w = h.washing;
    this.ui.foley.liquid(!up);
    if (up) {
      const done = w.turn >= 1;
      if (done) this.ui.room.change(h.id, 'wash');
      this.finishSimple(
        h,
        done
          ? tr('Idish yuvildi.', 'Сосуд промыт.')
          : tr('Yuvish uchun rakovinada aylantiring.', 'Вращайте в раковине для промывки.'),
      );
      return true;
    }
    const radius = clamp(this.hands.scene.clientWidth * 0.038, 15, 35);
    const dx = x - h.startX,
      dy = y - h.startY;
    const theta = Math.atan2(dy, dx);
    if (w.theta != null && Math.hypot(dx, dy) > radius * 0.38) {
      const d = theta - w.theta;
      const arc = Math.atan2(Math.sin(d), Math.cos(d));
      if (Math.abs(arc) < 1.7) w.sweep = (w.sweep || 0) + arc;
    }
    w.theta = theta;
    w.distance = Math.hypot(dx, dy);
    w.turn = Math.max(w.turn, clamp(Math.abs(w.sweep || 0) / (Math.PI * 2), 0, 1));
    h.anchorX = h.startX;
    h.anchorY = h.startY;
    this.hands.ghost.classList.add('pour-hint');
    this.tip(
      h,
      (w.turn >= 1 ? tr('Yuvildi', 'Промыто') : tr('↻ Aylantiring', '↻ Вращайте')) +
        ' · ' +
        Math.floor(w.turn * 100) +
        '%',
      w.turn,
    );
    this.view.sink = sinkFrame(h.key, 'wash', 0, w.turn);
    this.ui.tap.controls.meter(this.view.sink.amount, catalog[h.key].capacity);
    this.view.draw();
    return true;
  }
  finish(h) {
    const p = h.pour;
    if (!p.amount && p.drain && !atOutlet(p.a)) {
      this.hands.dragged = true;
      this.hands.cleanup();
      this.ui.tap.dock(h.key, h.id);
      return true;
    }
    const message = p.error
      ? tr('Avval filtrni oling.', 'Сначала снимите фильтр.')
      : p.full
        ? tr('Idish to‘la.', 'Сосуд полон.')
        : p.done
          ? tr('Idish bo‘sh.', 'Сосуд пуст.')
          : hint();
    if (!p.amount) this.finishSimple(h, message);
    else if (!p.commit())
      this.finishSimple(h, tr('Stolda joy bo‘shating.', 'Освободите место на столе.'));
    else {
      const left =
        p.drain && !volume(p.source) && atOutlet(p.a)
          ? tr(' · Yuvish uchun idishni aylantiring.', ' · Вращайте сосуд для промывки.')
          : p.stock || p.plant || p.dry
            ? ''
            : ' · ' + tr('Qoldi ', 'Осталось ') + number(volume(p.source)) + ' ml';
      const dest = p.drain ? tr('Rakovina', 'Раковина') : label(p.dest);
      this.finishSimple(
        h,
        label(p.source) + ' → ' + dest + ' · ' + number(p.amount) + ' ' + p.unit + left,
        p.drain ? p.a.id : p.dest.id,
      );
    }
    return true;
  }
  finishSimple(h, message, id = h.id) {
    this.hands.dragged = true;
    this.hands.cleanup();
    if (id) this.ui.selected = id;
    this.ui.refresh(message);
  }
  stop(h) {
    if (!h) return;
    this.ui.foley.liquid(false);
    cancelAnimationFrame(h.loop);
    h.loop = null;
    if (h.washing) {
      this.view.sink = null;
      this.ui.tap?.render();
    }
    h.washing = null;
    if (h.pour) {
      this.view.clearManual?.();
      this.view.manual = null;
      h.pour = null;
      this.ui.tap?.render();
      this.ui.inspect();
      for (const tag of this.ui.el.querySelectorAll('[data-item]')) tag.textContent = tag.title;
    }
    this.hands.ghost?.classList.remove('pour-hint');
  }
}
