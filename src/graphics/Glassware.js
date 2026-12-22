import * as T from '../../lib/three.js';

export function mount(parent, object, x = 0, y = 0, z = 0) {
  parent.add(object);
  object.position.set(x, y, z);
  return object;
}
export function mesh(parent, geo, material, ...position) {
  return mount(parent, new T.Mesh(geo, material), ...position);
}
export const solid = (color, roughness = 0.4) => new T.MeshStandardMaterial({ color, roughness });
export const box = (parent, mat, w, h, d, r, ...p) =>
  mesh(parent, new T.RoundedBoxGeometry(w, h, d, 2, r), mat, ...p);
export const cylinder = (parent, mat, r, h, ...p) =>
  mesh(parent, new T.CylinderGeometry(r, r, h, 64), mat, ...p);
export const ring = (parent, mat, r, t, ...p) => {
  const item = mesh(parent, new T.TorusGeometry(r, t, 10, 96), mat, ...p);
  item.rotation.x = Math.PI / 2;
  return item;
};
export const lathe = (parent, mat, profile, ...p) =>
  mesh(
    parent,
    new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      96,
    ),
    mat,
    ...p,
  );
export function path(parent, mat, r, points) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return mesh(parent, new T.TubeGeometry(curve, 48, r, 10), mat);
}

export function print(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.textBaseline = 'middle';
  draw(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function wrap(parent, r, y, height, angle, texture, rotation = 0) {
  const geo = new T.CylinderGeometry(r, r, height, 96, 1, true, -angle / 2 + rotation, angle);
  return mesh(
    parent,
    geo,
    new T.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false }),
    0,
    y,
    0,
  );
}

function graduations(parent, r, h, volume, rotation, ink = '#ffffff') {
  const texture = print(512, 1024, (c) => {
    c.fillStyle = ink;
    c.font = 'bold 39px Arial';
    c.fillText('mL', 110, 43);
    c.textAlign = 'right';
    const steps = volume === 500 ? 25 : 20;
    for (let i = 1; i <= steps; i++) {
      const y = 1005 - (i * 890) / steps;
      const major = i % 5 === 0;
      c.fillRect(238, y, major ? 176 : 86, major ? 6 : 4);
      if (major) c.fillText(String((volume * i) / steps), 210, y);
    }
  });
  return wrap(parent, r + 0.006, h * 0.5 + 0.09, h, (h * 0.5) / r, texture, rotation);
}

function bottle(root, mat) {
  const jar = mount(root, new T.Group(), -2.54, 0, -0.78);
  jar.rotation.y = 0.19;
  const amber = new T.MeshPhysicalMaterial({
    color: 0x5f2408,
    roughness: 0.14,
    clearcoat: 1,
    clearcoatRoughness: 0.045,
    metalness: 0.28,
  });
  lathe(jar, amber, [
    [0, 0],
    [0.51, 0],
    [0.57, 0.035],
    [0.59, 0.1],
    [0.59, 1.57],
    [0.58, 1.63],
    [0.52, 1.71],
    [0.38, 1.81],
    [0.37, 1.96],
    [0, 1.96],
  ]);
  const lid = solid(0x15171a, 0.32);
  cylinder(jar, lid, 0.44, 0.34, 0, 2, 0);
  ring(jar, lid, 0.414, 0.029, 0, 2.165, 0);
  ring(jar, lid, 0.428, 0.023, 0, 1.85, 0);
  const ribs = new T.InstancedMesh(new T.BoxGeometry(0.013, 0.25, 0.02), lid, 88);
  const rib = new T.Object3D();
  for (let i = 0; i < 88; i++) {
    const a = (i * Math.PI) / 44;
    rib.position.set(Math.sin(a) * 0.44, 2, Math.cos(a) * 0.44);
    rib.rotation.y = a;
    rib.updateMatrix();
    ribs.setMatrixAt(i, rib.matrix);
  }
  jar.add(ribs);
  const label = print(780, 540, (c) => {
    c.fillStyle = '#eeeae0';
    c.fillRect(0, 0, 780, 540);
    c.fillStyle = '#20262a';
    c.fillRect(0, 18, 780, 58);
    c.fillStyle = 'white';
    c.font = 'bold 33px Arial';
    c.fillText('LABORATORY   •   11', 105, 48);
    c.fillStyle = '#12191f';
    c.font = 'bold 174px Arial';
    c.fillText('Na', 116, 192);
    c.font = 'bold 50px Arial';
    c.fillText('Sodium', 120, 305);
    c.font = '32px Arial';
    c.fillText('CAS 7440-23-5', 120, 371);
    c.fillText('22.990 g/mol', 120, 416);
    c.fillStyle = '#cb401f';
    c.fillRect(0, 483, 780, 38);
    c.translate(559, 244);
    c.rotate(Math.PI / 4);
    c.strokeStyle = '#d5351e';
    c.lineWidth = 14;
    c.strokeRect(-68, -68, 136, 136);
    c.rotate(-Math.PI / 4);
    c.fillStyle = '#181818';
    c.fillRect(-8, -48, 16, 62);
    c.beginPath();
    c.arc(0, 37, 10, 0, Math.PI * 2);
    c.fill();
  });
  wrap(jar, 0.593, 0.91, 1.01, 2.47, label);
}

