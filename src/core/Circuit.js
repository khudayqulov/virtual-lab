import { connected, device, portKey } from './Wiring.js';

const epsilon = 1e-9;
const clean = (v) => (Math.abs(v) < epsilon ? 0 : Number(v.toPrecision(12)));
const cache = new WeakMap();

// Each complete cable joins two terminals into one electrical node. Passing
// through a device is a separate step, even when its resistance is zero.
function groups(nodes, links) {
  const parent = new Map(nodes.map((n) => [n, n]));
  function root(n) {
    let p = n;
    while (parent.get(p) !== p) p = parent.get(p);
    parent.set(n, p);
    return p;
  }
  for (const { u, v } of links) parent.set(root(u), root(v));
  return root;
}

// Solve the conductance equations of a connected graph with one node at
// zero volts. The reduced Laplacian is positive definite.
function potentials(nodes, links, injections = new Map()) {
  const index = new Map(nodes.map((n, i) => [n, i]));
  const size = nodes.length;
  const matrix = nodes.map(() => new Float64Array(size + 1));
  for (const [i, n] of nodes.entries()) matrix[i][size] = injections.get(n) ?? 0;
  for (const { u, v, g = 1, offset = 0 } of links) {
    const x = index.get(u),
      y = index.get(v);
    if (x === y) continue;
    matrix[x][x] += g;
    matrix[y][y] += g;
    matrix[x][y] -= g;
    matrix[y][x] -= g;
    matrix[x][size] -= g * offset;
    matrix[y][size] += g * offset;
  }
  for (let i = 1; i < size; i++) {
    const pivot = matrix[i][i];
    for (let j = i; j <= size; j++) matrix[i][j] /= pivot;
    for (let r = 1; r < size; r++) {
      if (r === i) continue;
      const factor = matrix[r][i];
      if (!factor) continue;
      for (let j = i; j <= size; j++) matrix[r][j] -= factor * matrix[i][j];
    }
  }
  return new Map(nodes.map((n, i) => [n, i ? matrix[i][size] : 0]));
}

