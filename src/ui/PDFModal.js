import { t } from '../i18n/index.js';
import { pdfGenerator } from '../core/PDFGenerator.js';

export class PDFModal {
  constructor(shell) {
    this.shell = shell;
  }
  async show(data) {
    this.shell.showModal(`<div class="modal"><h2>${t('quiz.result')} · ${data.score}/100</h2>
      <p>${t('quiz.proc')} · ${data.procedure}/100<br>${t('quiz.qsc')} · ${data.quizCorrect * 20}/100</p>
      <div class="modal-footer"><button data-close>${t('common.back')}</button>
      <button class="primary" id="pdf-download">${t('quiz.pdf')}</button></div></div>`);
    this.shell.modal.querySelector('#pdf-download').onclick = () => {
      try {
        pdfGenerator.generateReport(data).save('VirtualLab-' + data.id + '.pdf');
      } catch (error) {
        console.error(error);
        this.shell.modal.querySelector('p').textContent = error.message;
      }
    };
  }
}
