import * as T from '../../lib/three.js';
import { mount, mesh, solid, cylinder, ring, path, box, lathe, print } from './Glassware.js';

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
  box(objects, mat.steel, 1.65, 1.43, 1.48, 0.06, -2.48, 0.73, -0.6);
  box(objects, black, 1.45, 0.6, 0.07, 0.04, -2.48, 1.045, 0.16);
  const display = mesh(
    objects,
    new T.PlaneGeometry(1.27, 0.51),
    new T.MeshBasicMaterial(),
    -2.48,
    1.05,
    0.201,
  );
  const wires = [];
  for (const k of [-1, 1]) {
    const color = k === 1 ? red : black;
    const x = -2.48 + k * 0.44;
    path(objects, color, 0.044, [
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
    wires[1].visible = s.running;
    light.intensity = Math.min(6, s.power * 0.42);
  };
}

export function gas(objects, mat) {
  cylinder(objects, mat.steel, 1.53, 0.17, 0, 0.09, 0);
  const chamber = mesh(
    objects,
    new T.CylinderGeometry(1.36, 1.36, 2.92, 80, 1, true),
    mat.glass,
    0,
    1.63,
    0,
  );
  ring(chamber, mat.steel, 1.37, 0.051, 0, 1.46, 0);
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
    const height = state.params.litres * 0.13;
    piston.position.y = 0.25 + height;
    const distance = (state.travel || 0) - last;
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
