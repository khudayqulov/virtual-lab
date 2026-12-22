import { i18n, t } from './i18n/index.js';
import { Storage } from './core/Storage.js';
import { labs, tr } from './core/Experiments.js';
import { AppShell, icon, escape } from './ui/AppShell.js';
import { TeacherPanel } from './ui/TeacherPanel.js';
import { Laboratory } from './ui/Laboratory.js';

const shell = new AppShell();
const app = shell.app;
let active;
const tiers = { school: 'maktab', abit: 'abituriyent', stud: 'talaba' };

function catalog(tier, home) {
  app.innerHTML = `<section class="page">
    <h1>${home ? t('hero.t1') + ' ' + t('hero.t2') : t('nav.catalog')}</h1>
    ${home ? `<p>${t('hero.sub')}</p><a class="primary" href="#/lab">${t('hero.cta')}${icon('arrow-right')}</a>` : ''}
    <div class="filters"><a class="${!tier ? 'selected' : ''}" href="#/catalog">${tr('Barchasi', 'Все')}</a>
    ${Object.entries(tiers)
      .map(
        ([id, path]) =>
          `<a class="${tier === id ? 'selected' : ''}" href="#/${path}">${t('tiers.' + id)}</a>`,
      )
      .join('')}</div>
    <div class="catalog">${labs
      .filter((l) => !tier || l.tiers.includes(tier))
      .map(
        (l) => `
      <a class="panel" href="#/lab?id=${l.id}&tier=${tier || ''}" data-lab="${l.id}">
        <div class="row accent">${icon(l.icon, 25)}${t('common.' + l.subject)}</div>
        <h2>${tr(...l.name)}</h2><div class="row split"><code>${l.formula}</code>${icon('arrow-right')}</div>
      </a>`,
      )
      .join('')}</div></section>`;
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
  ${task ? '' : `<h2>${t('profile.history')} · ${history.length}</h2>${table(history)}`}</section>`;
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

function route(languageChange = false) {
  const url = new URL(location.hash.slice(1) || '/lab', location.href);
  const [, page, code] = url.pathname.split('/');
  const tier = Object.keys(tiers).find((k) => tiers[k] === page);
  const key = tier || page === 'home' ? 'catalog' : page;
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
  switch (page) {
    case 'lab': {
      const lab = labs.find((l) => l.id === params.get('id')) || labs[0];
      const task = Storage.getTaskByCode(params.get('assignment'));
      active = new Laboratory(shell, lab, tiers[params.get('tier')] || 'catalog', task);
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
      catalog(tier, page === 'home');
  }
}
await i18n.init();
document.querySelector('#loading').remove();
i18n.subscribe(() => route(true));
window.addEventListener('hashchange', () => route());
route();
