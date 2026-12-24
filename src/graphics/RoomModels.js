import { dimensions } from '../core/Sink.js';
import * as T from '../../lib/three.js';
import { box, mesh, mount, cylinder, path, ring, solid, print, lathe } from './Glassware.js';
import { loose } from './DeskScene.js';
import { vessel } from './Benches.js';
import { catalog, name } from '../core/Inventory.js';
import { circuit, mechanics, readout, pressure, biology } from '../core/Sandbox.js';
import { sediment, tint, volume } from '../core/Mixture.js';
import { lampLight } from '../core/Circuit.js';
import { specimen } from './Specimens.js';

const half = Math.PI / 2;
const ball = (g, mat, r, ...xyz) => mesh(g, new T.SphereGeometry(r, 32, 24), mat, ...xyz);
const panel = (g, w, h, map, y, z, angle = -0.57) => {
  const p = mesh(
    g,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, toneMapped: false }),
    0,
    y,
    z,
  );
  p.rotation.x = angle;
  return p;
};
function display(g, word, y, z, width = 1) {
  panel(
    g,
    width,
    0.3,
    print(420, 130, (c) => {
      c.fillStyle = '#071b23';
      c.fillRect(0, 0, 420, 130);
      c.fillStyle = '#8bffe7';
      c.font = 'bold 70px Mono, monospace';
      c.textAlign = 'center';
      c.fillText(word, 210, 68, 398);
    }),
    y,
    z,
    0,
  );
}

