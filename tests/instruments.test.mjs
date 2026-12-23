import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox, circuit, readout, biology, mechanics } = await import('../src/core/Sandbox.js');
const { plugs } = await import('../src/core/Wiring.js');
const port = (a, side) => ({ id: a.id, side });
const loose = { x: -1.21, z: 0.95 };
function bench(subject, ...keys) {
  const room = new Sandbox(subject);
  return [room, ...keys.map((k) => room.add(k))];
}

test('Both ends of each lead are independent. Moving a device does not disconnect it.', () => {
  const [r, b, l, w] = bench('phys', 'battery', 'lamp', 'wire');
  const current = () => circuit(l, r.state).current;
  assert.equal(r.state.edges.length, 0);
  assert.equal(w.ends.length, 2);
  r.wire([port(b, 1), w.ends[1]], w.id);
  assert.equal(plugs(r.state).size, 1);
  assert.equal(current(), 0);
  r.wire([port(b, 1), port(l, -1)], w.id);
  assert.equal(current(), 0);
  const second = r.wire([port(l, 1), port(b, -1)]);
  assert.equal(current(), 0.5);
  r.change(l.id, 'move', { x: 2, z: 1 });
  assert.equal(current(), 0.5);
  r.wire([loose, port(b, -1)], second.id);
  assert.equal(current(), 0);
  r.undo();
  assert.equal(current(), 0.5);
  r.wire(null, w.id);
  assert.equal(current(), 0);
  r.undo();
  assert.equal(current(), 0.5);
  r.change(l.id, 'remove');
  assert.equal(r.state.edges.length, 0);
  assert.equal(plugs(r.state).size, 2);
  assert.equal(r.state.leads.length, 2);
  r.change(b.id, 'clear');
  assert.deepEqual(r.state.leads, []);
  r.undo();
  assert.equal(plugs(r.state).size, 2);
});
test('Bad drops do not change existing plugs, undo history or power', () => {
  const [r, b, l, p] = bench('phys', 'battery', 'lamp', 'piston');
  const w = r.wire([port(b, -1), port(l, 1)]);
  const prev = structuredClone(r.state);
  const count = r.undoStack.length;
  for (const ends of [
    [port(b, -1), port(b, -1)],
    [port(p, 1), loose],
    [port(l, -1), port(l, -1)],
    [port(b, 2), loose],
    [{ x: Infinity, z: 1 }, loose],
    [null, loose],
  ]) {
    assert.equal(r.wire(ends), undefined);
  }
  assert.equal(r.wire([port(l, 1), port(l, 1)], w.id), undefined);
  assert.deepEqual(r.state, prev);
  assert.equal(r.undoStack.length, count);
  assert.equal(new Sandbox('bio').wire([loose, loose]), undefined);
});
test('Series sources respect terminal polarity and a direct short is protected', () => {
  const [r, a, b, l] = bench('phys', 'battery', 'battery', 'lamp');
  r.wire([port(a, 1), port(b, -1)]);
  r.wire([port(b, 1), port(l, -1)]);
  r.wire([port(l, 1), port(a, -1)]);
  assert.equal(circuit(l, r.state).current, 1);
  r.change(b.id, 'disconnect');
  r.wire([port(a, 1), port(b, 1)]);
  r.wire([port(b, -1), port(l, -1)]);
  assert.equal(circuit(l, r.state).current, 0);
  r.change(a.id, 'disconnect');
  r.wire([port(a, 1), port(a, -1)]);
  assert.equal(circuit(a, r.state).short, true);
  assert.equal(circuit(a, r.state).current, 0);
});
test('A load, switch and ammeter respond to the same connected series loop', () => {
  const [r, a, l, s, m, v] = bench('phys', 'battery', 'lamp', 'switch', 'ammeter', 'voltmeter');
  for (const [u, t] of [
    [a, l],
    [l, s],
    [s, m],
    [m, a],
  ])
    r.wire([port(u, 1), port(t, -1)]);
  r.use(v.id, l.id);
  assert.equal(readout(v, r.state)[0], '0 V');
  r.change(s.id, 'toggle');
  assert.equal(readout(m, r.state)[1], '0.5 A');
  assert.equal(readout(v, r.state)[0], '6 V');
  r.change(a.id, 'set', 9);
  assert.equal(circuit(l, r.state).current, 0.75);
  r.change(m.id, 'remove');
  assert.equal(readout(v, r.state)[0], '0 V');
});
test('A connected thermostat controls the piston until moved. A weight can be lifted off its support.', () => {
  const [r, p, h, g, w, s, t] = bench('phys', 'piston', 'heater', 'gauge', 'weight', 'spring', 'timer');
  r.use(h.id, p.id);
  r.use(g.id, p.id);
  const before = readout(g, r.state)[0];
  r.change(h.id, 'set', 70);
  assert.notEqual(readout(g, r.state)[0], before);
  r.change(h.id, 'move', { x: 2, z: 2 });
  r.change(h.id, 'set', 35);
  assert.equal(p.temp, 70);
  r.use(w.id, s.id);
  r.use(t.id, s.id);
  assert.ok(mechanics(s, r.state.items));
  r.change(w.id, 'move', { x: 1, z: -2 });
  assert.equal(mechanics(s, r.state.items), null);
  assert.equal(w.target, undefined);
  r.undo();
  assert.equal(mechanics(s, r.state.items).weight.id, w.id);
});
test('Bio instruments track light, climate, exertion and the selected model without changing other models', () => {
  const [r, eye, leaf, h, l, m, light, w, climate, lens, frog] = bench(
    'bio',
    'eye',
    'leaf',
    'heart',
    'lungs',
    'monitor',
    'light',
    'exercise',
    'climate',
    'lens',
    'frog',
  );
  r.use(light.id, eye.id);
  const dim = biology(eye).value;
  r.change(light.id, 'set', 8000);
  assert.ok(biology(eye).value < dim);
  r.use(light.id, leaf.id);
  r.use(climate.id, leaf.id);
  const healthy = biology(leaf).value;
  r.change(climate.id, 'set', 43);
  assert.ok(biology(leaf).value < healthy);
  r.change(light.id, 'set', 0);
  assert.equal(biology(leaf).value, 0);
  assert.equal(eye.light, 8000);
  r.use(w.id, h.id);
  r.use(m.id, h.id);
  r.change(w.id, 'set', 60);
  assert.match(readout(m, r.state)[0], /133 bpm/);
  r.use(w.id, l.id);
  r.use(m.id, l.id);
  r.change(w.id, 'set', 100);
  assert.equal(biology(l).value, 38);
  assert.equal(biology(h).value, 133);
  r.use(lens.id, frog.id);
  r.change(frog.id, 'set', 4);
  assert.equal(lens.target, frog.id);
  r.change(frog.id, 'remove');
  assert.equal(lens.target, undefined);
});

test('A direct shelf drop has one undo step, including a failed second load', () => {
  const [r, p] = bench('phys', 'pendulum');
  const count = r.undoStack.length;
  const { item } = r.putOn('weight', p.id);
  assert.equal(item.target, p.id);
  assert.equal(r.undoStack.length, count + 1);
  assert.ok(r.putOn('weight', p.id).error);
  assert.equal(r.state.items.length, 2);
  r.undo();
  assert.equal(r.state.items.length, 1);
  const [bio, eye] = bench('bio', 'eye');
  const initial = biology(eye).value;
  bio.putOn('light', eye.id);
  assert.notEqual(biology(eye).value, initial);
  bio.undo();
  assert.equal(biology(bio.find(eye.id)).value, initial);
  assert.equal(bio.state.items.length, 1);
});