function solveIsland(parts, result) {
  const nodes = [...new Set(parts.flatMap((p) => [p.u, p.v]))];
  const ideal = parts.filter((p) => !p.r);
  const loads = parts.filter((p) => p.r);
  const sources = parts.filter((p) => p.a.key === 'battery');
  // Batteries, ammeters and closed switches constrain voltage differences.
  // Build one supernode per group, keeping cell polarity in the offsets.
  const group = groups(nodes, ideal);
  const roots = [...new Set(nodes.map(group))];
  const offsets = new Map();
  let short = false;
  for (const root of roots) {
    offsets.set(root, 0);
    const todo = [root];
    while (todo.length) {
      const n = todo.pop();
      for (const { u, v, emf } of ideal) {
        if (n !== u && n !== v) continue;
        const other = n === u ? v : u;
        const value = offsets.get(n) + (n === u ? -emf : emf);
        if (!offsets.has(other)) {
          offsets.set(other, value);
          todo.push(other);
        } else if (Math.abs(offsets.get(other) - value) > epsilon) short = true;
      }
    }
  }
  // An inconsistent ideal loop trips only the affected network's protection.
  if (short) {
    for (const { a } of parts) Object.assign(result.get(a.id), { short: true, closed: true, ohms: 0 });
    return;
  }
  const reference = potentials(
    roots,
    loads.map(({ u, v, r }) => ({
      u: group(u),
      v: group(v),
      g: 1 / r,
      offset: offsets.get(u) - offsets.get(v),
    })),
  );
  const voltage = (n) => reference.get(group(n)) + offsets.get(n);
  const balance = new Map(nodes.map((n) => [n, 0]));
  for (const p of loads) {
    const i = (voltage(p.u) - voltage(p.v)) / p.r;
    p.flow = clean(i);
    balance.set(p.u, balance.get(p.u) - i);
    balance.set(p.v, balance.get(p.v) + i);
  }
  // Recover branch currents by Kirchhoff's current law. Indistinguishable
  // parallel ideal paths share current equally (minimum-norm solution).
  for (const root of roots) {
    const edges = ideal.filter((p) => group(p.u) === root);
    if (!edges.length) continue;
    const flow = potentials(
      nodes.filter((n) => group(n) === root),
      edges,
      balance,
    );
    for (const p of edges) p.flow = clean(flow.get(p.u) - flow.get(p.v));
  }

  const live = parts.filter((p) => p.flow);
  const lamps = live.filter((p) => p.a.key === 'lamp');
  const junction = groups(
    nodes,
    ideal.filter((p) => !p.emf),
  );
  const pair = (p) => [junction(p.u), junction(p.v)].sort().join('/');
  const series =
    live.length > 0 && nodes.every((n) => live.filter((p) => p.u === n || p.v === n).length <= 2);
  let layout = '';
  if (lamps.length > 1)
    layout = lamps.every((p) => pair(p) === pair(lamps[0])) ? 'parallel' : series ? 'series' : 'mixed';
  const supply =
    sources.length === 1
      ? sources[0].emf
      : series
        ? clean(loads.reduce((sum, p) => sum + Math.abs(p.flow * p.r), 0))
        : null;
  const total =
    sources.length === 1 ? Math.abs(sources[0].flow) : series ? Math.abs(live[0].flow) : null;
  const ohms = supply == null ? null : total ? clean(supply / total) : Infinity;
  for (const p of parts) {
    const current = Math.abs(p.flow);
    const drop = clean(Math.abs(voltage(p.u) - voltage(p.v)));
    // An open spur must not switch off the branches which still have a return path.
    const alternate = groups(
      nodes,
      parts.filter((q) => q !== p),
    );
    const closed = alternate(p.u) === alternate(p.v);
    result.set(p.a.id, {
      current,
      drop,
      closed,
      short: false,
      ohms,
      voltage: supply,
      total,
      layout,
      power: p.r ? clean(current * drop) : 0,
    });
  }
}

function solve(devices, wires) {
  const terminals = devices.flatMap((a) => [-1, 1].map((side) => portKey({ id: a.id, side })));
  const node = groups(terminals, wires);
  const result = new Map();
  const parts = [];
  for (const a of devices) {
    result.set(a.id, {
      current: 0,
      drop: 0,
      power: 0,
      short: false,
      closed: false,
      ohms: Infinity,
      voltage: null,
      total: null,
      layout: '',
    });
    if (a.key === 'switch' && !a.on) continue;
    parts.push({
      a,
      u: node(portKey({ id: a.id, side: 1 })),
      v: node(portKey({ id: a.id, side: -1 })),
      emf: a.key === 'battery' ? a.value : 0,
      r: ['lamp', 'resistor'].includes(a.key) ? a.value : 0,
    });
  }
  const island = groups([...new Set(terminals.map(node))], parts);
  for (const root of new Set(parts.map((p) => island(p.u))))
    solveIsland(
      parts.filter((p) => island(p.u) === root),
      result,
    );
  return result;
}

export function circuit(item, state) {
  const devices = state.items.filter(device);
  const wires = state.leads
    .filter(connected)
    .map(({ ends: [a, b] }) => ({ u: portKey(a), v: portKey(b) }));
  const signature = JSON.stringify([devices.map((a) => [a.id, a.key, a.value, a.on]), wires]);
  let saved = cache.get(state);
  if (saved?.signature !== signature) {
    saved = { signature, result: solve(devices, wires) };
    cache.set(state, saved);
  }
  return saved.result.get(item.id);
}

// Fixed reference across the whole table, including independent circuits.
// The display compresses high powers so the glass keeps visible highlights.
export const lampLight = (watts) => (watts <= 0 ? 0 : watts / (watts + 2));