export function roomModel(g, m, a, state, images) {
  const d = catalog[a.key],
    key = a.key,
    steel = m.steel;
  const ink = solid(0x182b37),
    mint = solid(0x0d9188),
    ivory = solid(0xf4f4e9),
    gold = solid(0xe2a441);
  const base = () => box(g, ink, 1.14, 0.18, 0.91, 0.055, 0, 0.1, 0);
  if (d.capacity) {
    const [r, h] = dimensions[key] || [0.145, 1.4];
    const pot = vessel(g, m, 0, r, h, d.capacity + ' ml');
    g.userData.fill = (amount, color) => pot.fill(amount / d.capacity, new T.Color(color));
    g.userData.fill(volume(a), tint(a));
    if (key !== 'cup') cylinder(g, steel, r + 0.105, 0.055, 0, 0.03, 0);
    if (key === 'pipette') ball(g, mint, 0.203, 0, 1.57, 0).scale.y = 1.6;
    if (a.filtered) {
      lathe(g, ivory, [
        [0.042, h - 0.23],
        [0.48, h + 0.25],
        [0.45, h + 0.25],
        [0.018, h - 0.23],
      ]);
    }
    let layer;
    g.userData.solids = (item) => {
      const solids = sediment(item);
      const total = solids.sand + solids.salt + solids.sugar;
      if (total <= 1e-6) {
        if (layer) layer.visible = false;
        return;
      }
      layer ??= cylinder(g, solid(0xf4f4e9), r - 0.043, 1);
      layer.visible = true;
      layer.material.color.setHex(solids.sand ? 0xc39153 : 0xf4f4e9);
      layer.scale.y = Math.min(0.55, 0.05 + total * 0.018);
      layer.position.y = 0.084 + layer.scale.y / 2;
    };
    g.userData.solids(a);
    g.userData.height = h;
  } else if (d.group === 'stocks' || key === 'moisture') {
    const dry = d.unit === 'g',
      h = dry ? 0.85 : 1.22;
    const b = vessel(g, m, 0, 0.407, h, d.formula?.split(' ')[0] || 'H₂O');
    const color = d.tint || '#6fc8ff';
    if (dry) {
      b.fill(0, new T.Color(color));
      cylinder(g, solid(color), 0.368, 0.51, 0, 0.34, 0);
    } else {
      g.userData.stockFill = (f) => b.fill(f, new T.Color(color));
      g.userData.stockFill(0.73);
    }
    const cap = mount(g, new T.Group());
    g.userData.cap = cap;
    cylinder(cap, ink, 0.427, 0.13, 0, h + 0.07, 0);
    cylinder(cap, solid(color), 0.43, 0.05, 0, h + 0.136, 0);
    ring(g, solid(color), 0.407, 0.021, 0, 0.2, 0);
    g.userData.height = h;
  } else if (['weight', 'ruler', 'rod', 'filter'].includes(key)) {
    const q = loose(g, m, { key: key === 'filter' ? 'paper' : key });
    if (key === 'rod') {
      q.scale.setScalar(0.79);
      cylinder(g, ink, 0.24, 0.175, 0, 0.09, 0);
    }
  } else if (d.group === 'circuit') {
    base();
    for (const side of [-1, 1]) {
      cylinder(g, side > 0 ? solid(0xda4733) : steel, 0.093, 0.16, side * 0.41, 0.23, 0.28);
      cylinder(g, ink, 0.048, 0.024, side * 0.41, 0.314, 0.28);
    }
    if (key === 'lamp') {
      cylinder(g, steel, 0.247, 0.44, 0, 0.416, 0);
      for (let i = 0; i < 5; i++) ring(g, ink, 0.246, 0.02, 0, 0.26 + i * 0.072, 0);
      const light = lampLight(circuit(a, state).power);
      const bulb = m.glass.clone();
      let filament = ink;
      if (light) {
        bulb.emissive.set(0xff4708).lerp(new T.Color(0xffdf8b), light * light);
        bulb.emissiveIntensity = 7 * light * light;
        const heat = new T.Color(0xff8a34).lerp(new T.Color(0xfff4bb), light);
        filament = new T.MeshBasicMaterial({ color: heat.multiplyScalar(1 + light * 4) });
        // Soft pool of reflected light below the lamp. Only the filament enters bloom.
        const pool = mesh(
          g,
          new T.PlaneGeometry(3.4, 3.4),
          new T.MeshBasicMaterial({
            map: print(128, 128, (c) => {
              const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64);
              fade.addColorStop(0, '#ffcd74');
              fade.addColorStop(0.5, '#ffac4e85');
              fade.addColorStop(1, '#ff9d4200');
              c.fillStyle = fade;
              c.fillRect(0, 0, 128, 128);
            }),
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
            opacity: light ** 2,
          }),
          0,
          0.024,
          0,
        );
        pool.rotation.x = -half;
        pool.raycast = () => {};
      }
      ball(g, bulb, 0.408, 0, 0.94, 0);
      const wire = path(g, filament, 0.018, [
        [-0.1, 0.55, 0],
        [-0.17, 0.99, 0],
        [0, 0.91, 0],
        [0.17, 0.99, 0],
        [0.1, 0.55, 0],
      ]);
      wire.userData.filament = true;
    } else if (key === 'switch') {
      for (const x of [-0.34, 0.34]) box(g, gold, 0.12, 0.35, 0.23, 0.024, x, 0.32, -0.07);
      const hinge = mount(g, new T.Group(), -0.34, 0.48, -0.07);
      box(hinge, mint, 0.79, 0.09, 0.17, 0.021, 0.36, 0, 0);
      g.userData.lever = hinge;
      hinge.rotation.z = a.on ? 0 : 0.64;
      box(hinge, solid(0xe74c38), 0.22, 0.16, 0.26, 0.04, 0.67, 0.046, 0);
    } else if (key === 'resistor') {
      cylinder(g, steel, 0.033, 1, 0, 0.45, 0).rotation.z = half;
      cylinder(g, solid(0xd3b580), 0.16, 0.71, 0, 0.45, 0).rotation.z = half;
      for (let i = 0; i < 4; i++)
        cylinder(g, [ink, mint, ink, gold][i], 0.165, 0.048, -0.24 + i * 0.147, 0.45, 0).rotation.z =
          half;
    } else {
      box(g, key === 'battery' ? mint : steel, 1.04, 0.74, 0.59, 0.052, 0, 0.55, -0.125);
      display(g, key === 'battery' ? a.value + ' V' : readout(a, state)[1], 0.61, 0.18, 0.92);
      if (key === 'battery')
        for (const x of [-0.33, 0.33]) cylinder(g, steel, 0.073, 0.079, x, 0.96, -0.1);
    }
  } else if (key === 'spring' || key === 'pendulum') {
    base();
    cylinder(g, steel, 0.048, 2.04, -0.45, 1.13, 0);
    cylinder(g, steel, 0.049, 0.75, -0.18, 2.11, 0).rotation.z = half;
    const pivot = mount(g, new T.Group(), 0.08, 2.08, 0);
    const load = mechanics(a, state.items);
    const length =
      key === 'spring' ? 0.52 + Math.min(0.91, (load?.length || 0) * 0.04) : 0.25 + a.value * 0.01;
    if (key === 'spring')
      path(
        pivot,
        steel,
        0.025,
        Array.from({ length: 138 }, (_, i) => [
          0.137 * Math.sin(i * 0.57),
          (-i * length) / 137,
          0.137 * Math.cos(i * 0.57),
        ]),
      );
    else cylinder(pivot, ivory, 0.014, length, 0, -length / 2, 0);
    if (load) {
      const ball = loose(pivot, m, { key: 'weight' });
      ball.scale.setScalar(0.68);
      ball.position.y = -length - 0.398;
      g.userData.motion = { pivot, period: load.period };
    }
  } else if (key === 'piston') {
    const barrel = vessel(g, m, 0, 0.47, 1.75, 'ml');
    barrel.fill(0, new T.Color());
    const plunger = mount(g, new T.Group());
    g.userData.plunger = plunger;
    cylinder(plunger, steel, 0.43, 0.115);
    ring(plunger, ink, 0.419, 0.039);
    cylinder(plunger, steel, 0.075, 0.89, 0, 0.44, 0);
    cylinder(plunger, ink, 0.32, 0.08, 0, 0.9, 0);
  } else if (d.group === 'models') {
    base();
    const slide = mount(g, new T.Group(), 0, 0.78, 0);
    slide.rotation.x = -0.56;
    box(slide, steel, 1.41, 1.41, 0.1, 0.055);
    panel(
      slide,
      1.31,
      1.31,
      (g.userData.sampleMap = print(480, 480, (c) => specimen(c, a, images))),
      0,
      0.06,
      0,
    );
  } else if (key === 'timer' || key === 'gauge') {
    const timer = key === 'timer';
    const target = state.items.find((item) => item.id === a.target);
    const gauge = mount(g, new T.Group(), 0, 0.67, 0);
    gauge.rotation.x = -0.61;
    cylinder(g, ink, 0.42, 0.11, 0, 0.064, 0);
    cylinder(g, steel, 0.09, 0.47, 0, 0.27, 0);
    cylinder(gauge, steel, 0.53, 0.27).rotation.x = half;
    cylinder(gauge, ivory, 0.475, 0.036, 0, 0, 0.143).rotation.x = half;
    ring(gauge, ink, 0.485, 0.04, 0, 0, 0.16).rotation.x = 0;
    const face = print(360, 360, (c) => {
      c.fillStyle = '#e6ede9';
      c.fillRect(0, 0, 360, 360);
      c.translate(180, 180);
      c.fillStyle = '#172b39';
      for (let i = 0; i < 60; i++) {
        if (timer || i < 23 || i > 37) c.fillRect(-2, -171, 4, i % 5 ? 11 : 22);
        c.rotate(Math.PI / 30);
      }
      c.textAlign = 'center';
      c.font = 'bold 37px monospace';
      c.fillText(timer ? 's' : 'kPa', 0, 77);
    });
    mesh(
      gauge,
      new T.CircleGeometry(0.451, 64),
      new T.MeshBasicMaterial({ map: face, toneMapped: false }),
      0,
      0,
      0.164,
    );
    if (timer) {
      cylinder(gauge, steel, 0.065, 0.115, 0, 0.555, 0);
      cylinder(gauge, mint, 0.115, 0.08, 0, 0.628, 0);
      display(gauge, target ? readout(a, state)[0] : a.value + '×', -0.04, 0.179, 0.72);
    } else {
      const pointer = mount(gauge, new T.Group(), 0, 0, 0.18);
      pointer.rotation.z = Math.PI * 0.72 * (1 - 2 * Math.min(1, (target ? pressure(target) : 0) / 300));
      box(pointer, solid(0xd3321b), 0.025, 0.415, 0.026, 0.01, 0, 0.145, 0);
      cylinder(gauge, ink, 0.048, 0.022, 0, 0, 0.205).rotation.x = half;
    }
  } else if (key === 'voltmeter' || key === 'monitor' || key === 'exercise') {
    const device = mount(g, new T.Group(), 0, 0.65, 0);
    device.rotation.x = -0.42;
    const meter = key === 'voltmeter',
      active = key === 'exercise';
    const trim = meter ? gold : active ? mint : ivory;
    box(device, trim, 0.96, 1.27, 0.46, 0.105);
    box(device, ink, 0.84, 1.15, 0.15, 0.065, 0, 0, 0.195);
    const target = state.items.find((item) => item.id === a.target);
    const metric = key === 'monitor' && target ? biology(target) : null;
    const text = metric
      ? metric.value + ' ' + metric.unit
      : active || target
        ? readout(a, state)[0]
        : meter
          ? '— V'
          : '—';
    display(device, text, 0.32, 0.28, 0.78);
    if (meter) {
      cylinder(device, steel, 0.235, 0.064, 0, -0.095, 0.286).rotation.x = half;
      box(device, ink, 0.078, 0.35, 0.051, 0.023, 0, -0.1, 0.336).rotation.z = -0.65;
      for (const side of [-1, 1]) {
        const coat = side > 0 ? solid(0xcf3623) : ink;
        cylinder(device, coat, 0.084, 0.08, side * 0.21, -0.412, 0.29).rotation.x = half;
        path(device, coat, 0.024, [
          [side * 0.21, -0.412, 0.335],
          [side * 0.36, -0.59, 0.47],
          [side * 0.61, -0.54, 0.25],
          [side * 0.562, -0.09, 0.11],
        ]);
        cylinder(device, coat, 0.057, 0.44, side * 0.563, 0.103, 0.11);
        cylinder(device, steel, 0.02, 0.218, side * 0.563, 0.42, 0.11);
      }
    } else if (active) {
      box(device, steel, 0.67, 0.074, 0.045, 0.016, 0, -0.19, 0.295);
      g.userData.regulator = box(
        device,
        gold,
        0.101,
        0.272,
        0.105,
        0.021,
        (a.value / 100 - 0.5) * 0.64,
        -0.19,
        0.34,
      );
    } else {
      panel(
        device,
        0.74,
        0.45,
        print(300, 160, (c) => {
          c.fillStyle = '#081822';
          c.fillRect(0, 0, 300, 160);
          c.strokeStyle = '#54edc9';
          c.lineWidth = 6;
          c.beginPath();
          for (let i = 0; i < 300; i++) {
            const x = i % 150;
            c.lineTo(
              i,
              metric
                ? 119 - 87 * Math.exp(-(((x - 60) / 12) ** 2)) - 25 * Math.exp(-(((x - 95) / 13) ** 2))
                : 90,
            );
          }
          c.stroke();
        }),
        -0.185,
        0.278,
        0,
      );
      path(device, ink, 0.027, [
        [0.32, -0.5, 0.24],
        [0.61, -0.5, 0.245],
        [0.637, -0.05, 0],
        [0.58, 0.18, 0.07],
      ]);
      cylinder(device, mint, 0.09, 0.49, 0.58, 0.31, 0.07);
      cylinder(device, steel, 0.046, 0.283, 0.58, 0.69, 0.07);
    }
  } else if (key === 'climate') {
    base();
    box(g, steel, 1.18, 0.41, 0.92, 0.065, 0, 0.32, 0);
    display(g, a.value + ' °C', 0.322, 0.47, 0.8);
    box(g, m.glass, 1.08, 0.92, 0.84, 0.053, 0, 0.99, 0);
    box(g, ivory, 1.13, 0.086, 0.87, 0.03, 0, 1.475, 0);
    for (const side of [-1, 1]) cylinder(g, steel, 0.038, 0.97, side * 0.51, 1, -0.36);
    cylinder(g, ink, 0.36, 0.055, 0, 0.56, 0);
    cylinder(g, mint, 0.323, 0.04, 0, 0.6, 0);
    cylinder(g, solid(0xe85542), 0.04, 0.71, 0.38, 0.97, 0.27);
  } else if (key === 'lens') {
    cylinder(g, ink, 0.052, 0.76, 0, 0.41, 0);
    cylinder(g, steel, 0.325, 0.095, 0, 0.053, 0);
    ring(g, steel, 0.4, 0.058, 0, 1.15, 0).rotation.x = 0;
    ball(g, m.glass, 0.39, 0, 1.15, 0).scale.z = 0.25;
  } else if (key === 'light') {
    cylinder(g, ink, 0.42, 0.12, 0, 0.07, 0);
    cylinder(g, steel, 0.056, 1.35, 0, 0.74, -0.1);
    const shade = mount(g, new T.Group(), 0, 1.24, 0.05);
    shade.rotation.x = -0.8;
    mesh(shade, new T.CylinderGeometry(0.186, 0.44, 0.47, 40), mint);
    cylinder(
      shade,
      new T.MeshBasicMaterial({ color: a.value ? 0xfff4c9 : 0x777777 }),
      0.415,
      0.03,
      0,
      -0.24,
      0,
    );
  } else {
    base();
    box(g, steel, 1.09, 0.88, 0.7, 0.077, 0, 0.592, -0.04);
    const line = readout(a, state)[0];
    display(g, line.length < 17 ? line : name(key), 0.72, 0.32, 0.94);
    for (let i = 0; i < 3; i++)
      cylinder(g, [ink, mint, gold][i], 0.071, 0.065, 0.19 * i - 0.21, 0.361, 0.34).rotation.x = half;
    if (['bath', 'balance', 'heater'].includes(key)) cylinder(g, ink, 0.49, 0.09, 0, 1.06, 0);
    else if (['thermometer', 'ph', 'monitor'].includes(key)) {
      cylinder(g, mint, 0.085, 0.45, -0.33, 1.21, 0);
      cylinder(g, steel, 0.033, 0.41, -0.33, 1.62, 0);
    }
  }
}
