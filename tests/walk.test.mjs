import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cabinet,
  table,
  inside,
  limit,
  route,
  move,
  worktopHit,
  deskPosition,
  onTable,
  shelfSlots,
  angleDiff,
  ease,
  distance,
} from '../src/core/LabWalk.js';

test('A long step stops before the worktop and slides along the counter', () => {
  const edge = move({ x: table.x, z: 2 }, 0, -9);
  assert.ok(edge.z >= 0.2 && edge.z < 0.281);
  const side = move(edge, 1, -2);
  assert.ok(Math.abs(side.x - edge.x - 1) < 1e-9);
  assert.ok(!inside(side));
  assert.deepEqual(limit({ x: -9, z: -9 }), { x: -4.24, z: -3 });
  assert.deepEqual(limit({ x: 8, z: 21 }), { x: 4.22, z: 3.43 });
});
test('Every walkable corner can reach both stations without cutting through the table', () => {
  const starts = [];
  for (let x = -4; x <= 4; x += 0.5)
    for (let z = -3; z <= 3; z += 0.5) if (!inside({ x, z })) starts.push({ x, z });
  for (const start of starts) {
    for (const dest of [
      { x: cabinet.x, z: -1.37 },
      { x: table.x, z: 1.14 },
      { x: 4.2, z: -2.66 },
    ]) {
      let p = start;
      for (const q of route(start, dest)) {
        const end = move(p, q.x - p.x, q.z - p.z);
        assert.ok(distance(end, q) < 1e-6);
        p = end;
      }
      assert.ok(distance(p, dest) < 1e-6);
    }
  }
  assert.deepEqual(route(starts[0], table), []);
});
test('Choosing a spot in first person round-trips into desk coordinates', () => {
  for (const x of [-3, -1, 0, 2, 3])
    for (const z of [-2, -1, 0, 1, 2]) {
      const p = { x, z };
      assert.ok(distance(deskPosition(onTable(p)), p) < 1e-8);
    }
  assert.deepEqual(deskPosition({ x: 10, z: -10 }), { x: 3.65, z: -2.25 });
});
test('All three cabinet arrangements fit behind both doors with distinct hit targets', () => {
  for (const count of [11, 15, 20]) {
    const slots = shelfSlots(Array.from({ length: count }, (_, i) => i));
    assert.equal(new Set(slots.map((p) => p.x + '-' + p.y)).size, count);
    for (const p of slots) {
      assert.ok(p.y >= 0.53 && p.y + p.h <= 2.251);
      assert.ok(p.z < cabinet.z && Math.abs(p.x - cabinet.x) + p.w / 2 <= cabinet.width / 2);
    }
  }
});
test('Turning crosses the angle seam on the shortest arc, with smooth endpoints', () => {
  assert.ok(Math.abs(angleDiff(-3, 3)) < 0.3);
  assert.equal(ease(0), 0);
  assert.equal(ease(1), 1);
  assert.equal(ease(0.5), 0.5);
});

test('A touch on the front rim places the instrument without walking through the counter', () => {
  const origin = { x: table.x, y: 1.56, z: 1.73 };
  const ray = { x: 0, y: -0.36, z: -1 };
  assert.ok(Math.abs(worktopHit(origin, ray).z - (table.z + table.depth / 2)) < 1e-8);
  assert.equal(worktopHit(origin, { ...ray, y: -0.6 }), undefined);
  assert.equal(worktopHit(origin, { ...ray, x: 2 }), undefined);
  assert.equal(worktopHit(origin, { ...ray, y: 0 }), undefined);
});
