import * as T from '../../lib/three.js';
import { Renderer } from './Renderer.js';
import { materials, addStudio, SelectiveBloom } from './Studio.js';
import { mesh, ring, print, solid, cylinder } from './Glassware.js';
import { catalog } from '../core/Inventory.js';
import { readout, circuit, mechanics } from '../core/Sandbox.js';
import { lampLight } from '../core/Circuit.js';
import { tint, volume } from '../core/Mixture.js';
import { roomModel } from './RoomModels.js';
import { specimen } from './Specimens.js';
import { showPour, clearPour, hideSplash, drawPlanPour } from './HandPour.js';
import { atOutlet } from '../core/WaterTap.js';
import { faucet, drawFlatTap } from './Faucet.js';

function observed(view, a) {
  if (view.manual?.b?.id === a.id) return view.manual.b;
  const { grip } = view;
  if (!grip) return a;
  if (grip.id === a.id)
    return a.key === 'switch' ? { ...a, on: grip.value } : { ...a, value: grip.value };
  const tool = view.state.items.find((i) => i.id === grip.id && i.target === a.id);
  if (tool && catalog[tool.key].group === 'factors') return { ...a, [tool.key]: grip.value };
  return a;
}
function swing(view, a, period) {
  if (view.grip?.id === a.id) return view.grip.stroke;
  if (view.animateId !== a.id) return 0;
  const seconds = (performance.now() - view.released) / 1000;
  return view.amplitude * Math.exp(-0.034 * seconds) * Math.cos((seconds * 2 * Math.PI) / period);
}

function release(g, shared) {
  g.removeFromParent();
  g.traverse((o) => {
    o.geometry?.dispose();
    if (!o.material || shared.has(o.material)) return;
    o.material.map?.dispose();
    o.material.dispose();
  });
}

