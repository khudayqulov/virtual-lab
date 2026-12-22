import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = {
  getItem() {
    return null;
  },
  setItem() {},
};
const { audio } = await import('../src/core/AudioEngine.js');
audio.play = () => {};
const { createState, labs } = await import('../src/core/Experiments.js');
const { protocol, commit, allowed } = await import('../src/core/Activities.js');
const { freeAction, applyFree, freeControls } = await import('../src/core/FreeMode.js');
const { workshops } = await import('../src/core/Workshop.js');

for (const { id } of workshops) {
  test(id + ' guided protocol, all stages mandatory', () => {
    const s = createState(id);
    assert.ok(protocol(s).length >= 8);
    for (const step of protocol(s)) {
      const n = s.step;
      commit(s, 'other');
      assert.equal(s.step, n);
      if (step.key === 'protect') s.safety = { gloves: true, goggles: true, coat: true };
      if (step.key === 'stopWatch') {
        assert.ok(!allowed(s, step));
        s.update(3);
      }
      if (['resize', 'reload'].includes(step.key)) {
        assert.ok(!allowed(s, step));
        s.params[step.keys[0]] += 5;
        s.compute();
      }
      if (step.key === 'choose') {
        commit(s, 'choose', 1 - step.correct);
        assert.equal(s.step, n);
      }
      commit(s, step.key, step.correct);
      assert.equal(s.step, n + 1, step.key);
    }
    assert.ok(s.log.length > 0);
    for (const line of s.log) assert.ok(!/NaN|undefined/.test(line.values));
  });
}
const examples = {
  pupil: 'align lightOn ruler record lightOff record',
  breathing: 'diaphragm tube right left inhale record exhale inhale',
  pendulum: 'thread bob draw release wait stopWatch record draw release',
  spring: 'spring zero hang record unhang hang',
  filtration:
    'protect funnel paper removePaper paper sand water suspend decant drain record clean water sand suspend paper decant drain record',
  dilution: 'protect waterDose sample dispense dilute stir record waterDose dilute stir record',
  'sodium-water': 'protect cut take putDown fill indicator take lift drop wait indicator record',
  titration: 'protect burette fill indicator dose mix measure dose mix measure',
  'gas-pressure': 'charge seal record toggle toggle vent charge seal record',
  'ohms-law': 'negative black positive red power record power removepositive positive red power short',
  'human-heart': 'toggle record toggle record toggle',
  'frog-anatomy': 'lens lens record',
};
for (const { id } of labs) {
  test(id + ' free tools and repeat measurements', () => {
    const s = createState(id);
    s.free = true;
    if (id === 'frog-anatomy') s.part = 0;
    for (const key of examples[id].split(' ')) {
      if (key === 'wait') {
        for (let n = 0; n < 1800; n++) s.update(1 / 60);
        continue;
      }
      if (key === 'protect') {
        assert.ok(!freeAction(s, 'protect'));
        s.safety = { gloves: true, goggles: true, coat: true };
      }
      assert.ok(freeAction(s, key), key);
      assert.equal(applyFree(s, key), true);
    }
    assert.ok(s.log.length > 0);
    assert.equal(s.step, 0);
    assert.ok(!s.complete);
    if (id === 'dilution') assert.equal(s.concentration, 0.2);
    if (id === 'filtration') assert.equal(s.trapped, s.params.sand);
    if (id === 'titration') assert.equal(s.volume, 10);
    if (id === 'ohms-law') assert.equal(s.current, 0);
  });
}

test('Subjects each contain four unique experiments', () => {
  assert.equal(new Set(labs.map((lab) => lab.id)).size, 12);
  for (const subject of ['chem', 'phys', 'bio'])
    assert.equal(labs.filter((lab) => lab.subject === subject).length, 4);
});

test('Dilution reserves both vessels and keeps the solute when adding water', () => {
  const s = createState('dilution');
  s.free = s.protected = true;
  assert.equal(s.measured, 0);
  s.params.sample = 100;
  s.params.waterDose = 150;
  for (const key of ['sample', 'dispense', 'waterDose', 'dilute', 'stir', 'waterDose', 'dilute']) {
    assert.ok(applyFree(s, key));
  }
  assert.equal(s.volume, 400);
  assert.ok(!freeAction(s, 'record'));
  assert.ok(!freeAction(s, 'waterDose'));
  assert.ok(applyFree(s, 'stir'));
  assert.equal(s.concentration * s.volume, 60);
  assert.ok(applyFree(s, 'sample'));
  s.params.waterDose = 10;
  assert.ok(!freeAction(s, 'waterDose'));
  assert.ok(applyFree(s, 'dispense'));
  assert.equal(s.volume, 500);
  assert.ok(!freeAction(s, 'sample'));
});

test('A larger pore lets more sand pass and the sample mass is conserved', () => {
  const s = createState('filtration');
  s.free = s.protected = true;
  for (const key of 'water sand suspend funnel paper decant drain record clean'.split(' '))
    assert.ok(applyFree(s, key));
  s.params.pore = 300;
  for (const key of 'water sand suspend paper decant drain record'.split(' '))
    assert.ok(applyFree(s, key));
  assert.equal(s.log.length, 2);
  assert.equal(s.trapped, 10);
  assert.match(s.log[1].values, /10 g · 10 g$/);
});

test('Timing a pendulum and recording readings cannot bypass physical conditions', () => {
  const s = createState('pendulum');
  s.free = true;
  assert.ok(!freeAction(s, 'release'));
  for (const key of ['thread', 'bob', 'draw', 'release']) assert.ok(applyFree(s, key));
  assert.ok(!freeAction(s, 'stopWatch'));
  assert.ok(!freeAction(s, 'record'));
  s.update(s.period + 0.1);
  assert.ok(applyFree(s, 'stopWatch'));
  assert.ok(applyFree(s, 'record'));
  const earth = s.period;
  s.params.gravity = 1.6;
  s.compute();
  assert.ok(Math.abs(s.period / earth - Math.sqrt(9.8 / 1.6)) < 1e-6);
});

test('Only usable tools are offered on an empty bench in free mode', () => {
  const tools = {
    'sodium-water': ['fill', 'cut'],
    titration: ['fill', 'burette'],
    'ohms-law': ['positive', 'negative'],
    'gas-pressure': ['charge'],
    'human-heart': ['toggle', 'record'],
    'frog-anatomy': ['lens'],
    dilution: ['sample', 'waterDose'],
    filtration: ['water', 'sand', 'funnel'],
    pendulum: ['thread'],
    spring: ['spring'],
    breathing: ['tube', 'diaphragm'],
    pupil: ['ruler', 'align'],
  };
  for (const { id, subject } of labs) {
    const s = createState(id);
    s.free = true;
    const options = () => freeControls(s).actions.map((a) => a.key);
    if (subject === 'chem') {
      assert.deepEqual(options(), ['protect']);
      s.protected = true;
    }
    assert.deepEqual(options(), tools[id], id);
    for (const key of ['record', 'drain', 'mix', 'measure', 'power', 'inhale', 'release', 'lightOn']) {
      if (!tools[id].includes(key)) assert.equal(applyFree(s, key), false, id + ' ' + key);
    }
  }
});
