import * as T from '../../lib/three.js';
import { part, mount, mesh, solid, cylinder, ring, path, box, lathe, print } from './Glassware.js';

export function circuit(objects, mat) {
  const black = solid(0x18232b),
    red = solid(0xbd2420);
  box(objects, black, 1.78, 0.32, 1.5, 0.08, 0, 0.167, 0);
  cylinder(objects, mat.steel, 0.49, 0.54, 0, 0.52, 0);
  for (let i = 0; i < 6; i++) ring(objects, mat.steel, 0.48, 0.029, 0, 0.37 + 0.075 * i, 0);
  lathe(objects, mat.glass, [
    [0, 0.79],
    [0.39, 0.79],
    [0.43, 0.97],
    [0.58, 1.25],
    [0.79, 1.58],
    [0.847, 1.86],
    [0.81, 2.08],
    [0.68, 2.31],
    [0.5, 2.47],
    [0.24, 2.56],
    [0, 2.59],
  ]);
  for (const k of [-1, 1]) {
    path(objects, mat.steel, 0.019, [
      [k * 0.13, 0.78, 0],
      [k * 0.22, 1.12, 0],
      [k * 0.39, 1.37, 0],
    ]);
  }
  path(objects, black, 0.012, [
    [-0.39, 1.37, 0],
    [0, 1.63, 0],
    [0.39, 1.37, 0],
  ]);
  const source = part(objects, 'source', -2.48, -0.6);
  box(source, mat.steel, 1.65, 1.43, 1.48, 0.06, -2.48, 0.73, -0.6);
  box(source, black, 1.45, 0.6, 0.07, 0.04, -2.48, 1.045, 0.16);
  const display = mesh(
    source,
    new T.PlaneGeometry(1.27, 0.51),
    new T.MeshBasicMaterial(),
    -2.48,
    1.05,
    0.201,
  );
  const wires = [];
  const leads = [];
  const panel = mount(objects, new T.Group(), 2, 0, 0.25);
  part(objects, 'switch', 2, 0.25, panel);
  const staticCable = part(objects, 'shelf', 0, 0);
  box(panel, mat.steel, 1.24, 0.27, 1, 0.07, 0, 0.15, 0);
  box(panel, black, 0.65, 0.1, 0.79, 0.05, 0, 0.28, 0);
  const rocker = box(panel, red, 0.55, 0.13, 0.66, 0.04, 0, 0.36, 0);
  box(rocker, solid(0xffffff), 0.03, 0.012, 0.14, 0.003, 0, 0.066, -0.16);
  ring(rocker, solid(0xffffff), 0.065, 0.012, 0, 0.066, 0.145);
  for (const k of [-1, 1]) {
    path(staticCable, black, 0.031, [
      [k * 0.22 + 2, 0.13, -0.21],
      [k * 0.25 + 2, 0.045, -0.73],
      [1.43, 0.045, -0.86 + k * 0.12],
      [0.76, 0.08, -0.41 + k * 0.16],
    ]);
  }
  for (const k of [-1, 1]) {
    const color = k === 1 ? red : black;
    const x = -2.48 + k * 0.44;
    const jack = cylinder(source, color, 0.117, 0.16, x, 0.39, 0.22);
    jack.rotation.x = Math.PI / 2;
    const socket = cylinder(source, black, 0.06, 0.164, x, 0.39, 0.22);
    socket.rotation.x = Math.PI / 2;
    box(source, solid(0xffffff), 0.17, 0.028, 0.013, 0.005, x, 0.625, 0.15);
    if (k > 0) box(source, solid(0xffffff), 0.028, 0.17, 0.013, 0.005, x, 0.625, 0.15);
    cylinder(objects, color, 0.104, 0.17, k * 0.64, 0.16, 0.73);
    const lead = path(staticCable, color, 0.044, [
      [x, 0.39, 0.16],
      [x, 0.35, 0.49],
      [x + 0.13, 0.078, 1.18],
      [k * 0.54 - 0.72, 0.06, 1.53],
      [k * 0.64, 0.15, 0.73],
    ]);
    const switchWire = path(objects, color, 0.05, [
      [k * 0.64, 0.15, 0.73],
      [k * 0.64, 0.371, 0.41],
      [k * 0.46, 0.48, 0.14],
    ]);
    leads.push(lead);
    wires.push(switchWire);
  }
  const jumper = path(objects, red, 0.04, [
    [-0.64, 0.15, 0.73],
    [0, 0.18, 0.92],
    [0.64, 0.15, 0.73],
  ]);
  const light = mount(objects, new T.PointLight(0xffb451, 0, 5), 0, 1.55, 0.38);
  let volts;
  return (s) => {
    if (volts !== s.params.volts) {
      volts = s.params.volts;
      display.material.map?.dispose();
      display.material.map = print(384, 154, (c) => {
        c.fillStyle = '#09151b';
        c.fillRect(0, 0, 384, 154);
        c.font = 'bold 86px monospace';
        c.fillStyle = '#73ffcb';
        c.fillText(volts.toFixed(1) + ' V', 25, 82);
      });
      display.material.needsUpdate = true;
    }
    jumper.visible = s.short;
    const motion = s.motion;
    const f = motion?.t || 0;
    const eased = f * f * (3 - 2 * f);
    leads.forEach((lead, i) => {
      const plug = i ? 'positive' : 'negative',
        wire = i ? 'red' : 'black';
      const length = s.cables[wire]
        ? 1
        : s.cables[plug]
          ? 0.42 + (motion?.key === wire ? 0.58 * eased : 0)
          : motion?.key === plug
            ? 0.42 * eased
            : 0;
      lead.geometry.setDrawRange(0, Math.round(48 * length) * 60);
      wires[i].visible = length >= 1;
    });
    const on = motion?.key === 'power' ? (s.running ? 1 - eased : eased) : Number(s.running);
    rocker.rotation.x = (on - 0.5) * 0.51;
    light.intensity = Math.min(6, s.power * 0.42);
  };
}

