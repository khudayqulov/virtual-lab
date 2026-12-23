import * as T from '../../lib/three.js';
import { mesh, mount, box, cylinder, ring, path, solid } from './Glassware.js';
import { basin, sinkGlass } from './Sink.js';
import { outlet } from '../core/WaterTap.js';

// Shared faucet and sink for free practice and the open chemistry bench.
export function faucet(parent, m, height = 2.16) {
  const g = mount(parent, new T.Group(), outlet.x, 0, outlet.z);
  const chrome = m.steel.clone();
  chrome.color.setRGB(4.1, 4.6, 5.1);
  chrome.roughness = 0.225;
  chrome.metalness = 0.76;
  const black = solid(0x102533),
    blue = solid(0x0299cd, 0.19);
  chrome.onBeforeCompile = m.steel.onBeforeCompile;
  const r = height > 3 ? 1.43 : 1.03;
  const updateBasin = basin(g, chrome, height > 3);
  const updateGlass = sinkGlass(g, m);
  const post = mount(g, new T.Group(), -r - 0.125, 0, -r * 0.64);
  cylinder(post, black, 0.314, 0.058, 0, 0.035, 0);
  cylinder(post, chrome, 0.3, 0.09, 0, 0.103, 0);
  cylinder(post, chrome, 0.169, 1.19, 0, 0.711, 0);
  for (const y of [0.2, 0.252, 1.18, 1.33]) ring(post, chrome, 0.176, 0.022, 0, y, 0);
  cylinder(post, blue, 0.178, 0.066, 0, 1.24, 0);
  const lever = mount(post, new T.Group(), 0, 0.97, 0.208);
  cylinder(lever, chrome, 0.18, 0.28).rotation.x = Math.PI / 2;
  cylinder(lever, blue, 0.13, 0.025, 0, 0, 0.15).rotation.x = Math.PI / 2;
  box(lever, chrome, 0.115, 0.57, 0.125, 0.044, 0, 0.27, 0.08);
  box(lever, blue, 0.121, 0.29, 0.13, 0.038, 0, 0.5, 0.08);
  const arch = height + 0.35;
  path(g, chrome, 0.091, [
    [-r - 0.125, 1.25, -r * 0.64],
    [-r - 0.125, arch - 0.44, -r * 0.64],
    [-r - 0.096, arch - 0.18, -r * 0.6],
    [-r + 0.05, arch, -r * 0.48],
    [-r * 0.45, arch + 0.084, -r * 0.23],
    [-0.09, arch - 0.02, -0.026],
    [0, height + 0.181, 0],
    [0, height + 0.055, 0],
  ]);
  cylinder(g, chrome, 0.129, 0.213, 0, height + 0.108, 0);
  for (let i = 0; i < 4; i++) ring(g, chrome, 0.128, 0.01, 0, height + 0.03 + i * 0.026, 0);
  cylinder(g, black, 0.111, 0.022, 0, height + 0.004, 0);
  const water = new T.MeshPhysicalMaterial({
    color: 0x7cd9ff,
    ior: 1.33,
    roughness: 0.06,
    transmission: 0.3,
    thickness: 0.08,
  });
  const flow = cylinder(g, water, 0.05, 1);
  const core = cylinder(flow, new T.MeshBasicMaterial({ color: 0xd7f9ff }), 0.014, 1, 0.024, 0, 0.018);
  const ripple = ring(
    g,
    new T.MeshBasicMaterial({ color: 0xaff5ff, transparent: true, opacity: 0.8 }),
    0.13,
    0.012,
  );
  const splash = Array.from({ length: 7 }, () => mesh(g, new T.SphereGeometry(0.018, 8, 6), water));
  return (level, spread = 1, aimed = false, frame = null) => {
    updateBasin(frame, aimed);
    updateGlass(frame);
    if (frame) level = frame.jet ? frame.depth + 0.13 : null;
    g.position.x = outlet.x * spread;
    const open = level != null;
    flow.visible = ripple.visible = open;
    lever.rotation.z = open ? -1.04 : -0.18;
    const t = performance.now() / 1000;
    for (const [i, drop] of splash.entries()) {
      drop.visible = open;
      if (!open) continue;
      const phase = (t * 3.7 + i / 7) % 1;
      drop.position.set(
        0.17 * phase * Math.sin(i * 5),
        level + 0.11 * Math.sin(phase * Math.PI),
        0.17 * phase * Math.cos(i * 5),
      );
    }
    if (!open) return;
    const length = Math.max(0.02, height - level);
    flow.scale.y = length;
    flow.position.y = height - length / 2;
    core.position.x = 0.018 + 0.008 * Math.sin(t * 17);
    ripple.position.y = level + 0.016;
    ripple.scale.setScalar(0.4 + ((t * 3) % 1));
  };
}

export function drawFlatTap(ctx, project, open, aimed, frame) {
  const [u, v] = project([outlet.x, 0, outlet.z]);
  ctx.save();
  ctx.translate(u * 11, v * 6.8);
  const glaze = ctx.createLinearGradient(0, -100, 0, 60);
  glaze.addColorStop(0, '#6c8793');
  glaze.addColorStop(0.55, '#c0d7e0');
  glaze.addColorStop(1, '#8296ab');
  ctx.fillStyle = glaze;
  ctx.lineWidth = 14;
  ctx.strokeStyle = aimed ? '#43ffca' : '#eff8ff';
  ctx.beginPath();
  ctx.roundRect(-129, -95, 258, 162, 35);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3d5264';
  ctx.beginPath();
  ctx.arc(-32, 26, 21, 0, 2 * Math.PI);
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    ctx.fillStyle = '#0f293c';
    ctx.beginPath();
    ctx.arc(-32 + 13 * Math.cos(i * 0.9), 26 + 13 * Math.sin(i * 0.9), 3, 0, 2 * Math.PI);
    ctx.fill();
  }
  if (frame?.stream) {
    ctx.strokeStyle = '#67d8ff';
    ctx.lineWidth = 10 * frame.stream;
    ctx.beginPath();
    ctx.moveTo(frame.lipX * 85, -frame.lipY * 83);
    ctx.lineTo(-32, 26);
    ctx.stroke();
  }
  if (frame) open = frame.jet;
  ctx.strokeStyle = '#c6dce5';
  ctx.lineWidth = 19;
  ctx.beginPath();
  ctx.moveTo(-114, -64);
  ctx.lineTo(-114, -123);
  ctx.bezierCurveTo(-114, -226, 0, -226, 0, -157);
  ctx.stroke();
  ctx.fillStyle = '#229ede';
  ctx.fillRect(-134, -115, 43, 21);
  if (open) {
    ctx.fillStyle = '#84dbff';
    ctx.fillRect(-6, -157, 12, 135);
  }
  ctx.restore();
}
