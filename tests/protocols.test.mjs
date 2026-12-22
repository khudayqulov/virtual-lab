import test from 'node:test';
import assert from 'node:assert/strict';

// Storage and audio use browser APIs in the production build.
globalThis.localStorage = {
  getItem() {
    return null;
  },
  setItem() {},
};
const { audio } = await import('../src/core/AudioEngine.js');
audio.play = () => {};
const { createState, labs, titrationPH } = await import('../src/core/Experiments.js');
const { commit, protocol, allowed } = await import('../src/core/Activities.js');

function next(s, key, answer) {
  assert.equal(protocol(s)[s.step]?.key, key);
  assert.equal(allowed(s, protocol(s)[s.step]), true);
  const n = s.step;
  commit(s, key, answer);
  assert.notEqual(s.step, n);
}
function chemistry(id) {
  const s = createState(id);
  commit(s, 'drop');
  commit(s, 'protect');
  assert.equal(s.step, 0);
  for (const k of ['goggles', 'coat', 'gloves']) s.safety[k] = true;
  next(s, 'protect');
  next(s, 'fill');
  next(s, 'indicator');
  return s;
}

test('PPE, tool order and prediction gate the reaction', () => {
  const s = chemistry('sodium-water');
  commit(s, 'take');
  assert.equal(s.took, false);
  for (const k of ['cut', 'take', 'lift']) next(s, k);
  commit(s, 'choose', 0);
  assert.equal(s.phase, 'idle');
  next(s, 'choose', 1);
  next(s, 'drop');
  commit(s, 'record');
  assert.equal(s.log.length, 0);
  for (let i = 0; i < 3600 && s.phase === 'react'; i++) s.update(1 / 60);
  assert.equal(s.phase, 'done');
  next(s, 'record');
  assert.equal(s.log.length, 1);
  assert.ok(s.h2ml() > 0 && s.pink && s.pH > 7);
});

test('Only measured volumes appear on the titration plot', () => {
  const s = chemistry('titration');
  next(s, 'burette');
  next(s, 'choose', 1);
  for (let i = 0; i < 5; i++) {
    next(s, 'dose');
    commit(s, 'measure');
    assert.equal(s.curve.length, i + 1);
    next(s, 'mix');
    next(s, 'measure');
  }
  assert.equal(s.volume, 25);
  assert.equal(s.pH, 7);
  assert.equal(s.curve.length, 6);
  assert.ok(titrationPH(s.params, 25.1) > 8.2);
  next(s, 'choose', 1);
});

test('A second reading requires changing voltage at fixed resistance', () => {
  const s = createState('ohms-law');
  commit(s, 'power');
  assert.equal(s.running, false);
  for (const key of ['positive', 'red', 'negative', 'black', 'power', 'record']) next(s, key);
  assert.equal(s.current, 0.5);
  next(s, 'choose', 1);
  commit(s, 'record');
  assert.equal(s.log.length, 1);
  s.params.volts = 12;
  s.compute();
  assert.equal(s.current, 1);
  next(s, 'record');
  next(s, 'power');
  assert.equal(s.current, 0);
});

test('Gas compression and heating must both be performed', () => {
  const s = createState('gas-pressure');
  for (const key of ['charge', 'seal', 'record']) next(s, key);
  next(s, 'choose', 1);
  const p = s.pressure;
  s.params.litres = 5;
  s.compute();
  next(s, 'record');
  assert.equal(s.pressure, 2 * p);
  assert.equal(allowed(s, protocol(s)[s.step]), false);
  s.params.kelvin = 600;
  s.compute();
  next(s, 'record');
  assert.equal(s.pressure, 4 * p);
});

test('Blood flow and pulse measurement', () => {
  const s = createState('human-heart');
  commit(s, 'find', 2);
  assert.equal(s.step, 0);
  for (const i of [0, 1, 2, 3]) next(s, 'find', i);
  next(s, 'start');
  next(s, 'record');
  assert.equal(s.output, 5.04);
  s.params.bpm = 120;
  s.compute();
  next(s, 'record');
  assert.equal(s.output, 8.4);
  next(s, 'choose', 1);
});

test('Frog atlas requires identification before advancing', () => {
  const s = createState('frog-anatomy');
  let count = 0;
  for (const indices of [
    [1, 0],
    [1, 0],
    [0, 1, 2, 3],
    [2, 0, 1],
  ]) {
    const layer = s.layer;
    commit(s, 'layer');
    assert.equal(s.layer, layer);
    for (const i of indices) {
      next(s, 'find', i);
      count++;
    }
    if (layer < 3) next(s, 'layer');
  }
  next(s, 'choose', 0);
  assert.equal(count, 11);
  assert.equal(labs.length, 12);
});
