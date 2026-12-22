import { tr } from '../core/Experiments.js';

export function layers() {
  return [
    tr('Teri', 'Кожа'),
    tr('Mushaklar', 'Мышцы'),
    tr('Ichki a’zolar', 'Внутренние органы'),
    tr('Skelet', 'Скелет'),
  ];
}
export function anatomyParts(s) {
  if (s.id === 'human-heart')
    return [
      [
        tr('O‘ng bo‘lmacha', 'Правое предсердие'),
        tr('Tana venalaridan qon oladi.', 'Получает кровь из вен тела.'),
      ],
      [
        tr('O‘ng qorincha', 'Правый желудочек'),
        tr('Qonni o‘pkaga haydaydi.', 'Направляет кровь в лёгкие.'),
      ],
      [
        tr('Chap bo‘lmacha', 'Левое предсердие'),
        tr('O‘pkadan kislorodga boy qon oladi.', 'Принимает насыщенную кислородом кровь из лёгких.'),
      ],
      [
        tr('Chap qorincha', 'Левый желудочек'),
        tr('Qonni aorta orqali tanaga haydaydi.', 'Выбрасывает кровь через аорту в тело.'),
      ],
    ];
  return [
    [
      [
        tr('Teri', 'Кожа'),
        tr('Nam teri orqali ham gaz almashinuvi kechadi.', 'Через влажную кожу идёт газообмен.'),
      ],
      [tr('Ko‘z', 'Глаз'), tr('Harakatni sezadi.', 'Обнаруживает движение.')],
    ],
    [
      [
        tr('Qorin mushaklari', 'Мышцы живота'),
        tr('Ichki a’zolarni ushlab turadi.', 'Поддерживают внутренние органы.'),
      ],
      [
        tr('Son mushaklari', 'Мышцы бедра'),
        tr('Sakrash uchun kuch hosil qiladi.', 'Создают усилие для прыжка.'),
      ],
    ],
    [
      [
        tr('Yurak', 'Сердце'),
        tr(
          'Ikki bo‘lmacha va bir qorinchadan iborat.',
          'Состоит из двух предсердий и одного желудочка.',
        ),
      ],
      [tr('O‘pka', 'Лёгкие'), tr('Gaz almashinuvini ta’minlaydi.', 'Обеспечивают газообмен.')],
      [tr('Jigar', 'Печень'), tr('O‘t suyuqligini ishlab chiqaradi.', 'Образует желчь.')],
      [tr('Ichak', 'Кишечник'), tr('Oziq moddalar so‘riladi.', 'Всасывает питательные вещества.')],
    ],
    [
      [
        tr('Umurtqa pog‘onasi', 'Позвоночник'),
        tr('Orqa miyani himoya qiladi.', 'Защищает спинной мозг.'),
      ],
      [tr('Son suyagi', 'Бедренная кость'), tr('Orqa oyoq uchun tayanch.', 'Опора задней конечности.')],
      [tr('Bosh suyagi', 'Череп'), tr('Bosh miyani himoya qiladi.', 'Защищает головной мозг.')],
    ],
  ][s.layer];
}

