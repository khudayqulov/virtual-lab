// Room coordinates are in metres. Furniture bounds already include shoulder clearance.
export const cabinet = { x: -1.91, z: -3.52, width: 2.8 };
export const table = { x: 1.52, z: -0.93, width: 3.26, depth: 1.68, top: 0.94 };
const inset = 0.29;
const island = {
  left: table.x - table.width / 2 - inset,
  right: table.x + table.width / 2 + inset,
  back: table.z - table.depth / 2 - inset,
  front: table.z + table.depth / 2 + inset,
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
export const ease = (t) => t * t * (3 - 2 * t);
export const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const inside = (p) =>
  p.x > island.left && p.x < island.right && p.z > island.back && p.z < island.front;
export const limit = (p) => ({ x: clamp(p.x, -4.24, 4.22), z: clamp(p.z, -3, 3.43) });
export function move(p, dx, dz) {
  const target = limit({ x: p.x + dx, z: p.z + dz });
  const count = Math.max(1, Math.ceil(distance(p, target) / 0.08));
  const sx = (target.x - p.x) / count,
    sz = (target.z - p.z) / count;
  const pos = { x: p.x, z: p.z };
  for (let i = 0; i < count; i++) {
    if (!inside({ x: pos.x + sx, z: pos.z })) pos.x += sx;
    if (!inside({ x: pos.x, z: pos.z + sz })) pos.z += sz;
  }
  return pos;
}
function clear(a, b) {
  let lo = 0,
    hi = 1;
  for (const [v, d, min, max] of [
    [a.x, b.x - a.x, island.left, island.right],
    [a.z, b.z - a.z, island.back, island.front],
  ]) {
    if (Math.abs(d) < 1e-8) {
      if (v <= min || v >= max) return true;
      continue;
    }
    const u = (min - v) / d,
      w = (max - v) / d;
    lo = Math.max(lo, Math.min(u, w));
    hi = Math.min(hi, Math.max(u, w));
  }
  return lo >= hi;
}
// Shortest walk around the work island, without cutting through its corners.
export function route(start, to) {
  const end = limit(to);
  if (inside(end)) return [];
  const nodes = [start, end];
  for (const x of [island.left - 0.04, island.right + 0.04])
    for (const z of [island.back - 0.04, island.front + 0.04]) nodes.push({ x, z });
  const paths = nodes.map(() => []),
    cost = nodes.map(() => Infinity),
    seen = new Set();
  cost[0] = 0;
  while (seen.size < nodes.length) {
    let best = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!seen.has(i) && (best === -1 || cost[i] < cost[best])) best = i;
    if (best === 1) break;
    seen.add(best);
    nodes.forEach((p, i) => {
      const next = cost[best] + distance(nodes[best], p);
      if (next < cost[i] && clear(nodes[best], p)) {
        cost[i] = next;
        paths[i] = [...paths[best], p];
      }
    });
  }
  return paths[1];
}
export function deskPosition(point) {
  return {
    x: clamp(((point.x - table.x) * 8.6) / table.width, -3.65, 3.65),
    z: clamp(((point.z - table.z) * 5.6) / table.depth, -2.25, 2.25),
  };
}
export function onTable({ x, z }) {
  return { x: table.x + (x * table.width) / 8.6, z: table.z + (z * table.depth) / 5.6 };
}
export function shelfSlots(keys) {
  const cols = keys.length > 16 ? 5 : 4;
  const rows = Math.ceil(keys.length / cols);
  const w = 2.63 / cols,
    h = 1.72 / rows;
  return keys.map((key, i) => ({
    key,
    x: cabinet.x + ((i % cols) - (cols - 1) / 2) * w,
    y: 0.53 + (rows - 1 - Math.floor(i / cols)) * h,
    z: cabinet.z - 0.19,
    w,
    h,
  }));
}

// Include the lip of the countertop, especially for small touch screens.
export function worktopHit(o, d) {
  if (d.y >= 0) return;
  let enter = (table.top - o.y) / d.y,
    exit = (table.top - 0.08 - o.y) / d.y;
  for (const [axis, span] of [
    ['x', table.width],
    ['z', table.depth],
  ]) {
    const offset = table[axis] - o[axis];
    if (Math.abs(d[axis]) < 1e-8) {
      if (Math.abs(offset) > span / 2) return;
      continue;
    }
    const middle = offset / d[axis],
      delta = span / 2 / Math.abs(d[axis]);
    enter = Math.max(enter, middle - delta);
    exit = Math.min(exit, middle + delta);
  }
  if (enter <= exit && enter > 0) return { x: o.x + d.x * enter, z: o.z + d.z * enter };
}
