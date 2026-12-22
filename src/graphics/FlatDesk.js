import { position, assembly } from '../core/Desk.js';

// The anatomy atlases stay in their original coordinate system. The desk composites
// them at the chosen scale so that the same transform works for taps and drawing.
export class FlatDesk {
  constructor(view) {
    this.view = view;
    this.canvas = view.canvas;
    this.sheet = document.createElement('canvas');
  }
  units() {
    const c = this.canvas;
    return Math.min(c.clientWidth / 8.3, c.clientHeight / 5.16);
  }
  project([x, y, z]) {
    return [
      50 + (100 * x * this.units()) / this.canvas.clientWidth,
      50 + (100 * z * this.units()) / this.canvas.clientHeight,
    ];
  }
  table(x, y) {
    return {
      x: ((x - 0.5) * this.canvas.clientWidth) / this.units(),
      z: ((y - 0.5) * this.canvas.clientHeight) / this.units(),
    };
  }
  local(s, q) {
    const p = position(s, 'atlas');
    return p ? [(q.x - p.x) * 100, (q.z - p.z) * 100] : [Infinity, Infinity];
  }
  draw() {
    const v = this.view,
      c = this.canvas,
      s = v.state;
    if (!s.desk) return;
    const src = this.sheet;
    if (src.width !== c.width || src.height !== c.height) {
      src.width = c.width;
      src.height = c.height;
    }
    const b = src.getContext('2d');
    b.clearRect(0, 0, c.width, c.height);
    b.drawImage(c, 0, 0);
    const g = v.ctx;
    g.save();
    g.fillStyle = '#0e2031';
    g.fillRect(0, 0, c.width, c.height);
    g.translate(c.width / 2, c.height / 2);
    g.scale(
      (this.units() * c.width) / c.clientWidth / 100,
      (this.units() * c.height) / c.clientHeight / 100,
    );
    g.lineWidth = 0.63;
    g.strokeStyle = '#33536a66';
    g.beginPath();
    for (let i = -600; i <= 600; i += 20) {
      g.moveTo(i, -600);
      g.lineTo(i, 600);
      g.moveTo(-600, i);
      g.lineTo(600, i);
    }
    g.stroke();
    const p = position(s, 'atlas');
    const key = s.desk.held?.over || s.desk.held?.key || s.desk.selected;
    if (p) {
      const pupil = s.id === 'pupil';
      const x = p.x * 100,
        y = p.z * 100;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.roundRect(-185, -185, 370, 370, 27);
      g.clip();
      g.drawImage(src, pupil ? 182 : c.width / 2 - 370, pupil ? 34 : 0, 740, 740, -185, -185, 370, 370);
      g.restore();
      if (key === 'atlas') {
        g.strokeStyle = '#51ecd3';
        g.lineWidth = 2;
        g.stroke();
      }
    }
    for (const a of s.desk.kit) {
      const k = a.key,
        q = position(s, k);
      if (!q || k === 'atlas' || assembly(s, k) !== k) continue;
      const x = q.x * 100,
        y = q.z * 100;
      g.save();
      g.translate(x, y);
      g.lineCap = 'round';
      g.strokeStyle = k === key ? '#7cf9df' : '#748fa7';
      g.lineWidth = 3;
      const panel = (w, h) => {
        g.fillStyle = '#172a3b';
        g.beginPath();
        g.roundRect(-w / 2, -h / 2, w, h, 11);
        g.fill();
        g.stroke();
      };
      if (k === 'sensor') {
        panel(145, 94);
        g.fillStyle = '#87f2c9';
        g.font = 'bold 22px Mono';
        g.textAlign = 'center';
        g.fillText(s.running ? s.params.bpm + ' bpm' : '▶', 0, 31);
        g.strokeStyle = '#51ddad';
        g.beginPath();
        g.moveTo(-60, -13);
        for (const [dx, dy] of [
          [-37, -13],
          [-25, -18],
          [-16, -9],
          [-10, -36],
          [0, 1],
          [9, -13],
          [18, -13],
          [31, -20],
          [43, -13],
          [60, -13],
        ])
          g.lineTo(dx, dy);
        g.stroke();
      } else if (k === 'layers') {
        for (let i = 0; i < 3; i++) {
          panel(116, 55);
          g.translate(0, -8);
        }
        g.fillStyle = '#ccf6ef';
        g.font = 'bold 19px Mono';
        g.textAlign = 'center';
        g.fillText(s.layer + 1 + ' / 4', 0, 14);
      } else if (k === 'lens') {
        g.beginPath();
        g.arc(-9, -9, 44, 0, Math.PI * 2);
        g.fillStyle = '#6bdef843';
        g.fill();
        g.lineWidth = 8;
        g.stroke();
        g.lineWidth = 14;
        g.beginPath();
        g.moveTo(22, 22);
        g.lineTo(58, 58);
        g.stroke();
      } else if (k === 'light') {
        const on = s.setup.lightOn;
        if (p && s.setup.align) g.rotate(Math.atan2(y - p.z * 100, x - p.x * 100));
        if (p && on) {
          const dist = Math.hypot(y - p.z * 100, x - p.x * 100);
          const beam = g.createLinearGradient(-50, 0, -dist, 0);
          beam.addColorStop(0, '#fff9ab99');
          beam.addColorStop(1, '#fffbce00');
          g.fillStyle = beam;
          g.beginPath();
          g.moveTo(-54, -27);
          g.lineTo(-dist, -96);
          g.lineTo(-dist, 96);
          g.lineTo(-54, 27);
          g.fill();
        }
        panel(120, 49);
        g.fillStyle = on ? '#ffe599' : '#94bcc6';
        g.fillRect(-64, -30, 17, 60);
        g.fillStyle = '#54daca';
        g.fillRect(-17, -32, 27, 8);
      } else {
        panel(153, 38);
        for (let i = -7; i <= 7; i++) {
          g.fillStyle = '#dbedf8';
          g.fillRect(i * 10, -16, 2, i % 5 ? 11 : 23);
        }
      }
      g.restore();
    }
    g.restore();
  }
}
