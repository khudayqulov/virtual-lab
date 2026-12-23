// The outlet is the origin of the docking pad in table coordinates.
export const outlet = Object.freeze({ x: -2.94, z: 0.65 });
export const atOutlet = (p) => p?.x === outlet.x && p.z === outlet.z;
export const vesselForTap = (key) => ['cup', 'tube', 'cylinder'].includes(key);
export const clearOfTap = (p, r = 0.47) => Math.hypot(p.x - outlet.x, p.z - outlet.z) >= 0.72 + r;

// Only lessons with an existing water step accept water from the bench supply.
export const lessonTaps = {
  dilution: { key: 'cylinder', action: 'waterDose', field: 'waterDose', height: 2.18 },
  filtration: { key: 'cup', action: 'water', field: 'batch', height: 2.18 },
  'sodium-water': { key: 'cup', action: 'fill', field: 'water', height: 3.14 },
};
export function usingTap(s, action) {
  const tap = lessonTaps[s.id];
  return !!(tap && s.free && tap.action === action && atOutlet(s.desk?.placed[tap.key]));
}
