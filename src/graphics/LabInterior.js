import * as T from '../../lib/three.js';
import { cabinet, table, onTable, shelfSlots } from '../core/LabWalk.js';
import { outlet, atOutlet } from '../core/WaterTap.js';
import { shelves } from '../core/Inventory.js';
import { mesh, mount, path, solid, box } from './Glassware.js';
import { roomModel } from './RoomModels.js';
import { floorMap, panorama, mural, timber } from './InteriorMaps.js';
import { glove, benchHand } from './LabGloves.js';
import { t } from '../i18n/index.js';

const color = { chem: '#63deed', phys: '#ffbe5c', bio: '#70e0aa' };
const surface = (map) => new T.MeshBasicMaterial({ map, toneMapped: false });
const unit = new T.BoxGeometry(1, 1, 1);
function part(g, m, w, h, d, ...pos) {
  const b = mesh(g, unit, m, ...pos);
  b.scale.set(w, h, d);
  return b;
}
function framed(g, mat, x, y, z, w, h) {
  part(g, mat, w, 0.035, 0.05, x, y + h / 2, z);
  part(g, mat, w, 0.035, 0.05, x, y - h / 2, z);
  for (const dir of [-1, 1]) part(g, mat, 0.036, h, 0.05, x + (dir * w) / 2, y, z);
}
function plant(g, x, y, z, s, ivory, green) {
  const pot = mount(g, new T.Group(), x, y, z);
  pot.scale.setScalar(s);
  mesh(pot, new T.CylinderGeometry(0.146, 0.1, 0.23, 24), ivory, 0, 0.115, 0);
  mesh(pot, new T.CylinderGeometry(0.137, 0.137, 0.01, 16), solid(0x392f29), 0, 0.23, 0);
  const leaf = new T.SphereGeometry(1, 9, 7);
  for (let n = 0; n < 15; n++) {
    const stem = mount(pot, new T.Group(), 0, 0.22, 0);
    stem.rotation.set(0, n * 2.4, 0.16 + n * 0.08, 'YXZ');
    mesh(stem, leaf, green, 0, 0.219, 0).scale.set(0.013, 0.177 + 0.03 * Math.sin(n), 0.056);
  }
}
function architecture(scene, m, s) {
  const accent = color[s],
    paint = solid(0xd7dfdc),
    ivory = solid(0xf0eee6),
    frame = solid(0x21343c),
    oak = new T.MeshStandardMaterial({ map: timber(), roughness: 0.69 }),
    stone = m.bench.clone(),
    teal = solid(s === 'chem' ? 0x255665 : s === 'phys' ? 0x36495c : 0x21574e),
    green = solid(0x32754c),
    lit = new T.MeshBasicMaterial({ color: 0xfff9e9, toneMapped: false });
  const floor = mesh(
    scene,
    new T.PlaneGeometry(10.6, 8.4),
    new T.MeshStandardMaterial({ map: floorMap(), roughness: 0.77 }),
  );
  floor.rotation.x = -Math.PI / 2;
  part(scene, ivory, 10.7, 0.1, 8.5, 0, 3.4, 0);
  for (const sign of [-1, 1]) {
    part(scene, paint, 10.7, 3.4, 0.1, 0, 1.69, 4.25 * sign);
    part(scene, paint, 0.1, 3.4, 8.5, 5.35 * sign, 1.69, 0);
    part(scene, frame, 10.6, 0.1, 0.05, 0, 0.05, 4.18 * sign);
  }
  for (let i = -3; i <= 3; i++) part(scene, paint, 0.056, 0.064, 8.4, i * 1.5, 3.32, 0);
  for (let i = -2; i <= 2; i++) {
    part(scene, ivory, 10.6, 0.085, 0.07, 0, 3.31, i * 1.84);
    for (const x of [-2.94, 0.06, 3.06]) {
      part(scene, frame, 1.85, 0.066, 0.27, x, 3.245, i * 1.84);
      part(scene, lit, 1.81, 0.018, 0.235, x, 3.207, i * 1.84);
    }
  }
  // Only opaque interior furniture should occlude the incoming daylight.
  scene.traverse((o) => {
    if (o.isMesh) o.receiveShadow = true;
  });
  const window = mount(scene, new T.Group(), -5.22, 1.98, 0);
  window.rotation.y = Math.PI / 2;
  mesh(window, new T.PlaneGeometry(7.5, 2.06), surface(panorama()));
  for (let n = -3; n <= 3; n++) part(window, frame, 0.063, 2.13, 0.118, 1.25 * n, 0, 0.046);
  for (const y of [-1.03, 0.59, 1.03]) part(window, frame, 7.56, 0.065, 0.128, 0, y, 0.046);
  part(window, oak, 7.76, 0.078, 0.45, 0, -1.06, 0.16);
  for (const z of [-3.12, -0.63, 2.55]) plant(scene, -4.86, 0.95, z, 1.25, ivory, green);
  // Perimeter cabinets, the demonstration counter, and the raised island.
  function drawers(g, x, z, w, h, d, count, mat) {
    part(g, frame, w - 0.08, h - 0.03, d - 0.12, x, h / 2, z);
    for (let i = 0; i < count; i++) {
      const cx = x + ((i + 0.5 - count / 2) * w) / count;
      for (let j = 0; j < 3; j++) {
        const level = h - 0.134 - j * 0.254;
        part(g, mat, w / count - 0.012, 0.244, 0.054, cx, level, z + d / 2 - 0.042);
        part(g, m.steel, 0.26, 0.024, 0.046, cx, level + 0.046, z + d / 2 + 0.014);
      }
    }
    part(g, stone, w + 0.06, 0.064, d + 0.06, x, h + 0.032, z);
  }
  const right = mount(scene, new T.Group(), 4.95, 0, 0);
  right.rotation.y = -Math.PI / 2;
  drawers(right, 0, 0, 7.8, 0.845, 0.64, 9, teal);
  for (const y of [1.49, 2.22]) {
    part(right, oak, 7.6, 0.062, 0.38, 0, y, -0.1);
    part(right, lit, 7.46, 0.014, 0.038, 0, y - 0.035, 0.056);
    for (let j = -3; j <= 3; j++) {
      part(right, frame, 0.04, 0.24, 0.3, j * 1.08, y - 0.15, -0.14);
      if ((j + 3) % 3 === 0) plant(right, 1.08 * j, y + 0.032, 0, 0.88, ivory, green);
      else
        for (let k = 0; k < 6; k++) {
          part(
            right,
            [teal, ivory, oak, frame][(k + 3 + j) % 4],
            0.094,
            0.31 + 0.05 * Math.cos(k),
            0.218,
            j * 1.08 + 0.099 * k - 0.24,
            y + 0.188 + 0.025 * Math.cos(k),
            -0.042,
          );
          part(right, ivory, 0.065, 0.014, 0.012, j * 1.08 + 0.099 * k - 0.24, y + 0.12, 0.068);
        }
    }
  }
  const rear = mount(scene, new T.Group(), 0, 0, 4.118);
  rear.rotation.y = Math.PI;
  part(rear, oak, 1.16, 2.42, 0.08, -2.75, 1.21, 0);
  framed(rear, frame, -2.75, 1.21, 0.058, 1.19, 2.42);
  part(rear, teal, 0.59, 0.96, 0.04, -2.75, 1.66, 0.049);
  part(rear, m.steel, 0.23, 0.045, 0.085, -3.13, 1, 0.114);
  part(rear, teal, 4.22, 1.52, 0.08, 1.06, 1.78, 0.034);
  framed(rear, oak, 1.06, 1.78, 0.082, 4.25, 1.56);
  part(rear, oak, 4.32, 0.046, 0.134, 1.06, 0.98, 0.11);
  const map = mural(s, accent, t('common.' + s));
  mesh(scene, new T.PlaneGeometry(3.37, 1.48), surface(map), 1.95, 2.09, -4.134);
  framed(scene, oak, 1.95, 2.09, -4.115, 3.41, 1.52);
  for (let j = 0; j < 10; j++) part(scene, oak, 0.036, 3.31, 0.085, 3.82 + j * 0.078, 1.66, -4.15);
  drawers(scene, 2.29, -3.935, 4.35, 0.858, 0.51, 6, oak);
  plant(scene, 4.04, 0.924, -3.88, 1.47, ivory, green);
  for (let i = 0; i < 3; i++) {
    const x = 0.52 + i * 0.328;
    mesh(scene, new T.CylinderGeometry(0.126, 0.126, 0.32, 20), [teal, ivory, oak][i], x, 1.084, -3.818);
    mesh(scene, new T.CylinderGeometry(0.134, 0.134, 0.046, 20), frame, x, 1.257, -3.818);
    part(scene, ivory, 0.125, 0.079, 0.01, x, 1.11, -3.694);
  }
  // The desk in the room has the same footprint as the interactive close-up.
  const island = mount(scene, new T.Group(), table.x, 0, table.z);
  for (const dir of [1, -1]) {
    const side = mount(island, new T.Group(), 0, 0, 0);
    if (dir < 0) side.rotation.y = Math.PI;
    drawers(side, 0, 0.398, 3.118, 0.85, 0.795, 4, teal);
    part(side, oak, 0.042, 0.84, 1.565, 1.569, 0.444, 0);
  }
  box(island, stone, table.width, 0.079, table.depth, 0.018, 0, table.top - 0.039, 0);
  part(island, ivory, 3.16, 0.018, 1.61, 0, 0.853, 0);
  if (s === 'chem') {
    const drain = onTable(outlet);
    const sink = mount(island, new T.Group(), drain.x - table.x, table.top + 0.004, drain.z - table.z);
    part(sink, m.steel, 0.566, 0.018, 0.547, 0, 0, 0);
    part(sink, frame, 0.49, 0.02, 0.46, 0, 0.001, 0);
    path(sink, m.steel, 0.028, [
      [-0.23, 0, -0.24],
      [-0.23, 0.47, -0.24],
      [-0.21, 0.62, -0.21],
      [-0.05, 0.63, -0.08],
      [0, 0.53, 0],
    ]);
  } else if (s === 'bio') plant(scene, 2.06, 0.92, -3.79, 1.26, ivory, green);
  const frameG = mount(scene, new T.Group(), cabinet.x, 0, cabinet.z);
  part(frameG, frame, 2.78, 2.456, 0.05, 0, 1.24, -0.608);
  part(frameG, teal, 2.69, 1.8, 0.053, 0, 1.37, -0.56);
  for (const dir of [-1, 1]) {
    part(frameG, oak, 0.086, 2.493, 0.658, dir * 1.358, 1.25, -0.316);
    part(frameG, oak, 1.33, 0.408, 0.067, dir * 0.675, 0.246, -0.032);
    part(frameG, m.steel, 0.31, 0.03, 0.06, dir * 0.4, 0.278, 0.014);
  }
  part(frameG, oak, 2.81, 0.2, 0.658, 0, 2.369, -0.316);
  const slots = shelfSlots(shelves[s]);
  for (const y of new Set([2.25, ...slots.map((p) => p.y)])) {
    part(frameG, ivory, 2.67, 0.041, 0.56, 0, y - 0.021, -0.26);
    part(frameG, lit, 2.63, 0.013, 0.025, 0, y - 0.048, -0.036);
  }
  const doors = [];
  const glass = new T.MeshPhysicalMaterial({
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    roughness: 0.11,
    color: 0xa4d5ec,
    metalness: 0.35,
  });
  for (const dir of [-1, 1]) {
    const door = mount(frameG, new T.Group(), dir * 0.679, 1.364, 0.054);
    framed(door, frame, 0, 0, 0, 1.338, 1.807);
    part(door, glass, 1.33, 1.81, 0.009, 0, 0, 0);
    part(door, m.steel, 0.03, 0.46, 0.039, -dir * 0.582, 0, 0.082);
    for (const y of [-0.204, 0.204]) part(door, m.steel, 0.035, 0.044, 0.084, -dir * 0.582, y, 0.04);
    doors.push(door);
  }
  scene.traverse((o) => {
    if (!o.isMesh || o.receiveShadow || o.material.transparent || o.material.isMeshBasicMaterial) return;
    o.receiveShadow = true;
    o.castShadow = o.parent !== doors[0] && o.parent !== doors[1];
  });
  return { slots, doors };
}

