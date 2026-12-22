/**
 * i18n Core Module
 * Loads translations, provides t() function, handles locale switching
 */
export class I18n {
  constructor() {
    this.locale = 'uz';
    this.translations = {};
    this.listeners = new Set();
  }

  async init() {
    // Load saved locale
    const saved = localStorage.getItem('vl_lang');
    if (saved) this.locale = saved;

    // Load both translation files
    try {
      const [uzRes, ruRes] = await Promise.all([
        fetch('./src/i18n/uz.json').then(r => r.json()),
        fetch('./src/i18n/ru.json').then(r => r.json())
      ]);
      this.translations.uz = uzRes;
      this.translations.ru = ruRes;
    } catch (e) {
      console.error('Failed to load translations:', e);
      // Fallback minimal translations
      this.translations.uz = this.translations.ru = {};
    }

    this.notify();
    return this;
  }

  setLocale(locale) {
    if (this.translations[locale]) {
      this.locale = locale;
      localStorage.setItem('vl_lang', locale);
      this.notify();
    }
  }

  getLocale() {
    return this.locale;
  }

  t(key, params = {}) {
    const keys = key.split('.');
    let value = this.translations[this.locale];

    for (const k of keys) {
      if (value && typeof value === 'object' && k in value) {
        value = value[k];
      } else {
        // Fallback to Uzbek, then key itself
        value = this.translations.uz;
        for (const k2 of keys) {
          if (value && typeof value === 'object' && k2 in value) {
            value = value[k2];
          } else {
            return key;
          }
        }
        break;
      }
    }

    if (typeof value !== 'string') return key;

    // Interpolate params
    return value.replace(/\{(\w+)\}/g, (_, p) => params[p] ?? '');
  }

  // For objects with uz/ru properties (like tooltips, explanations)
  bi(obj) {
    if (!obj) return '';
    return obj[this.locale] ?? obj.uz ?? '';
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach(fn => fn(this.locale));
  }

  // Helper for quiz questions
  getQuizQuestions() {
    return this.translations[this.locale]?.quizQuestions ??
           this.translations.uz?.quizQuestions ?? [];
  }

  // Helper for explanations
  getExplanation(key) {
    return this.translations[this.locale]?.explanations?.[key] ??
           this.translations.uz?.explanations?.[key] ??
           { uz: '', ru: '', law: '' };
  }
}

// Singleton instance
export const i18n = new I18n();

// Convenience function for inline use
export function t(key, params) {
  return i18n.t(key, params);
}

export function bi(obj) {
  return i18n.bi(obj);
}