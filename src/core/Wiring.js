import { catalog } from './Inventory.js';
import { tr } from './Experiments.js';

export const device = (a) => !!a && a.key !== 'wire' && catalog[a.key]?.group === 'circuit';
export const portKey = (p) => (p?.id == null ? null : p.id + ':' + p.side);
export const connected = (lead) => lead.ends.every((p) => p.id != null);
export const busy = () =>
  tr('Kontakt band. Bo‘sh kontaktni tanlang.', 'Контакт занят. Выберите свободный.');
export function plugs(state, except) {
  const taken = new Map();
  for (const lead of state.leads)
    lead.ends.forEach((p, end) => {
      if (p.id != null && lead.id !== except) taken.set(portKey(p), { lead, end });
    });
  return taken;
}
export function rebuild(state) {
  state.edges = state.leads.filter(connected).map((w) => w.ends.map((p) => p.id));
}
// A lead is either held in the hand (preview only), or stored with two
// individually positioned plugs. Only complete leads conduct current.
export function placeWire(state, ends, id) {
  const lead = state.leads.find((w) => w.id === id);
  if (id != null && !lead) return;
  if (!ends) {
    if (!lead) return;
    state.leads.splice(state.leads.indexOf(lead), 1);
    rebuild(state);
    return lead;
  }
  if (ends.length !== 2) return;
  const taken = plugs(state, id);
  for (const p of ends) {
    if (!p) return;
    if (p.id == null) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 3.65 || Math.abs(p.z) > 2.25)
        return;
    } else {
      if (
        !device(state.items.find((a) => a.id === p.id)) ||
        ![-1, 1].includes(p.side) ||
        taken.has(portKey(p))
      )
        return;
      taken.set(portKey(p), true);
    }
  }
  const wire = lead || { key: 'wire', id: state.nextLead-- };
  wire.ends = ends.map((p) => (p.id == null ? { x: p.x, z: p.z } : { id: p.id, side: p.side }));
  if (!lead) state.leads.push(wire);
  rebuild(state);
  return wire;
}
export function connectFree(state, a, b) {
  const taken = plugs(state);
  const free = ({ id }) => [1, -1].map((side) => ({ id, side })).find((p) => !taken.has(portKey(p)));
  if (a.key === 'wire') {
    const ends = [...a.ends];
    const i = ends.findIndex((p) => p.id == null);
    if (i < 0) return busy();
    ends[i] = free(b);
    if (!placeWire(state, ends, a.id)) return busy();
  } else if (!placeWire(state, [free(a), free(b)])) return busy();
}
// Each terminal accepts one plug, so a closed component is a single loop.
// Traversing a cell from its negative terminal to its positive adds voltage.
export function loopVoltage(start, state) {
  const next = new Map();
  for (const wire of state.leads.filter(connected)) {
    const [a, b] = wire.ends;
    next.set(portKey(a), b);
    next.set(portKey(b), a);
  }
  let p = { id: start.id, side: 1 },
    sum = 0;
  const seen = new Set();
  while (p && !seen.has(p.id)) {
    seen.add(p.id);
    const a = state.items.find((item) => item.id === p.id);
    if (a.key === 'battery') sum += a.value * p.side;
    p = next.get(portKey({ id: p.id, side: -p.side }));
  }
  return Math.abs(sum);
}
