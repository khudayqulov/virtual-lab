import { tr } from '../core/Experiments.js';
import { label, name } from '../core/Inventory.js';
import { bounded, readout, circuit } from '../core/Sandbox.js';
import { device, plugs, portKey, connected, sameContact, placeWire } from '../core/Wiring.js';
import { clamp } from '../core/Desk.js';

const colors = ['#ef4939', '#3077dd', '#139b80', '#d77919'];
const looseTip = () =>
  tr(
    'Har bir sim uchini kontaktga torting. Bir kontaktga bir nechta sim ulash mumkin.',
    'Перетащите концы к контактам. К одному контакту можно подключить несколько проводов.',
  );
const detachTip = () =>
  tr(
    'Sim uchini tortib uzing yoki boshqa kontaktga ko‘chiring.',
    'Потяните за конец, чтобы отключить провод или перенести его.',
  );
const color = (id) => colors[(-id - 1) % colors.length];
const sides = [-1, 1];

export class WireBoard {
  constructor(hands) {
    this.hands = hands;
    this.ui = hands.ui;
    this.scene = hands.scene;
    this.room = this.ui.room;
    this.view = hands.view;
    this.layer = document.createElement('div');
    this.layer.className = 'wire-board';
    this.scene.insertBefore(this.layer, this.ui.$('.object-tags'));
    this.layer.addEventListener('click', (e) => {
      const el = e.target.closest('[data-port],[data-end]');
      if (e.detail !== 0 || !el || this.hands.hold) return;
      e.stopPropagation();
      const pos = el.getBoundingClientRect();
      this.keyboard(el, pos.left + pos.width / 2, pos.top + pos.height / 2);
    });
  }
  point(p) {
    const original = this.room.find(p.id);
    const drag = this.view.drag;
    const a = original && drag?.id === p.id ? drag : original;
    const pos = a
      ? [
          a.x + (p.side * 0.41) / (this.view.spread || 1),
          0.33 + (a === drag ? 0.16 : 0),
          a.z + (this.view.models ? 0.28 : 0),
        ]
      : [p.x, 0.055, p.z];
    const [x, y] = this.view.project(pos);
    return { x: (x * this.rect.width) / 100, y: (y * this.rect.height) / 100 };
  }
  ports() {
    return this.room.state.items
      .filter(device)
      .flatMap((a) => sides.map((side) => ({ id: a.id, side })));
  }
  draw() {
    if (!this.ui.started) return;
    const { state } = this.room;
    if (this.armed && this.armed.stateRef !== state) this.armed = null;
    const hand = this.hands.hold?.wire;
    const rect = (this.rect = this.scene.getBoundingClientRect());
    const drag = this.view.drag;
    const signature = JSON.stringify([
      rect.width,
      rect.height,
      state.leads,
      state.items.filter(device).map(({ id, x, z }) => [id, x, z]),
      drag,
      hand?.cursor,
      hand?.target,
      hand?.id,
      hand?.index,
      this.armed?.port,
      this.armed?.end,
      this.expanded,
    ]);
    if (signature === this.signature) return;
    this.signature = signature;
    let paths = '',
      handles = '';
    const taken = plugs(state);
    const grip = (point, desc, attrs, cls, html, style = '') => {
      handles +=
        '<button type="button" class="wire-pin ' +
        cls +
        '" ' +
        attrs +
        ' style="left:' +
        point.x +
        'px;top:' +
        point.y +
        'px;' +
        style +
        '" aria-label="' +
        desc +
        '" title="' +
        desc +
        '">' +
        html +
        '</button>';
    };
    const leads = state.leads.slice();
    if (hand?.moved && !hand.id) leads.push({ id: state.nextLead, ends: hand.ends });
    for (const w of leads) {
      const ink = color(w.id);
      const moving = hand?.moved && w.id === (hand.id ?? state.nextLead);
      const pts = w.ends.map((p, i) => {
        if (moving && i === hand.index) return hand.target ? this.point(hand.target) : hand.cursor;
        const point = this.point(p);
        if (p.id == null && (!moving || hand.id)) {
          const key = w.id + ':' + i;
          grip(
            point,
            name('wire') + ' ' + -w.id + ' · ' + (i + 1),
            'data-end="' + key + '"',
            'plug ' + (this.armed?.end === key ? 'hot' : ''),
            '<i></i>',
            '--lead:' + ink,
          );
        }
        return point;
      });
      const [a, b] = pts;
      const span = Math.hypot(b.x - a.x, b.y - a.y);
      const sag =
        Math.min(118, rect.height * 0.255, span * 0.36 + 14) * [1, 0.44, 0.77, 0.58][-w.id % 4];
      const sign = w.id % 2 === 0 ? -1 : 1;
      const bow = Math.abs(b.y - a.y) > Math.abs(b.x - a.x) ? sag * sign : 0;
      const dy = bow ? 8 : Math.max(-sag, Math.min(sag, rect.height - Math.max(a.y, b.y) - 7));
      const d =
        'M ' +
        a.x +
        ' ' +
        a.y +
        ' C ' +
        (a.x + bow + (b.x - a.x) * 0.17) +
        ' ' +
        (a.y + dy) +
        ' ' +
        (b.x + bow + (a.x - b.x) * 0.17) +
        ' ' +
        (b.y + dy) +
        ' ' +
        b.x +
        ' ' +
        b.y;
      paths +=
        '<g><path d="' +
        d +
        '" stroke="#081526a8" stroke-width="6.4" transform="translate(0,1)"/><path d="' +
        d +
        '" stroke="' +
        ink +
        '" stroke-width="4.6"/><path d="' +
        d +
        '" stroke="#ffffff64" stroke-width="1.2" transform="translate(0,-1)"/></g>';
      // Grabbing the cable itself moves the nearer plug. Its socket stays
      // available to start another branch, even if it has several plugs.
      if (!moving)
        paths +=
          '<path data-cable="' + w.id + '" d="' + d + '" stroke="transparent" stroke-width="16"/>';
      if (moving)
        paths +=
          '<circle cx="' +
          pts[hand.index].x +
          '" cy="' +
          pts[hand.index].y +
          '" r="7" fill="' +
          ink +
          '" stroke="#ffe2a4" stroke-width="3"/>';
    }
    for (const p of this.ports()) {
      const a = this.room.find(p.id);
      const k = portKey(p);
      const attached = (taken.get(k) || []).filter(
        ({ lead, end }) => !(hand?.moved && hand.id === lead.id && hand.index === end),
      );
      const count = attached.length;
      const hot = k === portKey(hand?.target) || k === this.armed?.port || k === this.expanded;
      const mark = p.side > 0 ? '+' : '−';
      const text =
        label(a) +
        ' · ' +
        (a.key === 'battery' ? mark : p.side > 0 ? tr('o‘ng', 'справа') : tr('chap', 'слева')) +
        ' · ' +
        tr('Simlar', 'Провода') +
        ' ' +
        count;
      const ink = count ? color(attached[0].lead.id) : p.side > 0 ? '#c63825' : '#243648';
      const dots = count > 1 ? '<small>' + count + '</small>' : '';
      grip(
        this.point(p),
        text,
        'data-port="' + k + '" data-count="' + count + '"',
        'socket ' + (count ? 'joined ' : '') + (hot ? 'hot ' : '') + (hand?.moved ? 'aim ' : ''),
        '<i>' + (a.key === 'battery' ? mark : '') + '</i>' + dots,
        '--lead:' + ink,
      );
      if (this.expanded === k && count && !hand?.moved) {
        const list = attached.map(({ lead, end }) => {
          const key = lead.id + ':' + end;
          const partner = this.room.find(lead.ends[1 - end].id);
          return (
            '<button type="button" data-end="' +
            key +
            '" style="--lead:' +
            color(lead.id) +
            '" class="' +
            (this.armed?.end === key ? 'hot' : '') +
            '"><i></i>' +
            name('wire') +
            ' ' +
            -lead.id +
            ' · ' +
            (partner ? label(partner) : tr('Bo‘sh', 'Свободно')) +
            '</button>'
          );
        });
        handles +=
          '<div class="lead-picker" role="group" aria-label="' + text + '">' + list.join('') + '</div>';
      }
    }
    this.layer.innerHTML =
      '<svg width="100%" height="100%" fill="none" stroke-linecap="round" aria-hidden="true">' +
      paths +
      '</svg>' +
      handles;
  }
  from(el, event) {
    if (el.dataset.cable) {
      const lead = this.room.find(Number(el.dataset.cable));
      const rect = this.scene.getBoundingClientRect();
      const dist = (p) => {
        const q = this.point(p);
        return Math.hypot(event.clientX - rect.left - q.x, event.clientY - rect.top - q.y);
      };
      return {
        id: lead.id,
        index: dist(lead.ends[0]) < dist(lead.ends[1]) ? 0 : 1,
        ends: lead.ends.slice(),
      };
    }
    if (el.dataset.end) {
      const [id, index] = el.dataset.end.split(':').map(Number);
      const lead = this.room.find(id);
      if (lead) return { id, index, ends: lead.ends.slice() };
    } else if (el.dataset.port) {
      const [id, side] = el.dataset.port.split(':').map(Number);
      return { index: 1, ends: [{ id, side }, null] };
    }
    return { index: 0, ends: [null, null], shelf: true };
  }
  keyboard(el, x, y) {
    if (!this.armed) {
      this.armed = {
        ...this.from(el),
        stateRef: this.room.state,
        port: el.dataset.port,
        end: el.dataset.end,
      };
      this.ui.status(looseTip());
      this.draw();
      this.layer.querySelector('.hot')?.focus({ preventScroll: true });
      return;
    }
    const h = this.armed;
    this.armed = null;
    if (el.dataset.port && !el.dataset.end) {
      const [id, side] = el.dataset.port.split(':').map(Number);
      if (portKey({ id, side }) !== portKey(h.ends[1 - h.index])) {
        h.ends[h.index] = { id, side };
        return this.commit(h);
      }
    }
    if (el.dataset.port && h.port === el.dataset.port) {
      const list = plugs(this.room.state).get(h.port);
      if (list?.length === 1) {
        const { lead, end } = list[0];
        const ends = lead.ends.slice();
        ends[end] = this.freePoint({ x: x - this.rect.left, y: y - this.rect.top });
        return this.commit({ id: lead.id, index: end, ends });
      }
      if (list?.length) {
        this.expanded = h.port;
        this.draw();
        this.layer.querySelector('.lead-picker button')?.focus({ preventScroll: true });
        return;
      }
    }
    if (h.id && el.dataset.end === h.end && h.ends[h.index].id != null) {
      h.ends[h.index] = this.freePoint({ x: x - this.rect.left, y: y - this.rect.top });
      return this.commit(h);
    }
    this.draw();
  }
  freePoint(pt, extra = []) {
    const candidates = [];
    const blocked = [
      ...extra,
      ...this.ports(),
      ...this.room.state.leads.flatMap((w) => w.ends.filter((p) => p.id == null)),
    ].map((p) => this.point(p));
    for (const z of [1.7, -1.85, 1, -1, 0])
      for (let x = -3.3; x <= 3.31; x += 1.1) {
        const pos = this.point({ x, z });
        const gap = Math.min(...blocked.map((p) => Math.hypot(p.x - pos.x, p.y - pos.y)));
        const clear = this.room.state.items.every((a) => Math.hypot(x - a.x, z - a.z) > 0.97);
        candidates.push({
          x,
          z,
          cost: Math.hypot(pos.x - pt.x, pos.y - pt.y) + (clear ? 0 : 300) + (gap < 39 ? 400 : 0),
        });
      }
    return candidates.sort((a, b) => a.cost - b.cost)[0];
  }
  event(e) {
    const hands = this.hands;
    if (e.type === 'pointerdown') {
      if (hands.hold || e.button !== 0) return false;
      this.armed = null;
      const el = e.target.closest('[data-stock="wire"],[data-port],[data-end],[data-cable]');
      if (!el?.dataset.port && !el?.dataset.end) this.expanded = null;
      if (!el) {
        this.draw();
        return false;
      }
      this.ui.stop();
      hands.dragged = false;
      hands.hold = {
        wire: this.from(el, e),
        pointer: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
      };
      this.ui.el.setPointerCapture(e.pointerId);
      e.preventDefault();
      return true;
    }
    const hold = hands.hold;
    const h = hold?.wire;
    if (!h || e.pointerId !== hold.pointer) return false;
    if (e.type === 'pointercancel' || e.type === 'lostpointercapture') {
      hands.cancel();
      return true;
    }
    const up = e.type === 'pointerup';
    if (!h.moved && Math.hypot(e.clientX - hold.startX, e.clientY - hold.startY) < 5) {
      if (up) {
        hands.hold = null;
        if (h.shelf) this.ui.add('wire');
        else {
          const k = portKey(h.id ? h.ends[h.index] : h.ends[0]);
          const show = k && this.expanded !== k && plugs(this.room.state).has(k);
          this.expanded = show ? k : null;
          this.ui.status(
            show
              ? tr(
                  'Ajratish uchun kerakli rangli simni stolga torting. Yangi sim uchun kontaktdan torting.',
                  'Для отключения потяните выбранный провод на стол. Для новой ветви потяните от контакта.',
                )
              : h.id
                ? detachTip()
                : looseTip(),
          );
          this.draw();
        }
      }
      return true;
    }
    hands.dragged = true;
    h.moved = true;
    this.expanded = null;
    const r = (this.rect = this.scene.getBoundingClientRect());
    const x = e.clientX - r.left,
      y = e.clientY - r.top;
    const inside = x >= 0 && x <= r.width && y >= 0 && y <= r.height;
    h.cursor = { x, y };
    const point = bounded(this.view.table(x / r.width, y / r.height));
    const dist = (p) => {
      const at = this.point(p);
      return Math.hypot(x - at.x, y - at.y);
    };
    const closest = this.ports().sort((a, b) => dist(a) - dist(b))[0];
    h.target = inside && closest && dist(closest) < clamp(r.width * 0.046, 23, 38) ? closest : null;
    if (h.shelf)
      h.ends[1] = h.target
        ? this.freePoint(this.point(h.target))
        : bounded({ x: point.x + (point.x > 0 ? -1.48 : 1.48), z: point.z });
    const key = portKey(h.target);
    const blocked = key && key === portKey(h.ends[1 - h.index]);
    const back = hands.overShelf(e);
    if (!up) {
      if (!h.previewed && h.id && connected(this.room.find(h.id))) {
        const preview = structuredClone(this.room.state);
        placeWire(preview, null, h.id);
        this.view.sync(preview, this.ui.selected);
        h.previewed = true;
      }
      this.ui.$('.free-hint').hidden = true;
      this.ui.status(
        back && h.id
          ? tr('Simni javonga qaytaring', 'Вернуть провод на полку')
          : blocked
            ? sameContact()
            : h.target
              ? label(this.room.find(h.target.id)) +
                ' · ' +
                (plugs(this.room.state, h.id).has(key)
                  ? tr('Yana bir sim ulang', 'Добавить провод')
                  : tr('Ulash uchun qo‘yib yuboring', 'Отпустите для подключения'))
              : looseTip(),
      );
      if (this.view.walk) hands.paint();
      this.draw();
      return true;
    }
    hands.hold = null;
    if (back && h.shelf) hands.scrollStock(e, hold);
    if (back && h.id) {
      this.room.wire(null, h.id);
      this.ui.refresh();
    } else if (!inside || blocked) this.ui.refresh(blocked ? sameContact() : null);
    else {
      h.ends[h.index] = h.target || point;
      const occupied = this.room.state.leads.flatMap((w) =>
        w.ends.filter((p, i) => p.id == null && !(h.id === w.id && i === h.index)),
      );
      for (const [index, p] of h.ends.entries()) {
        if (p?.id != null || (!h.shelf && index !== h.index)) continue;
        const at = this.point(p);
        if (
          occupied.some((other) => {
            const q = this.point(other);
            return Math.hypot(q.x - at.x, q.y - at.y) < 25;
          })
        )
          h.ends[index] = this.freePoint(at, [h.ends[1 - index]]);
      }
      this.commit(h);
    }
    return true;
  }
  commit(h) {
    const lead = this.room.wire(h.ends, h.id);
    if (!lead) return this.ui.refresh(sameContact());
    this.ui.foley.play('click');
    const a = this.room.find(lead.ends[h.index].id || lead.ends[1 - h.index].id);
    if (a) this.ui.selected = a.id;
    const lines = a && readout(a, this.room.state);
    this.ui.refresh(
      a && connected(lead)
        ? lines.join(' · ') + (circuit(a, this.room.state).closed ? '' : ' · ' + looseTip())
        : looseTip(),
    );
  }
}
