import { tr, measurements, titrationPH } from './Experiments.js';
import { isWorkshop, workSteps, workAllowed, performWork, findings } from './Workshop.js';
import { layers, anatomyParts } from '../graphics/Anatomy.js';

const action = (key, label, prompt, target, duration = 0, keys = []) => ({
  key,
  label,
  prompt,
  target,
  duration,
  keys,
});
const choose = (prompt, answers, correct, hint) => ({ key: 'choose', prompt, answers, correct, hint });
const change = () => [
  tr('Kamayadi', 'Уменьшится'),
  tr('Ortadi', 'Увеличится'),
  tr('O‘zgarmaydi', 'Не изменится'),
];
const record = (prompt, keys = []) =>
  action('record', tr('Daftarga yozish', 'Записать в журнал'), prompt, null, 0, keys);
const look = (part, prompt) => ({ key: 'find', part, prompt });
const reveal = (n) =>
  action('layer', layers()[n], tr('Keyingi qatlamni oching.', 'Откройте следующий слой.'), null, 0.85);
const power = (label, prompt, keys) => action('power', label, prompt, [2, 0.42, 0.3], 0.55, keys);
export function protocol(s) {
  const protect = action(
    'protect',
    tr('Himoyani tekshirish', 'Проверить защиту'),
    tr(
      'Ko‘zoynak, qo‘lqop va xalatni tanlang. Bu tajribani faqat virtual laboratoriyada bajaring.',
      'Наденьте очки, перчатки и халат. Проводите этот опыт только в виртуальной лаборатории.',
    ),
  );
  const indicator = action(
    'indicator',
    tr('Indikator tomizish', 'Добавить индикатор'),
    tr(
      'Pipetkadan indikator tomizing. Eritmaning dastlabki rangiga e’tibor bering.',
      'Добавьте индикатор пипеткой. Запомните исходный цвет раствора.',
    ),
    [1.68, 0.16, 0.58],
    1.8,
  );

  if (isWorkshop(s.id)) return workSteps(s, { action, protect, record, choose, change });
  switch (s.id) {
    case 'sodium-water':
      return [
        protect,
        action(
          'fill',
          tr('Suv quyish', 'Налить воду'),
          tr(
            'Suv hajmi va haroratini belgilang. Stakanni belgilangan chiziqqacha to‘ldiring.',
            'Задайте объём и температуру воды. Наполните стакан до отметки.',
          ),
          [0, 1.35, 0],
          2,
          ['water', 'temp'],
        ),
        indicator,
        action(
          'cut',
          tr('Skalpel bilan kesish', 'Отрезать скальпелем'),
          tr(
            'Virtual namunaga massa tanlang va patnisdagi bo‘lakni skalpel bilan ajrating.',
            'Укажите массу виртуального образца и отделите кусочек скальпелем.',
          ),
          [2.05, 0.09, 1.5],
          1.85,
          ['mass'],
        ),
        action(
          'take',
          tr('Pinset bilan olish', 'Взять пинцетом'),
          tr('Pinsetni tanlang va ajratilgan namunani ushlang.', 'Выберите пинцет и захватите образец.'),
          [2.28, 0.1, 1.05],
          1.45,
        ),
        action(
          'lift',
          tr('Namunani ko‘chirish', 'Перенести образец'),
          tr('Pinsetni stakan ustiga olib boring.', 'Переместите пинцет над стаканом.'),
          [-1.61, 0.17, 1.25],
          1.65,
        ),
        choose(
          tr('Reaksiya boshlanganda pH qanday o‘zgaradi?', 'Как изменится pH после начала реакции?'),
          change(),
          1,
          tr('NaOH ishqor. Uning eritmasida pH 7 dan katta.', 'NaOH — щёлочь. У её раствора pH выше 7.'),
        ),
        action(
          'drop',
          tr('Namunani qo‘yib yuborish', 'Отпустить образец'),
          tr(
            'Namunani qo‘yib yuboring. Pufakchalar, rang va haroratni kuzating.',
            'Отпустите образец. Наблюдайте за пузырьками, цветом и температурой.',
          ),
          [0, 1.65, 0.15],
          0.68,
        ),
        record(
          tr(
            'Reaksiya tugagach harorat, pH va ajralgan gaz hajmini daftarga yozing.',
            'После реакции запишите температуру, pH и объём выделившегося газа.',
          ),
        ),
      ];
    case 'titration':
      return [
        protect,
        action(
          'fill',
          tr('25 mL HCl o‘lchash', 'Отмерить 25 мл HCl'),
          tr(
            'HCl konsentratsiyasini tanlang va 25 mL eritmani stakanga quying.',
            'Выберите концентрацию HCl и отмерьте 25 мл раствора.',
          ),
          [0, 1.1, 0],
          1.8,
          ['acid'],
        ),
        indicator,
        action(
          'burette',
          tr('Byuretkani to‘ldirish', 'Заполнить бюретку'),
          tr(
            'NaOH konsentratsiyasini tanlang. Byuretkani nol belgisigacha to‘ldiring.',
            'Выберите концентрацию NaOH и заполните бюретку до нулевой отметки.',
          ),
          [-0.16, 3.24, -0.42],
          1.5,
          ['base'],
        ),
        choose(
          tr(
            'Kuchli kislota va kuchli asos 25 °C da to‘liq neytrallanganda pH nechaga teng?',
            'Каков pH при полной нейтрализации сильной кислоты сильным основанием при 25 °C?',
          ),
          ['1', '7', '13'],
          1,
          tr('Suvda H⁺ va OH⁻ miqdorlari tenglashadi.', 'Концентрации H⁺ и OH⁻ становятся равными.'),
        ),
        action(
          'dose',
          tr('Jo‘mrakni ochish', 'Открыть кран'),
          tr(
            'NaOH ni bo‘lib qo‘shing. Ekvivalent hajmga yaqinlashganda porsiyani kamaytiring.',
            'Добавляйте NaOH порциями. Ближе к точке эквивалентности уменьшите порцию.',
          ),
          [-0.16, 2.46, -0.42],
          1.04,
          ['dose'],
        ),
        action(
          'mix',
          tr('Aralashtirish', 'Перемешать'),
          tr(
            'Eritmani shisha tayoqcha bilan aralashtiring. Keyin yangi pH ni o‘lchang.',
            'Перемешайте раствор стеклянной палочкой, затем измерьте pH.',
          ),
          [0.24, 0.76, 0.15],
          1.35,
        ),
        action(
          'measure',
          tr('pH ni o‘lchash', 'Измерить pH'),
          tr(
            'pH metrni eritmaga tushiring. Ko‘rsatkich grafikda saqlanadi.',
            'Опустите pH-метр в раствор. Значение появится на графике.',
          ),
          [0.28, 1.39, 0.2],
          1.15,
        ),
        choose(
          tr(
            'Ekvivalentlik nuqtasida qaysi miqdorlar tenglashadi?',
            'Что сравнялось в точке эквивалентности?',
          ),
          [
            tr('Eritma hajmlari', 'Объёмы растворов'),
            tr('HCl va NaOH modda miqdorlari', 'Количества вещества HCl и NaOH'),
          ],
          1,
          tr(
            'Tenglamada har bir mol HCl bir mol NaOH bilan reaksiyaga kirishadi.',
            'На один моль HCl приходится один моль NaOH.',
          ),
        ),
      ];
    case 'ohms-law':
      return [
        action(
          'positive',
          tr('Qizil simni tanlash', 'Выбрать красный провод'),
          tr(
            'Manba o‘chiq. Qizil simning bir uchini musbat (+) qutbga ulang.',
            'Источник выключен. Подключите красный провод к плюсу (+).',
          ),
          [-2.04, 0.39, 0.18],
          0.65,
        ),
        action(
          'red',
          tr('Lampaga ulash', 'Подключить к лампе'),
          tr(
            'Ikkinchi uchini lampa tagidagi qizil kontaktga ulang.',
            'Присоедините второй конец к красному контакту лампы.',
          ),
          [-1.78, 0.1, 1.12],
          0.95,
        ),
        action(
          'negative',
          tr('Qora simni tanlash', 'Выбрать чёрный провод'),
          tr(
            'Manbaning manfiy (−) qutbiga qora simni ulang.',
            'Подключите чёрный провод к минусу (−) источника.',
          ),
          [-2.92, 0.39, 0.18],
          0.65,
        ),
        action(
          'black',
          tr('Ikkinchi kontaktga ulash', 'Подключить второй контакт'),
          tr(
            'Qora simni lampaning bo‘sh kontaktiga ulang.',
            'Присоедините чёрный провод к свободному контакту.',
          ),
          [-2.77, 0.1, 1.12],
          0.95,
        ),
        power(
          tr('Tokni yoqish', 'Включить питание'),
          tr(
            'Kuchlanish va qarshilikni sozlang, so‘ng kalitni yoping.',
            'Настройте напряжение и сопротивление, затем замкните ключ.',
          ),
          ['volts', 'ohms'],
        ),
        record(
          tr(
            'Birinchi o‘lchovdagi tok va quvvatni yozing.',
            'Запишите силу тока и мощность первого измерения.',
          ),
        ),
        choose(
          tr(
            'Qarshilik o‘zgarmasa, kuchlanish oshganda tok nima qiladi?',
            'Как изменится ток при росте напряжения и постоянном сопротивлении?',
          ),
          change(),
          1,
          tr('I = U / R. Kuchlanish suratda turibdi.', 'I = U / R. Напряжение в числителе.'),
        ),
        record(
          tr(
            'Kuchlanishni o‘zgartiring. Yorqinlikni solishtirib, qayta o‘lchang.',
            'Измените напряжение. Сравните яркость и запишите новые значения.',
          ),
          ['volts'],
        ),
        power(
          tr('Tokni o‘chirish', 'Отключить питание'),
          tr('Ikki natijani solishtiring va zanjirni uzing.', 'Сравните результаты и разомкните цепь.'),
        ),
      ];
    case 'gas-pressure':
      return [
        action(
          'charge',
          tr('Gaz kiritish', 'Подать газ'),
          tr(
            'Silindrga 1 mol azot kiriting. Nuqtalar molekulalar harakatini ifodalaydi.',
            'Подайте 1 моль азота в цилиндр. Точки показывают движение молекул.',
          ),
          [0, 0.35, 1.32],
          1.6,
        ),
        action(
          'seal',
          tr('Porshenni o‘rnatish', 'Установить поршень'),
          tr(
            'Porshenni 10 L belgisiga tushiring. Harorat 300 K bo‘lib qoladi.',
            'Опустите поршень до 10 л. Температура останется равной 300 К.',
          ),
          [0, 2.85, 0],
          1.35,
        ),
        record(tr('Boshlang‘ich bosimni yozing.', 'Запишите начальное давление.')),
        choose(
          tr(
            'Doimiy haroratda gazni siqsangiz, bosim qanday o‘zgaradi?',
            'Как изменится давление при сжатии газа при постоянной температуре?',
          ),
          change(),
          1,
          tr(
            'Hajm kamayganda molekulalar devorga tez-tez uriladi.',
            'В меньшем объёме молекулы чаще ударяются о стенки.',
          ),
        ),
        record(
          tr(
            'Porshenni pastga sudrang yoki hajmni 10 L dan kamaytiring. Bosimni yozing.',
            'Потяните поршень вниз или уменьшите объём ниже 10 л. Запишите давление.',
          ),
          ['litres'],
        ),
        record(
          tr(
            'Endi hajmni o‘zgartirmay gazni 300 K dan yuqori qizdiring. Tezlikni solishtiring.',
            'При том же объёме нагрейте газ выше 300 К. Сравните скорости.',
          ),
          ['kelvin'],
        ),
      ];
    case 'human-heart':
      return [
        look(
          0,
          tr(
            'Tanadan qaytgan qon qaysi bo‘lmachaga kiradi? Rasmda belgini tanlang.',
            'В какое предсердие поступает кровь из тела? Выберите метку.',
          ),
        ),
        look(
          1,
          tr(
            'Qonni o‘pkaga haydaydigan qorinchani toping.',
            'Покажите желудочек, который направляет кровь в лёгкие.',
          ),
        ),
        look(
          2,
          tr(
            'O‘pkadan kislorodga boy qon qaysi bo‘lmachaga keladi?',
            'В какое предсердие из лёгких приходит кровь, богатая кислородом?',
          ),
        ),
        look(
          3,
          tr(
            'Qonni aortaga haydaydigan qalin devorli qorinchani toping.',
            'Найдите толстостенный желудочек, выталкивающий кровь в аорту.',
          ),
        ),
        action(
          'start',
          tr('Pulsni kuzatish', 'Наблюдать пульс'),
          tr(
            'Qon oqimini ishga tushiring va EKG chizig‘ini kuzating.',
            'Запустите кровоток и проследите за кривой ЭКГ.',
          ),
        ),
        record(
          tr('Tinch holatdagi minutlik qon hajmini yozing.', 'Запишите минутный объём крови в покое.'),
        ),
        record(
          tr(
            'Jismoniy yuklamani modellashtiring. Pulsni 100 yoki undan yuqoriga ko‘taring.',
            'Смоделируйте нагрузку. Увеличьте пульс до 100 или выше.',
          ),
          ['bpm'],
        ),
        choose(
          tr(
            'Zarba hajmi o‘zgarmasa, puls ortganda minutlik qon hajmi nima qiladi?',
            'Как меняется минутный объём при росте пульса и постоянном ударном объёме?',
          ),
          change(),
          1,
          tr('Bir daqiqada ko‘proq zarba bo‘ladi.', 'За минуту происходит больше сокращений.'),
        ),
      ];
    case 'frog-anatomy':
      return [
        look(1, tr('Harakatni sezadigan a’zoni toping.', 'Найдите орган, замечающий движение.')),
        look(
          0,
          tr(
            'Gaz almashinuvida qatnashadigan nam qoplamani ko‘rsating.',
            'Покажите влажный покров, участвующий в газообмене.',
          ),
        ),
        reveal(1),
        look(
          1,
          tr('Sakrashga yordam beradigan mushaklarni toping.', 'Покажите мышцы, помогающие прыгать.'),
        ),
        look(0, tr('Qorin mushaklarini toping.', 'Найдите мышцы живота.')),
        reveal(2),
        look(0, tr('Uch kamerali yurakni toping.', 'Найдите трёхкамерное сердце.')),
        look(1, tr('O‘pkani ko‘rsating.', 'Покажите лёгкое.')),
        look(
          2,
          tr(
            'O‘t suyuqligini ishlab chiqaradigan a’zoni toping.',
            'Найдите орган, вырабатывающий желчь.',
          ),
        ),
        look(
          3,
          tr(
            'Oziq moddalar so‘riladigan a’zoni toping.',
            'Найдите орган, в котором всасываются питательные вещества.',
          ),
        ),
        reveal(3),
        look(
          2,
          tr('Bosh miyani himoya qiluvchi suyakni toping.', 'Найдите кость, защищающую головной мозг.'),
        ),
        look(0, tr('Umurtqa pog‘onasini belgilang.', 'Отметьте позвоночник.')),
        look(1, tr('Son suyagini belgilang.', 'Отметьте бедренную кость.')),
        choose(
          tr('Qurbaqa yuragida nechta qorincha bor?', 'Сколько желудочков в сердце лягушки?'),
          ['1', '2', '3'],
          0,
          tr('Ikki bo‘lmacha va jami uchta kamera bor.', 'Из трёх камер две — предсердия.'),
        ),
      ];
  }
}
export function allowed(s, a) {
  if (!a || s.motion || s.broke || s.expired || s.phase === 'react') return false;
  if (a.key === 'protect') return Object.values(s.safety).every(Boolean);
  if (isWorkshop(s.id)) return workAllowed(s, a.key);
  if (s.id === 'sodium-water' && a.key === 'record') return s.phase === 'done';
  if (a.key === 'record' && a.keys.length) {
    const k = a.keys[0],
      v = s.params[k];
    return k === 'litres'
      ? v < 10
      : k === 'kelvin'
        ? v > 300
        : k === 'bpm'
          ? v >= 100
          : v !== s.log[0].volts;
  }
  return true;
}
export function note(s) {
  if (s.id === 'frog-anatomy') {
    if (s.part != null)
      s.log.push({ values: layers()[s.layer] + ' · ' + anatomyParts(s)[s.part].join(' · ') });
    return;
  }
  const values = measurements(s)
    .slice(0, s.id === 'titration' ? 2 : 3)
    .map(([, v, u]) => Number(v.toFixed(2)) + (u ? ' ' + u : ''));
  if (s.id === 'spring') values.unshift(s.params.stiffness + ' N/m');
  if (s.id === 'filtration') values.unshift(s.params.pore + ' µm');
  if (s.id === 'pendulum') values.push(s.params.gravity + ' m/s²');
  if (s.id === 'gas-pressure') values.unshift(s.params.litres + ' L');
  if (s.id === 'titration' || s.id === 'sodium-water') values[1] = 'pH ' + values[1];
  if (s.id === 'ohms-law') values.unshift(s.params.ohms + ' Ω');
  s.log.push({
    length: s.params.length,
    weight: s.params.weight,
    volts: s.params.volts,
    values: values.join(' · '),
  });
}
export function commit(s, key, answer) {
  const current = protocol(s)[s.step];
  if (!allowed(s, current) || key !== current.key) return;
  if (key === 'choose' && answer !== current.correct) return;
  if (key === 'find') {
    if (answer !== current.part) return;
    s.part = answer;
    s.seen.push(answer);
  }
  perform(s, key);
  if (key === 'measure' && s.volume + 1e-8 < s.equivalent) {
    s.step = protocol(s).findIndex((task) => task.key === 'dose');
    const rest = s.equivalent - s.volume;
    if (rest < s.params.dose) s.params.dose = Math.max(0.1, Math.floor(rest * 10 + 1e-7) / 10);
    return;
  }
  s.step++;
}
export function perform(s, key) {
  if (key === 'record') return note(s);
  if (key === 'protect') {
    s.protected = true;
    return;
  }
  if (isWorkshop(s.id)) return performWork(s, key);
  if (Object.hasOwn(s.cables, key)) {
    s.cables[key] = true;
    return;
  }
  switch (key) {
    case 'fill':
      s.filled = true;
      break;
    case 'indicator':
      if (!s.addIndicator) s.indicated = true;
      else if (s.params.indicator !== 'none') s.addIndicator(s.params.indicator);
      break;
    case 'cut':
      s.cut();
      break;
    case 'take':
      s.take('forceps');
      break;
    case 'lift':
      s.lifted = true;
      break;
    case 'drop':
      if (s.drop() !== 'ok') return;
      break;
    case 'burette':
      s.loaded = true;
      break;
    case 'dose':
      s.pending = Math.min(s.params.dose, 50 - s.volume);
      break;
    case 'mix':
      s.mixed = true;
      s.pink = titrationPH(s.params, s.volume + s.pending) > 8.2;
      break;
    case 'measure':
      s.volume = +(s.volume + s.pending).toFixed(2);
      s.pending = 0;
      s.mixed = false;
      s.compute();
      note(s);

      break;
    case 'layer':
      s.layer++;
      s.part = null;
      s.seen = [];
      break;
    case 'power':
    case 'start':
      s.act();
      break;
    case 'charge':
      s.charged = true;
      break;
    case 'seal':
      s.sealed = true;
      s.act();
      break;
  }
}
export function conclusion(s) {
  if (isWorkshop(s.id)) return tr(...findings[s.id]);
  switch (s.id) {
    case 'sodium-water':
      return tr(
        'NaOH hosil bo‘ldi. Pufakchalardagi gaz vodorod.',
        'Образовалась щёлочь NaOH. Газ в пузырьках — водород.',
      );
    case 'titration':
      return (
        tr('Nazariy ekvivalent hajm ', 'Расчётный объём ') +
        s.equivalent.toFixed(2) +
        ' mL. ' +
        (s.pink
          ? tr(
              'NaOH ortib qoldi va fenolftalein pushti tusga kirdi.',
              'Избыток NaOH окрасил фенолфталеин в розовый цвет.',
            )
          : tr(
              'Fenolftalein pH 8,2 dan yuqorida pushti rangga kiradi.',
              'Фенолфталеин розовеет при pH выше 8,2.',
            ))
      );
    case 'ohms-law':
      return tr(
        'O‘zgarmas qarshilikda tok kuchlanishga to‘g‘ri proporsional.',
        'При постоянном сопротивлении ток прямо пропорционален напряжению.',
      );
    case 'gas-pressure':
      return tr(
        'Gaz siqilganda va doimiy hajmda qizdirilganda bosim ortadi.',
        'При сжатии и при нагреве в постоянном объёме давление растёт.',
      );
    case 'human-heart':
      return tr(
        'Minutlik qon hajmi puls bilan zarba hajmining ko‘paytmasiga teng.',
        'Минутный объём равен произведению пульса и ударного объёма.',
      );
    default:
      return tr(
        'Siz 4 qatlamda 11 ta tuzilmani topdingiz. Endi ularni qayta ko‘rishingiz mumkin.',
        'Вы нашли 11 структур в четырёх слоях. Теперь их можно изучать свободно.',
      );
  }
}
