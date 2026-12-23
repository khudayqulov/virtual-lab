import * as T from '../../lib/three.js';
import { mesh, ring } from './Glassware.js';
import { tint, volume } from '../core/Mixture.js';
import { dimensions } from '../core/Sink.js';
import { waterBody } from './Sink.js';
import { atOutlet } from '../core/WaterTap.js';
import { catalog } from '../core/Inventory.js';

// The receiver stays fixed. Pivot the pouring vessel around its lower lip,
// leaving the student's hand clear of the receiving glass.
function pose(p, spread) {
  const { a, b, target, side, r, h, angle } = p;
  const under = b && atOutlet(b) ? 0.05 : 0;
  const width = dimensions[b?.key]?.[0] || 0.46;
  const height = dimensions[b?.key]?.[1] || 1.4;
  const top = p.drain ? 0.43 : p.plant ? 1.23 : height + under + (b.filtered ? 0.22 : 0);
  const level = p.drain
    ? 0.08
    : p.plant
      ? 1.13
      : under + 0.084 + ((height - 0.15) * volume(b)) / catalog[b.key].capacity;
  const cx = target.x * spread + (p.drain ? -0.26 : 0);
  const z = target.z + (p.drain ? 0.26 : 0);
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const gap = Math.max(0, width + 0.095 - h * sin);
  const lipY = top + 0.49;
  const x = p.pipette ? cx : cx + side * (gap + r * cos + h * sin);
  const y = p.pipette
    ? p.draw
      ? Math.max(0.1, level - 0.21)
      : top + 0.16
    : Math.max(r * sin + 0.17, lipY - h * cos + r * sin);
  return { x, y, z, cx, level, lipY: p.pipette ? y : y + h * cos - r * sin, angle: p.angle * side };
}
export function showPour(view, p) {
  const { a, b, stream } = p;
  const from = view.models.get(a.id);
  const to = view.models.get(b?.id);
  const { x, y, z, cx, level, lipY, angle } = pose(p, view.spread);
  from.position.set(x, y, z);
  from.rotation.z = angle;
  const data = from.userData;
  if (data.cap) data.cap.visible = false;
  if (p.pipette) data.fill(volume(a), tint(a));
  else if (!p.dry) {
    data.fill?.(0, p.color);
    data.stockFill?.(0);
    data.tilted ??= waterBody(from, p.r, p.h);
    data.tilted({ angle, line: p.line, depth: p.depth, color: p.color });
  }
  data.solids?.(a);
  if (to && !p.plant) {
    to.userData.fill?.(volume(b), tint(b));
    to.userData.solids?.(b);
  }
  const jet = view.stream;
  jet.visible = stream > 0 && !p.draw;
  if (!jet.visible) return;
  const length = lipY - level;
  const scale = (p.pipette ? 0.38 : p.dry ? 0.77 : 1.38) * (0.32 + 0.68 * stream);
  jet.material.color.set(p.color);
  jet.scale.set(scale, Math.max(0.01, length), scale);
  jet.position.set(cx, (lipY + level) / 2, z);
  const fx = jet.userData;
  if (!fx.ripple) {
    const white = new T.MeshBasicMaterial({ color: 0xd6f9ff, transparent: true, opacity: 0.72 });
    fx.ripple = ring(view.scene, white, 0.106, 0.01);
    fx.drops = Array.from({ length: 11 }, () =>
      mesh(view.scene, new T.SphereGeometry(0.018, 7, 6), white),
    );
  }
  const t = performance.now() / 1000;
  fx.ripple.visible = !p.dry;
  fx.ripple.scale.setScalar(0.45 + ((t * 2.5) % 1));
  fx.ripple.position.set(cx, level + 0.014, z);
  fx.drops.forEach((dot, i) => {
    const f = (i / 11 + t * 2.5) % 1;
    dot.visible = true;
    const scatter = p.dry ? 0.058 : 0.18 * f;
    dot.position.set(
      cx + Math.sin(7 * i) * scatter,
      level + (p.dry ? length * f * f : Math.sin(f * Math.PI) * 0.14 * stream),
      z + Math.cos(7 * i) * scatter,
    );
  });
}
export function clearPour(view, p) {
  const data = view.models.get(p.a.id)?.userData;
  if (!data) return;
  if (data.cap) data.cap.visible = true;
  data.stockFill?.(0.73);
  data.tilted?.({ depth: 0 });
  for (const a of [p.original, p.receiver]) {
    if (!a) continue;
    const g = view.models.get(a.id);
    g?.userData.fill?.(volume(a), tint(a));
    g?.userData.solids?.(a);
  }
  view.stream.visible = false;
  view.stream.scale.set(1, 1, 1);
  hideSplash(view);
}
export function hideSplash(view) {
  const { ripple, drops } = view.stream.userData;
  if (ripple) ripple.visible = false;
  drops?.forEach((dot) => (dot.visible = false));
}
export function drawPlanPour(view, p) {
  const c = view.ctx;
  const [u, v] = view.project([p.target.x, p.drain ? 0 : 0.55, p.target.z]);
  const angle = p.angle * p.side,
    r = p.r * 78,
    h = p.h * 78;
  const lipX = u * 11 - (p.drain ? 32 : 0),
    lipY = v * 6.8 - 98;
  const level =
    v * 6.8 + (p.drain ? 26 : p.plant ? -20 : 52 - (volume(p.b) / catalog[p.b.key].capacity) * 96);
  c.save();
  if (p.stream > 0 && !p.draw) {
    c.strokeStyle = p.color;
    c.lineWidth = 3 + p.stream * 8;
    c.beginPath();
    c.moveTo(lipX, lipY);
    c.lineTo(lipX, level);
    c.stroke();
  }
  if (p.pipette) c.translate(lipX, p.draw ? level : lipY);
  else
    c.translate(
      lipX + p.side * r * Math.cos(angle) + h * Math.sin(angle),
      lipY + h * Math.cos(angle) - p.side * r * Math.sin(angle),
    );
  c.rotate(-angle);
  c.strokeStyle = '#effaff';
  c.lineWidth = 5;
  if (p.depth > 0 || p.dry || p.pipette) {
    c.save();
    c.beginPath();
    c.rect(-r, 0, 2 * r, -h);
    c.clip();
    c.fillStyle = p.color;
    if (p.dry || p.pipette) c.fillRect(-r, 0, 2 * r, -h * (p.dry ? 0.55 : volume(p.a) / 5));
    else {
      c.translate(0, -p.line * 78);
      c.rotate(angle);
      c.fillRect(-500, 0, 1000, 500);
    }
    c.restore();
  }
  c.beginPath();
  c.moveTo(-r, -h);
  c.lineTo(-r, 0);
  c.lineTo(r, 0);
  c.lineTo(r, -h);
  c.stroke();
  c.restore();
}
