import * as T from '../../lib/three.js';
import { part, box, cylinder, mesh, mount, path, print, ring, solid } from './Glassware.js';
import { vessel } from './Benches.js';
import { faucet } from './Faucet.js';
import { lessonTaps, atOutlet } from '../core/WaterTap.js';
import { assembly, position, stirring, clamp } from '../core/Desk.js';

const base = {
  'ohms-law': 'lamp',
  'gas-pressure': 'chamber',
  breathing: 'jar',
  pendulum: 'stand',
  spring: 'stand',
  filtration: 'shelf',
};
const v = (...p) => new T.Vector3(...p);
const pi = Math.PI;
const ease = (t) => {
  const u = clamp(t, 0, 1);
  return u * u * (3 - 2 * u);
};
export function loose(r, m, a) {
  const g = part(r, a.key, 0, 0);
  const steel = m.steel,
    ink = solid(0x1c303f),
    mint = solid(0x038f84);
  const ball = (radius, mat, x, y, z) => mesh(g, new T.SphereGeometry(radius, 28, 18), mat, x, y, z);
  switch (a.key) {
    case 'water':
    case 'acid':
    case 'base':
    case 'sand': {
      const dry = a.key === 'sand';
      const h = dry ? 0.86 : 1.49;
      const bottle = vessel(
        g,
        m,
        0,
        0.464,
        h,
        { water: 'H₂O', acid: 'HCl', base: 'NaOH', sand: 'SiO₂' }[a.key],
      );
      const color = new T.Color(dry ? 0xb88543 : a.key === 'acid' ? 0xffdc9a : 0x60c7f5);
      bottle.fill(0.78, color);
      if (dry) cylinder(g, solid(0xc19050), 0.413, 0.52, 0, 0.37, 0);
      const lid = cylinder(
        g,
        solid(dry ? 0xbb783a : a.key === 'acid' ? 0xdb443a : a.key === 'base' ? 0x0a8276 : 0x1f6eb9),
        0.49,
        0.16,
        0,
        h + 0.09,
        0,
      );
      g.userData.lid = lid;
      break;
    }
    case 'rod': {
      const bar = cylinder(g, m.glass, 0.061, 2.41, 0, 1.21, 0);
      cylinder(bar, mint, 0.068, 0.45, 0, 0.98, 0);
      cylinder(bar, steel, 0.054, 0.98, 0, -0.66, 0);
      break;
    }
    case 'paper': {
      for (let i = 0; i < 3; i++) cylinder(g, solid(0xfff4dd), 0.53, 0.017, 0, 0.022 + i * 0.023, 0);
      break;
    }
    case 'thread':
      cylinder(g, ink, 0.24, 0.45, 0, 0.26, 0);
      for (let j = 0; j < 18; j++) ring(g, solid(0xe2c18a), 0.24, 0.019, 0, 0.07 + j * 0.022, 0);
      for (const y of [0.02, 0.51]) cylinder(g, steel, 0.34, 0.035, 0, y, 0);
      break;
    case 'bob':
      ball(0.251, solid(0xdd9940, 0.21), 0, 0.26, 0);
      ring(g, steel, 0.065, 0.012, 0, 0.51, 0).rotation.x = 0;
      break;
    case 'spring':
      path(
        g,
        steel,
        0.026,
        Array.from({ length: 168 }, (_, i) => [
          0.198 * Math.cos(i * 0.5),
          0.035 + 0.0054 * i,
          0.198 * Math.sin(i * 0.5),
        ]),
      );
      break;
    case 'ruler':
      box(g, solid(0xfff2cb), 1.49, 0.055, 0.33, 0.016, 0, 0.04, 0);
      for (let i = 0; i < 27; i++)
        box(g, ink, 0.012, 0.009, i % 5 ? 0.1 : 0.2, 0.003, -0.67 + i * 0.05, 0.07, -0.05);
      break;
    case 'weight':
      cylinder(g, steel, 0.28, 0.45, 0, 0.24, 0);
      ring(g, ink, 0.28, 0.028, 0, 0.29, 0);
      ring(g, steel, 0.1, 0.024, 0, 0.55, 0).rotation.x = 0;
      break;
    case 'piston':
      cylinder(g, steel, 1.34, 0.15, 0, 0.09, 0);
      ring(g, ink, 1.32, 0.044, 0, 0.09, 0);
      cylinder(g, steel, 0.15, 1.32, 0, 0.78, 0);
      break;
    case 'gas':
      cylinder(g, solid(0x188e9b), 0.39, 1.12, 0, 0.57, 0);
      ball(0.39, solid(0x188e9b), 0, 1.1, 0);
      cylinder(g, steel, 0.11, 0.25, 0, 1.54, 0);
      box(g, ink, 0.51, 0.09, 0.16, 0.025, 0, 1.68, 0);
      break;
    case 'tube':
      for (const side of [-1, 1])
        path(g, mint, 0.084, [
          [0, 0.105, -0.68],
          [0, 0.105, 0],
          [side * 0.51, 0.105, 0.46],
        ]);
      break;
    case 'left':
    case 'right':
      ball(0.317, solid(a.key === 'left' ? 0xff9363 : 0xf45e76), 0, 0.32, 0);
      break;
    case 'membrane':
      cylinder(g, solid(0x2862a4), 0.77, 0.1, 0, 0.062, 0);
      cylinder(g, mint, 0.16, 0.13, 0, 0.16, 0);
      break;
    case 'red':
    case 'black': {
      const wire = solid(a.key === 'red' ? 0xd52225 : 0x12202b);
      path(g, wire, 0.048, [
        [-0.55, 0.09, 0.15],
        [-0.42, 0.06, -0.32],
        [0.2, 0.06, -0.34],
        [0.46, 0.06, -0.11],
        [0.47, 0.06, 0.18],
        [-0.1, 0.06, 0.31],
      ]);
      for (const [x, z] of [
        [-0.55, 0.25],
        [-0.1, 0.37],
      ]) {
        cylinder(g, wire, 0.084, 0.26, x, 0.085, z).rotation.x = pi / 2;
        cylinder(g, steel, 0.037, 0.17, x, 0.088, z + 0.19).rotation.x = pi / 2;
      }
      break;
    }
  }
  return g;
}
function cables(scene) {
  const wires = [];
  const update = (i, a, b, color, key) => {
    let wire = wires[i];
    const signature = [...a, ...b].join('/');
    if (wire?.userData.signature !== signature) {
      const pts = [
        a,
        [a[0], 0.082, a[2] + 0.27],
        [(a[0] + b[0]) / 2, 0.056, (a[2] + b[2]) / 2 + 0.45],
        [b[0], 0.068, b[2] + 0.28],
        b,
      ];
      if (!wire) {
        wire = wires[i] = path(scene, solid(color), 0.043, pts);
        wire.userData.grab = key;
      } else {
        wire.geometry.dispose();
        wire.geometry = new T.TubeGeometry(
          new T.CatmullRomCurve3(pts.map((p) => v(...p))),
          48,
          0.043,
          8,
        );
      }
      wire.userData.signature = signature;
    }
    wire.visible = true;
  };
  return (s) => {
    wires.forEach((w) => (w.visible = false));
    const p = (k) => position(s, k),
      source = p('source'),
      lamp = p('lamp'),
      sw = p('switch');
    for (const i of [0, 1]) {
      const sign = i ? 1 : -1,
        key = i ? 'red' : 'black',
        attached = s.cables[i ? 'positive' : 'negative'];
      if (attached && source && p(key)) {
        const end =
          s.cables[key] && lamp && s.desk.held?.key !== key
            ? [lamp.x + sign * 0.64, 0.18, lamp.z + 0.73]
            : [p(key).x - 0.52, 0.08, p(key).z + 0.27];
        update(i, [source.x + sign * 0.44, 0.38, source.z + 0.86], end, i ? 0xde1d27 : 0x191d2b, key);
      }
      if (sw && lamp)
        update(
          i + 2,
          [sw.x + sign * 0.23, 0.14, sw.z - 0.38],
          [lamp.x + sign * 0.5, 0.19, lamp.z - 0.59],
          0x172034,
          'switch',
        );
    }
  };
}

