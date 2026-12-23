import * as T from '../../lib/three.js';
import { mesh, mount, cylinder, ring, solid } from './Glassware.js';
import { vessel } from './Benches.js';
import { dimensions } from '../core/Sink.js';

// Sweep the rounded basin profile from its sloped well over the rolled edge.
export function basin(g, chrome, wide) {
  const scale = wide ? 1.39 : 1;
  const bowl = mount(g, new T.Group());
  bowl.scale.set(scale, 1, scale);
  const profile = [
    [0, 0.028, 0.34],
    [0.32, 0.038, 0.43],
    [0.64, 0.05, 0.54],
    [0.72, 0.058, 0.57],
    [0.78, 0.087, 0.63],
    [0.82, 0.14, 0.74],
    [0.845, 0.23, 0.85],
    [0.86, 0.365, 0.94],
    [0.881, 0.41, 0.99],
    [0.918, 0.43, 1],
    [0.994, 0.43, 0.96],
    [1.026, 0.412, 0.85],
    [1.038, 0.38, 0.77],
    [1.012, 0.084, 0.55],
    [0.992, 0.025, 0.45],
    [0.94, 0.004, 0.33],
  ];
  const steps = 96,
    vertices = [],
    colors = [],
    indices = [];
  for (const [j, [r, y, shade]] of profile.entries()) {
    for (let i = 0; i < steps; i++) {
      const t = (i * 2 * Math.PI) / steps;
      const coord = (v) => Math.sign(v) * Math.sqrt(Math.abs(v));
      vertices.push(1.13 * r * coord(Math.cos(t)), y, r * coord(Math.sin(t)));
      colors.push(shade * 0.86, shade * 0.954, shade);
      if (!j) continue;
      const a = (j - 1) * steps + i,
        b = (j - 1) * steps + ((i + 1) % steps);
      indices.push(a, b, a + steps, b, b + steps, a + steps);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  mesh(
    bowl,
    geo,
    new T.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.22,
      clearcoat: 0.52,
      side: T.DoubleSide,
    }),
  );
  const drain = mount(bowl, new T.Group(), -0.32, 0.043, 0.32);
  const dark = solid(0x091624);
  cylinder(drain, dark, 0.206, 0.012);
  cylinder(drain, chrome, 0.193, 0.016);
  ring(drain, chrome, 0.18, 0.016, 0, 0.009, 0);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    cylinder(drain, dark, 0.027, 0.008, 0.112 * Math.cos(angle), 0.011, 0.112 * Math.sin(angle));
  }
  cylinder(drain, dark, 0.042, 0.01, 0, 0.012, 0);
  const overflow = mesh(bowl, new T.SphereGeometry(0.072, 20, 10), dark, 0, 0.29, -0.843);
  overflow.scale.set(1, 0.87, 0.17);
  const outline = ring(bowl, chrome, 0.074, 0.012, 0, 0.29, -0.84);
  outline.rotation.x = 0;
  const pool = mesh(
    bowl,
    new T.CircleGeometry(0.39, 40),
    new T.MeshBasicMaterial({ color: 0x79e1fe, transparent: true, opacity: 0.48, depthWrite: false }),
    -0.26,
    0.073,
    0.24,
  );
  pool.rotation.x = -Math.PI / 2;
  const ripple = ring(
    bowl,
    new T.MeshBasicMaterial({ color: 0xc0f4ff, transparent: true }),
    0.27,
    0.013,
    -0.24,
    0.081,
    0.23,
  );
  const rim = ring(bowl, new T.MeshBasicMaterial({ color: 0x41e8fd }), 0.68, 0.022, 0, 0.11, 0);
  return (frame, aimed) => {
    rim.visible = !!aimed;
    const strength = frame?.stream || 0;
    pool.visible = ripple.visible = strength > 0;
    if (!strength) return;
    pool.scale.setScalar(0.2 + strength);
    const cycle = (frame.t * 12) % 1;
    ripple.scale.setScalar(0.2 + cycle);
    ripple.material.opacity = 1 - cycle;
  };
}