function flask(root, mat) {
  const flask = mount(root, new T.Group(), 2.52, 0, -1.13);
  const g = mat.glass;
  lathe(flask, g, [
    [0, 0],
    [0.72, 0],
    [0.82, 0.03],
    [0.87, 0.09],
    [0.87, 0.18],
    [0.85, 0.26],
    [0.31, 1.73],
    [0.28, 1.84],
    [0.28, 2.63],
    [0.31, 2.66],
    [0.31, 2.7],
    [0.26, 2.7],
    [0.25, 1.82],
    [0.83, 0.19],
    [0.78, 0.082],
    [0, 0.082],
  ]);
  ring(flask, g, 0.294, 0.036, 0, 2.69, 0);
  ring(flask, g, 0.809, 0.042, 0, 0.072, 0);
  const solution = mat.water.clone();
  solution.color.set(0x00bbec);
  solution.transmission = 0.94;
  const fill = lathe(flask, solution, [
    [0, 0.081],
    [0.767, 0.081],
    [0.824, 0.15],
    [0.818, 0.24],
    [0.59, 0.86],
    [0.55, 0.844],
    [0, 0.844],
  ]);
  fill.renderOrder = 2;
  ring(flask, solution, 0.573, 0.018, 0, 0.85, 0);
  const marks = print(512, 512, (c) => {
    c.fillStyle = 'white';
    c.font = 'bold 38px Arial';
    c.fillText('250 mL', 140, 55);
    for (let i = 0; i < 8; i++) c.fillRect(180, 125 + i * 47, i % 2 ? 104 : 165, 6);
  });
  const body = mesh(
    flask,
    new T.CylinderGeometry(0.407, 0.794, 1.05, 48, 1, true, -1.05, 1.65),
    new T.MeshBasicMaterial({ map: marks, transparent: true, depthWrite: false }),
    0,
    0.935,
    0,
  );
  body.rotation.y = -0.06;
}

function instruments(root, mat) {
  const tray = mount(root, new T.Group(), -1.94, 0, 1.04);
  lathe(tray, mat.glass, [
    [0, 0],
    [0.71, 0],
    [0.79, 0.04],
    [0.79, 0.184],
    [0.766, 0.184],
    [0.757, 0.065],
    [0, 0.065],
  ]);
  ring(tray, mat.glass, 0.78, 0.018, 0, 0.184, 0);
  ring(tray, mat.glass, 0.74, 0.026, 0, 0.034, 0);
  const na = mat.steel.clone();
  na.onBeforeCompile = mat.steel.onBeforeCompile;
  na.color.setScalar(6.5);
  na.roughness = 0.82;
  for (const [x, z, a] of [
    [-0.26, -0.06, 0.35],
    [0.22, -0.15, -0.4],
    [-0.1, 0.23, -0.33],
  ]) {
    box(tray, na, 0.26, 0.18, 0.235, 0.033, x, 0.16, z).rotation.y = a;
  }
  const tweezers = mount(root, new T.Group(), 2.32, 0.064, 1.05);
  tweezers.rotation.y = -0.45;
  for (const sign of [-1, 1]) {
    const arm = box(tweezers, mat.steel, 2.25, 0.12, 0.04, 0.017, 0, 0, 0.093 * sign);
    arm.rotation.y = sign * 0.068;
    box(arm, mat.steel, 0.34, 0.065, 0.035, 0.02, -1.235, 0, 0);
    for (let i = 0; i < 16; i++) box(arm, mat.steel, 0.015, 0.099, 0.05, 0.004, -0.5 + i * 0.042, 0, 0);
  }
  const scalpel = mount(root, new T.Group(), 2.03, 0.05, 1.5);
  scalpel.rotation.y = -0.37;
  box(scalpel, mat.steel, 1.78, 0.08, 0.2, 0.04, 0.32, 0, 0);
  box(scalpel, mat.steel, 0.9, 0.035, 0.135, 0.017, -0.85, 0, 0);
  for (let i = 0; i < 10; i++) box(scalpel, mat.steel, 0.023, 0.09, 0.2, 0.012, -0.35 + i * 0.052, 0, 0);
  return { tweezers, na };
}

