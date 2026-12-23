import { i18n, t } from './i18n/index.js';
import { Storage } from './core/Storage.js';
import { labs, tr } from './core/Experiments.js';
import { AppShell, icon, escape } from './ui/AppShell.js';
import { TeacherPanel } from './ui/TeacherPanel.js';
import { home, subjects, notebookKey, freeLink } from './ui/Home.js';
let navigation = 0;

const shell = new AppShell();
const app = shell.app;
let active;
const tiers = { school: 'maktab', abit: 'abituriyent', stud: 'talaba' };

function catalog(tier, subject) {
  const selected = subject ? '?subject=' + subject : '';
  app.innerHTML = `<section class="page">
    <h1>${subject ? t('common.' + subject) : t('nav.catalog')}</h1>
    <div class="filters topics">${['', ...Object.keys(subjects)].map((k) => `<a class="${k === subject ? 'selected' : ''}" href="#/${tiers[tier] || 'catalog'}${k ? '?subject=' + k : ''}">${k ? icon(subjects[k]) + t('common.' + k) : tr('Barcha fanlar', 'Все предметы')}</a>`).join('')}</div>
    <div class="filters"><a class="${!tier ? 'selected' : ''}" href="#/catalog${selected}">${tr('Barchasi', 'Все')}</a>
    ${Object.entries(tiers)
      .map(
        ([id, path]) =>
          `<a class="${tier === id ? 'selected' : ''}" href="#/${path}${selected}">${t('tiers.' + id)}</a>`,
      )
      .join('')}</div>
    <div class="room-links">${(subject ? [subject] : Object.keys(subjects)).map((k) => freeLink(k, true)).join('')}</div>
    <div class="catalog">${
      labs
        .filter((l) => (!subject || l.subject === subject) && (!tier || l.tiers.includes(tier)))
        .map(
          (l) => `
      <a class="panel" href="#/lab?id=${l.id}&tier=${tier || ''}&subject=${subject}" data-lab="${l.id}">
        <div class="row accent">${icon(l.icon, 25)}${t('common.' + l.subject)}</div>
        <h2>${tr(...l.name)}</h2><div class="row split"><code>${l.formula}</code>${icon('arrow-right')}</div>
      </a>`,
        )
        .join('') ||
      `<p>${tr('Bu bosqichda tajriba yo‘q.', 'На этом уровне пока нет опытов.')}</p><a href="#/catalog${selected}">${tr('Barcha bosqichlar', 'Все уровни')}</a>`
    }</div></section>`;
}

function journal() {
  const book = Storage.get(notebookKey(), {});
  const done = labs.filter((l) => book[l.id]);
  if (!done.length) return '';
  return `<section class="page journal-history">
 <h2>${icon('notebook-pen')}${tr('Kuzatuv daftari', 'Журнал наблюдений')} · ${done.length} / ${labs.length}</h2>
 <p>${tr('Har bir tajribaning oxirgi natijasi shu brauzerda saqlanadi.', 'Здесь сохранён последний результат каждого опыта в этом браузере.')}</p>
 ${done
   .map((l) => {
     const entry = book[l.id];
     return `<details class="panel"><summary>${tr(...l.name)} <small>${Storage.formatDate(entry.date)}</small></summary>
 <ol>${entry.log.map((row) => `<li>${escape(row.values)}</li>`).join('')}</ol>
 ${l.id === 'frog-anatomy' && entry.guided !== false ? `<p>${tr('4 ta qatlam, 11 ta tuzilma', '4 слоя, 11 структур')}</p>` : ''}
 <a class="accent" href="#/lab?id=${l.id}">${icon('rotate-ccw')}${tr('Qayta bajarish', 'Повторить опыт')}</a></details>`;
   })
   .join('')}</section>`;
}
function student(task) {
  const session = Storage.getSession();
  const name = session?.name || t('profile.guest');
  const history = Storage.getResults().filter(
    (r) => r.name === name || (!session && ['Mehmon', 'Гость'].includes(r.name)),
  );
  app.innerHTML = `<section class="page"><h1>${task ? escape(task.title) : t('profile.title')}</h1>
  <form class="panel account">
    ${['name', 'region', 'school'].map((key) => `<label>${t('profile.' + key)}<input name="${key}" maxlength="65" value="${escape(session?.[key])}" ${key === 'name' ? 'required' : ''}></label>`).join('')}
    <button class="primary">${task ? t('hero.cta') : tr('Saqlash', 'Сохранить')}</button>
    ${!task && session ? `<button type="button" id="logout">${t('nav.logout')}</button>` : ''}
  </form>
  ${task ? '' : `${journal()}<h2>${t('profile.history')} · ${history.length}</h2>${table(history)}`}</section>`;
  app.querySelector('form').onsubmit = (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target));
    data.name = data.name.trim();
    if (!data.name) return;
    Storage.setSession({ ...data, assignment: task?.code });
    if (task) location.hash = '#/lab?id=' + task.labSlug + '&assignment=' + task.code;
    else {
      shell.showToast(t('teacher.saved'));
      student();
    }
  };
  const logout = app.querySelector('#logout');
  if (logout)
    logout.onclick = () => {
      Storage.clearSession();
      student();
    };
}
function table(results) {
  return `<div class="panel table-wrap"><table><thead><tr>
    <th>#</th><th>${t('profile.name')}</th><th>${t('profile.school')}</th><th>${t('teacher.date')}</th><th>${t('teacher.score')}</th>
    </tr></thead><tbody>${results.map((r, i) => `<tr><td>${i + 1}</td><td>${escape(r.name)}</td><td>${escape(r.school || '—')}</td><td>${Storage.formatDate(r.createdAt)}</td><td class="accent">${Number(r.score)}</td></tr>`).join('')}</tbody></table></div>`;
}