export function gas(objects, mat) {
  cylinder(objects, mat.steel, 1.53, 0.17, 0, 0.09, 0);
  const inlet = cylinder(objects, mat.steel, 0.092, 0.28, 0, 0.32, 1.45);
  inlet.rotation.x = Math.PI / 2;
  const knob = box(objects, solid(0x00a094), 0.36, 0.08, 0.12, 0.03, 0, 0.32, 1.63);
  const chamber = mesh(
    objects,
    new T.CylinderGeometry(1.36, 1.36, 2.92, 80, 1, true),
    mat.glass,
    0,
    1.63,
    0,
  );
  ring(chamber, mat.steel, 1.37, 0.051, 0, 1.46, 0);
  for (let n = 5; n <= 20; n++) {
    const m = box(
      objects,
      mat.steel,
      n % 5 === 0 ? 0.26 : 0.12,
      0.014,
      0.018,
      0.006,
      1.07,
      0.25 + n * 0.13,
      0.86,
    );
    m.rotation.y = 0.91;
  }
  const piston = mount(objects, new T.Group());
  cylinder(piston, mat.steel, 1.34, 0.15);
  cylinder(piston, mat.steel, 0.15, 1.33, 0, 0.69, 0);
  ring(piston, solid(0x171c20), 1.325, 0.042);
  const dots = new T.InstancedMesh(new T.SphereGeometry(0.052, 12, 8), solid(0x12aec4), 96);
  const atom = new T.Object3D();
  const particles = Array.from({ length: dots.count }, () => {
    const angle = Math.random() * Math.PI * 2;
    const r = 1.29 * Math.sqrt(Math.random());
    return {
      x: r * Math.cos(angle),
      z: r * Math.sin(angle),
      y: Math.random(),
      v: new T.Vector3().randomDirection(),
    };
  });
  objects.add(dots);
  let last = 0;
  return (state) => {
    const f = state.motion?.t || 0;
    const seal = state.sealed ? 1 : state.motion?.key === 'seal' ? f * f * (3 - 2 * f) : 0;
    const height = 2.72 + (state.params.litres * 0.13 - 2.72) * seal;
    dots.count = Math.round(
      particles.length * (state.charged ? 1 : state.motion?.key === 'charge' ? f : 0),
    );
    knob.rotation.z = Math.sin(f * Math.PI) * 1.57;
    dots.material.color
      .set(0x12aec4)
      .lerp(new T.Color(0xf07636), Math.max(0, (state.params.kelvin - 300) / 500));
    piston.visible = !state.desk || seal > 0;
    piston.userData.grab = 'piston';
    piston.position.y = 0.25 + height;
    const distance = Math.max(0, (state.travel || 0) - last);
    last = state.travel || 0;
    particles.forEach((p, i) => {
      p.x += p.v.x * distance;
      p.z += p.v.z * distance;
      p.y += (p.v.y * distance) / height;
      const r = Math.hypot(p.x, p.z);
      if (r > 1.29) {
        const n = new T.Vector3(p.x / r, 0, p.z / r);
        p.v.reflect(n);
        p.x = n.x * 1.29;
        p.z = n.z * 1.29;
      }
      if (p.y > 1 || p.y < 0) {
        p.v.y *= -1;
        p.y = Math.min(1, Math.max(0, p.y));
      }
      atom.position.set(p.x, 0.23 + p.y * (height - 0.11), p.z);
      atom.updateMatrix();
      dots.setMatrixAt(i, atom.matrix);
    });
    dots.instanceMatrix.needsUpdate = true;
  };
}
