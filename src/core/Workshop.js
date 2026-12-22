import { tr } from './Experiments.js';

function entry(id, subject, icon, name, formula, guide) {
  return { id, subject, icon, name, formula, guide, tiers: ['school', 'abit', 'stud'] };
}
export const workshops = [
  entry(
    'dilution',
    'chem',
    'droplets',
    ['Eritmani suyultirish', 'Разбавление раствора'],
    'C₁V₁ = C₂V₂',
    [
      'Rangli eritmadan namuna oling. Suvni o‘lchang, quying va aralashtiring. Rang va konsentratsiyani solishtiring.',
      'Отберите окрашенный раствор. Отмерьте воду, добавьте и перемешайте. Сравните цвет и концентрацию.',
    ],
  ),
  entry(
    'filtration',
    'chem',
    'beaker',
    ['Qum va suvni ajratish', 'Фильтрование смеси'],
    'm₀ = m₁ + m₂',
    [
      'Aralashmani tayyorlang, voronka va filtrni o‘rnating. Suvni filtrdan o‘tkazib, qancha qum qolganini tekshiring.',
      'Приготовьте взвесь, установите воронку и фильтр. Пропустите смесь через фильтр и измерьте массу осадка.',
    ],
  ),
  entry('pendulum', 'phys', 'timer', ['Matematik mayatnik', 'Математический маятник'], 'T ≈ 2π√(L/g)', [
    'Ipga yuk osing, chetga torting va qo‘yib yuboring. Ikkita uzunlikda bir to‘liq tebranish vaqtini solishtiring.',
    'Подвесьте груз, отклоните и отпустите его. Сравните периоды при двух длинах нити.',
  ]),
  entry('spring', 'phys', 'scale', ['Prujina va Guk qonuni', 'Пружина и закон Гука'], 'F = kΔx', [
    'Prujinani mahkamlang va shkalani nolga sozlang. Har xil yuk osib, cho‘zilishni o‘lchang.',
    'Закрепите пружину, выставьте ноль шкалы. Подвесьте разные грузы и измерьте удлинение.',
  ]),
  entry('breathing', 'bio', 'wind', ['Nafas olish modeli', 'Модель дыхания'], 'ΔV = V₂ − V₁', [
    'Nafas yo‘llari, ikkita havo shari va membranadan model yig‘ing. Membrana siljishi o‘pkadagi havo hajmini qanday o‘zgartiradi?',
    'Соберите модель из трубки, двух шариков и мембраны. Как движение мембраны влияет на объём воздуха?',
  ]),
  entry('pupil', 'bio', 'eye', ['Ko‘z qorachig‘i refleksi', 'Зрачковый рефлекс'], 'S = πr²', [
    'Virtual ko‘zdagi yorug‘likni o‘zgartiring. Qorachiq diametrini shkala bilan o‘lchang. Faqat ekrandagi modeldan foydalaning.',
    'Меняйте свет в модели глаза и измеряйте диаметр зрачка по шкале. Используйте только экранную модель.',
  ]),
];
export const isWorkshop = (id) => workshops.some((x) => x.id === id);
export function parameters(id) {
  return (
    {
      dilution: [
        ['stock', tr('Boshlang‘ich eritma', 'Исходный раствор'), 0.1, 1, 0.1, 'mol/L', 0.6],
        ['sample', tr('Namuna', 'Проба'), 20, 100, 10, 'mL', 50],
        ['waterDose', tr('Suv porsiyasi', 'Порция воды'), 10, 150, 10, 'mL', 50],
      ],
      filtration: [
        ['batch', tr('Suv hajmi', 'Объём воды'), 50, 200, 10, 'mL', 150],
        ['sand', tr('Qum massasi', 'Масса песка'), 5, 40, 5, 'g', 20],
        ['pore', tr('Filtr teshigi', 'Размер пор'), 50, 450, 50, 'µm', 100],
      ],
      pendulum: [
        ['length', tr('Ip uzunligi', 'Длина нити'), 20, 100, 5, 'cm', 70],
        ['angle', tr('Boshlang‘ich burchak', 'Начальный угол'), 5, 30, 1, '°', 18],
        ['gravity', tr('Erkin tushish tezlanishi', 'Ускорение тяжести'), 1.6, 20, 0.1, 'm/s²', 9.8],
      ],
      spring: [
        ['stiffness', tr('Bikrlik', 'Жёсткость'), 20, 80, 5, 'N/m', 30],
        ['weight', tr('Yuk massasi', 'Масса груза'), 50, 500, 25, 'g', 150],
      ],
      breathing: [
        ['depth', tr('Membrana siljishi', 'Ход мембраны'), 1, 5, 0.5, 'cm', 3],
        ['leak', tr('Havo sizishi', 'Утечка воздуха'), 0, 100, 5, '%', 0],
      ],
      pupil: [
        ['light', tr('Chiroq kuchi', 'Сила света'), 5, 100, 5, 'cd', 40],
        ['distance', tr('Masofa', 'Расстояние'), 10, 100, 5, 'cm', 40],
        ['ambient', tr('Xona yorug‘ligi', 'Освещение комнаты'), 1, 100, 1, 'lx', 10],
      ],
    }[id] || []
  );
}
export function workSteps(s, { action, protect, record, choose, change }) {
  const read = () =>
    record(
      tr(
        'Ko‘rsatkichlarni o‘qing va kuzatuv daftariga yozing.',
        'Снимите показания и запишите их в журнал.',
      ),
    );
  const a = (key, name, prompt, xyz, keys = [], duration = 1) =>
    action(key, tr(...name), tr(...prompt), xyz, duration, keys);
  switch (s.id) {
    case 'dilution':
      return [
        protect,
        a(
          'sample',
          ['Namuna olish', 'Набрать пробу'],
          [
            'Dozator uchun konsentratsiya va namuna hajmini tanlang.',
            'Укажите концентрацию и объём пробы для дозатора.',
          ],
          [-2, 0.9, 0],
          ['stock', 'sample'],
        ),
        a(
          'dispense',
          ['Stakanga o‘tkazish', 'Внести пробу'],
          [
            'Dozatorni stakan ustiga olib boring va namunani quying.',
            'Перенесите дозатор к стакану и внесите пробу.',
          ],
          [-1.27, 2.36, 0.08],
        ),
        read(),
        a(
          'waterDose',
          ['Suvni o‘lchash', 'Отмерить воду'],
          [
            'O‘lchov silindriga kerakli hajmda suv oling.',
            'Заполните мерный цилиндр до выбранной отметки.',
          ],
          [2, 1, 0],
          ['waterDose'],
        ),
        choose(
          tr(
            'Suv qo‘shilganda konsentratsiya qanday o‘zgaradi?',
            'Как изменится концентрация при добавлении воды?',
          ),
          change(),
          0,
          tr(
            'Erigan modda miqdori o‘zgarmaydi, hajm esa ortadi.',
            'Количество вещества то же, а объём растёт.',
          ),
        ),
        a(
          'dilute',
          ['Suv qo‘shish', 'Добавить воду'],
          ['Silindrdagi suvni namuna ustiga quying.', 'Перелейте воду из цилиндра в стакан.'],
          [2, 1, 0],
          [],
          1.7,
        ),
        a(
          'stir',
          ['Aralashtirish', 'Перемешать'],
          [
            'Rang bir tekis bo‘lishi uchun tayoqchani aylantiring.',
            'Размешайте раствор палочкой до однородного цвета.',
          ],
          [0, 1.1, 0],
          [],
          1.4,
        ),
        read(),
      ];
    case 'filtration':
      return [
        protect,
        a(
          'water',
          ['Suv olish', 'Налить воду'],
          ['Chap stakanga suv o‘lchang.', 'Отмерьте воду в левый стакан.'],
          [-1.9, 0.9, 0],
          ['batch'],
        ),
        a(
          'sand',
          ['Qum solish', 'Добавить песок'],
          [
            'Qum massasini tanlang. Modelda donalar 100–500 µm oralig‘ida bir tekis taqsimlangan.',
            'Выберите массу песка. В модели зёрна распределены равномерно от 100 до 500 мкм.',
          ],
          [-1.9, 1.6, 0],
          ['sand'],
        ),
        a(
          'suspend',
          ['Aralashtirish', 'Размешать'],
          ['Cho‘kkan qumni tayoqcha bilan suvga aralashtiring.', 'Взболтайте осевший песок палочкой.'],
          [-1.9, 0.9, 0],
        ),
        a(
          'funnel',
          ['Voronka o‘rnatish', 'Поставить воронку'],
          ['O‘ngdagi bo‘sh idishga voronkani joylang.', 'Установите воронку над правым стаканом.'],
          [2.37, 0.5, 0],
        ),
        a(
          'paper',
          ['Filtr joylash', 'Вложить фильтр'],
          [
            'Teshik o‘lchamini tanlang va filtrni voronkaga joylang.',
            'Выберите размер пор и вложите фильтр в воронку.',
          ],
          [0.6, 2.19, 0],
          ['pore'],
        ),
        a(
          'decant',
          ['Aralashmani quyish', 'Перелить смесь'],
          [
            'Aralashmani voronkaga quying. Pastki jo‘mrak hozircha yopiq.',
            'Налейте смесь в воронку. Нижний кран пока закрыт.',
          ],
          [-1.9, 0.8, 0],
          [],
          1.8,
        ),
        a(
          'drain',
          ['Jo‘mrakni ochish', 'Открыть кран'],
          [
            'Filtratni yig‘ing. Qumning qaysi qismi filtrda qolganini tekshiring.',
            'Соберите фильтрат. Проверьте, сколько песка осталось на фильтре.',
          ],
          [0.65, 1.63, 0],
          [],
          2.5,
        ),
        read(),
        choose(
          tr('Teshikdan kichik donalar qayerga o‘tadi?', 'Куда проходят зёрна меньше пор?'),
          [tr('Filtratga', 'В фильтрат'), tr('Havoga', 'В воздух')],
          0,
          tr('Suv ularni teshikdan olib o‘tadi.', 'Поток воды уносит их через поры.'),
        ),
      ];
    case 'pendulum': {
      const release = a(
        'release',
        ['Qo‘yib yuborish', 'Отпустить груз'],
        [
          'Yukni qo‘yib yuboring. Sekundomer birga ishga tushadi.',
          'Отпустите груз. Одновременно запустится секундомер.',
        ],
        [0, 1, 0],
        [],
        0,
      );
      const pull = a(
        'draw',
        ['Yukni tortish', 'Отклонить груз'],
        ['Burchakni belgilang va yukni chetga torting.', 'Задайте угол и отведите груз в сторону.'],
        [0, 1, 0],
        ['angle'],
        0.65,
      );
      const stop = a(
        'stopWatch',
        ['Vaqtni to‘xtatish', 'Остановить отсчёт'],
        [
          'Kamida bir marta to‘liq tebrangach vaqtni to‘xtating. Oxirgi to‘liq davr saqlanadi.',
          'После полного колебания остановите отсчёт. Сохраняется последний целый период.',
        ],
        [2, 0.5, 0],
        [],
        0,
      );
      return [
        a(
          'thread',
          ['Ipni mahkamlash', 'Закрепить нить'],
          [
            'Ip uzunligini belgilang va shtativga mahkamlang.',
            'Настройте длину и закрепите нить на штативе.',
          ],
          [0, 2.92, 0],
          ['length'],
        ),
        a(
          'bob',
          ['Yukni osish', 'Подвесить груз'],
          ['Sharchani ip uchiga ulang.', 'Прикрепите шарик к концу нити.'],
          [1.04, 0.29, 0.63],
        ),
        pull,
        release,
        stop,
        read(),
        a(
          'resize',
          ['Ipni o‘zgartirish', 'Изменить нить'],
          ['Birinchi o‘lchovdan farqli uzunlikni tanlang.', 'Выберите другую длину нити.'],
          [0, 2.85, 0],
          ['length'],
        ),
        { ...pull, keys: [] },
        release,
        stop,
        read(),
        choose(
          tr('Ip uzayganda davr qanday o‘zgaradi?', 'Как меняется период при удлинении нити?'),
          change(),
          1,
          tr(
            'T uzunlikning kvadrat ildiziga proporsional.',
            'T пропорционален квадратному корню длины.',
          ),
        ),
      ];
    }
    case 'spring': {
      const load = a(
        'hang',
        ['Yukni osish', 'Подвесить груз'],
        ['Massani tanlang va og‘irlikni ilgakka osing.', 'Выберите массу и подвесьте груз к крючку.'],
        [1.62, 0.45, 0.45],
        ['weight'],
        1.4,
      );
      const unload = a(
        'unhang',
        ['Yukni yechish', 'Снять груз'],
        [
          'Yukni olib, prujinaning dastlabki holatiga qaytishini kuzating.',
          'Снимите груз и проследите за возвращением пружины.',
        ],
        [0, 1, 0.1],
        [],
        1.1,
      );
      return [
        a(
          'spring',
          ['Prujina o‘rnatish', 'Установить пружину'],
          [
            'Bikrlikni tanlang va prujinani shtativga mahkamlang.',
            'Выберите жёсткость и закрепите пружину на штативе.',
          ],
          [0, 2.9, 0],
          ['stiffness'],
        ),
        a(
          'zero',
          ['Nolni sozlash', 'Выставить ноль'],
          ['Shkala nolini yuksiz ilgakka tenglang.', 'Совместите ноль шкалы с крючком без груза.'],
          [0.66, 2, 0],
        ),
        load,
        read(),
        unload,
        {
          ...load,
          key: 'reload',
          prompt: tr(
            'Endi boshqa massa tanlang va ikkinchi yukni osing.',
            'Выберите другую массу и подвесьте второй груз.',
          ),
        },
        read(),
        unload,
        choose(
          tr(
            'Bikrlik o‘zgarmaganda ikki baravar og‘ir yuk prujinani qancha cho‘zadi?',
            'Во сколько раз увеличится удлинение при удвоении массы?',
          ),
          [tr('O‘zgarmaydi', 'Не изменится'), tr('Ikki baravar', 'Вдвое')],
          1,
          tr('Cho‘zilish kuchga to‘g‘ri proporsional.', 'Удлинение прямо пропорционально силе.'),
        ),
      ];
    }
    case 'breathing':
      return [
        a(
          'tube',
          ['Nayni ulash', 'Вставить трубку'],
          [
            'Y shaklidagi nayni qopqoqqa mahkamlang. Bu nafas yo‘llari modeli.',
            'Закрепите Y-образную трубку в крышке. Она моделирует дыхательные пути.',
          ],
          [0, 2.8, 0],
        ),
        ...[-1, 1].map((side, i) =>
          a(
            i ? 'right' : 'left',
            i ? ['O‘ng sharni ulash', 'Правый шарик'] : ['Chap sharni ulash', 'Левый шарик'],
            [
              'Nay uchiga o‘pka vazifasini bajaruvchi sharni mahkamlang.',
              'Прикрепите шарик, моделирующий лёгкое, к концу трубки.',
            ],
            [side * 2, 0.31, 0.38],
          ),
        ),
        a(
          'diaphragm',
          ['Membranani mahkamlash', 'Закрепить мембрану'],
          [
            'Idish tagini elastik membrana bilan zich yoping.',
            'Герметично закройте дно эластичной мембраной.',
          ],
          [0, 0.89, 0],
        ),
        a(
          'inhale',
          ['Nafas olish', 'Вдох'],
          [
            'Siljish miqdorini tanlang va membranani pastga torting.',
            'Выберите ход и потяните мембрану вниз.',
          ],
          [0, 0.79, 0.8],
          ['depth'],
          1.5,
        ),
        read(),
        a(
          'exhale',
          ['Nafas chiqarish', 'Выдох'],
          [
            'Membranani qo‘yib yuboring. Havo yo‘nalishini kuzating.',
            'Отпустите мембрану и проследите за направлением воздуха.',
          ],
          [0, 0.38, 0.75],
          [],
          1.3,
        ),
        read(),
        choose(
          tr('Nafas olganda diafragma qayerga siljiydi?', 'Куда смещается диафрагма при вдохе?'),
          [tr('Yuqoriga', 'Вверх'), tr('Pastga', 'Вниз')],
          1,
          tr('Ko‘krak bo‘shlig‘ining hajmi ortadi.', 'Объём грудной полости увеличивается.'),
        ),
      ];
    case 'pupil':
      return [
        a(
          'ruler',
          ['Shkalani joylash', 'Совместить шкалу'],
          [
            'Millimetrli shkalani qorachiq markaziga to‘g‘rilang.',
            'Поместите миллиметровую шкалу по центру зрачка.',
          ],
          [0, 0, 0],
        ),
        read(),
        a(
          'align',
          ['Chiroqni sozlash', 'Настроить лампу'],
          [
            'Ekrandagi chiroq kuchi va masofasini belgilang.',
            'Выберите силу света и расстояние до модели.',
          ],
          null,
          ['light', 'distance'],
          0.6,
        ),
        choose(
          tr(
            'Yorug‘lik kuchaysa, qorachiq diametri nima qiladi?',
            'Как меняется диаметр зрачка при ярком свете?',
          ),
          change(),
          0,
          tr('Ko‘zga tushadigan yorug‘lik cheklanadi.', 'Глаз ограничивает световой поток.'),
        ),
        a(
          'lightOn',
          ['Chiroqni yoqish', 'Включить лампу'],
          [
            'Virtual chiroqni yoqing. Qorachiq chetini shkala bilan solishtiring.',
            'Включите виртуальную лампу. Сравните края зрачка со шкалой.',
          ],
          [1, 0, 0],
          [],
          1.4,
        ),
        read(),
        a(
          'lightOff',
          ['Chiroqni o‘chirish', 'Выключить лампу'],
          [
            'Chiroqni o‘chiring va qorachiqning kengayishini kuzating.',
            'Погасите свет и наблюдайте за расширением зрачка.',
          ],
          [1, 0, 0],
          [],
          1.9,
        ),
        read(),
      ];
  }
}

