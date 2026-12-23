import { catalog } from './Inventory.js';
import { tr } from './Experiments.js';

export const device = (a) => !!a && a.key !== 'wire' && catalog[a.key]?.group === 'circuit';
export const portKey = (p) => (p?.id == null ? null : p.id + ':' + p.side);
export const connected = (lead) => lead.ends.every((p) => p.id != null);
export const sameContact = () =>
  tr('Simning ikkinchi uchini boshqa kontaktga ulang.', 'Подключите второй конец к другому контакту.');
export function plugs(state, except) {
  const taken = new Map();
  for (const lead of state.leads)
    lead.ends.forEach((p, end) => {
      if (p.id == null || lead.id === except) return;
      const k = portKey(p);
      if (!taken.has(k)) taken.set(k, []);
      taken.get(k).push({ lead, end });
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
  if (ends[0]?.id != null && portKey(ends[0]) === portKey(ends[1])) return;
  for (const p of ends) {
    if (!p) return;
    if (p.id == null) {
      if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 3.65 || Math.abs(p.z) > 2.25)
        return;
    } else {
      if (!device(state.items.find((a) => a.id === p.id)) || ![-1, 1].includes(p.side)) return;
    }
  }
  const wire = lead || { key: 'wire', id: state.nextLead-- };
  wire.ends = ends.map((p) => (p.id == null ? { x: p.x, z: p.z } : { id: p.id, side: p.side }));
  if (!lead) state.leads.push(wire);
  rebuild(state);
  return wire;
}
export function connectFree(state, a, b) {
  // The two-item shortcut cannot infer which junction the student intends.
  // Where the side is ambiguous require an explicit terminal gesture.
  const choose = () =>
    tr('Sim uchini kerakli kontaktga torting.', 'Перетащите конец на нужный контакт.');
  const taken = plugs(state);
  const free = ({ id }) => [1, -1].map((side) => ({ id, side })).find((p) => !taken.has(portKey(p)));
  if (a.key === 'wire') {
    const ends = [...a.ends];
    const i = ends.findIndex((p) => p.id == null);
    if (i < 0) return choose();
    ends[i] = free(b);
    if (!placeWire(state, ends, a.id)) return choose();
  } else if (!placeWire(state, [free(a), free(b)])) return choose();
}
