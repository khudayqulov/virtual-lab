/**
 * TeacherPanel — Teacher dashboard: create assignments, view results
 */
import { escape, icon } from './AppShell.js';
import { tr } from '../core/Experiments.js';
import { t } from '../i18n/index.js';
import { Storage } from '../core/Storage.js';

export class TeacherPanel {
  constructor(appShell) {
    this.appShell = appShell;

    this.teacherName = '';
    this.activeTab = 'assignments';
  }

  render() {
    this.element = document.createElement('div');
    this.element.className = 'page';
    const auth = Storage.getTeacherAuth();
    if (auth?.name) this.enter(auth.name);
    else {
      this.element.innerHTML = `<h1>${t('teacher.title')}</h1>
      <p>${tr('Demo rejimi. Vazifalar va natijalar shu brauzerda saqlanadi.', 'Деморежим. Задания и результаты хранятся в этом браузере.')}</p>
      <button id="btn-teacher-login" class="primary">${t('common.demoT')} · Nodira Rahimova</button>`;
      this.element.querySelector('button').onclick = () => {
        Storage.setTeacherAuth({ name: 'Nodira Rahimova' });
        this.enter('Nodira Rahimova');
      };
    }
    return this.element;
  }
  enter(name) {
    this.teacherName = name;
    this.element.innerHTML = this.getHTML();
    this.bindEvents();
    this.refresh();
    this.element.querySelector('#teacher-exit').onclick = () => {
      Storage.clearTeacherAuth();
      location.hash = '#/catalog';
    };
  }

  getHTML() {
    return `
      <div class="page-header">
        <div class="row split"><h1>${t('teacher.title')}</h1><button id="teacher-exit">${t('nav.logout')}</button></div>
        <p class="page-subtitle">${t('teacher.sub')}</p>
      </div>

      <div class="teacher-tabs" role="tablist">
        <button role="tab" aria-selected="true" data-tab="assignments">${t('teacher.assignments')}</button>
        <button role="tab" aria-selected="false" data-tab="results">${t('teacher.results')}</button>
      </div>

      <div id="tab-assignments" role="tabpanel">
        ${this.getAssignmentsHTML()}
      </div>

      <div id="tab-results" role="tabpanel" hidden>
        ${this.getResultsHTML()}
      </div>
    `;
  }

  getAssignmentsHTML() {
    return `
      <div class="panel assignment-form" style="max-width:500px;margin-bottom:24px">
        <h4 style="margin-bottom:16px">${t('teacher.newAssign')}</h4>
        <div class="form-group">
          <label class="form-label">${t('teacher.code')}</label>
          <input type="text" class="form-input" id="assign-code" maxlength="6" placeholder="DEMO01" style="text-transform:uppercase">
        </div>
        <div class="form-group">
          <label class="form-label">${t('teacher.titleLabel')}</label>
          <input type="text" class="form-input" id="assign-title" placeholder="${t('teacher.newAssign')}: Natriy va suv">
        </div>
        <div class="form-group">
          <label class="form-label">${t('teacher.mode')}</label>
          <select class="form-select" id="assign-mode">
            <option value="free">${t('common.free')}</option>
            <option value="exam" selected>${t('common.exam')}</option>
          </select>
        </div>
        <button class="btn btn-primary" id="btn-create-assign" style="width:100%;margin-top:8px">${t('teacher.create')}</button>
      </div>

      <div class="panel">
        <h4>${t('teacher.assignments')}</h4>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${t('teacher.code')}</th>
                <th>${t('teacher.titleLabel')}</th>
                <th>${t('teacher.mode')}</th>
                <th>${t('teacher.date')}</th>
                <th>${t('teacher.delete')}</th>
              </tr>
            </thead>
            <tbody id="assignments-body"></tbody>
          </table>
        </div>
      </div>
    `;
  }

  getResultsHTML() {
    return `
      <div class="panel">
        <h4>${t('teacher.results')}</h4>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>${t('teacher.student')}</th>
                <th>${t('teacher.school')}</th>
                <th>${t('teacher.score')}</th>
                <th>${t('teacher.code')}</th>
                <th>${t('teacher.date')}</th>
                <th>${t('teacher.delete')}</th>
              </tr>
            </thead>
            <tbody id="results-body"></tbody>
          </table>
        </div>
      </div>
    `;
  }