// Vertical slices of a cylindrical water body. While the glass tips, its
// free surface stays level in world space and cannot rise above the lower lip.
export function waterBody(g, r, h) {
  const n = 48,
    geo = new T.BufferGeometry(),
    triangles = [];
  const attr = new T.Float32BufferAttribute(new Float32Array((n + 1) * 12), 3);
  geo.setAttribute('position', attr);
  for (let i = 0; i < n; ++i)
    for (let j = 0; j < 4; ++j) {
      const a = i * 4 + j,
        b = i * 4 + ((j + 1) % 4);
      triangles.push(a, b, a + 4, b, b + 4, a + 4);
    }
  geo.setIndex(triangles);
  const liquid = mesh(
    g,
    geo,
    new T.MeshPhysicalMaterial({
      color: 0x55bbeb,
      roughness: 0.09,
      ior: 1.33,
      transmission: 0.45,
      thickness: 0.23,
      side: T.DoubleSide,
    }),
  );
  liquid.frustumCulled = false;
  const radius = r - 0.044;
  return ({ angle, depth, line, color }) => {
    if (color) liquid.material.color.set(color);
    liquid.visible = depth > 0.001 && Math.abs(angle) < Math.PI / 2;
    if (!liquid.visible) return;
    const slope = Math.tan(angle);
    for (let i = 0; i <= n; i++) {
      const alpha = (Math.PI * i) / n;
      const x = -radius * Math.cos(alpha),
        z = radius * Math.sin(alpha);
      const y = Math.max(0.08, Math.min(h, line - x * slope));
      attr.setXYZ(4 * i, x, 0.08, -z);
      attr.setXYZ(4 * i + 1, x, 0.08, z);
      attr.setXYZ(4 * i + 2, x, y, z);
      attr.setXYZ(4 * i + 3, x, y, -z);
    }
    attr.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

// One animated copy for each compatible shape, reused across wash cycles.
export function sinkGlass(g, m) {
  const copies = new Map();
  const jet = mesh(
    g,
    new T.CylinderGeometry(0.069, 0.042, 1, 14),
    new T.MeshPhysicalMaterial({
      color: 0x83dafa,
      roughness: 0.12,
      transmission: 0.23,
      ior: 1.33,
      thickness: 0.09,
    }),
  );
  const bubbles = Array.from({ length: 13 }, () =>
    mesh(g, new T.SphereGeometry(0.018, 7, 5), new T.MeshBasicMaterial({ color: 0xd9f8ff })),
  );
  return (frame) => {
    for (const obj of copies.values()) obj.body.visible = false;
    jet.visible = false;
    bubbles.forEach((o) => (o.visible = false));
    if (!frame) return;
    const { kind, r, h, x, y, angle, lipX, lipY, stream, t } = frame;
    if (!copies.has(kind)) {
      const body = mount(g, new T.Group());
      const glass = vessel(body, m, 0, r, h, dimensions[kind][2] + ' ml');
      glass.fill(0, new T.Color());
      if (r < 0.4) cylinder(body, m.steel, r + 0.106, 0.055, 0, 0.03, 0);
      copies.set(kind, { body, fill: waterBody(body, r, h) });
    }
    const { body, fill } = copies.get(kind);
    body.visible = true;
    body.position.set(x, y, 0);
    body.rotation.z = angle;
    fill(frame);
    if (stream > 0) {
      const bottom = 0.077;
      const falling = new T.Vector3(-0.28 - lipX, bottom - lipY, 0.22);
      jet.visible = true;
      jet.scale.set(stream, falling.length(), stream);
      jet.position.set((lipX - 0.28) / 2, (lipY + bottom) / 2, 0.11);
      jet.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), falling.normalize());
    }
    if (stream || frame.swirl)
      for (const [i, b] of bubbles.entries()) {
        const u = (i / 13 + t * 10) % 1;
        b.visible = true;
        if (stream)
          b.position.set(
            -0.28 + Math.cos(i * 7) * u * 0.29,
            0.077 + Math.sin(u * Math.PI) * 0.18 * stream,
            0.22 + Math.sin(i * 7) * u * 0.25,
          );
        else
          b.position.set(
            Math.cos(i * 7 + t * 14) * r * 0.54,
            0.13 + frame.depth + 0.085 * u,
            Math.sin(i * 7 + t * 14) * r * 0.54,
          );
      }
  };
}
