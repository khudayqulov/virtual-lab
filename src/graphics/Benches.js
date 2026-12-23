import * as T from '../../lib/three.js';
import { part, box, cylinder, lathe, mesh, mount, path, print, ring, solid } from './Glassware.js';
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const stage = (s, key) => (s.motion?.key === key ? ease(s.motion.t) : Number(!!s.setup[key]));
const sphere = (parent, r, mat, ...xyz) => mesh(parent, new T.SphereGeometry(r, 44, 32), mat, ...xyz);
const group = (parent, ...xyz) => mount(parent, new T.Group(), ...xyz);
const black = () => solid(0x172532, 0.29);
const mint = () => solid(0x009581, 0.34);
const brass = () => new T.MeshStandardMaterial({ color: 0xefaf56, roughness: 0.21, metalness: 0.85 });
const plane = (parent, w, h, map, ...xyz) =>
  mesh(
    parent,
    new T.PlaneGeometry(w, h),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    ...xyz,
  );

function display(r, x, z) {
  const g = group(r, x, 0.31, z);
  part(r, x === 2.23 ? 'timer' : 'meter', x, z, g);
  g.rotation.x = -0.24;
  box(g, black(), 1.6, 0.65, 0.39, 0.07, 0, 0, 0);
  box(g, mint(), 0.32, 0.035, 0.18, 0.014, 0.44, 0.33, 0);
  const screen = plane(g, 1.38, 0.45, null, 0, 0, 0.201);
  let last;
  return (text) => {
    if (text === last) return;
    last = text;
    screen.material.map?.dispose();
    screen.material.map = print(440, 144, (c) => {
      c.fillStyle = '#051d25';
      c.fillRect(0, 0, 440, 144);
      c.fillStyle = '#83ffdd';
      c.font = 'bold 73px monospace';
      c.textAlign = 'center';
      c.fillText(text, 220, 77, 416);
    });
    screen.material.needsUpdate = true;
  };
}
function stand(r, m) {
  const base = group(r, -1.46, 0, -0.42);
  box(base, black(), 1.73, 0.16, 1.33, 0.06, 0, 0.09, 0);
  cylinder(base, m.steel, 0.064, 3.12, 0, 1.64, 0);
  for (const y of [0.26, 2.89]) {
    cylinder(base, m.steel, 0.15, 0.23, 0, y, 0);
    cylinder(base, black(), 0.094, 0.21, 0, y, 0.18).rotation.x = Math.PI / 2;
    for (let i = 0; i < 5; i++) ring(base, m.steel, 0.15, 0.012, 0, y - 0.1 + i * 0.05, 0);
  }
  cylinder(r, m.steel, 0.048, 2.12, -0.72, 2.89, -0.42).rotation.z = 1.57;
  cylinder(r, m.steel, 0.069, 0.55, 0, 2.89, -0.19).rotation.x = 1.57;
  sphere(r, 0.1, brass(), 0, 2.89, 0.06);
}
function pendulum(r, m) {
  stand(r, m);
  const timer = display(r, 2.23, -0.37);
  const brassMat = brass();
  const pivot = group(r, 0, 2.89, 0.06);
  const wire = cylinder(pivot, black(), 0.013, 1);
  const bob = sphere(pivot, 0.247, brassMat);
  bob.userData.grab = 'bob';
  const hook = ring(bob, brassMat, 0.055, 0.014, 0, 0.269, 0);
  hook.rotation.x = 0;
  const guide = print(768, 416, (c) => {
    c.translate(384, 12);
    c.strokeStyle = '#e4fff9';
    c.fillStyle = '#e4fff9';
    c.beginPath();
    c.arc(0, 0, 301, 0, Math.PI);
    c.lineWidth = 3;
    c.stroke();
    for (let i = -85; i <= 85; i += 5) {
      c.save();
      c.rotate((-i * Math.PI) / 180);
      c.fillRect(-1, 301, 3, i % 15 ? 13 : 28);
      if (i % 15 === 0) {
        c.textAlign = 'center';
        c.font = 'bold 22px monospace';
        c.fillText(Math.abs(i) + '°', 0, 348);
      }
      c.restore();
    }
  });
  plane(r, 2.37, 1.28, guide, 0, 2.29, -0.24);
  return (s) => {
    const f = stage(s, 'thread'),
      mounting = stage(s, 'bob');
    const length = s.params.length * 0.023;
    wire.visible = f > 0;
    wire.scale.y = Math.max(0.001, length * f);
    wire.position.y = (-length * f) / 2;
    const drawing = s.motion?.key === 'draw' ? s.motion.t : null;
    pivot.rotation.z =
      ((drawing !== null ? s.swing + (s.params.angle - s.swing) * ease(drawing) : s.swing) * Math.PI) /
      180;
    bob.position.set(
      1.04 * (1 - mounting),
      -2.63 * (1 - mounting) - length * mounting + 0.3 * Math.sin(mounting * Math.PI),
      0.57 * (1 - mounting),
    );
    if (s.desk && !s.setup.bob) bob.visible = false;
    else bob.visible = true;
    timer(s.running ? s.elapsed.toFixed(2) + ' s' : s.cycles ? s.period.toFixed(2) + ' s' : '0.00 s');
  };
}
function spring(r, m) {
  stand(r, m);
  const gauge = display(r, 2.32, -0.43);
  const g = group(r, 0, 2.82, 0);
  const points = Array.from({ length: 520 }, (_, i) => {
    const a = (i / 519) * 2 * Math.PI * 16;
    return new T.Vector3(0.151 * Math.cos(a), -i / 519, 0.151 * Math.sin(a));
  });
  const coil = mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points), 510, 0.021, 9), m.steel);
  const cap = cylinder(g, brass(), 0.14, 0.095);
  const weight = group(r);
  cylinder(weight, brass(), 0.25, 0.46);
  ring(weight, black(), 0.25, 0.018, 0, 0.14, 0);
  ring(weight, black(), 0.25, 0.018, 0, -0.14, 0);
  ring(weight, brass(), 0.092, 0.023, 0, 0.29, 0).rotation.x = 0;
  const ruler = group(r, 0.68, 1.13, -0.08);
  box(ruler, black(), 0.43, 1.39, 0.045, 0.012, 0, 0, 0);
  plane(
    ruler,
    0.41,
    1.35,
    print(120, 540, (c) => {
      c.fillStyle = '#f6eed8';
      c.fillRect(0, 0, 120, 540);
      c.fillStyle = '#2b343f';
      c.font = 'bold 23px monospace';
      for (let i = 0; i <= 25; i++) {
        c.fillRect(0, 15 + 20 * i, i % 5 ? 30 : 57, 3);
        if (i % 5 === 0) c.fillText(i, 62, 16 + 20 * i);
      }
    }),
    0,
    0,
    0.032,
  );
  const marker = box(g, solid(0xce3921), 0.5, 0.042, 0.045, 0.012, 0.29, 0, 0.11);
  return (s) => {
    const installed = stage(s, 'spring'),
      k = s.motion?.key,
      f = s.motion?.t || 0;
    const load = ['hang', 'reload'].includes(k)
      ? ease(f * 2)
      : k === 'unhang'
        ? 1 - ease(f * 2)
        : Number(!!s.setup.hang);
    const settling = ['hang', 'reload'].includes(k)
      ? 1 - Math.exp(-5 * f) * Math.cos(12 * f)
      : k === 'unhang'
        ? Math.exp(-5 * f) * Math.cos(11 * f)
        : load;
    const delta = (100 * s.params.weight * 0.00981) / s.params.stiffness;
    const h = 0.82 + 0.05 * Math.min(26, delta * settling);
    g.position.x = (1 - installed) * -2.4;
    g.position.y = 0.95 + installed * 1.87;
    coil.scale.y = h;
    cap.position.y = marker.position.y = -h;
    weight.position.set(
      1.62 * (1 - load),
      0.32 * (1 - load) + (2.82 - h - 0.364) * load + 0.52 * Math.sin(load * Math.PI),
      0.45 * (1 - load),
    );
    weight.scale.y = 0.8 + (0.4 * s.params.weight) / 500;
    ruler.position.y = 1.3625 - 0.27 * (1 - stage(s, 'zero'));
    g.visible = !s.desk || !!s.setup.spring || k === 'spring';
    weight.visible = !s.desk || !!s.setup.hang || ['hang', 'reload', 'unhang'].includes(k);
    weight.userData.grab = 'weight';
    ruler.visible = !s.desk || !!s.setup.zero || k === 'zero';
    gauge((s.setup.hang ? s.force : 0).toFixed(2) + ' N');
  };
}
export function vessel(root, m, x, r, h, label) {
  const g = group(root, x, 0, 0);
  lathe(g, m.glass, [
    [0, 0],
    [r - 0.05, 0],
    [r, 0.04],
    [r, h],
    [r + 0.016, h + 0.02],
    [r - 0.018, h + 0.05],
    [r - 0.033, h],
    [r - 0.033, 0.08],
    [0, 0.08],
  ]);
  ring(g, m.glass, r, 0.028, 0, h, 0);
  ring(g, m.glass, r - 0.022, 0.04, 0, 0.06, 0);
  const map = print(360, 512, (c) => {
    c.fillStyle = 'white';
    c.font = 'bold 41px Inter';
    c.textAlign = 'center';
    c.fillText(label, 180, 58);
    for (let i = 1; i <= 16; i++) c.fillRect(45, 96 + i * 23, i % 4 ? 51 : 96, 4);
  });
  mesh(
    g,
    new T.CylinderGeometry(r + 0.007, r + 0.007, h * 0.83, 42, 1, true, -0.79, 1.65),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
    0,
    h * 0.53,
    0,
  );
  const water = m.water.clone();
  water.transmission = 0.74;
  const liquid = cylinder(g, water, r - 0.04, 1);
  const meniscus = ring(g, water, r - 0.043, 0.016);
  const surface = cylinder(
    g,
    new T.MeshStandardMaterial({ transparent: true, opacity: 0.52, roughness: 0.12 }),
    r - 0.045,
    0.014,
  );
  return {
    g,
    fill(volume, color) {
      liquid.visible = surface.visible = meniscus.visible = volume > 0.001;
      liquid.scale.y = Math.max(0.001, (h - 0.15) * volume);
      liquid.position.y = 0.081 + liquid.scale.y / 2;
      meniscus.position.y = surface.position.y = 0.084 + liquid.scale.y;
      surface.material.color.copy(color);
      water.color.copy(color);
      return surface.position.y;
    },
  };
}
function rod(r, m) {
  const stick = cylinder(r, m.glass, 0.048, 2.74);
  const tip = ring(stick, mint(), 0.05, 0.015, 0, 1.27, 0);
  return (x, f, h) => {
    stick.visible = f > 0 && f < 1;
    stick.position.set(
      x + 0.28 * Math.cos(f * 17),
      1.54 + 2 * (1 - Math.sin(Math.PI * f) ** 0.4),
      0.28 * Math.sin(f * 17),
    );
    stick.rotation.z = -0.19;
  };
}
const blue = () => new T.Color(0x005ac9);
const clear = () => new T.Color(0xc9f4ff);
function jet(r) {
  const stream = cylinder(r, solid(0x88c8dc), 0.04, 1);
  const flow = (x, top, bottom, f, color) => {
    stream.visible = f > 0.01 && f < 0.99 && top > bottom;
    stream.position.set(x, (top + bottom) / 2, 0.12);
    stream.scale.set(1, Math.max(0.001, top - bottom), 1);
    stream.material.color.copy(color);
  };
  flow.stream = stream;
  return flow;
}
function dilution(r, m) {
  const sample = vessel(r, m, -2.08, 0.58, 1.55, 'C₁');
  const beaker = vessel(r, m, 0, 0.83, 1.76, '500 mL');
  const cylinderGlass = vessel(r, m, 2, 0.32, 1.91, '150 mL');
  cylinder(cylinderGlass.g, m.steel, 0.49, 0.08, 0, 0.04, 0);
  part(r, 'stock', -2.08, 0, sample.g);
  part(r, 'cylinder', 2, 0, cylinderGlass.g);
  const tool = group(r);
  part(r, 'pipette', 0, 0, tool);
  cylinder(tool, m.glass, 0.075, 1.18, 0, 0.68, 0);
  cylinder(tool, m.steel, 0.025, 0.22, 0, 0.11, 0);
  cylinder(tool, mint(), 0.137, 0.42, 0, 1.33, 0);
  const dye = cylinder(tool, solid(0x0066bf), 0.06, 0.85, 0, 0.58, 0);
  const stir = rod(r, m),
    pour = jet(r);
  part(r, 'dilutionStream', 0, 0, pour.stream);
  const swirl = ring(r, solid(0x009aff), 0.44, 0.021);
  return (s) => {
    const k = s.motion?.key,
      f = s.motion?.t || 0;
    const transfer = k === 'dispense' ? ease((f - 0.34) * 2) : 0;
    const diluted = k === 'dilute' ? (s.motion.manual ? f : ease((f - 0.26) * 2)) : 0;
    const q = s.amount + s.prepared * transfer,
      water = s.water + s.measured * diluted;
    const c = clear().lerp(blue(), Math.pow(s.params.stock, 0.54));
    sample.fill(Math.max(0.05, 0.81 - (q + (s.prepared || 0) * (1 - transfer)) / 700), c);
    const move = k === 'sample' ? ease(f) : s.prepared ? 1 : 0;
    const tip = k === 'dispense' ? ease(f * 3) : 0;
    tool.position.set(
      -2.08 + 0.8 * move + 1.28 * tip,
      1.7 + 0.55 * move - 0.43 * Math.sin(Math.PI * move) - 0.24 * tip,
      0.1,
    );
    if (s.desk) {
      tool.rotation.z = -Math.PI / 2;
      tool.position.set(-0.71, 0.15, 0);
    } else tool.rotation.z = 0;
    dye.visible = move > 0.3;
    dye.scale.y = Math.max(0.001, move * (1 - transfer));
    const mix = k === 'stir' ? ease(f) : s.unmixed || diluted ? 0 : 1;
    const color = clear().lerp(c, q ? Math.pow(q / Math.max(q, q + water * mix), 0.76) : 0);
    const h = beaker.fill((q + water) / 500, color);
    const measure =
      k === 'waterDose' ? (s.motion.tap ? f : ease(f)) * s.params.waterDose : s.measured || 0;
    cylinderGlass.fill((measure / 155) * (1 - diluted), clear());
    const tilt =
      k === 'dilute' ? (s.motion.manual ? s.motion.tilt : ease(f * 3) * ease((1 - f) * 3)) : 0;
    cylinderGlass.g.position.set(2 - 0.12 * tilt, 1.54 * tilt, 0.12 * tilt);
    cylinderGlass.g.rotation.z = tilt * 1.27;
    const liquidStream =
      k === 'dispense' ? transfer : k === 'dilute' ? diluted : k === 'waterDose' ? f : 0;
    pour(
      k === 'waterDose' ? 2 : 0,
      k === 'waterDose' ? 3.8 : 2.07,
      k === 'waterDose' ? 0.1 + (measure / 155) * 1.76 : h,
      s.motion?.flow === false ? 0 : liquidStream,
      k === 'dispense' ? c : clear(),
    );
    stir(0, !s.desk && k === 'stir' ? f : 0, h);
    swirl.visible = s.unmixed || k === 'stir';
    swirl.position.set(0.18 * Math.sin(15 * f), h + 0.033, 0.1 * Math.cos(15 * f));
    swirl.scale.setScalar(0.7 + 0.25 * Math.sin(f * 13));
  };
}
function filtration(r, m) {
  const left = vessel(r, m, -1.9, 0.64, 1.47, '250 mL');
  const right = vessel(r, m, 0.65, 0.67, 1.22, '250 mL');
  const funnel = group(r);
  lathe(funnel, m.glass, [
    [0.072, 0],
    [0.079, 0.56],
    [0.85, 1.32],
    [0.82, 1.35],
    [0.047, 0.58],
    [0.047, 0],
  ]);
  ring(funnel, m.glass, 0.84, 0.03, 0, 1.33, 0);
  const valve = box(funnel, mint(), 0.46, 0.083, 0.168, 0.017, 0, 0.46, 0.08);
  const paper = mesh(
    funnel,
    new T.CylinderGeometry(0.793, 0.062, 0.761, 60, 1, true),
    new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0xfff7dd }),
    0,
    0.955,
    0,
  );
  const residue = cylinder(funnel, solid(0xc5904d), 0.55, 0.11, 0, 1.17, 0);
  const feed = cylinder(funnel, solid(0x9e6a2e), 0.737, 0.105, 0, 1.273, 0);
  const sand = cylinder(left.g, solid(0x96602b), 0.57, 0.1, 0, 0.13, 0);
  const stir = rod(r, m),
    pour = jet(r);
  const brown = new T.Color(0xb68b50);
  const grains = new T.InstancedMesh(new T.SphereGeometry(0.022, 6, 5), solid(0xb6793c), 115);
  r.add(grains);
  part(r, 'receiver', 0.65, 0, right.g);
  part(r, 'funnel', 2.37, 0, funnel);
  part(r, 'filtrationStream', 0, 0, pour.stream);
  part(r, 'mixture', -1.9, 0, left.g, grains);
  const particle = new T.Object3D();
  return (s) => {
    const k = s.motion?.key,
      f = s.motion?.t || 0;
    const drain = stage(s, 'drain'),
      transfer = k === 'decant' ? ease((f - 0.26) * 2) : stage(s, 'decant');
    const tilt = k === 'decant' ? ease(f * 3.3) * ease((1 - f) * 3.3) : 0;
    left.g.position.set(-1.9 + 1.12 * tilt, 2.53 * tilt, 0);
    left.g.rotation.z = -1.34 * tilt;
    const fill = ((s.motion?.tap ? f : stage(s, 'water')) * s.params.batch) / 250;
    const level = left.fill(fill * (1 - transfer), clear().lerp(brown, 0.75 * stage(s, 'suspend')));
    const filtered = right.fill(
      fill * drain,
      clear().lerp(brown, Math.max(0, (s.params.pore - 100) / 460)),
    );
    const v = stage(s, 'funnel');
    funnel.position.set(2.37 - 1.72 * v, 1.18 * v + 0.78 * Math.sin(v * Math.PI), 0);
    paper.visible = stage(s, 'paper') > 0;
    paper.position.y = 0.955 + 1.98 * (1 - stage(s, 'paper'));
    valve.rotation.z = k === 'drain' ? Math.sin(f * Math.PI) * 1.57 : 0;
    const dirt = stage(s, 'sand');
    sand.visible = dirt > 0 && transfer < 1 && stage(s, 'suspend') < 0.75;
    sand.position.y = 0.13 + 1.76 * (1 - dirt);
    sand.scale.y = s.params.sand / 18;
    feed.visible = transfer > 0 && drain < 1;
    feed.scale.y = Math.max(0.001, (1 - drain) * transfer);
    residue.visible = drain > 0;
    residue.scale.y = Math.max(
      0.005,
      ((drain * s.params.sand) / 22) * (1 - Math.max(0, s.params.pore - 100) / 400),
    );
    stir(-1.9, !s.desk && k === 'suspend' ? f : 0, level);
    if (k === 'water') pour(-1.9, 3.6, level, f, clear());
    else if (k === 'decant') pour(0.6, 2.96, 2.44, clamp((f - 0.25) * 2), brown);
    else pour(0.65, 1.2, filtered, drain, clear());
    grains.visible = stage(s, 'suspend') > 0 && !transfer;
    if (grains.visible) {
      for (let i = 0; i < 115; i++) {
        const a = i * 2.36 + f * 12,
          rad = 0.55 * Math.sqrt(i / 115);
        particle.position.set(
          -1.9 + rad * Math.cos(a),
          0.1 + (level - 0.12) * ((i * 0.61) % 1) * stage(s, 'suspend'),
          rad * Math.sin(a),
        );
        particle.updateMatrix();
        grains.setMatrixAt(i, particle.matrix);
      }
      grains.instanceMatrix.needsUpdate = true;
    }
  };
}
function breathing(r, m) {
  const jar = group(r);
  lathe(jar, m.glass, [
    [1.32, 0.81],
    [1.33, 2.21],
    [1.3, 2.37],
    [1.19, 2.57],
    [0.83, 2.73],
    [0.48, 2.82],
    [0.48, 2.94],
    [0.42, 2.94],
    [0.42, 2.8],
    [1.23, 2.38],
    [1.28, 0.82],
  ]);
  cylinder(jar, black(), 0.49, 0.17, 0, 2.91, 0);
  ring(jar, m.steel, 1.32, 0.06, 0, 0.82, 0);
  const tube = group(r);
  cylinder(tube, mint(), 0.09, 1.1, 0, 2.75, 0);
  const sacs = [];
  for (const i of [-1, 1]) {
    cylinder(r, m.steel, 0.045, 0.8, i * 1.29, 0.42, 0);
    cylinder(r, black(), 0.16, 0.09, i * 1.29, 0.05, 0);
    path(tube, mint(), 0.063, [
      [0, 2.5, 0],
      [i * 0.52, 2.25, 0],
      [i * 0.55, 2.05, 0],
    ]);
    const rubber = new T.MeshPhysicalMaterial({
      color: i === 1 ? 0xff686f : 0xff926a,
      roughness: 0.36,
      clearcoat: 0.45,
    });
    const sac = group(r);
    sphere(sac, 1, rubber);
    ring(sac, rubber, 0.195, 0.065, 0, 0.93, 0);
    sacs.push(sac);
  }
  const rubber = solid(0x256999);
  const sheet = mesh(r, new T.CylinderGeometry(1.3, 0.19, 1, 72, 1, true), rubber);
  rubber.side = T.DoubleSide;
  const knob = cylinder(r, mint(), 0.2, 0.17);
  const dots = Array.from({ length: 14 }, () => sphere(r, 0.036, solid(0xb3f7fc)));
  return (s) => {
    const f = s.motion?.t || 0;
    tube.position.y = 1.4 * (1 - stage(s, 'tube'));
    tube.visible = stage(s, 'tube') > 0;
    const stroke =
      s.motion?.key === 'inhale'
        ? ease(f)
        : s.motion?.key === 'exhale'
          ? 1 - ease(f)
          : Number(s.inhaling);
    const depth = (s.params.depth * stroke) / 5;
    const flow = depth * (1 - s.params.leak / 100);
    sacs.forEach((sac, i) => {
      const v = stage(s, i ? 'right' : 'left'),
        side = i ? 1 : -1;
      const y = 0.3 + 0.32 * flow;
      sac.position.set(side * (2 - 1.45 * v), 0.31 + (1.75 - y) * v, 0.38 * (1 - v));
      sac.visible = !s.desk || v > 0;
      sac.scale.set(0.31 + 0.21 * flow, y, 0.31 + 0.2 * flow);
    });
    const sealed = stage(s, 'diaphragm');
    const h = 0.075 + 0.55 * depth;
    sheet.visible = knob.visible = !s.desk || sealed > 0;
    knob.userData.grab = 'membrane';
    sheet.scale.y = h;
    sheet.position.y = 0.83 - h / 2 - (1 - sealed) * 0.66;
    knob.position.y = sheet.position.y - h / 2;
    dots.forEach((dot, i) => {
      dot.visible = !!(s.motion && ['inhale', 'exhale'].includes(s.motion.key)) && s.params.leak < 100;
      const t = (i / 14 + 3 * f) % 1,
        d = s.motion?.key === 'inhale' ? t : 1 - t;
      dot.position.set((i % 2 ? 1 : -1) * clamp((d - 0.59) * 2.5) * 0.55, 3.34 - 1.34 * d, 0.095);
    });
  };
}
export const benches = { pendulum, spring, dilution, filtration, breathing };
