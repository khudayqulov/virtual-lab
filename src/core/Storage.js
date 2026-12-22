/**
 * Storage Module — localStorage wrapper with JSON serialization
 * Namespaced keys: vl_results, vl_tasks, vl_sess, vl_settings, vl_teacher_auth
 */
export class Storage {
  static PREFIX = 'vl_';

  static get(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(this.PREFIX + key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
      console.warn(`Storage.get(${key}) failed:`, e);
      return defaultValue;
    }
  }

  static set(key, value) {
    try {
      localStorage.setItem(this.PREFIX + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn(`Storage.set(${key}) failed:`, e);
      return false;
    }
  }

  static remove(key) {
    try {
      localStorage.removeItem(this.PREFIX + key);
      return true;
    } catch (e) {
      console.warn(`Storage.remove(${key}) failed:`, e);
      return false;
    }
  }

  static clear() {
    try {
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith(this.PREFIX)) localStorage.removeItem(k);
      });
      return true;
    } catch (e) {
      console.warn('Storage.clear() failed:', e);
      return false;
    }
  }

  // ---- Results ----
  static getResults() { return this.get('results', []); }
  static saveResult(result) {
    const results = this.getResults();
    results.unshift(result); // newest first
    if (results.length > 200) results.length = 200;
    this.set('results', results);
    return result;
  }
  static deleteResult(id) {
    const results = this.getResults().filter(r => r.id !== id);
    this.set('results', results);
  }

  // ---- Tasks (Assignments) ----
  static getTasks() { return this.get('tasks', []); }
  static saveTask(task) {
    const tasks = this.getTasks();
    tasks.unshift(task);
    this.set('tasks', tasks);
    return task;
  }
  static deleteTask(id) {
    const tasks = this.getTasks().filter(t => t.id !== id);
    this.set('tasks', tasks);
  }
  static getTaskByCode(code) {
    return this.getTasks().find(t => t.code === code);
  }

  // ---- Session (Current User) ----
  static getSession() { return this.get('sess', null); }
  static setSession(session) { this.set('sess', session); }
  static clearSession() { this.remove('sess'); }

  // ---- Settings ----
  static getSettings() {
    return this.get('settings', {
      sound: 'on',
      lang: 'uz',
      reducedMotion: false
    });
  }
  static saveSettings(settings) {
    const current = this.getSettings();
    this.set('settings', { ...current, ...settings });
  }

  // ---- Teacher Auth ----
  static getTeacherAuth() { return this.get('teacher_auth', null); }
  static setTeacherAuth(auth) { this.set('teacher_auth', auth); }
  static clearTeacherAuth() { this.remove('teacher_auth'); }

  // ---- Demo Seed ----
  static seedIfNeeded() {
    if (this.get('seeded')) return;

    const TSEED = { name: 'Nodira Rahimova', region: 'Toshkent sh.', school: '41-maktab' };
    const now = new Date().toISOString();

    // Demo results
    const mk = (name, score, mode, createdAt, assignment) => ({
      id: this.uid(),
      labSlug: 'sodium-water',
      mode,
      score,
      procedure: Math.round(score * 0.4),
      quizCorrect: Math.min(5, Math.round(score * 0.6 / 12)),
      answers: [0,0,0,0,0],
      mistakes: [],
      params: { massMg: 100, waterMl: 250, tempC: 20 },
      measurements: { ph: 12.24, tempC: 20.8, h2Ml: 52, naohC: 0.0174 },
      durationS: 118,
      reactionS: 9.9,
      name,
      assignment,
      createdAt,
      safety: { goggles: true, gloves: true, coat: true }
    });

    this.set('results', [
      mk('Aziz Karimov', 94, 'exam', '2026-12-04T15:20:00', 'DEMO01'),
      mk('Madina Yusupova', 88, 'exam', '2026-12-04T16:05:00', 'DEMO01'),
      mk('Jasur Toshpo\'latov', 76, 'free', '2026-12-03T11:40:00', null),
      mk('Dilnoza Rahimova', 82, 'exam', '2026-12-03T09:15:00', 'DEMO01')
    ]);

    // Demo task
    this.set('tasks', [{
      id: this.uid(),
      code: 'DEMO01',
      title: 'Uyga vazifa: Natriy va suv',
      labSlug: 'sodium-water',
      mode: 'exam',
      teacher: TSEED.name,
      createdAt: '2026-11-28T08:00:00'
    }]);

    this.set('seeded', true);
  }

  static uid() {
    return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  // ---- Date Helpers ----
  static formatDate(iso) {
    const d = new Date(iso);
    const p = n => String(n).padStart(2, '0');
    return `${p(d.getDate())}.${p(d.getMonth()+1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
}

// Initialize seed on import
Storage.seedIfNeeded();