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

export class Anatomy {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    canvas.width = 1300;
    canvas.height = 740;
  }
  async init(id, state) {
    this.state = state;
    if (id === 'frog-anatomy') {
      this.atlas = new Image();
      this.atlas.src = './assets/atlas.png';
      await this.atlas.decode();
    }
    this.draw();
    this.canvas.dataset.ready = 'true';
    this.canvas.onclick = (e) => {
      const scale = Math.min(this.canvas.clientWidth / 650, this.canvas.clientHeight / 370);
      const x = (e.offsetX - this.canvas.clientWidth / 2) / scale;
      const y = (e.offsetY - this.canvas.clientHeight / 2) / scale;
      const distances = this.positions.map(([a, b]) => Math.hypot(a - x, b - y));
      const closest = Math.min(...distances);
      if (closest < 52) this.onSelect?.(distances.indexOf(closest));
    };
  }
  draw() {
    const c = this.ctx,
      s = this.state;
    c.clearRect(0, 0, 1300, 740);
    c.save();
    c.fillStyle = '#101a2a';
    c.fillRect(0, 0, 1300, 740);
    c.scale(2, 2);
    c.translate(325, 183);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    function stroke(d, color, w) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.stroke(new Path2D(d));
    }
    function organ(d, color, idx) {
      const grad = c.createLinearGradient(-80, -88, 70, 136);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color + '80');
      c.fillStyle = grad;
      c.fill(new Path2D(d));
      stroke(d, idx === s.part ? '#b9ffef' : color, idx === s.part ? 2.5 : 1);
    }
    function oval(x, y, w, h, color, idx, angle = 0) {
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      organ(
        'M-' +
          w +
          ' 0a' +
          w +
          ' ' +
          h +
          ' 0 1 0 ' +
          2 * w +
          ' 0a' +
          w +
          ' ' +
          h +
          ' 0 1 0 -' +
          2 * w +
          ' 0',
        color,
        idx,
      );
      c.restore();
    }
    let positions;
    if (s.id === 'human-heart') {
      const contraction = s.beat > 0.2 && s.beat < 0.52;
      c.scale(1, contraction ? 0.93 : 1);
      stroke('M15 38Q-5 -144 45 -104Q72 -95 73 -45', '#d96156', 27);
      for (let i = 0; i < 3; i++) stroke('M' + (i * 15 + 15) + ' -102l-3 -24', '#e57262', 8);
      stroke('M-72 -112L-65 24', '#348aca', 23);
      stroke('M-34 49Q-38 -95 81 -78M-12 -51L-96 -70', '#359bd2', 21);
      stroke('M52 -44L98 -60M54 -20L99 -31', '#ef655f', 15);
      organ('M-81 -63Q-30 -79 -24 -6L-80 9Q-115 -18 -81 -63Z', '#498bd0', 0);
      organ('M-82 19L-24 4Q7 19 27 109Q-78 100 -82 19Z', '#397abe', 1);
      organ('M13 -45Q60 -92 85 -18L71 5L15 -7Z', '#ff7877', 2);
      organ('M14 4L79 15Q99 102 48 118Q22 49 14 4Z', '#e14556', 3);
      for (const x of [-52, 44]) {
        stroke(
          'M' +
            (x - 23) +
            ' 6l18 ' +
            (contraction ? 0 : 22) +
            'M' +
            (x + 23) +
            ' 6l-18 ' +
            (contraction ? 0 : 22),
          '#fff2dc',
          4,
        );
        if (s.running)
          oval(x, contraction ? 58 - s.beat * 130 : -34 + ((s.beat + 0.48) % 1) * 101, 4, 4, '#ecf5ff');
      }
      positions = [
        [-62, -32],
        [-37, 55],
        [49, -29],
        [51, 54],
      ];
      c.fillStyle = '#bfdedc';
      c.font = '12px Inter';
      c.textAlign = 'center';
      c.fillText(contraction ? tr('Sistola', 'Систола') : tr('Diastola', 'Диастола'), 0, 148);
    } else {
      c.fillStyle = '#0b1421';
      c.fillRect(-325, -185, 650, 370);
      const tile = this.atlas?.naturalWidth / 2;
      if (tile)
        c.drawImage(
          this.atlas,
          (s.layer % 2) * tile,
          Math.floor(s.layer / 2) * tile,
          tile,
          tile,
          -185,
          -183,
          370,
          370,
        );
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
    for (const [x, y] of positions) {
      c.beginPath();
      c.arc(x, y, 4, 0, 2 * Math.PI);
      c.fillStyle = '#5df6db';
      c.fill();
      c.strokeStyle = '#063e41';
      c.lineWidth = 1.5;
      c.stroke();
    }
    const [x, y] = positions[s.part];
    const side = x >= 0 ? 1 : -1;
    stroke('M' + x + ' ' + y + 'L' + side * 183 + ' ' + (y - 22), '#90f6da', 1.1);
    c.fillStyle = '#96ffe5';
    c.font = 'bold 13px Inter';
    c.textAlign = side > 0 ? 'left' : 'right';
    c.fillText(anatomyParts(s)[s.part][0], side * 187, y - 20, 130);
    c.restore();
  }
  dispose() {}
}