export class RoomView extends Renderer {
  async start(state, images) {
    const m = await materials();
    if (this.disposed) {
      for (const mat of Object.values(m)) mat.dispose();
      return;
    }
    this.images = images;
    this.shared = new Set(Object.values(m));
    this.mat = m;
    this.reflect = addStudio(this.scene, m, 0.06);
    if (this.hasTap) this.faucet = faucet(this.scene, m);
    this.models = new Map();
    this.ray = new T.Raycaster();
    this.stream = cylinder(this.scene, solid(0x9adeff), 0.034, 1);
    this.stream.visible = false;
    this.halo = ring(this.scene, new T.MeshBasicMaterial({ color: 0x28ffd2 }), 0.677, 0.025);
    this.shade = print(128, 128, (c) => {
      const fade = c.createRadialGradient(64, 64, 1, 64, 64, 64);
      fade.addColorStop(0, '#000a');
      fade.addColorStop(0.51, '#0006');
      fade.addColorStop(1, '#0000');
      c.fillStyle = fade;
      c.fillRect(0, 0, 128, 128);
    });
    this.state = state;
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.canvas);
    this.resize();
  }
  sync(state, id) {
    this.stopPour();
    this.state = state;
    this.selected = id;
    this.drag = null;
    this.animateId = null;
    for (const [key, g] of this.models) {
      if (!state.items.some((a) => a.id === key)) this.drop(g);
    }
    for (const a of state.items) {
      const previous = this.models.get(a.id);
      const { x, z, ...attrs } = a;
      const signature = JSON.stringify([
        attrs,
        a.key === 'lamp' ? circuit(a, state).power : readout(a, state),
      ]);
      if (previous?.userData.signature === signature) continue;
      if (previous) this.drop(previous);
      const g = new T.Group();
      this.models.set(a.id, g);
      g.userData = { id: a.id, signature };
      roomModel(g, this.mat, a, state, this.images);
      if (a.key === 'lamp' && circuit(a, state).current) {
        let coil;
        g.traverse((o) => {
          if (o.userData.filament) coil = o;
        });
        if (coil) {
          g.userData.spark = coil.clone();
          this.fx.add(g.userData.spark);
          if (!this.bloom) {
            this.bloom = new SelectiveBloom(this.gl, this.scene, this.fx, this.camera);
            this.bloom.resize(this.canvas.width, this.canvas.height);
          }
        }
      }
      const shade = mesh(
        g,
        new T.PlaneGeometry(1.85, 1.65),
        new T.MeshBasicMaterial({ map: this.shade, transparent: true, depthWrite: false }),
        0,
        0.009,
        0,
      );
      shade.rotation.x = -Math.PI / 2;
      shade.userData.shadow = true;
      g.userData.shade = shade;
      this.scene.add(g);
    }
    this.draw();
  }
  drop(g) {
    g.userData.spark?.removeFromParent();
    this.models.delete(g.userData.id);
    g.traverse((o) => {
      if (o.userData.shadow) o.material.map = null;
    });
    release(g, this.shared);
  }
  project([x, y, z]) {
    return super.project([x * (this.spread || 1), y, z]);
  }
  table(x, y) {
    this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, this.camera);
    const { direction, origin } = this.ray.ray;
    const f = -origin.y / direction.y;
    return { x: (origin.x + direction.x * f) / this.spread, z: origin.z + direction.z * f };
  }
  hit(x, y, ignore) {
    this.ray.setFromCamera({ x: x * 2 - 1, y: 1 - 2 * y }, this.camera);
    for (const { object } of this.ray.intersectObjects([...this.models.values()], true)) {
      let o = object;
      if (o.userData.shadow) continue;
      while (o && o.visible) {
        if (o.userData.id && o.userData.id !== ignore) return o.userData.id;
        o = o.parent;
      }
    }
  }
  draw() {
    if (this.preparing || this.disposed || !this.models) return;
    if (this.walk?.active) return this.walk.draw();
    const cam = this.camera;
    cam.position.set(0, 11.4, 10.2);
    cam.lookAt(0, 0.72, 0);
    cam.zoom = Math.min(1.19, cam.aspect * 0.72);
    const spread = Math.min(2.05, Math.max(1, cam.aspect / 1.64));
    this.spread = spread;
    cam.updateProjectionMatrix();
    this.halo.visible = false;
    for (const a of this.state.items) {
      const g = this.models.get(a.id);
      if (!g) continue;
      const drag = this.drag?.id === a.id ? this.drag : null;
      g.visible = !(a.key === 'weight' && a.target) || !!drag;
      if (this.sink && atOutlet(a)) {
        g.visible = false;
        continue;
      }
      g.position.set(
        (drag?.x ?? a.x) * this.spread,
        drag?.over ? 0.49 : drag ? (drag.tap ? 0.49 : 0.16) : this.hasTap && atOutlet(a) ? 0.05 : 0,
        drag?.z ?? a.z,
      );
      g.rotation.z = drag?.turn || 0;
      g.userData.shade.visible = !drag;
      g.userData.spark?.position.copy(g.position);
      if (g.visible && a.id === (this.drag?.over || this.selected)) {
        this.halo.visible = true;
        this.halo.position.set(g.position.x, 0.032, g.position.z);
      }
      const grip = this.grip?.id === a.id ? this.grip : null;
      if (g.userData.regulator)
        g.userData.regulator.position.x = ((grip?.value ?? a.value) / 100 - 0.5) * 0.64;
      if (g.userData.lever) g.userData.lever.rotation.z = (grip?.value ?? a.on) ? 0 : 0.64;
      if (g.userData.plunger) g.userData.plunger.position.y = 0.11 + (grip?.value ?? a.value) * 0.0059;
      const map = g.userData.sampleMap;
      if (map) {
        const model = observed(this, a);
        const key = JSON.stringify([
          model.value,
          model.light,
          model.moisture,
          model.exercise,
          model.climate,
        ]);
        if (g.userData.reading !== key) {
          if (g.userData.reading || model !== a) {
            specimen(map.image.getContext('2d'), model, this.images);
            map.needsUpdate = true;
          }
          g.userData.reading = key;
        }
      }
      const motion = g.userData.motion;
      if (motion) {
        const f = swing(this, a, motion.period);
        motion.pivot.rotation.z = a.key === 'pendulum' ? f * 0.32 : 0;
        motion.pivot.scale.y = a.key === 'spring' ? 1 + 0.126 * f : 1;
      }
    }
    if (this.faucet) {
      const vessel = this.filling;
      const level = vessel
        ? this.models.get(vessel.id)?.userData.fill(volume(vessel), tint(vessel))
        : null;
      this.faucet(level == null ? level : level + 0.05, this.spread, this.drag?.tap, this.sink);
    }
    if (this.manual) {
      hideSplash(this);
      showPour(this, this.manual);
    }
    if (this.pouring) this.positionPour();
    if (!this.pouring && !this.drag && !this.grip && !this.animateId && !this.filling && !this.sink)
      this.reflect(this.gl, cam, 0.72);
    if (this.fx.children.length) this.bloom.render();
    else this.gl.render(this.scene, cam);
    if (this.pointer) this.walk?.lab.bench.draw(this.gl, this.pointer, this.canvas);
    this.afterDraw?.();
  }
  clearManual() {
    if (this.manual) clearPour(this, this.manual);
  }
  // Simulation state is already committed. A new gesture can interrupt this
  // visualization without changing the dose or leaving any geometry tilted.
  pour(a, b, previous) {
    const old = (id) => previous.items.find((i) => i.id === id);
    this.pouring = { a, b, from: old(a.id), into: old(b.id), start: performance.now() };
    const frame = (now) => {
      if (now - this.pouring.start >= 950) this.stopPour();
      else this.pourFrame = requestAnimationFrame(frame);
      this.draw();
    };
    this.pourFrame = requestAnimationFrame(frame);
  }
  stopPour() {
    if (!this.pouring) return;
    cancelAnimationFrame(this.pourFrame);
    for (const item of [this.pouring.a, this.pouring.b]) {
      const model = this.models.get(item.id);
      if (!model) continue;
      if (model.userData.cap) model.userData.cap.visible = true;
      model.userData.fill?.(volume(item), tint(item));
    }
    this.pouring = null;
    this.stream.visible = false;
  }
  positionPour() {
    const { a, b, from, into, start } = this.pouring;
    const t = Math.min(1, (performance.now() - start) / 950);
    const ease = (v) => 0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(v, 1)));
    const lift = ease(Math.min(t, 1 - t) / 0.31),
      f = ease((t - 0.31) / 0.38);
    const g = this.models.get(a.id),
      dest = this.models.get(b.id);
    const pipette = a.key === 'pipette';
    const sign = a.x > b.x ? -1 : 1;
    const angle = pipette ? -0.14 * sign : -1.68 * sign;
    const x = b.x * this.spread;
    const top = dest.userData.height;
    const y = pipette ? top * 0.37 : top + 0.54;
    const mouth = pipette ? 0 : g.userData.height;
    g.position.set(
      a.x * this.spread * (1 - lift) + (x + mouth * Math.sin(angle)) * lift,
      (y - mouth * Math.cos(angle)) * lift + 0.38 * Math.sin(lift * Math.PI),
      (1 - lift) * a.z + lift * b.z,
    );
    g.rotation.z = angle * lift;
    if (g.userData.cap) g.userData.cap.visible = false;
    for (const [model, was, is] of [
      [g, from, a],
      [dest, into, b],
    ]) {
      model.userData.fill?.(volume(was) * (1 - f) + volume(is) * f, tint(f < 0.03 ? was : is));
    }
    this.stream.visible = !pipette && f > 0 && f < 1;
    if (this.stream.visible) {
      const level =
        0.08 + ((top - 0.15) * (volume(into) * (1 - f) + volume(b) * f)) / catalog[b.key].capacity;
      this.stream.position.set(x, (y + level) / 2, b.z);
      this.stream.scale.y = y - level;
      this.stream.material.color.set(catalog[a.key].tint || tint(from));
    }
  }
  dispose() {
    this.stopPour();
    this.shade?.dispose();
    super.dispose();
  }
}

