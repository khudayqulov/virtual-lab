import { test } from 'node:test';
import assert from 'node:assert/strict';
import { outlet, atOutlet, lessonTaps, clearOfTap } from '../src/core/WaterTap.js';
import { put, kits, startDesk } from '../src/core/Desk.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox } = await import('../src/core/Sandbox.js');
const { volume, acidity } = await import('../src/core/Mixture.js');
const { createState } = await import('../src/core/Experiments.js');
const { freeAction, applyFree } = await import('../src/core/FreeMode.js');

for (const [key, capacity] of [
  ['cup', 250],
  ['cylinder', 100],
  ['tube', 25],
]) {
  test('Faucet cuts off exactly at capacity for ' + key, () => {
    const r = new Sandbox('chem');
    const a = r.add(key, outlet);
    assert.equal(r.docked, a);
    const flow = r.openTap();
    assert.ok(flow.advance(2.5));
    assert.equal(flow.advance(999), false);
    assert.equal(volume(a), capacity);
    assert.equal(r.openTap(), undefined);
    assert.ok(r.undock());
    assert.ok(clearOfTap(a));
    assert.equal(volume(a), capacity);
    assert.equal(flow.advance(10), false);
  });
}
test('Partial water fills preserve dissolved quantities, update readings and undo as a group', () => {
  const r = new Sandbox('chem');
  const a = r.add('cup'),
    acid = r.add('acid');
  r.use(acid.id, a.id);
  const before = acidity(a);
  assert.ok(r.dock(a.id));
  const flow = r.openTap();
  flow.advance(15);
  flow.advance(10);
  flow.close();
  assert.equal(flow.advance(22), false);
  assert.equal(volume(a), 50);
  assert.equal(a.mix.acid, 25);
  assert.ok(acidity(a) > before);
  const another = r.openTap();
  another.advance(14.7);
  another.close();
  assert.equal(volume(a), 64.7);
  r.undo();
  assert.equal(volume(r.docked), 50);
  r.undo();
  assert.equal(volume(r.docked), 25);
});
test('Invalid objects stay clear of tap and a stale animation cannot refill the next cup', () => {
  const r = new Sandbox('chem');
  assert.equal(r.openTap(), undefined);
  assert.equal(r.dock(r.add('rod').id), false);
  const first = r.add('cup', outlet);
  const second = r.add('tube', outlet);
  assert.equal(r.docked, first);
  assert.ok(!atOutlet(second));
  assert.equal(r.dock(second.id), false);
  const pour = r.openTap();
  pour.advance(5);
  r.change(first.id, 'move', { x: 2, z: 1 });
  assert.ok(r.dock(second.id));
  assert.equal(pour.advance(50), false);
  assert.equal(volume(first), 5);
  assert.equal(volume(second), 0);
  r.change(second.id, 'clear');
  assert.equal(r.docked, undefined);
  assert.equal(new Sandbox('bio').docked, undefined);
});
for (const [id, tap] of Object.entries(lessonTaps)) {
  test('Free practice tap keeps protective equipment and measurement rules in ' + id, () => {
    const s = createState(id);
    s.free = true;
    startDesk(s);
    const vessel = kits[id].find((a) => a.key === tap.key);
    put(s, vessel, outlet);
    assert.equal(freeAction(s, tap.action), undefined);
    s.protected = true;
    assert.ok(freeAction(s, tap.action));
    put(s, vessel);
    assert.equal(freeAction(s, tap.action), undefined);
    put(s, vessel, outlet);
    assert.ok(applyFree(s, tap.action));
    assert.equal(s.desk.placed.water, undefined);
    assert.equal(freeAction(s, tap.action), undefined);
    if (id === 'dilution') assert.equal(s.measured, s.params.waterDose);
    if (id === 'filtration') assert.ok(s.setup.water);
    if (id === 'sodium-water') assert.ok(s.filled);
  });
}
