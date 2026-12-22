import { t } from '../i18n/index.js';
import { tr } from './Experiments.js';
import { Storage } from './Storage.js';

// Browser text shaping keeps Cyrillic, Uzbek apostrophes and chemical subscripts intact.
export const pdfGenerator = {
  generateReport(data) {
    const page = document.createElement('canvas');
    page.width = 1240;
    page.height = 1754;
    const c = page.getContext('2d');
    c.fillStyle = '#fff';
    c.fillRect(0, 0, page.width, page.height);
    c.fillStyle = '#101c2b';
    c.fillRect(0, 0, page.width, 198);
    c.fillStyle = '#53ebcb';
    c.font = 'bold 52px Inter';
    c.fillText('VirtualLab', 80, 88);
    c.fillStyle = '#fff';
    c.font = '34px Inter';
    c.fillText('2Na + 2H₂O → 2NaOH + H₂↑', 80, 152);
    c.fillText(data.score + ' / 100', 944, 110);
    let y = 230;
    function heading(text) {
      c.fillStyle = '#096b60';
      c.font = 'bold 35px Inter';
      y += 53;
      c.fillText(text, 80, y);
      y += 14;
    }
    function row(key, value) {
      y += 53;
      c.fillStyle = '#435263';
      c.font = '28px Inter';
      c.fillText(key, 80, y, 475);
      c.fillStyle = '#131e31';
      c.font = 'bold 28px Inter';
      c.fillText(value, 590, y, 565);
    }
    heading(t('profile.title'));
    row(t('profile.name'), data.name);
    row(t('profile.region'), data.region || '—');
    row(t('profile.school'), data.school || '—');
    row(t('teacher.date'), Storage.formatDate(data.createdAt));
    row(t('teacher.mode'), t('common.' + data.mode));
    const p = data.params,
      m = data.measurements;
    heading(t('lab.ctrl'));
    row(t('units.mass'), p.massMg + ' mg');
    row(t('units.water'), p.waterMl + ' mL');
    row(t('units.temp'), p.tempC + ' °C');
    row(
      tr('Indikator', 'Индикатор'),
      p.indicator === 'none' ? '—' : t(p.indicator === 'phenol' ? 'tools.ff' : 'tools.ui'),
    );
    row(t('tools.shield'), p.shield ? tr('Ha', 'Да') : tr('Yo‘q', 'Нет'));
    row(
      tr('Himoya vositalari', 'Средства защиты'),
      Object.keys(p.safety)
        .filter((k) => p.safety[k])
        .map((k) => t('safety.' + k))
        .join(', '),
    );
    heading(t('quiz.result'));
    row('pH', m.ph.toFixed(2));
    row(t('units.temp'), m.tempC.toFixed(2) + ' °C');
    row(t('units.h2'), m.h2Ml.toFixed(2) + ' mL');
    row('NaOH', m.naohC.toFixed(5) + ' mol/L');
    row(t('units.time'), data.reactionS + ' s');
    row(t('quiz.proc'), data.procedure + ' / 100');
    row(t('quiz.qsc'), data.quizCorrect + ' / 5');
    row(t('quiz.ded'), data.mistakes.length * 8);
    document.querySelectorAll('.readings canvas').forEach((graph, i) => {
      c.fillStyle = '#152333';
      c.fillRect(80 + 365 * i, 1575, 340, 122);
      c.fillStyle = '#fff';
      c.font = '22px Inter';
      c.fillText(['°C', 'pH', 'H₂'][i], 96 + 365 * i, 1606);
      c.drawImage(graph, 90 + i * 365, 1610, 320, 76);
    });
    const doc = new window.jspdf.jsPDF();
    doc.addImage(page.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, 210, 297);
    return doc;
  },
};