// Preview copies borrow meshes and maps. They never move or mutate a working instrument.
function copy(source, mat) {
  const obj = source.isMesh
    ? new T.Mesh(source.geometry, mat.get(source.material) || source.material)
    : new T.Group();
  obj.position.copy(source.position);
  obj.quaternion.copy(source.quaternion);
  obj.scale.copy(source.scale);
  obj.visible = source.visible;
  for (const child of source.children) obj.add(copy(child, mat));
  return obj;
}
const size = (key) =>
  ['pendulum', 'spring'].includes(key)
    ? 0.144
    : ['pipette', 'thermometer', 'piston'].includes(key)
      ? 0.164
      : 0.207;
export class LabInterior {
  constructor(ui) {
    const world = (this.world = new T.Scene()),
      m = ui.view.mat;
    this.camera = mount(world, new T.PerspectiveCamera(60, 1, 0.025, 30));
    world.environment = m.environment;
    world.environmentIntensity = 0.36;
    world.add(new T.HemisphereLight(0xfffcf4, 0x889dae, 0.84));
    const daylight = mount(world, new T.DirectionalLight(0xfff4dc, 2.14), -6, 7, 2.8);
    ui.view.gl.shadowMap.enabled = true;
    daylight.castShadow = true;
    const shadow = (this.shadow = daylight.shadow);
    shadow.autoUpdate = false;
    shadow.needsUpdate = true;
    shadow.intensity = 0.78;
    shadow.mapSize.set(1536, 1536);
    Object.assign(shadow.camera, { left: -7, right: 7, bottom: -7, top: 7, near: 0.4, far: 22 });
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias = 0.018;
    shadow.bias = -0.00024;
    shadow.radius = 3;
    mount(world, new T.DirectionalLight(0xd0eaff, 0.47), 3, 2, -4);
    const { slots, doors } = architecture(world, m, ui.subject);
    this.doors = doors;
    this.slots = slots;
    this.stock = new Map();
    this.materials = new Map();
    this.props = mount(world, new T.Group());
    this.cord = solid(0xc63622);
    for (const p of slots) {
      const g = mount(world, new T.Group(), p.x, p.y, p.z),
        a = ui.room.pickup(p.key);
      if (p.key === 'wire') {
        path(g, this.cord, 0.046, [
          [-0.61, 0.22, 0],
          [-0.47, 0.87, 0],
          [0, 1.09, 0],
          [0.47, 0.87, 0],
          [0.61, 0.22, 0],
        ]);
        for (const x of [-0.61, 0.61]) part(g, m.steel, 0.083, 0.29, 0.08, x, 0.146, 0);
      } else roomModel(g, m, a, { items: [a], leads: [], edges: [] }, ui.images);
      g.scale.setScalar(size(a.key));
      this.stock.set(a.key, g);
      this.mapGlass(g);
      const shadow = mesh(
        world,
        new T.PlaneGeometry(0.435, 0.375),
        new T.MeshBasicMaterial({ map: ui.view.shade, transparent: true, depthWrite: false }),
        p.x,
        p.y + 0.002,
        p.z,
      );
      shadow.rotation.x = -Math.PI / 2;
    }
    this.hands = [glove(this.camera, -1), glove(this.camera)];
    this.bench = benchHand();
  }
  mapGlass(obj) {
    obj.traverse((o) => {
      if (!o.material?.transmission) return;
      const src = o.material;
      if (!this.materials.has(src)) {
        const glass = src.clone();
        glass.transmission = 0;
        glass.transparent = true;
        glass.opacity = src.ior === 1.33 ? 0.65 : 0.29;
        glass.depthWrite = false;
        glass.side = T.DoubleSide;
        if (src.ior !== 1.33) {
          glass.color.set(0xc0eafa);
          glass.opacity = 0.139;
          glass.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              'diffuseColor.a += .64 * pow(1.0 - abs(dot(normal,normalize(vViewPosition))), 2.5);\n#include <opaque_fragment>',
            );
          };
        }
        this.materials.set(src, glass);
      }
      o.material = this.materials.get(src);
    });
  }
  sync(ui) {
    this.clearProps();
    for (const a of ui.room.state.items) {
      const source = ui.view.models.get(a.id);
      if (!source || (a.key === 'weight' && a.target)) continue;
      const g = copy(source, this.materials),
        p = onTable(a);
      this.mapGlass(g);
      mount(this.props, g, p.x, table.top + (ui.tap && atOutlet(a) ? 0.017 : 0), p.z).scale.setScalar(
        0.252,
      );
      g.visible = true;
      g.rotation.set(0, 0, 0);
    }
    for (const lead of ui.room.state.leads) {
      const [a, b] = lead.ends.map((end) => {
        const item = ui.room.find(end.id),
          p = onTable(item || end);
        return [
          p.x + (item ? end.side * 0.105 : 0),
          table.top + (item ? 0.084 : 0.015),
          p.z + (item ? 0.07 : 0),
        ];
      });
      const cord = path(this.props, this.cord, 0.012, [
        a,
        [(a[0] + b[0]) / 2, table.top + 0.019, (a[2] + b[2]) / 2 + 0.121],
        b,
      ]);
      cord.userData.cable = true;
    }
  }
  clearProps() {
    for (const g of this.props.children) if (g.userData.cable) g.geometry.dispose();
    this.props.clear();
  }
  take(key) {
    const g = this.stock.get(key);
    this.held = copy(g, this.materials);
    this.camera.add(this.held);
    g.visible = false;
  }
  release(key) {
    this.held?.removeFromParent();
    this.held = null;
    this.stock.get(key).visible = true;
  }
  dispose() {
    this.clearProps();
    this.shadow.dispose();
    const resources = new Set(this.materials.values());
    for (const scene of [this.world, this.bench.scene])
      scene.traverse((o) => {
        if (o.geometry) resources.add(o.geometry);
        if (o.material) {
          resources.add(o.material);
          if (o.material.map) resources.add(o.material.map);
        }
      });
    for (const obj of resources) obj.dispose();
  }
}
