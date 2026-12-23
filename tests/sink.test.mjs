import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sinkAction, lessonSink, finishLessonSink, dimensions, sinkFrame } from '../src/core/Sink.js';
import { outlet, lessonTaps } from '../src/core/WaterTap.js';
import { startDesk, put, kits } from '../src/core/Desk.js';
globalThis.localStorage = { getItem: () => null, setItem() {} };
const { Sandbox } = await import('../src/core/Sandbox.js');
const { volume } = await import('../src/core/Mixture.js');
const { createState } = await import('../src/core/Experiments.js');
const { freeAction, applyFree } = await import('../src/core/FreeMode.js');

for (const key of ['cup', 'cylinder', 'tube']) {
  test(key + ' can drain, rinse and be refilled without changing its identity or other vessels', () => {
    const room = new Sandbox('chem');
    const a = room.add(key, outlet),
      second = room.add('cup');
    const capacity = dimensions[key][2];
    const flow = room.openTap();
    flow.advance(capacity);
    assert.equal(volume(a), capacity);
    assert.equal(sinkAction(a), 'drain');
    const count = room.undoStack.length;
    room.change(a.id, 'wash');
    room.change(a.id, 'empty');
    room.change(second.id, 'wash');
    assert.equal(room.undoStack.length, count);
    assert.equal(volume(a), capacity);
    room.change(a.id, 'drain');
    assert.equal(volume(a), 0);
    assert.equal(a.care, 'drained');
    assert.equal(sinkAction(a), 'wash');
    room.change(a.id, 'wash');
    assert.equal(a.care, 'washed');
    assert.equal(room.docked, a);
    assert.equal(second.care, undefined);
    const fill = room.openTap();
    fill.advance(7.5);
    fill.close();
    assert.equal(a.care, 'used');
    assert.deepEqual(a.mix, { water: 7.5 });
    assert.ok(room.undock());
    room.change(a.id, 'drain');
    assert.equal(volume(a), 7.5);
    room.undo();
    room.undo();
    assert.equal(room.docked.care, 'washed');
    room.undo();
    assert.equal(room.docked.care, 'drained');
    room.undo();
    assert.equal(volume(room.docked), capacity);
    assert.equal(room.docked.id, a.id);
  });
}

test('Filters, solids and solutions cannot be washed into the drain', () => {
  const r = new Sandbox('chem');
  const a = r.add('cup', outlet);
  const filter = r.add('filter');
  const flow = r.openTap();
  flow.advance(100);
  flow.close();
  r.use(filter.id, a.id);
  assert.equal(sinkAction(a), undefined);
  r.change(a.id, 'drain');
  assert.equal(volume(a), 100);
  r.use(filter.id, a.id);
  r.use(r.add('sand').id, a.id);
  assert.equal(sinkAction(a), 'waste');
  r.use(r.add('acid').id, a.id);
  const original = { ...a.mix };
  assert.ok(original.acid && original.sand && original.water);
  r.change(a.id, 'drain');
  r.change(a.id, 'wash');
  assert.deepEqual(a.mix, original);
  r.change(a.id, 'waste');
  assert.deepEqual(r.state.waste, original);
  assert.deepEqual(a.mix, {});
  assert.equal(sinkAction(a), 'wash');
  r.undo();
  assert.deepEqual(r.docked.mix, original);
  assert.equal(r.state.waste, undefined);
});

for (const [id, spec] of Object.entries(lessonTaps)) {
  test(id + ' only drains plain water in free practice, then lets the student remeasure', () => {
    const s = createState(id);
    s.free = true;
    startDesk(s);
    const vessel = kits[id].find((it) => it.key === spec.key);
    put(s, vessel, outlet);
    assert.equal(lessonSink(s), undefined);
    s.protected = true;
    assert.equal(lessonSink(s), 'wash');
    assert.ok(applyFree(s, spec.action));
    assert.equal(lessonSink(s), 'drain');
    assert.equal(finishLessonSink(s, 'wash'), false);
    put(s, vessel);
    assert.equal(finishLessonSink(s, 'drain'), false);
    put(s, vessel, outlet);
    assert.equal(finishLessonSink(s, 'drain'), true);
    assert.equal(finishLessonSink(s, 'wash'), true);
    assert.deepEqual(s.desk.placed[spec.key], outlet);
    assert.ok(freeAction(s, spec.action));
    assert.ok(applyFree(s, spec.action));
    if (id === 'filtration') s.setup.sand = true;
    if (id === 'sodium-water') s.drops = 1;
    if (id === 'dilution') s.free = false;
    assert.equal(lessonSink(s), undefined);
    assert.equal(finishLessonSink(s, 'drain'), false);
  });
}
test('Animation keeps the waterline inside each glass and empties the rinse before setting it down', () => {
  for (const [kind, [r, h, capacity]] of Object.entries(dimensions)) {
    for (const action of ['wash', 'drain']) {
      for (const amount of [capacity, capacity * 0.2, 1]) {
        let prev = 0,
          peak = 0,
          poured = false,
          ran = false;
        for (let i = 0; i <= 100; i++) {
          const f = sinkFrame(kind, action, amount, i / 100, capacity);
          assert.ok(f.amount >= 0 && f.amount <= capacity);
          assert.ok(Number.isFinite(f.line) && Number.isFinite(f.angle));
          if (f.depth > 0) assert.ok(f.line + (r - 0.044) * Math.abs(Math.tan(f.angle)) <= h + 1e-6);
          if (f.stream) {
            assert.ok(f.lipY > 0);
            assert.ok(f.amount <= prev);
            poured = true;
          }
          if (f.jet) ran = true;
          prev = f.amount;
          peak = Math.max(peak, f.amount);
          if (i === 100) assert.ok(f.angle === 0 && f.amount === 0 && f.x === 0);
        }
        assert.ok(peak > 0);
        assert.ok(poured);
        assert.equal(ran, action === 'wash');
      }
    }
  }
  assert.ok(sinkFrame('dilution', 'wash', 0, 0.3, 10).amount <= 10);
});
