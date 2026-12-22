/**
 * ChemEngine — Sodium-Water Reaction Simulation
 * Real physics/chemistry formulas, event-driven, time-stepped
 */
import { audio } from './AudioEngine.js';

export class ChemEngine {
  constructor() {
    // Configurable parameters
    this.params = {
      water: 250, // ml
      temp: 20, // °C
      mass: 50, // mg
      indicator: 'none', // 'none' | 'phenol' | 'universal'
      shield: true, // safety shield
      lid: false, // lid on beaker
      speed: 1, // time multiplier
      quality: 2, // 1=low, 2=med, 3=high (particles)
    };

    // Safety equipment
    this.safety = { goggles: false, gloves: false, coat: false };

    // Internal state
    this.reset();
  }

  reset() {
    this.phase = 'idle'; // idle | prep | react | done | broke
    this.time = 0; // total simulation time (s)
    this.reactionTime = 0; // time since reaction started (s)
    this.na0 = 0; // initial Na mass (mg)
    this.na = 0; // remaining Na mass (mg)
    this.T = this.params.temp; // liquid temperature (°C)
    this.localT = this.params.temp; // local temp at reaction zone
    this.pH = 7; // current pH
    this.naoh = 0; // moles NaOH produced
    this.conc = 0; // NaOH concentration (mol/L)
    this.h2 = 0; // moles H₂ produced
    this.rate = 0; // reaction rate (mg/s)
    this.h2rate = 0; // H₂ production rate (mol/s)
    this.kPa = 0; // headspace pressure (kPa)
    this.melted = false;
    this.burning = false;
    this.exploded = false;
    this.broke = false;
    this.steam = false;
    this.prepped = false; // sodium cut
    this.took = false; // sodium picked up
    this.drops = 0; // indicator drops added
    this.pink = false; // phenolphthalein turned pink
    this.safetyWarned = false;
    this.boomTimer = null; // delayed explosion timer
    this.burnIntensity = 0; // thermal runaway factor

    // Visual state
    this.sodiumX = 0; // sodium horizontal position (-0.82 to 0.82)
    this.sodiumVX = 0; // sodium velocity
    this.sodiumAngle = 0; // rotation

    // Events & logging
    this.events = []; // {kind, title, body, law, time}
    this.mistakes = []; // unique mistakes for scoring

    // Chart data
    this.chartData = { ph: [], temp: [], h2: [] };
    this.maxChartPoints = 140;

    this.snapshot = null;
    this.chartTime = -1;
  }

  // ---- Configuration ----
  setParams(params) {
    if (params.safety) {
      this.safety = { ...this.safety, ...params.safety };
      return;
    }
    Object.assign(this.params, params);
    if (this.phase === 'idle') this.T = this.params.temp;
  }

  setSafety(safety) {
    this.safety = { ...this.safety, ...safety };
  }

  randomize() {
    this.params.water = 60 + Math.round(Math.random() * 19) * 20;
    this.params.temp = 5 + Math.round(Math.random() * 15) * 5;
    this.params.mass = [10, 25, 50, 100, 250, 500, 1000][Math.floor(Math.random() * 7)];
    this.params.shield = Math.random() > 0.35;
    this.params.indicator = 'none';
    this.reset();
  }

  // ---- Safety Check ----
  safetyOK() {
    return this.safety.goggles && this.safety.gloves && this.safety.coat;
  }

  safetyStatus() {
    if (this.safetyOK()) return { ok: true, msg: 'safetyOn' };
    const missing = [];
    if (!this.safety.goggles) missing.push('goggles');
    if (!this.safety.gloves) missing.push('gloves');
    if (!this.safety.coat) missing.push('coat');
    return { ok: false, msg: 'safetyOff', missing };
  }

  // ---- Actions ----
  cut() {
    if (this.phase !== 'idle') return false;
    this.prepped = true;
    this.play('cut');
    this.addFX('cut');
    return true;
  }

  take(tool) {
    if (this.phase !== 'idle') return 'late';
    if (!this.prepped) return 'needCut';
    if (tool === 'hand') {
      this.recordMistake('hand', 'handNo', 'Na+H₂O→NaOH');
      return 'hand';
    }
    this.took = true;
    return 'ok';
  }

