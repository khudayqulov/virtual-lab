import { tr, measurements } from '../core/Experiments.js';
import { icon } from './AppShell.js';

function graph(canvas, arr, color) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const min = Math.min(...arr),
    max = Math.max(...arr);
  ctx.beginPath();
  arr.forEach((v, i) => {
    const y = min === max ? 0.53 : 0.86 - (0.7 * (v - min)) / (max - min);
    ctx.lineTo((i / (arr.length - 1)) * w, y * h);
  });
  ctx.lineWidth = 3;
  ctx.strokeStyle = color;
  ctx.stroke();
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, color + '55');
  gradient.addColorStop(1, color + '00');
  ctx.fillStyle = gradient;
  ctx.fill();
}

export class InfoPanel {
  constructor(panel, state) {
    this.panel = panel;
    this.state = state;
    this.samples = [[], [], []];
    this.mount();
  }
  mount() {
    this.panel.innerHTML = measurements(this.state)
      .map(
        ([name, , unit, symbol], i) => `
      <div class="metric" style="--color:${['#ffa363', '#49cfff', '#b69aff'][i]}">
        <div class="metric-icon">${icon(symbol, 22)}</div>
        <div><span>${name}</span><strong><b></b> <small>${unit}</small></strong></div>
        <canvas width="168" height="70"></canvas>
      </div>`,
      )
      .join('');
    this.panel.hidden = !this.panel.children.length;
    this.last = -1;
    this.update();
  }
  update() {
    const s = this.state;
    measurements(s).forEach(([, value], i) => {
      const item = this.panel.children[i];
      const decimals = i === 1 || s.id === 'ohms-law' || (s.id === 'human-heart' && i === 2) ? 2 : 1;
      const empty =
        (!s.filled && ['titration', 'sodium-water'].includes(s.id)) ||
        (!s.sealed && s.id === 'gas-pressure');
      const missing =
        empty ||
        (s.pending && i === 1) ||
        (s.unmixed && i === 1) ||
        (s.id === 'pupil' && !s.setup.ruler && i > 0) ||
        (s.id === 'pendulum' && !s.cycles && i === 1);
      item.querySelector('b').textContent = missing ? '—' : value.toFixed(decimals);
      item.querySelector('canvas').hidden = !!missing;
      if (missing) return;
      const series = this.samples[i];
      if (!series.length) series.push(value, value);
      if (s.time !== this.last || value !== series.at(-1)) {
        series.push(value);
        if (series.length > 140) series.shift();
      }
      const data = s.chartData?.[['temp', 'ph', 'h2'][i]];
      graph(
        item.querySelector('canvas'),
        data?.length > 1 ? data : series,
        item.style.getPropertyValue('--color'),
      );
    });
    this.last = s.time;
  }
}
export function plot(canvas, s) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width,
    h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  if (
    (s.id === 'gas-pressure' && !s.sealed) ||
    (s.id === 'titration' && !s.filled) ||
    (s.id === 'human-heart' && !s.time)
  ) {
    canvas.hidden = true;
    return;
  }
  canvas.hidden = false;
  ctx.font = '18px Inter';
  ctx.fillStyle = '#91a8be';
  const heart = s.id === 'human-heart';
  const gas = s.id === 'gas-pressure';
  const scale = heart ? 1.6 : gas ? 1400 : 14;
  ctx.fillText(heart ? tr('EKG · model', 'ЭКГ · модель') : gas ? 'p (kPa)' : 'pH', 16, 24);
  ctx.fillText(heart ? 's' : gas ? 'T (K)' : 'NaOH (mL)', w - 116, h - 4);
  const line = (x, y) => ctx.lineTo(60 + (w - 90) * x, h - 40 - ((h - 82) * y) / scale);
  ctx.strokeStyle = '#324352';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i <= 7; i++) {
    line(0, (i * scale) / 7);
    line(1, (i * scale) / 7);
    ctx.moveTo(60, h - 40 - ((h - 82) * (i + 1)) / 7);
    if (!heart) ctx.fillText((i * scale) / 7, 9, h - 34 - ((h - 82) * i) / 7);
  }
  ctx.stroke();
  ctx.beginPath();
  if (heart) {
    for (let i = 0; i <= 350; i++) {
      const t = (s.beat + 10 - ((1 - i / 350) * 3 * s.params.bpm) / 60) % 1;
      const peak = (x, r) => Math.exp(-(((t - x) / r) ** 2));
      line(
        i / 350,
        0.46 +
          0.12 * peak(0.1, 0.034) -
          0.19 * peak(0.19, 0.012) +
          peak(0.216, 0.012) -
          0.34 * peak(0.24, 0.014) +
          0.25 * peak(0.49, 0.06),
      );
    }
  } else if (gas) {
    line(0, 0);
    line(1, (8.314 * 800) / s.params.litres);
  } else {
    for (const [v, ph] of s.curve) line(v / 50, ph);
  }
  ctx.strokeStyle = '#43e5ce';
  ctx.lineWidth = 3;
  ctx.stroke();
  if (!heart) {
    const x = gas ? s.params.kelvin / 800 : s.volume / 50;
    ctx.fillText('0', 56, h - 8);
    ctx.fillText(gas ? '400' : '25', w / 2, h - 8);
    ctx.fillText(gas ? '800' : '50', w - 41, 24);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(
      60 + (w - 90) * x,
      h - 40 - ((h - 82) * (gas ? s.pressure : s.pH)) / scale,
      5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
  }
}
