import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox } = await import('../src/core/Sandbox.js');
const { HandPour, canPour, gravity } = await import('../src/core/HandPour.js');
const { volume, mass } = await import('../src/core/Mixture.js');
const { sinkAction } = await import('../src/core/Sink.js');
const { catalog } = await import('../src/core/Inventory.js');

const simulate = (p, tilt, n = 12) => {
  for (let i = 0; i < n; i++) p.step(tilt, 0.05);
  return p.amount;
};
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' vs ' + b);

test('Aiming alone never pours. Flow depends on tilt and height of the waterline.', () => {
  const at = (amount, t) => gravity(amount, 250, 0.53, 1.23, t, 0.05, 70);
  assert.equal(at(200, 0), 0);
  assert.equal(at(20, 0.4), 0);
  assert.ok(at(200, 0.4) > 0);
  assert.ok(at(200, 0.4) < at(200, 0.85));
  const r = new Sandbox('chem'),
    a = r.add('cup'),
    b = r.add('cylinder');
  a.mix = { water: 180 };
  const p = new HandPour(r, a, b);
  assert.equal(simulate(p, 0), 0);
  const first = simulate(p, 0.49);
  assert.ok(first > 0 && first < 25);
  assert.equal(simulate(p, 0), first);
  assert.ok(simulate(p, 0.95) > first);
  close(volume(p.a) + volume(p.b), 180);
  assert.equal(volume(a), 180);
  const size = r.undoStack.length;
  assert.ok(p.commit());
  assert.equal(r.undoStack.length, size + 1);
  close(volume(b), p.amount);
  assert.equal(p.commit(), false);
  r.undo();
  close(volume(r.find(a.id)), 180);
  close(volume(r.find(b.id)), 0);
});

for (const key of ['cup', 'tube', 'cylinder']) {
  test('Partial drain, pause, empty and wash state for ' + key, () => {
    const r = new Sandbox('chem'),
      a = r.add(key);
    a.mix.water = catalog[key].capacity;
    const p = new HandPour(r, a);
    const n = simulate(p, 1, 5);
    assert.ok(n > 0 && n < volume(a));
    assert.equal(simulate(p, 0), n);
    assert.ok(p.commit());
    close(volume(a), catalog[key].capacity - n);
    const q = new HandPour(r, a);
    simulate(q, 1, 1000);
    assert.ok(q.done);
    assert.equal(q.stream, 0);
    q.commit();
    assert.equal(sinkAction(a), 'wash');
    assert.equal(a.care, 'drained');
  });
}

test('Transfer into a nearly full vessel conserves liquid, suspended solids and heat', () => {
  const r = new Sandbox('chem'),
    a = r.add('cup'),
    b = r.add('tube');
  a.mix = { water: 95, acid: 5, sand: 6 };
  a.temp = 45;
  b.mix.water = 24;
  b.temp = 20;
  assert.equal(canPour(a), false);
  const p = new HandPour(r, a, b);
  simulate(p, 1, 50);
  assert.equal(p.full, true);
  assert.equal(p.stream, 0);
  close(p.amount, 1);
  p.commit();
  close(volume(b), 25);
  close(b.mix.acid, 0.05);
  close(mass(a) + mass(b), 130);
  close(b.temp, (20 * 24 + 45 * 1.06) / 25.06);
  assert.equal(sinkAction(b), 'waste');
  assert.equal(canPour(b), false);
});
test('Pipette aspirates only liquid and dispenses in measured fractions', () => {
  const r = new Sandbox('chem'),
    a = r.add('pipette'),
    b = r.add('cup'),
    c = r.add('cylinder');
  b.mix = { water: 45, sand: 4 };
  const draw = new HandPour(r, a, b);
  assert.ok(draw.draw);
  simulate(draw, 0.8, 12);
  draw.commit();
  assert.ok(volume(a) > 0 && volume(a) < 5);
  assert.equal(a.mix.sand, undefined);
  const dispense = new HandPour(r, a, c);
  simulate(dispense, 0.3, 5);
  dispense.commit();
  assert.ok(volume(c) > 0 && volume(c) < 1);
  close(volume(a) + volume(b) + volume(c), 45);
});
test('Shelf doses are independent of the preset slider and undo as one operation', () => {
  const r = new Sandbox('chem');
  r.add('cup');
  for (const key of ['water', 'salt', 'blueDye', 'base', 'sugar', 'sand', 'indicator']) {
    const b = r.find(1);
    const item = r.pickup(key);
    const p = new HandPour(r, item, b);
    assert.equal(mass(b), 0);
    simulate(p, 0.88, 6);
    assert.ok(p.amount > 0 && p.amount !== item.value);
    assert.ok(p.commit());
    close(mass(b), p.amount);
    assert.equal(r.state.items.length, 2);
    r.undo();
    assert.equal(r.state.items.length, 1);
  }
});
test('Filter retains sediment. A stale gesture cannot overwrite a later edit.', () => {
  const r = new Sandbox('chem'),
    a = r.add('cup'),
    b = r.add('cylinder');
  a.mix = { water: 120, sand: 4 };
  b.filtered = true;
  const p = new HandPour(r, a, b);
  simulate(p, 1);
  assert.ok(p.commit());
  assert.equal(a.mix.sand, 4);
  assert.equal(b.mix.sand, undefined);
  const stale = new HandPour(r, a, b);
  simulate(stale, 1);
  r.change(b.id, 'remove');
  assert.equal(stale.commit(), false);
  assert.equal(r.find(b.id), undefined);
  assert.equal(canPour(a, a), false);
});
test('Solids can be tipped between vessels, with dry filter and drain protection', () => {
  const r = new Sandbox('chem'),
    a = r.add('cup'),
    b = r.add('tube');
  a.mix = { sand: 5, salt: 3 };
  assert.equal(canPour(a), false);
  b.filtered = true;
  const denied = new HandPour(r, a, b);
  simulate(denied, 1);
  assert.equal(denied.commit(), false);
  b.filtered = false;
  const p = new HandPour(r, a, b);
  simulate(p, 0.8, 10);
  p.commit();
  close(mass(a) + mass(b), 8);
  close(b.mix.sand / b.mix.salt, 5 / 3);
});
test('Watering a leaf responds to the hand and stops at saturation', () => {
  const r = new Sandbox('bio'),
    a = r.add('moisture'),
    b = r.add('leaf');
  const p = new HandPour(r, a, b);
  simulate(p, 1, 1000);
  p.commit();
  assert.equal(b.moisture, 100);
  assert.equal(p.full, true);
});