// Same coordinates and interaction model on devices without WebGL 2.
export class PlanView {
  constructor(canvas) {
    this.canvas = canvas;
  }
  start(state, images) {
    this.state = state;
    this.images = images;
    this.ctx = this.canvas.getContext('2d');
    this.canvas.width = 1100;
    this.canvas.height = 680;
    this.observer = new ResizeObserver(() => this.afterDraw?.());
    this.observer.observe(this.canvas);
  }
  sync(state, id) {
    this.drag = null;
    this.state = state;
    this.selected = id;
    this.draw();
  }
  project([x, y, z]) {
    return [50 + x * 10.7, 50 + z * 15 - y * 10];
  }
  table(x, y) {
    return { x: (x * 100 - 50) / 10.7, z: (y * 100 - 50) / 15 };
  }
  hit(x, y, ignore) {
    return this.state.items.find((a) => {
      const [u, v] = this.project([a.x, 0.5, a.z]);
      return (
        !(a.key === 'weight' && a.target) &&
        a.id !== ignore &&
        Math.hypot((u - x * 100) * 1.6, v - y * 100) < 10
      );
    })?.id;
  }
  draw() {
    const c = this.ctx;
    c.fillStyle = '#263540';
    c.fillRect(0, 0, 1100, 680);
    if (this.hasTap) drawFlatTap(c, this.project, !!this.filling, this.drag?.tap, this.sink);
    const pos = (a) => {
      const [x, y] = this.project([a.x, 0.55, a.z]);
      return [x * 11, y * 6.8];
    };
    for (const original of this.state.items) {
      if (this.manual?.a.id === original.id) continue;
      if (original.key === 'weight' && original.target && this.drag?.id !== original.id) continue;
      const a = observed(this, original);
      c.save();
      if (this.sink && atOutlet(a)) {
        const f = this.sink;
        const [u, v] = this.project([a.x, 0, a.z]);
        const w = f.r * 85,
          h = f.h * 83;
        c.translate(u * 11 + f.x * 85, v * 6.8 - f.y * 83);
        c.rotate(-f.angle);
        c.strokeStyle = '#fbffff';
        c.lineWidth = 5;
        if (f.depth > 0.001) {
          c.save();
          c.beginPath();
          c.rect(-w, 0, 2 * w, -h);
          c.clip();
          c.translate(0, -f.line * 83);
          c.rotate(f.angle);
          c.fillStyle = '#229fe590';
          c.fillRect(-450, 0, 900, 450);
          c.restore();
        }
        c.beginPath();
        c.moveTo(-w, -h);
        c.lineTo(-w, 0);
        c.lineTo(w, 0);
        c.lineTo(w, -h);
        c.stroke();
        c.restore();
        continue;
      }
      c.translate(...pos(this.drag?.id === a.id ? this.drag : a));
      if (this.drag?.id === a.id) c.rotate(-(this.drag.turn || 0));
      c.fillStyle = '#142130';
      c.strokeStyle = a.id === (this.drag?.over || this.selected) ? '#47e2c5' : '#acc1d1';
      c.lineWidth = 4;
      c.beginPath();
      c.roundRect(-60, -63, 120, 126, 14);
      c.fill();
      c.stroke();
      const d = catalog[a.key];
      if (d.group === 'circuit') {
        const power = circuit(a, this.state);
        c.strokeStyle = '#cee6fb';
        c.fillStyle = '#cef0ff';
        c.lineWidth = 7;
        if (a.key === 'lamp') {
          const light = lampLight(power.power);
          if (light) {
            c.shadowBlur = 7 + light * 74;
            c.shadowColor = 'rgba(255,181,47,' + light + ')';
            const fill = c.createRadialGradient(0, -18, 0, 0, -19, 33);
            fill.addColorStop(
              0,
              'rgb(' +
                Math.min(255, 86 + 470 * light) +
                ',' +
                (52 + 315 * light) +
                ',' +
                (24 + 234 * light) +
                ')',
            );
            fill.addColorStop(
              1,
              'rgb(' +
                Math.min(255, 50 + 369 * light) +
                ',' +
                (19 + 291 * light) +
                ',' +
                (7 + 108 * light) +
                ')',
            );
            c.fillStyle = fill;
          }
          c.beginPath();
          c.arc(0, -19, 32, 0, Math.PI * 2);
          if (light) c.fill();
          c.stroke();
          c.fillStyle = '#c8d2df';
          c.fillRect(-16, 17, 32, 10);
        } else if (a.key === 'switch') {
          c.strokeStyle = '#ffb54e';
          c.beginPath();
          c.moveTo(-35, 0);
          c.lineTo(35, a.on ? 0 : -39);
          c.stroke();
          c.fillRect(-41, -6, 12, 14);
          c.fillRect(29, -6, 12, 14);
        } else {
          c.font = 'bold 31px monospace';
          c.textAlign = 'center';
          const unit = a.key === 'ammeter' ? readout(a, this.state)[1] : a.value + ' ' + d.param.unit;
          c.fillText(unit, 0, -16, 105);
        }
      } else if (['pendulum', 'spring'].includes(a.key)) {
        const load = mechanics(a, this.state.items);
        const f = load ? swing(this, a, load.period) : 0;
        c.strokeStyle = '#91d8ed';
        c.lineWidth = 5;
        c.beginPath();
        c.moveTo(-43, -49);
        c.lineTo(43, -49);
        c.moveTo(0, -49);
        const spring = a.key === 'spring';
        const length = spring
          ? 43 + Math.min(30, (load?.length || 0) * 1.4) + f * 15
          : 31 + a.value * 0.39;
        const x = spring ? 0 : Math.sin(f * 0.46) * length,
          y = -49 + length * (spring ? 1 : Math.cos(f * 0.46));
        if (spring) for (let i = 1; i < 13; i++) c.lineTo(i % 2 ? 11 : -11, -49 + (i * length) / 13);
        c.lineTo(x, y);
        c.stroke();
        if (load) {
          c.fillStyle = '#ffbc63';
          c.beginPath();
          c.arc(x, y + 10, 14, 0, Math.PI * 2);
          c.fill();
        }
      } else if (d.group === 'models') {
        const art = document.createElement('canvas');
        art.width = art.height = 200;
        specimen(art.getContext('2d'), a, this.images);
        c.drawImage(art, -52, -52, 104, 104);
      } else {
        const n =
          a.key === 'piston' ? a.value / 250 : d.capacity ? volume(a) / d.capacity : d.tint ? 0.8 : 0;
        c.fillStyle = d.tint || tint(a);
        c.fillRect(-48, 52 - n * 96, 96, n * 96);
        c.font = 'bold 21px sans-serif';
        c.fillStyle = '#fff';
        c.textAlign = 'center';
        c.fillText(readout(a, this.state)[0].slice(0, 14), 0, 0, 104);
      }
      c.restore();
    }
    if (this.manual) drawPlanPour(this, this.manual);
    this.afterDraw?.();
  }
  dispose() {
    this.observer?.disconnect();
  }
}