  drop() {
    if (this.phase !== 'idle') return 'late';
    if (!this.took) return 'needTake';

    // Safety check
    if (!this.safetyOK()) {
      if (!this.safetyWarned) {
        this.safetyWarned = true;
        this.recordMistake('safety', 'safetyRequired', 'PPE required');
        this.play('safety');
      }
      return 'unsafe';
    }

    if (this.params.water < 30) return 'noWater';

    // Snapshot for report
    this.snapshot = {
      massMg: this.params.mass,
      waterMl: this.params.water,
      tempC: this.params.temp,
      indicator: this.params.indicator,
      shield: this.params.shield,
      safety: { ...this.safety },
    };

    // Start reaction
    this.na0 = this.params.mass;
    this.na = this.params.mass;
    this.phase = 'react';
    this.pushChart('ph', this.pH);
    this.pushChart('temp', this.T);
    this.pushChart('h2', 0);
    this.onPhaseChange?.(this.phase);
    this.reactionTime = 0;
    this.sodiumX = (Math.random() - 0.5) * 0.3;
    this.sodiumVX = 0;
    this.play('drop');
    this.addFX('splash');

    // Check for dangerous conditions
    if (this.params.mass >= 500) {
      this.recordMistake('bigMass', 'bigMass', '≈0.5 g');
      this.boomTimer = 0.5 + Math.random() * 0.6;
    } else if (this.params.temp >= 60 && this.params.mass >= 150) {
      this.recordMistake('hotWater', 'hotWater', 'k=Ae^(-Ea/RT)');
      this.boomTimer = 0.35;
    }

    this.took = false;
    this.prepped = false;
    this.emitEvent('info', 'reactionStart', 'reactionStarted', '2Na + 2H₂O → 2NaOH + H₂↑');
    return 'ok';
  }

  addIndicator(type) {
    if (this.phase === 'broke') return;
    if (this.params.indicator === 'none') {
      this.params.indicator = type;
      this.drops = 0;
    }
    this.drops++;
    this.play('pop');
    this.checkColor();
  }

  toggleLid() {
    this.params.lid = !this.params.lid;
    if (this.params.lid && this.phase === 'react') {
      this.play('click');
    }
  }

  toggleShield() {
    this.params.shield = !this.params.shield;
  }

  // ---- Color Check ----
  checkColor() {
    if (!this.pink && this.params.indicator === 'phenol' && this.drops > 0 && this.pH > 8.2) {
      this.pink = true;
      this.emitEvent('info', 'phenolPink', 'phenolPinkDesc', 'FF pH>8.2');
    }
  }

  // ---- Explosion ----
  explode(cause = 'mass') {
    if (this.exploded) return;
    this.exploded = true;
    this.play('boom');
    this.addFX('boom');
    this.emitEvent('danger', 'explosion', 'explosionDesc', 'Coulomb + H₂');

    if (!this.params.shield && (this.na0 >= 500 || cause === 'lid')) {
      this.broke = true;
      this.phase = 'broke';
      this.recordMistake('broke', 'brokeDesc', 'safety');
      this.play('crack');
      this.addFX('shatter');
    }
    this.burnIntensity = 0.45;
    this.kPa = 0;
    this.params.lid = false;
  }

  // ---- Main Update Loop ----
  update(dt) {
    if (dt <= 0 || this.phase !== 'react') return;
    dt *= this.params.speed;
    this.time += dt;

    this.reactionTime += dt;

    // Reaction kinetics
    const m = Math.max(this.na / 1000, 1e-6); // grams
    const tempFactor = Math.pow(2, (this.T - 20) / 30); // Arrhenius approx
    let rate = 0.14 * Math.pow(m, 2 / 3) * tempFactor; // grams/s

    // Thermal runaway boost
    if (this.burnIntensity > 0) {
      rate *= 8;
      this.burnIntensity -= dt;
    }

    const dm = Math.min(this.na / 1000, rate * dt); // grams reacted
    this.na -= dm * 1000;
    const molNa = dm / 22.99; // moles Na
    this.naoh += molNa;
    this.h2 += molNa / 2;
    this.rate = (dm / dt) * 1000; // mg/s
    this.h2rate = molNa / 2 / dt; // mol/s

    // Temperature rise
    const heat = molNa * 184000; // J (184 kJ/mol)
    const waterMass = this.params.water; // g (1 ml = 1g)
    this.T += heat / (waterMass * 4.18);
    // Cooling to ambient
    this.T += (20 - this.T) * 0.004 * dt;

    // Local temperature (at reaction zone)
    const power = (rate / 22.99) * 184000; // W
    this.localT = this.T + Math.min(650, (power * 0.9) / (0.5 + waterMass / 300));

    // Phase changes
    if (this.T >= 100) {
      this.T = 100;
      this.steam = true;
    } else this.steam = this.T > 85;

    // pH calculation
    this.conc = this.naoh / (this.params.water / 1000);
    this.pH = this.conc > 1e-7 ? Math.min(14, 14 + Math.log10(this.conc)) : 7;
    this.checkColor();

    // Melting
    if (!this.melted && this.localT >= 97.8) {
      this.melted = true;
      this.emitEvent('info', 'melted', 'meltedDesc', 'T_pl(Na)=97.8°C');
      this.play('melt');
    }

    // Ignition
    if (!this.burning && (this.localT >= 300 || (this.T >= 80 && this.na0 >= 100))) {
      this.burning = true;
      this.emitEvent('warn', 'ignited', 'ignitedDesc', 'Na D-line 589 nm');
      this.play('ignite');
    }

    // Delayed explosion
    if (this.boomTimer !== null) {
      this.boomTimer -= dt;
      if (this.boomTimer <= 0) {
        this.boomTimer = null;
        this.explode('mass');
      }
    }

    // Lid pressure
    if (this.params.lid) {
      const headspace = Math.max(0.05, (600 - this.params.water) / 1000); // L
      this.kPa += ((this.h2rate * 8.314 * (this.T + 273)) / headspace) * dt;
      if (this.kPa > 60 || (this.burning && this.h2 > 1e-4)) {
        this.explode('lid');
      }
    }

    // Sodium movement (floating on surface)
    if (this.melted && !this.broke) {
      this.sodiumVX += (Math.random() - 0.5) * rate * 5 * dt * 60;
      this.sodiumVX *= Math.pow(0.9, dt * 60);
      this.sodiumX += this.sodiumVX * dt;
      if (Math.abs(this.sodiumX) > 0.82) {
        this.sodiumX = Math.sign(this.sodiumX) * 0.82;
        this.sodiumVX *= -0.65;
      }
      this.sodiumAngle += this.sodiumVX * dt * 5;
    }

    // Reaction complete
    if (this.na <= 1e-9 && !this.broke) {
      this.na = 0;
      this.phase = 'done';
      this.rate = 0;
      this.emitEvent('success', 'reactionComplete', 'reactionCompleteDesc', 'n(H₂)=n(Na)/2');
      this.play('ok');
    }

    if (this.phase !== 'react') {
      this.burning = false;
      this.rate = this.h2rate = 0;
      this.onPhaseChange?.(this.phase);
    }
    if (this.time - this.chartTime < 0.08 && this.phase === 'react') return;
    this.chartTime = this.time;
    // Update chart data
    this.pushChart('ph', this.pH);
    this.pushChart('temp', this.T);
    this.pushChart('h2', this.h2ml());

    if (this.onChartUpdate) this.onChartUpdate(this.chartData);
  }