export function chemistry(objects, mat, titration) {
  if (!titration) bottle(objects, mat);
  flask(objects, mat);
  const { tweezers, na } = titration
    ? { tweezers: new T.Group(), na: mat.steel }
    : instruments(objects, mat);
  const beaker = mount(objects, new T.Group());
  if (titration) beaker.scale.setScalar(0.74);
  const g = mat.glass;
  const wall = lathe(beaker, g, [
    [0, 0],
    [0.98, 0],
    [1.061, 0.014],
    [1.101, 0.049],
    [1.12, 0.12],
    [1.12, 2.58],
    [1.134, 2.616],
    [1.161, 2.64],
    [1.158, 2.68],
    [1.12, 2.68],
    [1.089, 2.605],
    [1.087, 0.17],
    [1.048, 0.123],
    [0, 0.123],
  ]);
  // Deform the lip into a pouring spout.
  const pos = wall.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const a = Math.atan2(pos.getZ(i), -pos.getX(i));
    const d = Math.exp(-((a - 0.16) ** 2) * 16) * Math.max(0, pos.getY(i) - 2.24);
    pos.setX(i, pos.getX(i) - d * 0.41);
    pos.setY(i, pos.getY(i) + d * 0.14);
  }
  wall.geometry.computeVertexNormals();
  ring(beaker, g, 1.059, 0.052, 0, 0.074, 0);
  ring(beaker, g, 1.093, 0.016, 0, 0.152, 0);
  graduations(beaker, 1.12, 2.29, titration ? 100 : 500, -0.48);
  const reflections = print(1024, 512, (c) => {
    const gradient = c.createLinearGradient(0, 0, 1024, 0);
    for (const [x, alpha] of [
      [0, 0.01],
      [0.066, 0.08],
      [0.094, 0.5],
      [0.103, 0.04],
      [0.131, 0.06],
      [0.15, 0.42],
      [0.156, 0.03],
      [0.21, 0.1],
      [0.25, 0],
      [0.63, 0],
      [0.68, 0.033],
      [0.705, 0.16],
      [0.714, 0.014],
      [0.79, 0],
      [0.84, 0.13],
      [0.87, 0.38],
      [0.885, 0.018],
      [0.91, 0.62],
      [0.93, 0.01],
      [1, 0],
    ]) {
      gradient.addColorStop(x, 'rgba(228,249,255,' + alpha + ')');
    }
    c.fillStyle = gradient;
    c.fillRect(0, 0, 1024, 512);
  });
  wrap(beaker, 1.123, 1.35, 2.45, Math.PI, reflections);
  const imprint = print(512, 256, (c) => {
    c.fillStyle = 'white';
    c.textAlign = 'center';
    c.font = 'bold 52px Arial';
    c.fillText('BORO 3.3', 256, 77);
    c.font = 'bold 60px Arial';
    c.fillText(titration ? '100 mL' : '600 mL', 256, 159);
  });
  wrap(beaker, 1.126, 2.01, 0.41, 0.72, imprint, 0.43);
  const liquid = mount(beaker, new T.Group(), 0, 0.125, 0);
  const fluid = lathe(liquid, mat.water, [
    [0, 0],
    [1.04, 0],
    [1.08, 0.032],
    [1.08, 1],
    [1.042, 0.974],
    [0.98, 0.968],
    [0, 0.968],
  ]);
  fluid.renderOrder = 2;
  const sheen = print(1024, 512, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 512);
    for (const [n, a] of [
      [0, 0.06],
      [0.19, 0],
      [0.7, 0.06],
      [0.82, 0.16],
      [0.89, 0.33],
      [0.98, 0.08],
      [1, 0],
    ]) {
      g.addColorStop(n, 'rgba(162,229,255,' + a + ')');
    }
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 512);
    for (let i = 0; i < 110; i++) {
      const x = Math.random() * 1024,
        y = Math.random() * 470 + 24,
        r = Math.random() * 3 + 0.7;
      c.strokeStyle = '#20405390';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(x, y, r, 0, 6.29);
      c.stroke();
      c.fillStyle = '#ffffffad';
      c.beginPath();
      c.arc(x - 0.25 * r, y - 0.25 * r, r * 0.51, 0, 6.29);
      c.fill();
    }
  });
  wrap(liquid, 1.084, 0.49, 0.966, Math.PI, sheen);
  const surface = mesh(
    liquid,
    new T.CircleGeometry(1.05, 96),
    new T.MeshPhysicalMaterial({
      color: 0xb7e3ee,
      transparent: true,
      opacity: 0.36,
      metalness: 0.64,
      roughness: 0.13,
    }),
    0,
    0.971,
    0,
  );
  surface.rotation.x = -Math.PI / 2;
  const meniscus = ring(liquid, mat.water, 1.066, 0.014, 0, 0.99, 0);
  meniscus.renderOrder = 3;
  const cap = cylinder(beaker, mat.steel, 1.19, 0.065, 0, 2.77, 0);
  const shield = box(
    objects,
    new T.MeshPhysicalMaterial({
      color: 0x91cce5,
      roughness: 0.14,
      transparent: true,
      opacity: 0.019,
      depthWrite: false,
    }),
    3.65,
    3.19,
    0.027,
    0.013,
    0,
    1.6,
    1.43,
  );
  const piece = box(objects, na, 0.205, 0.185, 0.205, 0.035, 0, 0, 0);
  const pellet = mesh(objects, new T.SphereGeometry(0.12, 24, 16), na);
  const fizz = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 6),
    new T.MeshPhysicalMaterial({ color: 0xe7faff, roughness: 0.12, transparent: true, opacity: 0.48 }),
    72,
  );
  objects.add(fizz);
  const bubble = new T.Object3D();
  if (titration) {
    const stand = mount(objects, new T.Group(), -2.06, 0, -0.52);
    box(stand, mat.steel, 1.45, 0.12, 1.5, 0.06, 0, 0.06, 0);
    cylinder(stand, mat.steel, 0.05, 5, 0, 2.5, 0);
    box(stand, mat.steel, 2, 0.1, 0.11, 0.04, 0.98, 2.94, 0);
    cylinder(objects, g, 0.114, 2.88, -0.16, 3.88, -0.42);
    cylinder(objects, g, 0.037, 0.39, -0.16, 2.27, -0.42);
    box(objects, solid(0x157ea6), 0.48, 0.08, 0.15, 0.02, -0.16, 2.46, -0.42);
    graduations(objects, 0.116, 2.9, 50, 0).position.set(-0.16, 3.88, -0.42);
  }
  const heat = mount(objects, new T.PointLight(0xff912e, 0, 4));
  return (s) => {
    const h = titration ? (25 + s.volume) * 0.0204 : s.params.water * 0.00404;
    liquid.scale.y = h;
    let color = 0xe1f8ff;
    if (s.pink) color = 0xff56af;
    if (s.params.indicator === 'universal' && s.drops)
      color = s.pH > 10 ? 0x844eff : s.pH > 8 ? 0x287eff : 0x44f399;
    mat.water.color.set(color);
    cap.visible = s.params.lid;
    shield.visible = s.params.shield && s.phase === 'react';
    beaker.visible = !s.broke;
    liquid.visible = !s.broke;
    const reacting = s.phase === 'react' && !titration;
    piece.visible = !titration && (s.took || s.prepped || reacting) && !s.melted;
    pellet.visible = reacting && s.melted;
    if (s.took) {
      tweezers.position.set(0.85, 3.27, 0.14);
      tweezers.rotation.set(0, 0, 0.26);
    } else {
      tweezers.position.set(2.32, 0.064, 1.05);
      tweezers.rotation.set(0, -0.45, 0);
    }
    if (reacting) piece.position.set(s.sodiumX, 0.14 + h * 0.97, 0.08 * Math.sin(s.time * 8));
    else if (s.took) piece.position.set(-0.38, 2.95, 0.15);
    else piece.position.set(-1.61, 0.157, 1.25);
    pellet.position.copy(piece.position);
    const scale = reacting ? Math.cbrt(s.na / s.na0) : 1;
    piece.scale.setScalar(scale);
    pellet.scale.setScalar(scale);
    fizz.visible = reacting;
    if (reacting) {
      for (let i = 0; i < fizz.count; i++) {
        const f = (i * 0.618 + s.time * (1.2 + (i % 6) * 0.14)) % 1;
        bubble.position.set(
          s.sodiumX * 0.79 + Math.cos(i * 54) * 0.34 * f,
          0.11 + h * 0.97 + f * 0.23,
          Math.sin(i * 23) * 0.36 * f,
        );
        bubble.scale.setScalar((1 - f) * (0.022 + 0.009 * (i % 5)));
        bubble.updateMatrix();
        fizz.setMatrixAt(i, bubble.matrix);
      }
      fizz.instanceMatrix.needsUpdate = true;
    }
    heat.position.copy(piece.position);
    heat.position.y += 0.28;
    heat.intensity = s.burning ? 1.9 + 0.35 * Math.sin(s.time * 56) : 0;
    return [piece.position.x, piece.position.y, piece.position.z];
  };
}