export const findings = {
  dilution: [
    'Suv qo‘shilganda erigan moddaning miqdori saqlanadi, konsentratsiya kamayadi.',
    'При добавлении воды количество вещества сохраняется, а концентрация уменьшается.',
  ],
  filtration: [
    'Filtr teshigidan katta donalar ushlanib qoladi. Filtrat ichishga yaroqli degani emas.',
    'Крупные частицы остаются на фильтре. Фильтрат может быть непригоден для питья.',
  ],
  pendulum: [
    'Ip uzunroq bo‘lsa, bir tebranishga ko‘proq vaqt ketadi.',
    'При более длинной нити одно колебание занимает больше времени.',
  ],
  spring: [
    'Bir xil prujinada yuk kuchi va cho‘zilish to‘g‘ri proporsional.',
    'Для одной пружины сила и удлинение прямо пропорциональны.',
  ],
  breathing: [
    'Diafragma pastga tortilganda ko‘krak bo‘shlig‘i kengayadi va havo kiradi.',
    'При опускании диафрагмы грудная полость расширяется и воздух входит.',
  ],
  pupil: [
    'Yorug‘lik kuchayganda qorachiq torayadi. Bu soddalashtirilgan o‘quv modeli.',
    'При ярком свете зрачок сужается. Это упрощённая учебная модель.',
  ],
};
export function initWork(s) {
  s.setup = {};
  s.amount = 0;
  s.water = 0;
  s.prepared = 0;
  s.measured = 0;
  s.cycles = 0;
  s.elapsed = 0;
  s.swing = 0;
  s.extension = 0;
  s.inhaling = false;
  for (const [k, , , , , , v] of parameters(s.id)) s.params[k] = v;
}
export function period(p) {
  const r = (p.angle * Math.PI) / 180;
  return 2 * Math.PI * Math.sqrt(p.length / 100 / p.gravity) * (1 + (r * r) / 16 + (11 * r ** 4) / 3072);
}
export function pupilSize(s, on = s.setup.lightOn) {
  const p = s.params,
    lux = p.ambient + (on ? p.light / (p.distance / 100) ** 2 : 0);
  const diameter = 2 + 5.4 / (1 + Math.pow(lux / 55, 0.69));
  return { lux, diameter, area: Math.PI * (diameter / 2) ** 2 };
}
export function computeWork(s) {
  const p = s.params,
    b = s.setup;
  switch (s.id) {
    case 'dilution':
      s.volume = s.amount + s.water;
      s.concentration = s.volume ? (p.stock * s.amount) / s.volume : 0;
      break;
    case 'filtration':
      s.trapped = b.drain ? p.sand * Math.min(1, (500 - p.pore) / 400) : 0;
      break;
    case 'pendulum':
      s.period = period(p);
      break;
    case 'spring':
      s.force = b.hang ? p.weight * 0.00981 : 0;
      s.extension = (100 * s.force) / p.stiffness;
      break;
    case 'breathing':
      s.air = s.inhaling ? 150 * p.depth * (1 - p.leak / 100) : 0;
      break;
    case 'pupil':
      Object.assign(s, pupilSize(s));
      break;
  }
}
export function workMeasures(s) {
  const b = s.setup,
    p = s.params;
  switch (s.id) {
    case 'dilution':
      return [
        [tr('Hajm', 'Объём'), s.volume, 'mL', 'beaker'],
        [tr('Konsentratsiya', 'Концентрация'), s.concentration, 'mol/L', 'droplets'],
        [tr('Modda miqdori', 'Количество'), p.stock * s.amount, 'mmol', 'atom'],
      ];
    case 'filtration':
      return [
        [tr('Filtrat', 'Фильтрат'), b.drain ? p.batch : 0, 'mL', 'droplets'],
        [tr('Cho‘kma', 'Осадок'), s.trapped, 'g', 'scale'],
        [tr('O‘tgan qum', 'В фильтрате'), b.drain ? p.sand - s.trapped : 0, 'g', 'beaker'],
      ];
    case 'pendulum':
      return [
        [tr('Ip uzunligi', 'Длина'), p.length, 'cm', 'move-3d'],
        [tr('Davr', 'Период'), s.cycles ? s.period : 0, 's', 'timer'],
        [tr('Tebranishlar', 'Колебания'), s.cycles, '', 'activity'],
      ];
    case 'spring':
      return [
        [tr('Massa', 'Масса'), b.hang ? p.weight : 0, 'g', 'scale'],
        [tr('Kuch', 'Сила'), s.force, 'N', 'gauge'],
        [tr('Cho‘zilish', 'Удлинение'), s.extension, 'cm', 'move-3d'],
      ];
    case 'breathing':
      return [
        [tr('Siljish', 'Ход'), s.inhaling ? p.depth : 0, 'cm', 'move-3d'],
        [tr('Havo o‘zgarishi', 'Изменение'), s.air, 'mL', 'wind'],
        [tr('Havo sizishi', 'Утечка'), p.leak, '%', 'gauge'],
      ];
    case 'pupil':
      return [
        [tr('Yoritilganlik', 'Освещённость'), s.lux, 'lx', 'zap'],
        [tr('Diametr', 'Диаметр'), s.diameter, 'mm', 'eye'],
        [tr('Yuza', 'Площадь'), s.area, 'mm²', 'circle-dot'],
      ];
  }
}
export function workAllowed(s, key) {
  const b = s.setup;
  switch (key) {
    case 'stopWatch':
      return s.running && s.cycles > 0;
    case 'resize':
      return !s.running && s.params.length !== s.log[0]?.length;
    case 'reload':
      return s.params.weight !== s.log[0]?.weight;
    case 'waterDose':
      return s.volume + s.params.waterDose <= 500;
    case 'record':
      return !s.running && !s.unmixed;
    default:
      return true;
  }
}
export function performWork(s, key) {
  const b = s.setup;
  b[key] = true;
  switch (key) {
    case 'sample':
      s.prepared = s.params.sample;
      break;
    case 'dispense':
      s.amount += s.prepared;
      s.prepared = 0;
      b.sample = false;
      s.unmixed = s.water > 0;
      break;
    case 'waterDose':
      s.measured = s.params.waterDose;
      break;
    case 'dilute':
      s.water += s.measured;
      s.measured = 0;
      b.waterDose = false;
      s.unmixed = true;
      break;
    case 'stir':
      s.unmixed = false;
      break;
    case 'release':
      s.running = true;
      s.cycles = 0;
      s.elapsed = 0;
      break;
    case 'draw':
      s.swingSign = 1;
      s.swing = s.params.angle;
      s.cycles = 0;
      break;
    case 'stopWatch':
      s.running = false;
      s.swing = 0;
      b.draw = false;
      break;
    case 'resize':
      s.cycles = 0;
      s.elapsed = 0;
      break;
    case 'hang':
    case 'reload':
      b.hang = true;
      break;
    case 'unhang':
      b.hang = false;
      break;
    case 'inhale':
      s.inhaling = true;
      break;
    case 'exhale':
      s.inhaling = false;
      break;
    case 'lightOff':
      b.lightOn = false;
      break;
  }
  computeWork(s);
}
export function tickWork(s, dt) {
  if (s.id === 'pendulum') {
    s.elapsed += dt;
    s.cycles = Math.floor(s.elapsed / s.period);
    s.swing = (s.swingSign || 1) * s.params.angle * Math.cos((2 * Math.PI * s.elapsed) / s.period);
  }
}
