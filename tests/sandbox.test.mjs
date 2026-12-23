import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox, readout, circuit, pressure, mechanics, biology } = await import(
  '../src/core/Sandbox.js'
);
const { volume, acidity, sediment, mass, tint } = await import('../src/core/Mixture.js');
const { shelves, catalog } = await import('../src/core/Inventory.js');
function bench(subject, ...keys) {
  const room = new Sandbox(subject);
  const items = keys.map((k) => room.add(k));
  return [room, ...items];
}
test('Inventory and table operations are isolated per subject', () => {
  const [room, x, y] = bench('chem', 'cup', 'cup');
  const [bio, leaf] = bench('bio', 'leaf');
  assert.equal(room.add('leaf'), undefined);
  assert.notEqual(x.id, y.id);
  room.change(x.id, 'move', { x: 1, z: -2 });
  assert.equal(x.z, -2);
  room.change(x.id, 'clear');
  room.undo();
  assert.equal(room.find(x.id).z, -2);
  assert.equal(bio.find(leaf.id), leaf);
});
test('Neutralization, indicator and probe read the same independent vessel', () => {
  const [r, x, y, a, b, d, p] = bench('chem', 'cup', 'cup', 'acid', 'base', 'indicator', 'ph');
  r.use(a.id, x.id);
  r.use(d.id, x.id);
  r.use(p.id, x.id);
  const color = tint(x);
  assert.ok(acidity(x) < 3);
  r.use(b.id, x.id);
  assert.equal(acidity(x), 7);
  assert.notEqual(tint(x), color);
  assert.equal(readout(p, r.state)[0], 'pH 7');
  assert.equal(volume(y), 0);
  r.undo();
  assert.equal(tint(r.find(x.id)), color);
});
test('Pipette transfers a measured aliquot, no loss on overflow', () => {
  const [r, x, y, w, p] = bench('chem', 'cup', 'tube', 'water', 'pipette');
  r.use(w.id, x.id);
  assert.ok(r.use(w.id, y.id));
  assert.equal(volume(y), 0);
  r.change(p.id, 'set', 2.5);
  r.use(p.id, x.id);
  r.use(p.id, y.id);
  assert.equal(volume(y), 2.5);
  assert.equal(volume(x), 47.5);
  assert.equal(volume(p), 0);
});
test('Stirring dissolves salt, a filter retains sand and transfers dissolved solids', () => {
  const [r, x, y, w, s, q, f, rod] = bench(
    'chem',
    'cup',
    'cup',
    'water',
    'salt',
    'sand',
    'filter',
    'rod',
  );
  for (const a of [w, s, q]) r.use(a.id, x.id);
  assert.equal(sediment(x).salt, 2);
  r.use(rod.id, x.id);
  assert.equal(sediment(x).salt, 0);
  r.use(f.id, y.id);
  r.use(x.id, y.id);
  assert.equal(x.mix.sand, 4);
  assert.equal(y.mix.salt, 1);
  assert.equal(mass(x) + mass(y), 56);
  r.use(x.id, y.id);
  assert.equal(mass(x), 4);
  assert.equal(y.mix.salt, 2);
});
test('A series circuit can be built in any order, measured, opened and reconnected', () => {
  const [r, b, l, s, t, v] = bench('phys', 'battery', 'lamp', 'switch', 'resistor', 'voltmeter');
  for (const [x, y] of [
    [b, l],
    [s, t],
    [l, t],
    [s, b],
    [v, l],
  ])
    assert.equal(r.use(x.id, y.id), undefined);
  assert.equal(circuit(b, r.state).current, 0);
  r.change(s.id, 'toggle');
  assert.equal(circuit(b, r.state).current, 0.3);
  assert.equal(readout(v, r.state)[0], '3.6 V');
  assert.ok(r.use(l.id, b.id));
  r.change(l.id, 'unwire', 0);
  assert.equal(circuit(b, r.state).current, 0);
  r.use(b.id, l.id);
  r.change(l.id, 'remove');
  assert.equal(v.target, undefined);
  assert.equal(r.state.edges.length, 2);
});
test('Independent loops include two-element circuits and short protection', () => {
  const [r, b, l, b2, s] = bench('phys', 'battery', 'lamp', 'battery', 'switch');
  for (const [a, c] of [
    [l, b],
    [s, b2],
  ]) {
    r.use(a.id, c.id);
    r.use(c.id, a.id);
  }
  r.change(s.id, 'toggle');
  assert.ok(circuit(s, r.state).short);
  assert.equal(circuit(l, r.state).current, 0.5);
});
test('Reusing weights, timing and changing gas pressure on the same bench', () => {
  const [r, w, s, p, t, g, h] = bench(
    'phys',
    'weight',
    'spring',
    'pendulum',
    'timer',
    'piston',
    'heater',
  );
  r.use(w.id, s.id);
  assert.ok(Math.abs(mechanics(s, r.state.items).length - 3.924) < 1e-10);
  r.use(w.id, p.id);
  r.use(t.id, p.id);
  assert.equal(mechanics(s, r.state.items), null);
  assert.ok(readout(t, r.state)[0].endsWith(' s'));
  const before = pressure(g);
  r.change(g.id, 'set', 50);
  assert.equal(pressure(g), 2 * before);
  r.use(h.id, g.id);
  assert.ok(pressure(g) > 2 * before);
});
test('Several models can be compared and several inputs affect one model', () => {
  const [r, a, b, e, l, m, h, u, x] = bench(
    'bio',
    'leaf',
    'leaf',
    'eye',
    'light',
    'moisture',
    'heart',
    'lungs',
    'exercise',
  );
  const diameter = biology(e).value;
  r.use(l.id, e.id);
  assert.ok(biology(e).value < diameter);
  r.use(l.id, a.id);
  r.use(m.id, a.id);
  assert.ok(biology(a).value > biology(b).value);
  r.use(x.id, h.id);
  r.use(x.id, u.id);
  assert.equal(biology(h).value, 112);
  assert.ok(biology(u).value > 14);
});
test('Every shelf item has a working combination or parameter', () => {
  for (const [subject, keys] of Object.entries(shelves)) {
    for (const key of keys) {
      const r = new Sandbox(subject);
      const a = r.add(key);
      assert.ok(readout(a, r.state).length);
      assert.ok(
        keys.some((k) => r.action(a, { key: k }) || r.action({ key: k }, a)) || catalog[key].param,
        key,
      );
    }
  }
});
