import { clamp } from '../core/Desk.js';
import { catalog, label } from '../core/Inventory.js';
import { biology, mechanics, readout } from '../core/Sandbox.js';
import { specimen } from '../graphics/Specimens.js';

// A pointer-transparent readout keeps the student's finger off the observed detail.
export class InstrumentView {
  constructor(hands) {
    this.hands = hands;
    const root = (this.root = document.createElement('div'));
    root.className = 'field-instrument';
    root.hidden = true;
    root.innerHTML =
      '<svg width="100%" height="100%" fill="none" aria-hidden="true"><path/><circle r="5"/></svg><div class="field-panel"><b></b><canvas width="304" height="304"></canvas><strong></strong><canvas class="trace" width="360" height="90"></canvas></div>';
    hands.scene.append(root);
    this.panel = root.querySelector('.field-panel');
    this.image = root.querySelector('canvas');
    this.trace = root.querySelector('.trace');
  }
  hide() {
    this.root.hidden = true;
    this.stop();
  }
  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
  draw() {
    const { ui, view, scene, hold } = this.hands;
    const room = ui.room;
    const a = room.find(view.drag?.id ?? view.grip?.id ?? ui.selected) || hold?.sample;
    if (!ui.started || !a || (hold?.moved && !view.drag && !view.grip)) return this.hide();
    const model = catalog[a.key].group === 'models';
    const b = room.find(view.drag ? view.drag.over : a.target);
    let source = view.grip?.id === a.id ? { ...a, value: view.grip.value } : a;
    let target = model && !view.drag ? source : b;
    const bio = ui.subject === 'bio';
    const motion = view.animateId === a.id && ['pendulum', 'spring'].includes(a.key);
    if (motion) {
      source = room.state.items.find((item) => item.target === a.id && item.key === 'timer');
      target = a;
    }
    if (
      !source ||
      !target ||
      (!model && !room.action(source, target)) ||
      (!bio && !['timer', 'ruler', 'voltmeter', 'gauge', 'heater'].includes(source.key)) ||
      (bio && catalog[target.key].group !== 'models')
    )
      return this.hide();
    const lens = source.key === 'lens';
    if (bio && catalog[source.key].group === 'factors') {
      target =
        source.key === 'moisture'
          ? (view.manual?.b ?? target)
          : { ...target, [source.key]: source.value };
    }
    const r = scene.getBoundingClientRect();
    const project = (p, height) => {
      const [x, y] = view.project([p.x, height, p.z]);
      return [(r.width * x) / 100, (r.height * y) / 100];
    };
    const [x, y] = project(target, view.models ? 0.78 : 0.55);
    const [sx, sy] = project(view.drag || source, 0.73);
    const compact = r.width < 560;
    const w = clamp(r.width * 0.205, 125, 186);
    const showArt = bio && (lens || source.key !== 'monitor');
    const metric = bio ? biology(target) : null;
    const trace = bio && ['heart', 'lungs'].includes(target.key) && !lens;
    const size = compact && !lens ? 53 : Math.min(w - 16, Math.floor(r.height * (trace ? 0.31 : 0.47)));
    const zoom = lens ? source.value : 1;
    const semi = 0.5 / zoom;
    let focus = [0.5, 0.5];
    let px = x,
      py = y;
    if (lens && view.drag && hold) {
      const edge = Math.max(40, r.width * 0.135);
      px = clamp(hold.x - r.left, x - edge / 2, x + edge / 2);
      py = clamp(hold.y - r.top, y - edge / 2, y + edge / 2);
      if (hold.y - r.top > y + edge * 0.36) {
        px = x;
        py = y;
      }
      focus = [px - x, py - y].map((n) => clamp(0.5 + n / edge, semi, 1 - semi));
    }
    this.root.hidden = false;
    this.root.dataset.instrument = source.key;
    this.root.style.setProperty(
      '--instrument',
      source.key === 'light' ? '#ffe293' : bio ? '#64eed2' : '#ffc568',
    );
    const path = this.root.querySelector('path');
    const dot = this.root.querySelector('circle');
    path.style.display = dot.style.display = source === target || view.manual ? 'none' : '';
    const startX = view.drag ? px : sx;
    const startY = view.drag ? py - 23 : sy;
    path.setAttribute(
      'd',
      'M' +
        startX +
        ' ' +
        startY +
        ' Q' +
        (startX + px) / 2 +
        ' ' +
        (Math.max(startY, py) + (view.drag ? 0 : 28)) +
        ' ' +
        px +
        ' ' +
        py,
    );
    dot.setAttribute('cx', px);
    dot.setAttribute('cy', py);
    const panel = this.panel;
    panel.style.width = w + 'px';
    panel.classList.toggle('compact', compact && !lens);
    panel.style.left = compact && !lens ? '50%' : (x < r.width * 0.5 ? r.width - w - 9 : 9) + 'px';
    panel.style.top = compact && y < r.height * 0.42 && !lens ? 'auto' : '8px';
    panel.style.bottom = panel.style.top === 'auto' ? '8px' : 'auto';
    panel.querySelector('b').textContent = label(target) + (lens ? ' · ' + zoom + '×' : '');
    this.image.hidden = !showArt;
    if (showArt) {
      this.image.style.width = size + 'px';
      const key = JSON.stringify([target, zoom, focus]);
      if (key !== this.lastImage) {
        specimen(this.image.getContext('2d'), target, ui.images, zoom, focus);
        this.lastImage = key;
      }
    }
    const line = panel.querySelector('strong');
    if (motion) {
      const period = mechanics(a, room.state.items).period;
      const elapsed = Math.min(source.value * period, (performance.now() - view.released) / 1000);
      line.textContent =
        elapsed.toFixed(2) +
        ' s · ' +
        Math.min(source.value, Math.floor(elapsed / period + 1e-6)) +
        '/' +
        source.value;
    } else if (source.key === 'heater') {
      line.textContent = readout({ ...target, temp: source.value }, room.state)
        .slice(1)
        .join(' · ');
    } else {
      line.textContent = bio
        ? metric.title + ' · ' + metric.value + ' ' + metric.unit
        : readout({ ...source, target: target.id }, room.state)[0];
    }
    this.trace.hidden = !trace;
    if (trace) {
      this.rate = metric.value;
      this.heart = target.key === 'heart';
      if (!this.frame) this.plot(performance.now());
    } else this.stop();
  }
  plot(now) {
    if (this.root.hidden) return;
    if (!this.last || now - this.last > 32) {
      this.last = now;
      const c = this.trace.getContext('2d');
      c.clearRect(0, 0, 360, 90);
      c.strokeStyle = '#a2ece620';
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 0; x < 360; x += 18) {
        c.moveTo(x, 0);
        c.lineTo(x, 90);
      }
      for (let y = 0; y < 90; y += 18) {
        c.moveTo(0, y);
        c.lineTo(360, y);
      }
      c.stroke();
      c.strokeStyle = '#63f0ce';
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 0; x <= 360; x++) {
        // A schematic pulse or breathing trace at the model's current rate.
        const t = (((now / 1000 + 60 - (360 - x) / 90) * this.rate) / 60) % 1;
        const wave = this.heart
          ? Math.exp(-(((t - 0.26) * 10) ** 2)) + 0.24 * Math.exp(-(((t - 0.54) * 8) ** 2))
          : (1 - Math.cos(2 * Math.PI * t)) * 0.5;
        c.lineTo(x, 76 - 64 * wave);
      }
      c.stroke();
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      this.frame = requestAnimationFrame((t) => this.plot(t));
  }
}