  bindEvents() {
    // Tabs
    this.element.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => this.switchTab(btn.dataset.tab));
    });

    // Create assignment
    this.element
      .querySelector('#btn-create-assign')
      .addEventListener('click', () => this.createAssignment());

    // Delete buttons (delegated)
    this.element.addEventListener('click', (e) => {
      const target = e.target.closest('button');
      if (target?.dataset.deleteAssign) this.deleteAssignment(target.dataset.deleteAssign);
      if (target?.dataset.deleteResult) this.deleteResult(target.dataset.deleteResult);
    });
  }

  switchTab(tab) {
    this.activeTab = tab;
    this.element
      .querySelectorAll('[data-tab]')
      .forEach((b) => b.setAttribute('aria-selected', b.dataset.tab === tab));
    this.element
      .querySelectorAll('[role="tabpanel"]')
      .forEach((p) => (p.hidden = p.id !== `tab-${tab}`));
    this.refresh();
  }

  refresh() {
    if (this.activeTab === 'assignments') this.refreshAssignments();
    else this.refreshResults();
  }

  refreshAssignments() {
    const tasks = Storage.getTasks();
    const tbody = this.element.querySelector('#assignments-body');
    tbody.innerHTML = tasks
      .map(
        (task) => `
      <tr>
        <td><a href="#/join/${encodeURIComponent(task.code)}"><code>${escape(task.code)}</code></a></td>
        <td>${escape(task.title)}</td>
        <td><span class="chip ${task.mode === 'exam' ? 'chip-info' : 'chip-warn'}">${t('common.' + task.mode)}</span></td>
        <td>${Storage.formatDate(task.createdAt)}</td>
        <td><button class="btn-icon" data-delete-assign="${escape(task.id)}" aria-label="${t('teacher.delete')}">${icon('trash-2', 16)}</button></td>
      </tr>
    `,
      )
      .join('');
  }

  refreshResults() {
    const results = Storage.getResults();
    const tbody = this.element.querySelector('#results-body');
    tbody.innerHTML = results
      .map(
        (r) => `
      <tr>
        <td>${escape(r.name)}</td>
        <td>${escape(r.school || '—')}</td>
        <td>${Number(r.score)}</td>
        <td>${escape(r.assignment || '—')}</td>
        <td>${Storage.formatDate(r.createdAt)}</td>
        <td><button class="btn-icon" data-delete-result="${escape(r.id)}" aria-label="${t('teacher.delete')}">${icon('trash-2', 16)}</button></td>
      </tr>
    `,
      )
      .join('');
  }

  createAssignment() {
    const code = this.element.querySelector('#assign-code').value.trim().toUpperCase();
    const title = this.element.querySelector('#assign-title').value.trim();
    const mode = this.element.querySelector('#assign-mode').value;

    if (!/^[A-Z0-9]{1,6}$/.test(code) || !title)
      return this.appShell.showToast(
        tr('Kod (A–Z, 0–9) va sarlavha kiriting', 'Укажите код (A–Z, 0–9) и название'),
        'error',
      );
    if (Storage.getTaskByCode(code))
      return this.appShell.showToast(tr('Bu kod band', 'Код занят'), 'error');

    Storage.saveTask({
      id: Storage.uid(),
      code,
      title,
      labSlug: 'sodium-water',
      mode,
      teacher: this.teacherName,
      createdAt: new Date().toISOString(),
    });

    this.element.querySelector('#assign-code').value = '';
    this.element.querySelector('#assign-title').value = '';
    this.refreshAssignments();
    this.appShell.showToast(tr(`Vazifa "${code}" yaratildi`, `Задание "${code}" создано`), 'success');
  }

  deleteAssignment(id) {
    const task = Storage.getTasks().find((t) => t.id === id);
    if (!task) return;

    Storage.deleteTask(id);
    this.refreshAssignments();

    // Show undo toast
    this.appShell.showToast(
      tr(`Vazifa "${task.code}" o‘chirildi`, `Задание "${task.code}" удалено`),
      'info',
      { label: t('teacher.undo'), fn: () => this.undoDeleteAssignment(task) },
    );
  }

  undoDeleteAssignment(task) {
    if (Storage.getTaskByCode(task.code)) return;
    Storage.saveTask(task);
    this.refreshAssignments();
    this.appShell.showToast(tr('Tiklandi', 'Восстановлено'), 'success');
  }

  deleteResult(id) {
    const result = Storage.getResults().find((r) => r.id === id);
    if (!result) return;

    Storage.deleteResult(id);
    this.refreshResults();

    this.appShell.showToast(
      tr(`${result.name} natijasi o‘chirildi`, `Результат ${result.name} удалён`),
      'info',
      { label: t('teacher.undo'), fn: () => this.undoDeleteResult(result) },
    );
  }

  undoDeleteResult(result) {
    Storage.saveResult(result);
    this.refreshResults();
    this.appShell.showToast(tr('Tiklandi', 'Восстановлено'), 'success');
  }
}
