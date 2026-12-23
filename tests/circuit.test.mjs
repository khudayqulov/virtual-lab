import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox, circuit, readout } = await import('../src/core/Sandbox.js');
const { lampLight } = await import('../src/core/Circuit.js');
const { plugs } = await import('../src/core/Wiring.js');

// Signed component numbers indicate which of the two physical plugs is used.
function bench(...items) {
  const room = new Sandbox('phys');
  for (const key of items) room.add(key);
  const p = (n) => ({ id: Math.abs(n), side: Math.sign(n) });
  function wire(a, b, id) {
    const lead = room.wire([p(a), p(b)], id);
    assert.ok(lead);
    return lead;
  }
  const read = (id) => circuit(room.find(id), room.state);
  return { room, wire, read, p };
}
function near(value, target) {
  assert.ok(Math.abs(value - target) < 1e-8, value + ' ≠ ' + target);
}

test('Rewire the same 6 V battery and two 12 Ω lamps from series to parallel, then undo', () => {
  const { room, wire, read } = bench('battery', 'lamp', 'lamp');
  wire(-1, -2);
  const middle = wire(2, -3);
  wire(3, 1);
  assert.equal(read(1).layout, 'series');
  assert.equal(read(1).current, 0.25);
  assert.equal(read(1).ohms, 24);
  for (const id of [2, 3]) {
    assert.equal(read(id).drop, 3);
    assert.equal(read(id).power, 0.75);
  }
  const dim = lampLight(read(2).power);
  wire(2, 1, middle.id);
  assert.equal(read(2).power, 3);
  assert.equal(read(3).power, 0);
  wire(-1, -3);
  assert.equal(read(1).layout, 'parallel');
  assert.equal(read(1).current, 1);
  assert.equal(read(1).ohms, 6);
  assert.equal(plugs(room.state).get('1:1').length, 2);
  for (const id of [2, 3]) {
    assert.equal(read(id).drop, 6);
    assert.equal(read(id).current, 0.5);
    assert.equal(read(id).power, 3);
    assert.ok(lampLight(read(id).power) > dim);
  }
  room.undo();
  room.undo();
  assert.equal(read(3).power, 0.75);
  assert.equal(read(1).layout, 'series');
});
test('Three branches can share plugs on another lamp, including an open lead', () => {
  const { room, wire, read, p } = bench('battery', 'lamp', 'lamp', 'lamp');
  wire(1, 2);
  wire(-2, -1);
  const branch = wire(2, -3);
  wire(3, -2);
  wire(2, 4);
  wire(-2, -4);
  assert.equal(read(1).current, 1.5);
  assert.equal(plugs(room.state).get('2:1').length, 3);
  room.wire([p(2), { x: 2, z: 0.4 }], branch.id);
  assert.equal(read(1).current, 1);
  assert.equal(read(3).closed, false);
  assert.equal(read(3).power, 0);
  assert.equal(read(2).power, 3);
  assert.equal(read(4).power, 3);
  room.change(2, 'remove');
  assert.equal(read(1).current, 0);
  assert.equal(plugs(room.state).has('2:1'), false);
  room.undo();
  assert.equal(read(1).current, 1);
});
test('Unequal loads follow P=I²R in series and P=U²/R in parallel', () => {
  const { room, wire, read } = bench('battery', 'lamp', 'lamp');
  room.change(3, 'set', 24);
  wire(1, 2);
  const w = wire(-2, 3);
  wire(-3, -1);
  near(read(2).power, 1 / 3);
  near(read(3).power, 2 / 3);
  wire(-2, -1, w.id);
  wire(1, 3);
  assert.equal(read(2).power, 3);
  assert.equal(read(3).power, 1.5);
  assert.equal(read(1).current, 0.75);
  room.change(1, 'set', 3);
  assert.equal(read(2).power, 0.75);
  assert.equal(read(3).power, 0.375);
});
test('Separate ammeters measure total and branch current. An open switch affects its own branch only', () => {
  const { room, wire, read } = bench(
    'battery',
    'lamp',
    'lamp',
    'ammeter',
    'ammeter',
    'switch',
    'voltmeter',
  );
  wire(1, 4);
  wire(-4, 2);
  wire(-4, 5);
  wire(-5, 6);
  wire(-6, 3);
  wire(-2, -1);
  wire(-3, -1);
  room.use(7, 3);
  assert.equal(read(4).current, 0.5);
  assert.equal(read(5).current, 0);
  assert.equal(readout(room.find(7), room.state)[0], '0 V');
  room.change(6, 'toggle');
  assert.equal(read(4).current, 1);
  assert.equal(read(5).current, 0.5);
  assert.equal(read(3).layout, 'parallel');
  assert.equal(readout(room.find(7), room.state)[0], '6 V');
  room.change(6, 'toggle');
  assert.equal(read(2).power, 3);
  assert.equal(read(3).power, 0);
});
test('A series lamp and two parallel lamps conserve power in a mixed circuit', () => {
  const { wire, read } = bench('battery', 'lamp', 'lamp', 'lamp');
  wire(1, 2);
  wire(-2, 3);
  wire(-2, 4);
  wire(-3, -1);
  wire(-4, -1);
  assert.equal(read(2).layout, 'mixed');
  assert.equal(read(1).ohms, 18);
  near(read(2).drop, 4);
  near(read(3).drop, 2);
  near(read(4).drop, 2);
  near(read(1).current * 6, read(2).power + read(3).power + read(4).power);
});
test('A balanced bridge has zero current across its middle resistor', () => {
  const { room, wire, read } = bench('battery', 'lamp', 'lamp', 'lamp', 'lamp', 'resistor');
  wire(1, 2);
  wire(-2, 3);
  wire(-3, -1);
  wire(1, 4);
  wire(-4, 5);
  wire(-5, -1);
  wire(-2, 6);
  wire(-4, -6);
  assert.equal(read(6).current, 0);
  assert.equal(read(2).power, 0.75);
  room.change(5, 'set', 24);
  assert.ok(read(6).current > 0);
  near(
    read(1).current * 6,
    [2, 3, 4, 5, 6].reduce((sum, id) => sum + read(id).power, 0),
  );
});
test('A bypassed bulb goes dark, and short protection is local and reversible', () => {
  const { room, wire, read } = bench('battery', 'lamp', 'lamp', 'battery', 'lamp');
  wire(1, 2);
  wire(-2, 3);
  wire(-3, -1);
  wire(4, 5);
  wire(-5, -4);
  wire(2, -2);
  assert.equal(read(2).power, 0);
  assert.equal(read(3).power, 3);
  assert.equal(read(1).short, false);
  const short = wire(1, -1);
  assert.equal(read(1).short, true);
  assert.equal(read(3).power, 0);
  assert.equal(read(5).power, 3);
  room.wire(null, short.id);
  assert.equal(read(3).power, 3);
});
test('Equal ideal sources share the load. Inconsistent parallel voltages trip protection', () => {
  const { room, wire, read } = bench('battery', 'lamp', 'battery');
  wire(1, 2);
  wire(-2, -1);
  wire(1, 3);
  wire(-1, -3);
  assert.equal(read(1).current, 0.25);
  assert.equal(read(3).current, 0.25);
  assert.equal(read(2).power, 3);
  room.change(3, 'set', 9);
  assert.equal(read(1).short, true);
  assert.equal(read(2).power, 0);
});
