import { i18n, t } from '../i18n/index.js';
import { tr } from '../core/Experiments.js';
import { audio } from '../core/AudioEngine.js';

export function icon(name, size = 19) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><use href="./assets/icons.svg#${name}"/></svg>`;
}
export function escape(value) {
  const div = document.createElement('div');
  div.textContent = String(value ?? '');
  return div.innerHTML.replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}
export const button = (id, symbol, title) =>
  `<button class="icon" id="${id}" aria-label="${title}" title="${title}">${icon(symbol)}</button>`;

export class AppShell {
  constructor() {
    this.app = document.querySelector('#app');
    this.nav = document.querySelector('#nav');
    this.modal = document.querySelector('dialog');
    this.toasts = document.querySelector('#toasts');
    this.modal.oncancel = (e) => {
      e.preventDefault();
      this.hideModal();
    };
    this.modal.onclick = (e) => {
      if (e.target === this.modal) this.hideModal();
    };
  }
  renderNav(route) {
    const menu = [
      ['lab', 'flask-conical', tr('Laboratoriya', 'Лаборатория')],
      ['catalog', 'layout-grid', t('nav.catalog')],
      ['rating', 'trophy', t('nav.rating')],
      ['teacher', 'graduation-cap', t('nav.teacher')],
    ];
    document.documentElement.lang = i18n.locale;
    this.nav.innerHTML = `<div class="wrap nav-inner">
      <a class="brand" href="#/home"><img src="./icon.svg" width="35" height="35" alt="">Virtual<span>Lab</span></a>
      <nav>${menu.map(([id, symbol, name]) => `<a href="#/${id}" ${id === route ? 'aria-current="page"' : ''}>${icon(symbol)}${name}</a>`).join('')}</nav>
      <div class="tools">
        ${button('sound-toggle', audio.muted ? 'volume-x' : 'volume-2', t(audio.muted ? 'common.soundOff' : 'common.soundOn'))}
        <label class="language">${icon('globe', 17)}<select id="lang" aria-label="Til / Язык"><option value="uz">UZ</option><option value="ru">RU</option></select>${icon('chevron-down', 14)}</label>
        <a class="avatar" href="#/profile" aria-label="${t('nav.profile')}">${icon('user-round', 20)}</a>
      </div></div>`;
    const language = this.nav.querySelector('select');
    language.value = i18n.locale;
    language.onchange = () => i18n.setLocale(language.value);
    this.nav.querySelector('#sound-toggle').onclick = () => {
      audio.setMuted(!audio.muted);
      if (!audio.muted) audio.play('click');
      this.renderNav(route);
    };
  }
  showToast(msg, type = 'success', action) {
    const div = document.createElement('div');
    div.className = 'toast ' + type;
    div.textContent = msg;
    if (action) {
      const btn = document.createElement('button');
      btn.textContent = action.label;
      btn.onclick = () => {
        div.remove();
        action.fn();
      };
      div.append(btn);
    }
    this.toasts.append(div);
    setTimeout(() => div.remove(), action ? 7800 : 3200);
  }
  getModalElement() {
    return this.modal;
  }
  showModal(html) {
    this.hideModal();
    this.modal.innerHTML = html;
    this.modal.showModal();
    this.modal.querySelectorAll('[data-close]').forEach((el) => (el.onclick = () => this.hideModal()));
    return new Promise((resolve) => (this.resolve = resolve));
  }
  hideModal(result = null) {
    this.modal.close();
    this.modal.replaceChildren();
    this.resolve?.(result);
    this.resolve = null;
  }
}
