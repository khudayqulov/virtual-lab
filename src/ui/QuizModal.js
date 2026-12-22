/**
 * QuizModal — End-of-experiment quiz (3-5 questions)
 */
import { i18n, t } from '../i18n/index.js';

export class QuizModal {
  constructor(engine, appShell) {
    this.engine = engine;
    this.appShell = appShell;
    this.questions = i18n.getQuizQuestions();
    this.current = 0;
    this.answers = [];
    this.correct = 0;
  }

  async show() {
    this.current = 0;
    this.answers = [];
    this.correct = 0;

    const result = this.appShell.showModal(this.getModalHTML());
    this.renderQuestion();
    this.bindModalEvents();
    return result;
  }

  getModalHTML() {
    return `
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
        <div class="modal-header">
          <h3 id="quiz-title">${t('lab.quiz')}</h3>
          <div class="dots" id="quiz-dots"></div>
        </div>
        <div class="modal-body" id="quiz-body"></div>
        <div class="modal-footer">
          <button class="btn btn-primary" id="quiz-next" disabled>${t('quiz.next')}</button>
        </div>
      </div>
    `;
  }

  renderQuestion() {
    const q = this.questions[this.current];
    const body = this.appShell.getModalElement().querySelector('#quiz-body');
    const dots = this.appShell.getModalElement().querySelector('#quiz-dots');

    // Dots
    dots.innerHTML = this.questions
      .map(
        (_, i) => `
      <i class="${i < this.current ? 'done' : i === this.current ? 'current' : ''}"></i>
    `,
      )
      .join('');

    // Question
    body.innerHTML = `
      <h4 style="margin-bottom:12px">${t('quiz.q')} ${this.current + 1}/${this.questions.length}</h4>
      <p style="margin-bottom:16px; color:var(--text-muted)">${this.bi(q.q)}</p>
      <div style="display:flex;flex-direction:column;gap:8px">
        ${q.options
          .map(
            (opt, i) => `
          <button class="quiz-option" data-idx="${i}" tabindex="0">${this.bi(opt)}</button>
        `,
          )
          .join('')}
      </div>
    `;

    // Bind option clicks
    body.querySelectorAll('.quiz-option').forEach((btn) => {
      btn.addEventListener('click', () => this.selectOption(parseInt(btn.dataset.idx)));
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.selectOption(parseInt(btn.dataset.idx));
        }
      });
    });

    // Focus first option
    const first = body.querySelector('.quiz-option');
    if (first) first.focus();
  }

  selectOption(idx) {
    const q = this.questions[this.current];
    const options = this.appShell.getModalElement().querySelectorAll('.quiz-option');

    options.forEach((btn, i) => {
      btn.disabled = true;
      if (i === q.correct) btn.classList.add('correct');
      if (i === idx && i !== q.correct) btn.classList.add('wrong');
    });

    if (idx === q.correct) this.correct++;
    this.appShell.getModalElement().querySelector('#quiz-body').append(this.bi(q.explanation));

    this.answers[this.current] = idx;

    // Enable next button
    this.appShell.getModalElement().querySelector('#quiz-next').disabled = false;
  }

  bindModalEvents() {
    const modal = this.appShell.getModalElement();
    modal.querySelector('#quiz-next').onclick = () => this.next();
  }

  next() {
    this.current++;
    if (this.current >= this.questions.length) {
      this.finish();
    } else {
      this.renderQuestion();
      this.appShell.getModalElement().querySelector('#quiz-next').disabled = true;
    }
  }

  finish() {
    const score = Math.round(this.engine.calcProcedureScore() * 0.4 + this.correct * 12);
    const grade =
      score >= 90
        ? t('quiz.gA')
        : score >= 75
          ? t('quiz.gB')
          : score >= 60
            ? t('quiz.gC')
            : t('quiz.gD');

    const modal = this.appShell.getModalElement();
    modal.querySelector('.modal-body').innerHTML = `
      <div style="text-align:center;padding:20px">
        <h3 style="color:${score >= 60 ? 'var(--accent-green)' : 'var(--accent-red)'};margin-bottom:8px">
          ${t('quiz.result')}: ${score}/100
        </h3>
        <p style="font-size:1.2em;color:var(--accent-cyan);margin-bottom:16px">${grade}</p>
        <p style="color:var(--text-muted)">${t('quiz.proc')}: ${this.engine.calcProcedureScore()}/100</p>
        <p style="color:var(--text-muted)">${t('quiz.qsc')}: ${this.correct * 20}/100</p>
        <div style="margin-top:16px;padding:12px;background:rgba(255,255,255,0.05);border-radius:8px;font-size:12px">
          ${this.questions
            .map(
              (q, i) => `
            <div style="margin:4px 0;color:${this.answers[i] === q.correct ? 'var(--accent-green)' : 'var(--accent-red)'}">
              ${i + 1}. ${this.bi(q.q)} — ${this.answers[i] === q.correct ? t('quiz.right') : t('quiz.wrong')}
            </div>
          `,
            )
            .join('')}
        </div>
      </div>
    `;
    modal.querySelector('#quiz-next').textContent = t('quiz.seeRes');
    modal.querySelector('#quiz-next').disabled = false;
    modal.querySelector('#quiz-next').onclick = () => {
      this.appShell.hideModal({ score, correct: this.correct, answers: this.answers });
    };
  }

  bi(obj) {
    return i18n.bi(obj);
  }
}