import { FlatDesk } from './FlatDesk.js';
export class Anatomy {
  constructor(canvas) {
    this.canvas = canvas;
    this.flatDesk = new FlatDesk(this);
    this.ctx = canvas.getContext('2d');
    canvas.width = 1300;
    canvas.height = 740;
  }
  async init(id, state) {
    this.state = state;
    this.atlas = new Image();
    this.atlas.src = id === 'frog-anatomy' ? './assets/atlas.png' : './assets/heart.webp';
    await this.atlas.decode();
    this.resize = () => {
      const width = this.canvas.clientWidth < 500 ? 960 : 1300;
      if (this.canvas.width !== width) this.canvas.width = width;
      this.draw();
    };
    if (this.disposed) return;
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(this.canvas);
    this.resize();
    this.canvas.dataset.ready = 'true';
    this.canvas.onpointermove = (event) => {
      if (this.state.desk || !this.state.lens) return;
      const scale = Math.min(
        (this.canvas.clientWidth * 2) / this.canvas.width,
        this.canvas.clientHeight / 370,
      );
      this.state.focus = [
        (event.offsetX - this.canvas.clientWidth / 2) / scale,
        (event.offsetY - this.canvas.clientHeight / 2) / scale,
      ];
      this.draw();
    };
    this.canvas.onclick = (e) => {
      if (this.state.desk) return;
      const scale = Math.min(
        (2 * this.canvas.clientWidth) / this.canvas.width,
        this.canvas.clientHeight / 370,
      );
      const x = (e.offsetX - this.canvas.clientWidth / 2) / scale;
      const y = (e.offsetY - this.canvas.clientHeight / 2) / scale;
      const distances = this.positions.map(([a, b]) => Math.hypot(a - x, b - y));
      const closest = Math.min(...distances);
      if (closest < 52) this.onSelect?.(distances.indexOf(closest));
    };
  }
  draw() {
    this.renderAtlas();
    if (this.state.desk) this.flatDesk.draw();
    this.afterDraw?.();
  }
  renderAtlas() {
    const c = this.ctx,
      s = this.state;
    c.clearRect(0, 0, 1300, 740);
    c.save();
    c.fillStyle = '#101a2a';
    c.fillRect(0, 0, 1300, 740);
    c.scale(2, 2);
    c.translate(this.canvas.width / 4, 185);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function stroke(d, color, w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke(new Path2D(d));
    }
    c.fillStyle = '#0b1421';
    c.fillRect(-325, -185, 650, 370);
    let positions;
    if (s.id === 'human-heart') {
      c.drawImage(this.atlas, -166, -168, 332, 332);
      positions = [
        [-54, -32],
        [-43, 56],
        [40, -39],
        [36, 55],
      ];
      const eject = s.beat > 0.21 && s.beat < 0.53;
      if (s.running) {
        const u = eject ? (s.beat - 0.21) / 0.32 : ((s.beat + 0.47) % 1) / 0.68;
        // Trace blood from the atria to the ventricles in diastole,
        // then along the outflow tracts during systole.
        const flows = eject
          ? [
              [
                [-39, 72],
                [-28, 33],
                [-18, -12],
                [4, -71],
                [20, -97],
                [96, -120],
              ],
              [
                [28, 74],
                [17, 18],
                [1, -43],
                [-35, -86],
                [-12, -125],
                [32, -130],
              ],
            ]
          : [
              [
                [-69, -119],
                [-69, -62],
                [-57, -29],
                [-58, 3],
                [-43, 46],
                [-34, 76],
              ],
              [
                [98, -55],
                [57, -43],
                [42, -29],
                [39, 0],
                [29, 55],
                [24, 75],
              ],
            ];
        flows.forEach((points, side) => {
          const color = side ? '#ff9c89' : '#70ceff';
          for (let i = 0; i < 8; i++) {
            const distance = (u - i * 0.035) * (points.length - 1);
            if (distance <= 0 || distance >= points.length - 1) continue;
            const j = Math.floor(distance),
              f = distance - j;
            const [x, y] = points[j].map((v, k) => v * (1 - f) + points[j + 1][k] * f);
            c.beginPath();
            c.arc(x, y, 4 - i * 0.31, 0, Math.PI * 2);
            c.fillStyle = i === 0 ? 'white' : color;
            c.fill();
          }
        });
        c.fillStyle = '#bdd7ee';
        c.font = 'bold 15px Inter';
        c.textAlign = 'center';
        c.fillText(eject ? tr('Sistola', 'Систола') : tr('Diastola', 'Диастола'), 0, 178);
      }
    } else {
      const tile = this.atlas.naturalWidth / 2;
      const showLayer = (i) =>
        c.drawImage(
          this.atlas,
          (i % 2) * tile,
          Math.floor(i / 2) * tile,
          tile,
          tile,
          -185,
          -183,
          370,
          370,
        );
      showLayer(s.layer);
      if (s.motion?.key === 'layer') {
        c.save();
        c.beginPath();
        const y = -183 + 370 * s.motion.t;
        c.rect(-185, -183, 370, y + 183);
        c.clip();
        showLayer(s.layer + 1);
        c.restore();
        c.fillStyle = '#72ebd4';
        c.fillRect(-165, y, 330, 1.6);
      }

      positions = [
        [
          [12, -15],
          [38, -142],
        ],
        [
          [9, -4],
          [83, 31],
        ],
        [
          [6, -60],
          [-28, -56],
          [21, -26],
          [-10, 37],
        ],
        [
          [0, -57],
          [-75, 18],
          [20, -122],
        ],
      ][s.layer];
    }
    this.positions = positions;
    if (s.id === 'frog-anatomy') this.canvas.style.touchAction = s.desk || s.lens ? 'none' : 'pan-y';
    if (s.lens && s.id === 'frog-anatomy') {
      const [dx, dy] = s.focus || positions[s.part ?? 0];
      const x = Math.max(-140, Math.min(140, dx)),
        y = Math.max(-140, Math.min(140, dy));
      const tile = this.atlas.naturalWidth / 2;
      c.save();
      c.beginPath();
      c.arc(x, y, 67, 0, 2 * Math.PI);
      c.clip();
      c.drawImage(
        this.atlas,
        (s.layer % 2) * tile,
        Math.floor(s.layer / 2) * tile,
        tile,
        tile,
        -462.5 - 1.5 * x,
        -457.5 - 1.5 * y,
        925,
        925,
      );
      c.restore();
      c.strokeStyle = '#6fe7da';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, 67, 0, Math.PI * 2);
      c.stroke();
      c.restore();
      return;
    }
    if (!s.motion)
      positions.forEach(([x, y], i) => {
        const seen = s.seen.includes(i);
        c.beginPath();
        c.arc(x, y, 14, 0, Math.PI * 2);
        c.fillStyle = seen ? '#68efd6' : '#081728de';
        c.fill();
        c.strokeStyle = '#9affed';
        c.lineWidth = 1.6;
        c.stroke();
        c.fillStyle = seen ? '#08252a' : 'white';
        c.font = 'bold 16px Inter';
        c.textAlign = 'center';
        c.fillText('ABCD'[i], x, y + 5.5);
      });
    if (s.part != null && !s.motion && this.canvas.width > 960) {
      const [x, y] = positions[s.part];
      const side = x >= 0 ? 1 : -1;
      const labelY = Math.min(110, Math.max(-90, y - 24));
      stroke('M' + (x + 15 * side) + ' ' + y + 'L' + side * 168 + ' ' + labelY, '#90f6da', 1.3);
      c.fillStyle = '#96ffe5';
      c.font = 'bold 15px Inter';
      c.textAlign = side > 0 ? 'left' : 'right';
      c.fillText(anatomyParts(s)[s.part][0], side * 174, labelY + 5, 145);
    }
    c.restore();
  }
  dispose() {
    this.disposed = true;
    this.observer?.disconnect();
    this.canvas.onclick = null;
    this.canvas.onpointermove = null;
  }
}
