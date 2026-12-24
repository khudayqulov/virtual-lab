import * as T from '../../lib/three.js';
import { mesh, mount, solid } from './Glassware.js';

// A continuous skin across each knuckle. Cross sections are in millimetres.
function skin(parent, material, rows) {
  const sides = 14,
    geo = new T.BufferGeometry(),
    pos = new T.Float32BufferAttribute(new Float32Array(rows * sides * 3), 3),
    indices = [];
  for (let i = 1; i < rows; i++)
    for (let j = 0; j < sides; j++) {
      const a = (i - 1) * sides + j,
        b = (i - 1) * sides + ((j + 1) % sides);
      indices.push(a, a + sides, b, b, a + sides, b + sides);
    }
  geo.setAttribute('position', pos);
  geo.setIndex(indices);
  const part = mesh(parent, geo, material);
  part.frustumCulled = false;
  return (sections) => {
    sections.forEach(([y, w, h, z = 0, x = 0, angle = 0], i) => {
      for (let j = 0; j < sides; j++) {
        const t = (2 * Math.PI * j) / sides,
          d = h * Math.sin(t);
        pos.setXYZ(i * sides + j, x + w * Math.cos(t), y + d * Math.sin(angle), z + d * Math.cos(angle));
      }
    });
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}
export function glove(parent, side = 1) {
  const root = mount(parent, new T.Group()),
    hand = mount(root, new T.Group());
  hand.scale.set(0.001 * side, 0.001, 0.001);
  const blue = solid(0x2d89bb, 0.62),
    cuff = solid(0xe6eceb, 0.87);
  const section = (m, rows) => skin(hand, m, rows.length)(rows);
  section(cuff, [
    [-510, 77, 80],
    [-135, 55, 50],
    [-105, 57, 48],
    [-89, 45, 42],
    [-76, 51, 44],
    [-66, 43, 37],
    [-57, 39, 35],
    [-55, 18, 20],
  ]);
  section(blue, [
    [-73, 40, 36],
    [-70, 46, 40],
    [-66, 46, 40],
    [-64, 43, 38],
    [-48, 37, 30],
    [-38, 39, 30],
    [-32, 36, 29],
    [-20, 35, 27],
    [-13, 32, 26],
    [0, 31, 25],
    [14, 36, 25, -2],
    [40, 43, 23, -3],
    [67, 45, 18],
    [80, 43, 16],
    [86, 30, 11],
    [88, 19, 6],
  ]);
  const digits = [];
  function finger(x, y, z, length, radius, splay, thumb = false) {
    const base = mount(hand, new T.Group(), x, y, z),
      bend = skin(base, blue, 11);
    digits.push((grip) => {
      const strength = thumb ? 0.16 + grip * 0.48 : 0.13 + grip * 0.99;
      base.rotation.set(
        thumb ? -0.41 : 0,
        thumb ? -1.26 - 0.68 * grip : 0,
        splay * (1 - 0.6 * grip),
        'ZXY',
      );
      const points = [];
      let py = 0,
        pz = 0,
        previous = 0;
      for (const [t, r, turn] of [
        [0, 0.7, 0],
        [0.1, 1.05, 0.12],
        [0.28, 0.98, 0.32],
        [0.44, 0.98, 0.46],
        [0.5, 1, 0.95],
        [0.58, 0.93, 1.42],
        [0.71, 0.89, 1.52],
        [0.77, 0.9, 1.83],
        [0.88, 0.83, 2.01],
        [0.967, 0.61, 2.05],
        [1, 0.03, 2.06],
      ]) {
        const a = turn * strength,
          step = (t - previous) * length;
        py += Math.cos(a) * step;
        pz -= Math.sin(a) * step;
        points.push([py, r * radius, r * radius, pz, 0, a]);
        previous = t;
      }
      bend(points);
    });
  }
  finger(-31, 69, 1, 86, 11, 0.1);
  finger(-10, 71, 1, 93, 11.2, 0.035);
  finger(11, 69, 0, 87, 10.8, -0.04);
  finger(31, 63, -2, 74, 9.7, -0.17);
  finger(-23, 15, -9, 84, 15, 0.94, true);
  let last = -1;
  root.grip = (amount) => {
    const n = Math.round(amount * 32) / 32;
    if (n === last) return;
    last = n;
    digits.forEach((bend) => bend(n));
  };
  root.grip(0.18);
  return root;
}
export function benchHand() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 0.01, 2),
    hand = glove(scene);
  scene.add(new T.HemisphereLight(0xffffff, 0x7898bc, 1.85));
  mount(scene, new T.DirectionalLight(0xfff9ef, 2.1), -3, 4, 3);
  hand.rotation.set(-0.4, 0.15, 0.55, 'ZXY');
  hand.grip(0.57);
  return {
    scene,
    draw(gl, p, canvas) {
      const width = canvas.clientWidth,
        height = canvas.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      const d = 0.58,
        pixel = (2 * d * Math.tan(Math.PI / 8)) / height,
        scale = Math.min(0.83, 505 * pixel);
      hand.scale.setScalar(scale);
      hand.position.set(
        (p.x - 0.5) * pixel * width + 0.064 * scale,
        (0.5 - p.y) * pixel * height - 0.116 * scale,
        -d,
      );
      const clear = gl.autoClear;
      gl.autoClear = false;
      gl.clearDepth();
      gl.render(scene, camera);
      gl.autoClear = clear;
    },
  };
}