  // ---- Chart Helpers ----
  pushChart(key, value) {
    if (!this.chartData[key]) this.chartData[key] = [];
    this.chartData[key].push(value);
    if (this.chartData[key].length > this.maxChartPoints) {
      this.chartData[key].shift();
    }
  }

  h2ml() {
    return this.h2 * 22400 * ((this.T + 273) / 273);
  }

  // ---- Event System ----
  emitEvent(kind, titleKey, bodyKey, lawKey) {
    const ev = { kind, title: titleKey, body: bodyKey, law: lawKey, time: this.time };
    this.events.push(ev);
    if (this.events.length > 36) this.events.shift();
    if (this.onEvent) this.onEvent(ev);
  }

  recordMistake(key, titleKey, lawKey) {
    if (this.mistakes.some((m) => m.key === key)) return;
    this.mistakes.push({ key, title: titleKey, law: lawKey });
    this.emitEvent('danger', titleKey, titleKey + 'Desc', lawKey);
  }

  // ---- Audio/FX Helpers ----
  play(name) {
    audio.play(name);
  }
  addFX(name) {
    if (this.onFX) this.onFX(name);
  }

  // ---- Getters for UI ----
  getState() {
    return {
      phase: this.phase,
      time: this.time,
      reactionTime: this.reactionTime,
      na: this.na,
      na0: this.na0,
      T: this.T,
      localT: this.localT,
      pH: this.pH,
      naoh: this.naoh,
      h2: this.h2,
      h2ml: this.h2ml(),
      chartData: this.chartData,
      rate: this.rate,
      kPa: this.kPa,
      melted: this.melted,
      burning: this.burning,
      exploded: this.exploded,
      broke: this.broke,
      steam: this.steam,
      prepped: this.prepped,
      took: this.took,
      indicator: this.params.indicator,
      drops: this.drops,
      pink: this.pink,
      safety: { ...this.safety },
      params: { ...this.params },
      events: [...this.events],
      mistakes: [...this.mistakes],
      sodiumX: this.sodiumX,
      sodiumAngle: this.sodiumAngle,
    };
  }

  // ---- Results for Report ----
  getResults() {
    return {
      score: this.calcScore(),
      procedure: this.calcProcedureScore(),
      quizCorrect: 0, // filled by quiz
      params: this.snapshot || {
        massMg: this.params.mass,
        waterMl: this.params.water,
        tempC: this.params.temp,
        indicator: this.params.indicator,
        shield: this.params.shield,
        safety: this.safety,
      },
      measurements: { ph: this.pH, tempC: this.T, h2Ml: this.h2ml(), naohC: this.conc },
      durationS: Math.round(this.time),
      reactionS: Math.round(this.reactionTime),
      safety: this.safety,
      mistakes: this.mistakes.map((m) => m.key),
    };
  }

  calcScore() {
    if (this.phase !== 'done') return 0;
    let score = 100;
    // Mistakes penalty
    score -= this.mistakes.length * 8;
    // Safety bonus/penalty
    if (this.safetyOK()) score += 5;
    else score -= 10;
    // Time efficiency (exam mode)
    if (this.reactionTime > 0 && this.reactionTime < 30) score += 5;
    return Math.max(0, Math.min(100, Math.round(score)));
  }

  calcProcedureScore() {
    let score = 40;
    if (this.prepped || this.snapshot) score += 20;
    if (this.took || this.snapshot) score += 20;
    if (this.safetyOK()) score += 20;
    return Math.max(0, Math.min(100, score) - 8 * this.mistakes.length);
  }
}