export class DeskScene {
  constructor(root, shadows, m, id, scene) {
    this.id = id;
    this.shadows = shadows;
    this.scene = scene;
    this.root = root;
    this.mat = m;
    this.main = base[id] || 'cup';
    const parts = root.children.filter((child) => child.userData.part);
    this.body = part(root, this.main, 0, 0, ...root.children.filter((o) => !parts.includes(o)));
    this.parts = [this.body, ...parts];
    this.ray = new T.Raycaster();
  }
  init(d) {
    const r = (this.extra = mount(this.scene, new T.Group()));
    const mask = print(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
      g.addColorStop(0, '#010610bf');
      g.addColorStop(0.62, '#01061087');
      g.addColorStop(1, '#01061000');
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    });
    const shade = new T.MeshBasicMaterial({ map: mask, transparent: true, depthWrite: false });
    this.loose = {};
    this.masks = {};
    for (const a of d.kit) {
      if (
        !this.parts.some((o) => o.userData.part.key === a.key) &&
        !(this.id === 'filtration' && a.key === 'cup')
      )
        this.loose[a.key] = loose(r, this.mat, a);
      const plane = mesh(r, new T.PlaneGeometry(1, 1), shade);
      plane.rotation.x = -pi / 2;
      this.masks[a.key] = plane;
    }
    const tap = lessonTaps[this.id];
    if (tap) this.faucet = faucet(r, this.mat, tap.height);
    if (this.id === 'ohms-law') this.wire = cables(r);
    this.halo = ring(
      r,
      new T.MeshBasicMaterial({ color: 0x54ecce, transparent: true, opacity: 0.86, depthWrite: false }),
      1,
      0.015,
    );
    this.pour = cylinder(r, solid(0x86d9ee), 0.042, 1);
  }
  update(s) {
    const d = s.desk;
    if (d && !this.extra) this.init(d);
    if (this.extra) this.extra.visible = !!d;
    this.shadows.forEach((p) => (p.visible = !d));
    if (!d) {
      for (const o of this.parts) {
        o.visible = true;
        o.position.set(0, 0, 0);
        o.rotation.set(0, 0, 0);
      }
      return;
    }
    const pos = (k) => position(s, k);
    const k = s.motion?.key,
      f = s.motion?.t || 0,
      held = d.held;
    if (this.faucet) {
      const filled = s.motion?.tap ? f * s.params[lessonTaps[this.id].field] : null;
      const level =
        this.id === 'dilution'
          ? 0.084 + (filled / 155) * 1.8
          : this.id === 'filtration'
            ? 0.084 + (filled / 250) * 1.32
            : 0.125 + filled * 0.00392;
      this.faucet(filled == null ? null : level + 0.05, 1, held?.tap, d.sink);
    }
    const cup = pos('cup'),
      dest = pos('receiver');
    const lift = (key) => (held?.key === key && held.pos ? 0.22 : 0);
    const align = (o, p, x = 0, z = 0, y = 0) => {
      o.visible = !!p;
      o.rotation.set(0, 0, 0);
      if (p) o.position.set(p.x - x, y, p.z - z);
    };

    for (const o of this.parts) {
      const { key, x, z } = o.userData.part;
      align(o, pos(key), x, z, lift(key));
      if (key === 'stand') align(o, pos('stand'), -0.66, -0.24, lift(key));
      if (key === 'mixture')
        align(o, k === 'decant' ? dest : cup, k === 'decant' ? 0.65 : x, z, lift('cup'));
      if (key === 'filtrationStream') align(o, k === 'water' ? cup : dest, k === 'water' ? -1.9 : 0.65);
      if (key === 'dilutionStream')
        align(o, k === 'waterDose' ? pos('cylinder') : cup, k === 'waterDose' ? 2 : 0);
      if (s.motion?.tap && ['dilutionStream', 'filtrationStream'].includes(key)) o.visible = false;
      if (key === 'funnel' && (s.setup.funnel || k === 'funnel')) align(o, dest, 0.65);
      if (key === 'cylinder' && k === 'dilute') align(o, cup);
      if (key === 'pipette' && ['sample', 'dispense'].includes(k)) {
        const tool = o.children[0];
        tool.rotation.z = 0;
        tool.position.set(0, k === 'sample' ? 1.58 - 0.89 * ease(f * 4) * ease((1 - f) * 4) : 2.04, 0);
        align(o, k === 'sample' ? pos('stock') : cup);
      }
      if (key === 'pellet') {
        if (s.phase === 'react' || k === 'drop') align(o, cup);
        else if (s.took) align(o, pos('forceps'), 0, 0, lift('forceps'));
        else align(o, pos('tray'), -1.61, 1.25);
      }
      if (key === 'forceps' && s.took && k !== 'drop') {
        o.children[0].position.set(0, 0.14, 0);
        o.children[0].rotation.set(0, 0, 0.07);
        align(o, pos('forceps'), 0, 0, lift('forceps'));
      }
      if (key === 'forceps' && ['take', 'drop', 'lift'].includes(k))
        align(o, k === 'take' ? pos('tray') : cup, k === 'take' ? -1.61 : 0, k === 'take' ? 1.25 : 0);
      if (
        this.faucet &&
        (key === 'mixture' ? 'cup' : key) === lessonTaps[this.id].key &&
        atOutlet(pos(lessonTaps[this.id].key))
      ) {
        if (d.sink) o.visible = false;
        else o.position.y += 0.05;
      }
      if (key === 'blade' && k === 'cut') align(o, pos('tray'), -1.61, 1.25);
      if (
        (key === 'indicator' && k === 'indicator') ||
        (key === 'ph' && k === 'measure') ||
        (key === 'burette' && k === 'dose')
      )
        align(o, cup);
    }
    this.pour.visible = false;
    for (const a of d.kit) {
      const key = a.key,
        p = pos(key),
        o = this.loose[key],
        attached = assembly(s, key) !== key;
      const linked = (key === 'red' || key === 'black') && s.cables?.[key] && held?.key !== key;
      const mask = this.masks[key];
      mask.visible = !!p && !attached && !linked;
      if (mask.visible) {
        const radius = a.r * 2.85;
        mask.scale.set(
          radius,
          key === 'rod' || key === 'blade' || key === 'forceps' ? radius * 0.3 : radius,
          1,
        );
        mask.position.set(p.x, 0.007, p.z);
      }
      if (!o) continue;
      align(o, p, 0, 0, lift(key));
      o.visible = !!p && !attached && !linked;
      if (!o.visible) continue;
      if (key === 'rod') {
        if (stirring(k) && cup) {
          const u = held?.stroke;
          o.position.set(
            cup.x + (u ? u.x : 0.29 * Math.cos(15 * f)),
            0.14,
            cup.z + (u ? u.z : 0.29 * Math.sin(15 * f)),
          );
          o.rotation.z = -0.19;
        } else {
          o.rotation.z = -pi / 2;
          o.position.x -= 1.2;
          o.position.y += 0.07;
        }
      }
      if (o.userData.lid) {
        const pouring =
          (key === 'water' && !s.motion?.tap && ['water', 'waterDose', 'fill'].includes(k)) ||
          (key === 'acid' && k === 'fill') ||
          (key === 'base' && k === 'burette') ||
          (key === 'sand' && k === 'sand');
        o.userData.lid.visible = !pouring;
        const goal = k === 'burette' ? pos('burette') : k === 'waterDose' ? pos('cylinder') : cup;
        if (pouring && goal) {
          const top =
            k === 'burette'
              ? 5.35
              : k === 'waterDose'
                ? 2.01
                : k === 'sand'
                  ? 1.58
                  : k === 'water'
                    ? 1.67
                    : this.id === 'titration'
                      ? 2.23
                      : 2.93;
          const mouth = key === 'sand' ? 0.86 : 1.49;
          o.rotation.z = s.motion?.manual ? 0.38 + 1.16 * s.motion.tilt : 1.41;
          o.position.set(
            goal.x + mouth * Math.sin(o.rotation.z) + (k === 'burette' ? 0.94 : k === 'fill' ? 0.38 : 0),
            top + 0.17,
            goal.z + 0.11,
          );
          if (k === 'burette' || k === 'waterDose') {
            const h = k === 'burette' ? 0.45 : 1.7;
            this.pour.visible = s.motion?.flow !== false;
            this.pour.position.set(
              o.position.x - mouth * Math.sin(o.rotation.z),
              top + 0.38 - h / 2,
              o.position.z,
            );
            this.pour.scale.y = h;
          }
        }
      }
      if (
        {
          spring: 'spring',
          weight: 'hang',
          ruler: 'zero',
          piston: 'seal',
          tube: 'tube',
          membrane: 'diaphragm',
          left: 'left',
          right: 'right',
          paper: 'paper',
        }[key] === k &&
        k
      )
        o.visible = false;
    }
    this.wire?.(s);
    const target = held?.over || held?.key || d.selected;
    const selected = d.kit.find((a) => a.key === target);
    const spot = pos(target);
    this.halo.visible = !!(selected && spot && !s.motion && !d.sink);
    if (this.halo.visible) {
      this.halo.position.set(spot.x, 0.032, spot.z);
      this.halo.scale.setScalar(Math.max(0.49, selected.r + 0.15));
    }
  }
  hit(x, y, camera, ignore) {
    this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, camera);
    for (const { object } of this.ray.intersectObjects([this.root, this.extra], true)) {
      let o = object,
        key,
        visible = true;
      while (o) {
        if (!o.visible) visible = false;
        key ??= o.userData.grab || o.userData.part?.key;
        o = o.parent;
      }
      if (!visible || !key) continue;
      if (key === 'mixture') key = 'cup';
      if (key === 'pellet') key = 'tray';
      if (key !== ignore) return key;
    }
  }
  table(x, y, camera) {
    this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, camera);
    const { direction, origin } = this.ray.ray;
    const t = -origin.y / direction.y;
    return { x: origin.x + direction.x * t, z: origin.z + direction.z * t };
  }
}
