import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  addStroke,
  assembly,
  equipped,
  kits,
  pairs,
  portion,
  position,
  put,
  startDesk,
} from '../src/core/Desk.js';
globalThis.localStorage = {
  getItem() {
    return null;
  },
  setItem() {},
};
const { createState, labs } = await import('../src/core/Experiments.js');
const { freeControls, applyFree } = await import('../src/core/FreeMode.js');
function desk(id) {
  const s = createState(id);
  s.free = true;
  startDesk(s);
  return s;
}
function place(s, key, xy) {
  return put(
    s,
    s.desk.kit.find((a) => a.key === key),
    xy,
  );
}
test('Every free experiment has its own empty desk and all gesture endpoints on the shelf', () => {
  assert.equal(Object.keys(kits).length, labs.length);
  for (const { id, subject } of labs) {
    const s = desk(id);
    assert.deepEqual(s.desk.placed, {});
    const names = kits[id].map((a) => a.key);
    assert.equal(new Set(names).size, names.length);
    for (const [from, to, key] of pairs[id]) {
      assert.ok(names.includes(from) && names.includes(to), id + ' ' + key);
      assert.equal(equipped(s, key), false);
    }
    const active = freeControls(s).actions.map((a) => a.key);
    assert.deepEqual(active, subject === 'chem' ? ['protect'] : [], id);
    for (const k of names) place(s, k);
    assert.ok(pairs[id].every(([, , key]) => equipped(s, key)));
  }
});
test('The table constrains objects and separates overlapping bases. Moving a cup keeps its contents', () => {
  const s = desk('dilution');
  const p = place(s, 'cup', { x: 0, z: 0 });
  const q = place(s, 'stock', { x: 0, z: 0 });
  assert.notDeepEqual(p, q);
  place(s, 'pipette');
  assert.equal(applyFree(s, 'sample'), false);
  s.protected = true;
  assert.ok(applyFree(s, 'sample'));
  assert.ok(applyFree(s, 'dispense'));
  const point = place(s, 'cup', { x: -30, z: 70 });
  assert.ok(point.x >= -4.11 && point.z <= 2.49);
  assert.equal(s.amount, 50);
  assert.equal(applyFree(s, 'dilute'), false);
  assert.equal(applyFree(s, 'stir'), false);
  place(s, 'rod');
  assert.ok(applyFree(s, 'stir'));
});
test('An uncommitted drag does not change the stored location or consume a sample', () => {
  const s = desk('filtration');
  const p = place(s, 'sand');
  s.desk.held = { key: 'sand', pos: { x: 0, z: 0 } };
  assert.notDeepEqual(position(s, 'sand'), p);
  s.desk.held = null;
  assert.deepEqual(position(s, 'sand'), p);
  assert.ok(!s.setup.sand);
});
test('Partial pours respect each measuring instrument and its chosen maximum', () => {
  for (const [id, key, min, half, max] of [
    ['titration', 'dose', 0.1, 2.5, 5],
    ['dilution', 'waterDose', 10, 30, 50],
    ['filtration', 'sand', 5, 10, 20],
    ['sodium-water', 'fill', 30, 130, 250],
  ]) {
    const s = desk(id);
    for (const [t, expected] of [
      [0.0005, min],
      [0.5, half],
      [1.5, max],
    ])
      assert.equal(portion(s, key, t).amount, expected);
  }
});
test('Stirring needs actual movement on both mouse and touch', () => {
  for (const size of [16, 64]) {
    const h = { progress: 0 };
    assert.equal(addStroke(h, 0, 0, size), 0);
    assert.ok(addStroke(h, size * 8, 0, size) < 0.2);
    for (let n = 0; n < 20; n++) addStroke(h, (Math.cos(n) * size) / 2, (Math.sin(n) * size) / 2, size);
    assert.equal(h.progress, 1);
  }
});
test('A stand moves with its mounted parts and a detached load is independent again', () => {
  const s = desk('spring');
  for (const k of ['stand', 'spring', 'ruler', 'weight']) place(s, k);
  for (const k of ['spring', 'zero', 'hang']) assert.ok(applyFree(s, k));
  for (const k of ['spring', 'ruler', 'weight']) assert.equal(assembly(s, k), 'stand');
  assert.equal(applyFree(s, 'record'), false);
  place(s, 'meter');
  assert.ok(applyFree(s, 'record'));
  assert.ok(applyFree(s, 'unhang'));
  assert.equal(assembly(s, 'weight'), 'weight');
});
test('Continuing a lesson sets out the kit only once, keeping the data and subsequent placements', () => {
  for (const { id } of labs) {
    const s = createState(id);
    s.complete = s.free = true;
    s.log.push({ values: 'first' });
    startDesk(s);
    assert.equal(Object.keys(s.desk.placed).length, kits[id].length);
    const k = kits[id][0].key;
    const pt = place(s, k, { x: -2.1, z: -1.2 });
    startDesk(s);
    assert.equal(position(s, k), pt);
    assert.deepEqual(s.log, [{ values: 'first' }]);
  }
});
