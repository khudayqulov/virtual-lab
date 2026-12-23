import { tr, labs } from '../core/Experiments.js';
import { t } from '../i18n/index.js';
import { icon } from './AppShell.js';
import { Storage } from '../core/Storage.js';

export const subjects = { chem: 'flask-conical', phys: 'atom', bio: 'leaf' };
export function notebookKey() {
  const session = Storage.getSession();
  return 'book_' + JSON.stringify([session?.name, session?.region, session?.school]);
}
export function freeLink(key, withName = false) {
  return `<a class="free-link" data-free="${key}" href="#/free?subject=${key}">${icon(withName ? subjects[key] : 'hand', 18)}${withName ? t('common.' + key) + ' · ' : ''}${tr('Erkin laboratoriya', 'Свободная лаборатория')}${icon('arrow-right', 16)}</a>`;
}
export function home(shell) {
  const book = Storage.get(notebookKey(), {});
  shell.app.innerHTML = `<section class="welcome">
 <div class="hero"><img class="explore" src="./assets/explore.webp" alt="" fetchpriority="high" width="1536" height="1024">
 <div class="intro">
 <h1>${tr('Tajriba qiling.', 'Пробуйте.')}<br><span>${tr('Kashf eting.', 'Открывайте.')}</span></h1>
 <p>${tr('Virtual laboratoriyada asboblarni o‘zingiz boshqaring va har bir o‘zgarishni kuzating.', 'Управляйте приборами в виртуальной лаборатории и наблюдайте за результатом каждого действия.')}</p>
 <div class="row hero-buttons"><a class="primary" href="#/catalog">${tr('Tajribalarni ko‘rish', 'Все опыты')}${icon('arrow-right', 20)}</a>
 <button id="how">${icon('circle-play', 21)}${tr('Qanday ishlaydi?', 'Как это работает?')}</button></div>
 </div></div>
 <div class="row split subjects-title"><h2>${tr('Fanni tanlang', 'Выберите предмет')}</h2>
 <a class="accent" href="#/catalog">${tr('Barcha tajribalar', 'Все опыты')}${icon('arrow-right', 17)}</a></div>
 <div class="subjects">${Object.entries(subjects)
   .map(([key, sym]) => {
     const list = labs.filter((l) => l.subject === key),
       n = list.filter((l) => book[l.id] && book[l.id].guided !== false).length;
     return `<div class="course-pair"><a class="course ${key}" href="#/catalog?subject=${key}"><i>${icon(sym, 23)}</i>
 <strong>${t('common.' + key)}</strong><span>${n ? tr(n + ' / ' + list.length + ' yakunlandi', 'Пройдено ' + n + ' из ' + list.length) : tr(list.length + ' ta tajriba', list.length + ' опыта')}</span>
 <b>${icon('arrow-up-right', 19)}</b></a>${freeLink(key)}</div>`;
   })
   .join('')}</div></section>`;
  shell.app.querySelector('#how').onclick = () =>
    shell.showModal(`<div class="modal"><h2>${tr('Birinchi tajribangiz', 'Ваш первый опыт')}</h2>
 ${[
   [
     'layout-grid',
     tr(
       'Fan ostidagi «Erkin laboratoriya»ni oching yoki fan kartasidan tayyor tajribani tanlang. «Tajribani boshlash»ni bosing.',
       'Откройте свободную лабораторию под карточкой или выберите готовый опыт. Нажмите «Начать опыт».',
     ),
   ],
   [
     'mouse-pointer-click',
     tr(
       'Erkin rejimda asbobni javondan stolga sudrang. Asbobni ishlatish uchun idish yoki model ustiga olib boring.',
       'В свободном режиме перетащите предмет с полки на стол. Для работы поднесите его к сосуду или модели.',
     ),
   ],
   [
     'notebook-pen',
     tr(
       'Erkin rejimni boshidan tanlashingiz mumkin. Oxirgi qadamdan keyin u o‘zi ochiladi. «Yangi sinov» orqali o‘lchovlarni daftarda solishtiring.',
       'Свободный режим доступен сразу и открывается автоматически после последнего шага. Нажмите «Новый опыт», чтобы сравнить измерения в журнале.',
     ),
   ],
 ]
   .map(([sym, text]) => `<div class="row accent">${icon(sym, 24)}<p>${text}</p></div>`)
   .join('')}
 <button class="primary" data-close>${tr('Tushunarli', 'Понятно')}</button></div>`);
}