async function route(languageChange = false) {
  const current = ++navigation;
  const url = new URL(location.hash.slice(1) || '/home', location.href);
  const [, page, code] = url.pathname.split('/');
  const tier = Object.keys(tiers).find((k) => tiers[k] === page);
  const key = tier || page === 'lab' || page === 'free' ? 'catalog' : page || 'home';
  document.body.classList.toggle('landing', key === 'home');
  document.title = 'VirtualLab';
  shell.renderNav(key);
  if (languageChange && active) {
    active.translate();
    return;
  }
  active?.dispose();
  active = null;
  shell.hideModal();
  app.replaceChildren();
  window.scrollTo(0, 0);
  const params = url.searchParams;
  const subject = Object.hasOwn(subjects, params.get('subject')) ? params.get('subject') : '';
  switch (page) {
    case '':
    case 'home':
      home(shell);
      break;
    case 'free': {
      if (!subject) return catalog(null, '');
      app.textContent = tr('Laboratoriya tayyorlanmoqda…', 'Подготовка лаборатории…');
      const { FreeLab } = await import('./ui/FreeLab.js');
      if (current !== navigation) return;
      active = new FreeLab(shell, subject);
      active.mount();
      break;
    }
    case 'lab': {
      const lab = labs.find((l) => l.id === params.get('id'));
      if (!lab) return catalog(null, subject);
      app.textContent = tr('Sahna tayyorlanmoqda…', 'Загрузка сцены…');
      const { Laboratory } = await import('./ui/Laboratory.js');
      if (current !== navigation) return;
      const task = Storage.getTaskByCode(params.get('assignment'));
      active = new Laboratory(
        shell,
        lab,
        (Object.hasOwn(tiers, params.get('tier')) ? tiers[params.get('tier')] : 'catalog') +
          (subject ? '?subject=' + subject : ''),
        task,
      );
      active.mount();
      break;
    }
    case 'join': {
      const task = Storage.getTaskByCode(code || params.get('id') || 'DEMO01');
      if (task) student(task);
      else app.textContent = tr('Vazifa topilmadi', 'Задание не найдено');
      break;
    }
    case 'teacher': {
      const teacher = new TeacherPanel(shell);
      teacher.render();
      app.append(teacher.element);
      break;
    }
    case 'rating':
      app.innerHTML = `<section class="page"><h1>${t('rating.title')}</h1>${table(
        Storage.getResults()
          .sort((a, b) => b.score - a.score)
          .slice(0, 50),
      )}</section>`;
      break;
    case 'profile':
      student();
      break;
    default:
      catalog(tier, subject);
  }
}
await i18n.init();
document.querySelector('#loading').remove();
i18n.subscribe(() => route(true));
window.addEventListener('hashchange', () => route());
route();
