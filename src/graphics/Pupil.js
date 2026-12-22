import { pupilSize } from '../core/Workshop.js';

import { FlatDesk } from './FlatDesk.js';
export class Pupil {
  constructor(canvas) {
    this.canvas = canvas;
    this.flatDesk = new FlatDesk(this);
    this.ctx = canvas.getContext('2d');
    canvas.width = 1220;
    canvas.height = 810;
  }
  async init(id, s) {
    this.state = s;
    this.observer = new ResizeObserver(() => this.afterDraw?.());
    this.observer.observe(this.canvas);
    this.draw();
    this.canvas.dataset.ready = 'true';
  }
  project([type]) {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const scale = Math.min(w / 610, h / 405);
    return [50 + ((type ? 225 : -25) * scale * 100) / w, 50 + ((type ? 25 : 98) * scale * 100) / h];
  }
  draw() {
    const c = this.ctx,
      s = this.state;
    const k = s.motion?.key,
      f = s.motion?.t || 0;
    const level = k === 'lightOn' ? f : k === 'lightOff' ? 1 - f : +!!s.setup.lightOn;
    const a = pupilSize(s, false),
      b = pupilSize(s, true);
    const diameter = a.diameter + (b.diameter - a.diameter) * level * level * (3 - 2 * level);
    c.save();
    c.scale(2, 2);
    c.fillStyle = '#091422';
    c.fillRect(0, 0, 610, 405);
    c.translate(276, 202);
    const circle = (x, y, r, color) => {
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();
    };
    const gradient = (radius, ...colors) => {
      const grad = c.createRadialGradient(0, 0, 0, 0, 0, radius);
      colors.forEach((v, i) => grad.addColorStop(i / (colors.length - 1), v));
      return grad;
    };
    const r = diameter * 10;
    circle(0, 0, 151, gradient(151, '#fffeeb', '#eeece4', '#9caabb', '#24364b'));
    circle(0, 0, 120, gradient(120, '#192d2c', '#785635', '#517264', '#40616a', '#09202c'));
    c.lineWidth = 0.65;
    for (let i = 0; i < 1240; i++) {
      const t = i * 2.39996;
      const inner = r + 3 + 4 * Math.sin(i * 0.96),
        outer = 113 + 6 * Math.cos(i);
      c.beginPath();
      c.moveTo(r * Math.sin(t), r * Math.cos(t));
      for (let j = 0; j <= 8; j++) {
        const radius = inner + ((outer - inner) * j) / 8;
        const alpha = t + Math.sin(j * 0.86 + Math.sin(i) * 2) * 0.036;
        c.lineTo(radius * Math.sin(alpha), radius * Math.cos(alpha));
      }
      c.strokeStyle = ['#75b2a45a', '#1428259c', '#c0bd8163', '#4ec9de31', '#132c3598'][i % 5];
      c.stroke();
    }
    circle(0, 0, r + 2, '#312a1e');
    circle(0, 0, r, '#020914');
    circle(0, 0, 120, 'rgba(252,235,168,' + level * 0.12 + ')');
    circle(-45, -52, 16, '#ffffffa5');
    circle(-25, -45, 7, '#ffffff83');
    if (s.setup.ruler || k === 'ruler') {
      c.save();
      c.translate(0, k === 'ruler' ? (1 - f) * 130 : 0);
      c.fillStyle = '#030c1abf';
      c.fillRect(-142, -16, 284, 40);
      c.fillStyle = '#f6f8ff';
      c.font = '12px monospace';
      c.textAlign = 'center';
      for (let i = -12; i <= 12; i++) {
        c.fillRect(i * 10, -16, 1, i % 2 ? 9 : 17);
        if (i % 2 === 0) c.fillText(Math.abs(i / 2), i * 10, 16);
      }
      c.fillText('mm', 0, 40);
      c.restore();
    }
    if (s.desk) {
      c.restore();
      this.flatDesk.draw();
      this.afterDraw?.();
      return;
    }
    const distance = s.params.distance;
    const x = 171 + distance * 0.57;
    c.translate(x, 0);
    const aligned = s.setup.align ? 1 : k === 'align' ? f : 0;
    c.rotate(0.51 * (1 - aligned));
    if (level > 0) {
      const g = c.createLinearGradient(0, 0, -172, 0);
      g.addColorStop(0, 'rgba(255,241,158,' + 0.45 * level + ')');
      g.addColorStop(1, 'rgba(255,249,191,0)');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -27);
      c.lineTo(-177, -95);
      c.lineTo(-177, 95);
      c.lineTo(0, 27);
      c.fill();
    }
    const metal = c.createLinearGradient(0, -30, 0, 30);
    ['#274356', '#adbfc9', '#243847', '#14222d', '#537187'].forEach((v, i) =>
      metal.addColorStop(i / 4, v),
    );
    c.fillStyle = metal;
    c.fillRect(0, -24, 117, 48);
    c.fillRect(0, -32, 38, 64);
    c.fillStyle = level > 0.1 ? '#fff3b4' : '#84c8dc';
    c.fillRect(-4, -27, 5, 54);
    c.fillStyle = '#48cdb6';
    c.fillRect(52, -29, 21, 6);
    c.fillStyle = '#b8cddd';
    c.font = '14px Inter';
    c.fillText(distance + ' cm', 4, 64);
    c.restore();
    this.afterDraw?.();
  }
  dispose() {
    this.observer?.disconnect();
  }
}
