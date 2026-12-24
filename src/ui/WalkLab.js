import * as T from '../../lib/three.js';
import { outlet, vesselForTap } from '../core/WaterTap.js';
import { LabInterior } from '../graphics/LabInterior.js';
import {
  cabinet,
  table,
  move,
  distance,
  route,
  worktopHit,
  deskPosition,
  onTable,
  ease,
  angleDiff,
} from '../core/LabWalk.js';
import { tr } from '../core/Experiments.js';
import { name } from '../core/Inventory.js';
import { icon } from './AppShell.js';

const clamp = T.MathUtils.clamp;
const vec = (x, y, z) => new T.Vector3(x, y, z);
const shelfTitle = () => tr('Javon', 'Шкаф');
const deskTitle = () => tr('Ish stoli', 'Стол');
const stepKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
const labels = () => ({
  open: tr('Javonni ochish', 'Открыть шкаф'),
  close: tr('Yopish', 'Закрыть'),
  place: tr('Stolga qo‘yish', 'Положить на стол'),
  use: tr('Stolda ishlash', 'Работать за столом'),
  back: tr('Qaytarish', 'Вернуть'),
});
export class WalkLab {
  constructor(ui) {
    this.ui = ui;
    this.view = ui.view;
    this.canvas = this.view.canvas;
    this.lab = new LabInterior(ui);
    this.view.walk = this;
    this.camera = this.lab.camera;
    this.ray = new T.Raycaster();
    this.p = { x: -0.22, z: 3.29 };
    this.yaw = 0;
    this.pitch = -0.129;
    this.stride = 0;
    this.bob = 0;
    this.door = 0;
    this.open = false;
    this.keys = new Set();
    this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.text = labels();
    this.createHud();
    this.bind();
  }
  createHud() {
    const hud = (this.hud = document.createElement('div'));
    hud.className = 'walk-hud';
    hud.innerHTML =
      '<div class="walk-nav"><button data-walk="shelf">' +
      icon('layout-grid', 16) +
      shelfTitle() +
      '</button><button data-walk="desk">' +
      icon('move-3d', 16) +
      deskTitle() +
      '</button></div>' +
      '<div class="walk-dot"></div><button class="walk-place" data-walk="cabinet"></button><button class="walk-place" data-walk="table"></button>' +
      '<div class="walk-stick" role="group" aria-label="' +
      tr('Yurish', 'Ходьба') +
      '"><i></i></div>' +
      '<div class="walk-held"><span></span><button data-walk="return" title="' +
      this.text.back +
      '">' +
      icon('rotate-ccw', 16) +
      this.text.back +
      '</button></div>';
    this.node = (s) => hud.querySelector(s);
    this.stick = this.node('.walk-stick');
    this.cab = this.node('[data-walk=cabinet]');
    this.desk = this.node('[data-walk=table]');
    this.held = this.node('.walk-held');
    for (const p of this.lab.slots) {
      const btn = (p.button = document.createElement('button'));
      btn.dataset.grab = p.key;
      btn.title = name(p.key);
      const span = document.createElement('span');
      span.textContent = btn.title;
      btn.append(span);
      hud.append(btn);
    }
    this.canvas.parentElement.append(hud);
  }
  bind() {
    this.events = new AbortController();
    const on = (target, event, cb) => target.addEventListener(event, cb, { signal: this.events.signal });
    const scene = this.canvas.parentElement;
    for (const type of [
      'pointerdown',
      'pointermove',
      'pointerup',
      'pointercancel',
      'lostpointercapture',
    ])
      on(scene, type, (e) => this.pointer(e));
    on(this.hud, 'click', (e) => {
      if (!this.active || !this.ui.started || this.action) return;
      const target = e.target.closest('button');
      if (!target) return;
      if (target.dataset.grab) return this.take(target.dataset.grab);
      switch (target.dataset.walk) {
        case 'shelf':
          return this.go('cabinet');
        case 'desk':
          return this.go('table');
        case 'cabinet':
          return this.cabinet();
        case 'table':
          return this.table();
        case 'return':
          return this.returnItem();
      }
    });
    on(window, 'keydown', (e) => {
      if (
        !this.active ||
        !this.ui.started ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest?.('input,select,textarea,[contenteditable],.modal') ||
        this.ui.shell.modal?.querySelector('.modal')
      )
        return;
      if (e.code === 'Escape') {
        this.returning = false;
        return this.stop();
      }
      if (e.code === 'KeyE' && !e.repeat) return this.aim(0.5, 0.5);
      if (!stepKeys.includes(e.code) || this.action) return;
      e.preventDefault();
      this.returning = false;
      this.travel = null;
      this.keys.add(e.code);
      this.wake();
    });
    on(window, 'keyup', (e) => this.keys.delete(e.code));
    on(window, 'blur', () => this.stop());
    on(document, 'visibilitychange', () => {
      if (document.hidden) this.stop();
    });
  }
  stop() {
    this.keys.clear();
    this.travel = null;
    this.look = null;
    this.joy = null;
    this.stick.firstChild.style.transform = '';
    if (this.active) this.wake();
  }
  mode(on) {
    const ui = this.ui;
    if (this.action) return;
    if (!on && this.key) {
      this.go('table');
      return;
    }
    this.stop();
    this.low = false;
    this.active = on;
    ui.el.classList.toggle('walking', on);
    this.hud.hidden = !on || !ui.started;
    const button = ui.$('[data-cmd=walk]');
    button.hidden = !ui.started;
    button.innerHTML =
      icon(on ? 'hand' : 'move-3d', 17) +
      (on ? tr('Stolga o‘tish', 'К приборам') : tr('3D xona', '3D зал'));
    const changed =
      this.view.width !== this.canvas.clientWidth || this.view.height !== this.canvas.clientHeight;
    if (on) this.lab.sync(ui);
    else {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.lab.clearProps();
    }
    this.view.preparing = changed;
    try {
      ui.refresh();
    } finally {
      this.view.preparing = false;
    }
    this.view.resize();
    if (on) this.hint();
    if (ui.started && innerWidth < 750) ui.$('.free-bench').scrollIntoView({ block: 'nearest' });
  }
  hint(message) {
    if (!this.active) return;
    const near = this.near;
    this.ui.status(
      message ||
        (this.key
          ? near === 'table'
            ? tr(
                'Buyumni qo‘yish uchun stol ustidagi joyga teging.',
                'Коснитесь места на столе, чтобы положить предмет.',
              )
            : tr(
                'Ish stoliga boring va buyumni qo‘yadigan joyga teging.',
                'Подойдите к столу и выберите место для предмета.',
              )
          : near === 'cabinet'
            ? this.open
              ? tr('Qo‘lga olish uchun buyumga teging.', 'Коснитесь предмета, чтобы взять его.')
              : tr(
                  'Eshikka teging yoki dastani yon tomonga torting.',
                  'Коснитесь дверцы или потяните ручку в сторону.',
                )
            : near === 'table'
              ? tr(
                  'Stolga tegib asboblar bilan ishlang yoki javonga qayting.',
                  'Коснитесь стола для работы или вернитесь к шкафу.',
                )
              : tr(
                  'Polga teging yoki WASD bilan yuring. Atrofga qarash uchun ekranni suring.',
                  'Нажмите на пол или ходите с WASD. Проведите по экрану, чтобы осмотреться.',
                )),
    );
  }
  pointer(e) {
    if (!this.active || !this.ui.started) return;
    if (e.type === 'pointerdown') {
      if (this.action || e.button !== 0) return;
      if (e.target.closest('.walk-stick')) {
        this.stick.setPointerCapture(e.pointerId);
        this.joy = { id: e.pointerId };
        this.travel = null;
      } else if (e.target === this.canvas) {
        this.canvas.setPointerCapture(e.pointerId);
        this.look = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: this.yaw, pitch: this.pitch };
        this.travel = null;
        this.wake();
      } else return;
    }
    const end = !['pointerdown', 'pointermove'].includes(e.type);
    if (this.joy?.id === e.pointerId) {
      if (end) {
        this.joy = null;
        this.stick.firstChild.style.transform = '';
        return;
      }
      const r = this.stick.getBoundingClientRect(),
        x = e.clientX - r.left - r.width / 2,
        y = e.clientY - r.top - r.height / 2;
      const range = r.width * 0.31,
        d = Math.max(range, Math.hypot(x, y));
      this.joy.x = x / d;
      this.joy.y = -y / d;
      this.stick.firstChild.style.transform =
        'translate(' + (x / d) * range + 'px,' + (y / d) * range + 'px)';
      this.wake();
      return;
    }
    const l = this.look;
    if (l?.id !== e.pointerId) return;
    const dx = e.clientX - l.x,
      dy = e.clientY - l.y;
    if (end) {
      this.look = null;
      if (e.type === 'pointerup' && !l.moved) {
        const r = this.canvas.getBoundingClientRect();
        this.aim((l.x - r.left) / r.width, (l.y - r.top) / r.height);
      }
      return;
    }
    if (!l.moved && Math.hypot(dx, dy) < 5) return;
    if (!l.moved && this.near === 'cabinet' && !this.open && Math.abs(dx) > Math.abs(dy)) {
      const r = this.canvas.getBoundingClientRect(),
        hit = this.hit((l.x - r.left) / r.width, (l.y - r.top) / r.height);
      if (hit.kind === 'cabinet' && Math.abs(hit.point.x - cabinet.x) < 0.38) l.handle = true;
    }
    l.moved = true;
    if (l.handle) {
      if (Math.abs(dx) > 23) {
        this.look = null;
        this.cabinet();
      }
      return;
    }
    const f = 2.65 / Math.min(810, Math.max(410, this.canvas.clientWidth));
    this.yaw = l.yaw + dx * f;
    this.pitch = clamp(l.pitch - dy * f, -1.22, 1.05);
    this.wake();
  }
  hit(u, v) {
    this.ray.setFromCamera({ x: u * 2 - 1, y: 1 - 2 * v }, this.camera);
    const r = this.ray.ray,
      o = r.origin,
      d = r.direction;
    const side = (cabinet.z - o.z) / d.z,
      point = worktopHit(o, d);
    if (point) return { kind: 'table', point };
    if (side > 0) {
      const p = r.at(side, vec());
      if (Math.abs(p.x - cabinet.x) < 1.39 && p.y > 0.1 && p.y < 2.5)
        return { kind: 'cabinet', point: p };
    }
    return d.y < -0.02 ? { kind: 'floor', point: r.at(-o.y / d.y, vec()) } : {};
  }
  aim(x, y) {
    if (this.action) return;
    const { kind, point } = this.hit(x, y);
    if (kind === 'table') return this.table(point);
    if (kind === 'cabinet') {
      if (this.near === 'cabinet' && this.open) {
        const slot = this.lab.slots.find(
          (p) => Math.abs(point.x - p.x) < p.w / 2 && point.y > p.y && point.y < p.y + p.h,
        );
        if (slot && !this.key) return this.take(slot.key);
      }
      return this.cabinet();
    }
    if (kind === 'floor') this.go(null, point);
  }
  go(kind, p) {
    if (this.action) return;
    this.stop();
    if (kind !== 'cabinet') this.returning = false;
    const desk = kind === 'table',
      aspect = this.camera.aspect;
    const range = 1.54 / (aspect * Math.tan((this.camera.fov * Math.PI) / 360));
    const goal =
      p ||
      (desk
        ? { x: table.x, z: aspect < 0.86 ? 1.73 : 1.14 }
        : { x: cabinet.x, z: cabinet.z + Math.max(2.15, range) });
    const points = route(this.p, goal);
    if (!points.length) return this.go('table');
    const yaw = kind ? 0 : this.yaw,
      pitch = desk ? -0.366 : kind ? -0.064 : this.pitch;
    this.travel = { kind, points, yaw, pitch };
    this.layout();
    this.wake();
  }
  cabinet() {
    if (this.near !== 'cabinet') return this.go('cabinet');
    if (this.key && this.open) return this.returnItem();
    this.open = !this.open;
    this.ui.foley.play('door', this.open ? 1.08 : 0.96);
    this.animate('slide', 1.08);
  }
  table(point) {
    if (this.near !== 'table') return this.go('table');
    if (!this.key) return this.mode(false);
    const drain = onTable(outlet);
    const atSink =
      this.ui.tap && point && Math.abs(point.x - drain.x) < 0.29 && Math.abs(point.z - drain.z) < 0.28;
    if (atSink && !vesselForTap(this.key))
      return this.hint(
        tr(
          'Kran ostiga stakan, probirka yoki menzurka qo‘ying.',
          'Под кран ставят стакан, пробирку или цилиндр.',
        ),
      );
    if (atSink && this.ui.room.docked)
      return this.hint(tr('Avval kran ostidagi idishni oling.', 'Сначала уберите сосуд из-под крана.'));
    const item = this.ui.room.add(this.key, atSink ? outlet : point ? deskPosition(point) : undefined);
    if (!item)
      return this.hint(tr('Stolda joy yetmadi. Biror buyumni qaytaring.', 'Освободите место на столе.'));
    if (item.key) this.ui.selected = item.id;
    const p = onTable(item.key ? item : { x: (item.ends[0].x + item.ends[1].x) / 2, z: item.ends[0].z });
    this.animate('place', 0.52, vec(p.x, table.top, p.z));
  }
  take(key) {
    if (this.key || this.action || this.near !== 'cabinet' || !this.open) return;
    this.returning = false;
    this.key = key;
    this.lab.take(key);
    this.ui.foley.play('lift');
    this.animate('take', 0.72, this.lab.stock.get(key).position.clone());
  }
  returnItem() {
    if (!this.key) return;
    if (this.near !== 'cabinet' || !this.open) {
      this.returning = true;
      return this.go('cabinet');
    }
    this.returning = false;
    this.animate('return', 0.46, this.lab.stock.get(this.key).position.clone());
  }
  animate(type, duration, target) {
    this.stop();
    this.action = { type, duration: this.reduce ? 0.09 : duration, target, progress: 0 };
    this.layout();
    this.wake();
  }
  finish() {
    const type = this.action.type;
    this.action = null;
    if (type === 'place' || type === 'return') {
      this.ui.foley.place(this.key);
      this.lab.release(this.key);
      this.key = null;
      if (type === 'place') {
        this.ui.refresh();
        this.lab.sync(this.ui);
      }
    }
    if (type === 'slide' && this.returning) this.returnItem();
    this.hint();
  }
  wake() {
    if (!this.active || this.frame) return;
    this.last = performance.now();
    this.frame = requestAnimationFrame((t) => this.tick(t));
  }
  tick(t) {
    if (!this.active) return;
    const dt = clamp((t - this.last) / 1000, 0.001, 0.36);
    this.last = t;
    if (dt > 0.077) this.slow = true;
    const prev = this.p;
    if (this.travel) {
      const trip = this.travel;
      let remaining = 2.15 * dt;
      while (trip.points.length && remaining > 0) {
        const target = trip.points[0],
          d = distance(this.p, target);
        if (d <= remaining) {
          this.p = trip.points.shift();
          remaining -= d;
        } else {
          this.p = move(
            this.p,
            ((target.x - this.p.x) * remaining) / d,
            ((target.z - this.p.z) * remaining) / d,
          );
          remaining = 0;
        }
      }
      const turn = angleDiff(trip.yaw, this.yaw);
      this.yaw += clamp(turn, -dt * 2.94, dt * 2.94);
      this.pitch += (trip.pitch - this.pitch) * (1 - Math.exp(-dt * 7));
      if (!trip.points.length && Math.abs(turn) < 0.021 && Math.abs(trip.pitch - this.pitch) < 0.009) {
        this.yaw = trip.yaw;
        this.pitch = trip.pitch;
        this.travel = null;
        if (this.returning && trip.kind === 'cabinet') {
          this.near = 'cabinet';
          if (!this.open) this.cabinet();
          else this.returnItem();
        }
      }
    } else if (!this.action) {
      const down = (k) => Number(this.keys.has(k));
      this.yaw += (down('ArrowLeft') - down('ArrowRight')) * dt * 1.8;
      const x = (this.joy?.x || 0) + down('KeyD') - down('KeyA'),
        y = (this.joy?.y || 0) + down('KeyW') + down('ArrowUp') - down('KeyS') - down('ArrowDown');
      const s = Math.sin(this.yaw),
        c = Math.cos(this.yaw),
        k = (1.93 * dt) / Math.max(1, Math.hypot(x, y));
      this.p = move(this.p, (x * c - y * s) * k, (-x * s - y * c) * k);
    }
    const dist = distance(prev, this.p);
    this.bob += (Math.min(1, dist / dt) - this.bob) * (1 - Math.exp(-dt * 14));
    if (this.bob < 0.004) this.bob = 0;
    const old = this.stride;
    this.stride += dist / 0.74;
    if (Math.floor(old) !== Math.floor(this.stride)) this.ui.foley.step(dist / dt);
    if (this.action) {
      const a = this.action;
      a.progress = Math.min(1, a.progress + dt / a.duration);
      if (a.type === 'slide') {
        const slide = ease(clamp((a.progress - 0.21) / 0.58, 0, 1));
        this.door = this.open ? slide : 1 - slide;
      }
      if (a.progress >= 1) this.finish();
    }
    const moving = this.keys.size || this.travel || this.joy || this.action || this.bob;
    if (this.slow && !!moving !== !!this.low) {
      this.low = !!moving;
      this.view.width = 0;
      this.view.resize();
    } else this.draw();
    this.frame = moving ? requestAnimationFrame((t) => this.tick(t)) : 0;
  }
  pose() {
    const cam = this.camera;
    const bob = this.reduce ? 0 : this.bob,
      sway = Math.sin(this.stride * Math.PI) * bob;
    cam.position.set(this.p.x, 1.56 + 0.021 * bob * Math.sin(this.stride * 2 * Math.PI), this.p.z);
    cam.rotation.set(this.pitch, this.yaw, 0.006 * sway, 'YXZ');
    cam.updateMatrixWorld();
    const lab = this.lab;
    const a = this.action;
    const slide =
      a?.type === 'slide' ? ease(clamp(Math.min(a.progress, 1 - a.progress) / 0.21, 0, 1)) : 0;
    // Approach with an open palm, then close the fingers before moving the load.
    const taking = a?.type === 'take',
      releasing = a?.type === 'place' || a?.type === 'return';
    const phase = (lo, hi) => ease(clamp(((a?.progress ?? 1) - lo) / (hi - lo), 0, 1));
    const grip = !this.key ? 0 : taking ? phase(0.26, 0.42) : releasing ? 1 - phase(0.63, 0.79) : 1;
    const reachTime = taking ? phase(0, 0.29) : releasing ? 1 - phase(0.74, 1) : 1;
    const half = Math.tan((cam.fov * Math.PI) / 360) * 0.435;
    const width = half * Math.min(cam.aspect, 1.72),
      reach = vec(width * 0.47, -half * 0.62, -0.441);
    if (lab.held) {
      const item = lab.held,
        stock = lab.stock.get(this.key);
      const r = taking ? 1 - phase(0.38, 1) : releasing ? phase(0, 0.68) : 0;
      reach.y += sway * 0.009;
      if (a?.target) reach.lerp(cam.worldToLocal(a.target.clone()), r);
      item.position.copy(reach);
      item.position.y += Math.sin(r * Math.PI) * 0.078;
      const scale = a?.type === 'place' ? 0.252 : stock.scale.x;
      item.scale.setScalar(stock.scale.x * 0.56 * (1 - r) + scale * r);
      item.rotation.set(-cam.rotation.x * r, -cam.rotation.y * r, 0.039 * sway);
    }
    lab.hands.forEach((hand, i) => {
      const dir = i ? 1 : -1;
      const closing = i ? grip : 0;
      const handUp = slide + closing;
      const swing = sway * dir;
      hand.position.set(
        dir * (width * 0.664 + 0.013 * swing),
        -half * 1.106 + 0.018 * swing,
        -0.416 + 0.034 * swing,
      );
      if (slide) {
        const handle = cam.worldToLocal(
          vec(cabinet.x + dir * (0.097 + 1.348 * this.door), 1.364, cabinet.z + 0.136),
        );
        // Follow the projected contact point while keeping the arm in natural reach.
        handle.multiplyScalar(0.52 / Math.max(0.52, -handle.z));
        handle.x += dir * 0.043;
        handle.y -= 0.082;
        hand.position.lerp(handle, slide);
      } else if (i && this.key) {
        const target = lab.held.position.clone();
        target.multiplyScalar(Math.min(1, 0.56 / Math.max(0.01, -target.z)));
        target.x += 0.075;
        target.y -= 0.024;
        target.z += 0.071;
        hand.position.lerp(target, reachTime);
      }
      hand.rotation.set(
        -1.03 + 0.38 * handUp + dir * 0.046 * sway,
        dir * (0.12 + 0.8 * handUp),
        dir * (0.42 - 0.08 * handUp),
        'ZXY',
      );
      hand.grip(0.18 + 0.05 * swing + 0.67 * closing + 0.61 * slide);
      lab.doors[i].position.x = dir * (0.679 + 1.348 * this.door);
    });
  }
  project(btn, x, y, z, valid = true) {
    if (!valid) {
      btn.hidden = true;
      return;
    }
    const p = vec(x, y, z).project(this.camera);
    btn.hidden = p.z > 1 || p.z < -1 || Math.abs(p.x) > 1.02 || Math.abs(p.y) > 1.02;
    if (btn.hidden) return;
    const xPct = 50 + p.x * 50 + '%',
      yPct = 50 - p.y * 50 + '%';
    if (btn.dataset.walk) {
      btn.style.left = 'clamp(72px,' + xPct + ',100% - 72px)';
      btn.style.top = 'clamp(24px,' + yPct + ',100% - 24px)';
    } else {
      btn.style.left = xPct;
      btn.style.top = yPct;
    }
  }
  layout() {
    if (!this.ui.started) return;
    const near = this.near,
      quiet = !this.travel && !this.action,
      show = quiet && near === 'cabinet' && this.open;
    this.hud.classList.toggle('with-item', !!this.key);
    this.ui.$('[data-cmd=walk]').hidden = !!this.key;
    this.held.hidden = !this.key || !!this.action;
    if (this.key) this.held.firstChild.textContent = name(this.key);
    const words = this.text;
    this.project(this.cab, cabinet.x, show ? 2.42 : 1.42, cabinet.z, quiet);
    this.project(this.desk, table.x, near === 'table' ? 1.51 : 1.21, table.z, quiet);
    this.node('[data-walk=shelf]').hidden = !quiet || !this.cab.hidden || !!this.key;
    this.node('[data-walk=desk]').hidden = !quiet || !this.desk.hidden;
    this.cab.textContent =
      near === 'cabinet' ? (show ? (this.key ? words.back : words.close) : words.open) : shelfTitle();
    this.desk.textContent = near === 'table' ? (this.key ? words.place : words.use) : deskTitle();
    for (const p of this.lab.slots) {
      const b = p.button;
      this.project(b, p.x, p.y + p.h * 0.42, p.z, show && !this.key);
      if (b.hidden) continue;
      const edge = vec(p.x + p.w * 0.48, p.y + p.h * 0.86, p.z).project(this.camera);
      const center = vec(p.x, p.y + p.h * 0.42, p.z).project(this.camera);
      b.style.width = Math.min(180, Math.abs(edge.x - center.x) * this.canvas.clientWidth) + 'px';
      b.style.height = Math.min(160, Math.abs(edge.y - center.y) * this.canvas.clientHeight) + 'px';
    }
  }
  draw() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    const cam = this.camera;
    cam.aspect = w / h;
    cam.fov = clamp(60 / Math.pow(cam.aspect, 0.37), 57, 84);
    cam.updateProjectionMatrix();
    this.pose();
    const old = this.near;
    const shelfRange = 1.54 / (cam.aspect * Math.tan((cam.fov * Math.PI) / 360));
    this.near =
      Math.abs(this.p.x - cabinet.x) < 1.68 && this.p.z < cabinet.z + Math.max(2.52, shelfRange + 0.22)
        ? 'cabinet'
        : Math.abs(this.p.x - table.x) < 2.16 && this.p.z < 1.963
          ? 'table'
          : null;
    if (old !== this.near) this.hint();
    this.layout();
    this.view.gl.render(this.lab.world, cam);
  }
  dispose() {
    cancelAnimationFrame(this.frame);
    this.events.abort();
    this.view.walk = null;
    this.lab.dispose();
    this.hud.remove();
  }
}
