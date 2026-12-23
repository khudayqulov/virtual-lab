import { device, placeWire, rebuild, connected, connectFree } from './Wiring.js';
import { circuit } from './Circuit.js';
export { circuit } from './Circuit.js';
import { sinkAction } from './Sink.js';
import { outlet, atOutlet, vesselForTap, clearOfTap } from './WaterTap.js';
import { catalog, shelves, name, label } from './Inventory.js';
import { tr } from './Experiments.js';
import { clamp } from './Desk.js';
import { chemistry, volume, mass, acidity, composition, round } from './Mixture.js';

const group = (a) => catalog[a.key].group;
const attach = () => tr('Ulash', 'Соединить');
const measure = () => tr('O‘lchash', 'Измерить');
export const layerNames = () => [
  tr('Teri', 'Кожа'),
  tr('Mushaklar', 'Мышцы'),
  tr('Ichki a’zolar', 'Органы'),
  tr('Skelet', 'Скелет'),
];
export function biology(a) {
  const { light = 400, moisture = 50, exercise = 0, climate = 22 } = a;
  switch (a.key) {
    case 'eye':
      return {
        value: round(2 + 5.5 / (1 + Math.sqrt(light / 150))),
        unit: 'mm',
        title: tr('Qorachiq', 'Зрачок'),
        inputs: [light + ' lx'],
      };
    case 'leaf':
      return {
        value: round(
          100 *
            (light / (light + 1000)) *
            Math.min(1, moisture / 70) *
            Math.exp(-(((climate - 25) / 15) ** 2)),
          1,
        ),
        unit: '%',
        title: tr('Fotosintez indeksi', 'Индекс фотосинтеза'),
        inputs: [light + ' lx', moisture + ' %', climate + ' °C'],
      };
    case 'heart':
      return {
        value: Math.round(70 + 1.05 * exercise),
        unit: 'bpm',
        title: tr('Puls', 'Пульс'),
        inputs: [tr('Yuklama ', 'Нагрузка ') + exercise + ' %'],
      };
    case 'lungs':
      return {
        value: Math.round(14 + 0.24 * exercise),
        unit: tr('marta/min', 'раз/мин'),
        title: tr('Nafas', 'Дыхание'),
        inputs: [tr('Yuklama ', 'Нагрузка ') + exercise + ' %'],
      };
    case 'frog':
      return { value: layerNames()[a.value - 1], unit: '', title: tr('Qatlam', 'Слой'), inputs: [] };
  }
}
function bioUse(a, b) {
  if (group(b) !== 'models') return;
  const allowed = {
    light: ['leaf', 'eye'],
    moisture: ['leaf'],
    exercise: ['heart', 'lungs'],
    climate: ['leaf'],
  };
  if (allowed[a.key]?.includes(b.key))
    return {
      verb: tr('Qo‘llash', 'Применить'),
      run() {
        b[a.key] = a.value;
        if (a.key !== 'moisture') a.target = b.id;
      },
    };
  if (a.key === 'monitor' || a.key === 'lens')
    return {
      verb: a.key === 'lens' ? tr('Ko‘rish', 'Рассмотреть') : measure(),
      run() {
        a.target = b.id;
      },
    };
}

export function mechanics(item, items) {
  const weight = items.find((a) => a.key === 'weight' && a.target === item.id);
  if (!weight) return null;
  const kg = weight.value / 1000;
  const pendulum = item.key === 'pendulum';
  const period = 2 * Math.PI * Math.sqrt(pendulum ? item.value / 981 : kg / item.value);
  const length = pendulum ? item.value : (981 * kg) / item.value;
  return { weight, period, length };
}
export const pressure = (a) => 101.325 * (100 / a.value) * ((a.temp + 273.15) / 295.15);
function physical(a, b, state) {
  if ((device(a) || a.key === 'wire') && device(b))
    return { verb: attach(), run: () => connectFree(state, a, b) };
  if (a.key === 'voltmeter' && ['lamp', 'battery', 'resistor'].includes(b.key))
    return {
      verb: measure(),
      run() {
        a.target = b.id;
      },
    };
  if (b.key === 'piston') {
    if (a.key === 'heater')
      return {
        verb: tr('Haroratni berish', 'Установить температуру'),
        run() {
          b.temp = a.value;
          a.target = b.id;
        },
      };
    if (a.key === 'gauge')
      return {
        verb: measure(),
        run() {
          a.target = b.id;
        },
      };
  }
  if (['spring', 'pendulum'].includes(b.key)) {
    if (a.key === 'weight')
      return {
        verb: tr('Osish', 'Подвесить'),
        run() {
          if (mechanics(b, state.items))
            return tr('Bu yerda yuk bor. Avval uni ajrating.', 'Сначала снимите груз.');
          a.target = b.id;
        },
      };
    if (['timer', 'ruler'].includes(a.key))
      return {
        verb: measure(),
        run() {
          a.target = b.id;
        },
      };
  }
}
const idle = () => tr('O‘lchash uchun asbobni mos obyektga olib boring.', 'Поднесите прибор к объекту.');
function probe(a, b, s) {
  if (!b) return idle();
  switch (a.key) {
    case 'ph':
      return volume(b) ? 'pH ' + round(acidity(b)) : 'pH —';
    case 'balance':
      return '≈ ' + round(mass(b)) + ' g';
    case 'thermometer':
      return mass(b) ? round(b.temp, 1) + ' °C' : '— °C';
    case 'gauge':
      return round(pressure(b)) + ' kPa';
    case 'voltmeter':
      return round(circuit(b, s).drop, 3) + ' V';
    case 'timer':
    case 'ruler': {
      const m = mechanics(b, s.items);
      if (!m) return tr('Yuk osing.', 'Подвесьте груз.');
      return a.key === 'timer'
        ? round(a.value * m.period, 3) + ' s'
        : (b.key === 'spring' ? 'Δx = ' : 'L = ') + round(m.length) + ' cm';
    }
    case 'lens':
      return a.value + '×';
    case 'monitor': {
      const { title, value, unit } = biology(b);
      return title + ' · ' + value + ' ' + unit;
    }
  }
}
export function readout(a, s) {
  const target = s.items.find((i) => i.id === a.target);
  const d = catalog[a.key];
  const v = d.param ? [a.value + ' ' + d.param.unit] : [];
  if (d.capacity) return composition(a);
  if (d.formula) return [d.formula, ...v];
  if (d.group === 'models') {
    const { title, value, unit, inputs } = biology(a);
    return [title + ' · ' + value + ' ' + unit, ...inputs];
  }
  if (a.key === 'wire')
    return a.ends.map((p) =>
      p.id == null ? tr('Bo‘sh uch', 'Свободный конец') : label(s.items.find((i) => i.id === p.id)),
    );
  if (d.group === 'circuit') {
    const { current, closed, short, drop, power, ohms, layout } = circuit(a, s);
    const lines = [
      short
        ? tr('Qisqa tutashuv · himoya', 'Короткое замыкание · защита')
        : closed
          ? tr('Zanjir yopiq', 'Цепь замкнута')
          : tr('Zanjir ochiq', 'Цепь разомкнута'),
      round(current, 3) + ' A',
    ];
    if (a.key === 'lamp' || a.key === 'resistor')
      lines.push(round(drop, 3) + ' V', a.value + ' Ω', round(power, 3) + ' W');
    if (a.key === 'battery') {
      lines.push(a.value + ' V');
      if (Number.isFinite(ohms)) lines.push('RΣ ' + round(ohms, 3) + ' Ω');
    }
    if (layout)
      lines.push(
        layout === 'series'
          ? tr('Ketma-ket', 'Последовательно')
          : layout === 'parallel'
            ? tr('Parallel', 'Параллельно')
            : tr('Aralash', 'Смешанно'),
      );
    return lines;
  }
  if (a.key === 'weight')
    return [
      ...v,
      target ? label(target) : tr('Shtativ yoki prujinaga osing.', 'Подвесьте к штативу или пружине.'),
    ];
  if (d.group === 'mechanics') {
    const m = mechanics(a, s.items);
    return m
      ? [
          label(m.weight) + ' · ' + m.weight.value + ' g',
          'T = ' + round(m.period, 3) + ' s',
          ...(a.key === 'spring' ? ['Δx = ' + round(m.length) + ' cm'] : []),
        ]
      : [...v, tr('Yuk osing.', 'Подвесьте груз.')];
  }
  if (a.key === 'piston') return [...v, a.temp + ' °C', round(pressure(a)) + ' kPa'];
  if (a.key === 'filter')
    return [
      tr(
        'Bo‘sh idishga o‘rnating va aralashmani unga quying.',
        'Установите на приёмник и перелейте смесь.',
      ),
    ];
  if (a.key === 'rod') return [tr('Suyuqlik ichida aylantiring.', 'Водите по кругу внутри сосуда.')];
  if (['bath', 'heater'].includes(a.key) || d.group === 'factors') return v;
  return [probe(a, target, s), ...(target ? [label(target)] : [])];
}

const spots = [0, -1.65, 1.65, -3.3, 3.3]
  .flatMap((x) => [0, -1.92, 1.92].map((z) => ({ x, z })))
  .sort((a, b) => Math.abs(a.z) - Math.abs(b.z));
export function bounded({ x, z }) {
  return { x: clamp(x, -3.65, 3.65), z: clamp(z, -2.25, 2.25) };
}
const blank = () => ({ items: [], edges: [], leads: [], next: 1, nextLead: -1 });
export class Sandbox {
  constructor(subject) {
    this.subject = subject;
    this.state = blank();
    this.undoStack = [];
  }
  find(id) {
    return (id < 0 ? this.state.leads : this.state.items).find((a) => a.id === id);
  }
  spot(point, ignore) {
    const free = (p) =>
      (this.subject !== 'chem' || clearOfTap(p)) &&
      this.state.items.every((a) => a.id === ignore || Math.hypot(p.x - a.x, p.z - a.z) > 1.06);
    if (point && free(bounded(point))) return bounded(point);
    const available = spots.filter(free);
    if (point)
      available.sort(
        (a, b) => Math.hypot(a.x - point.x, a.z - point.z) - Math.hypot(b.x - point.x, b.z - point.z),
      );
    return available[0];
  }
  remember(previous) {
    this.undoStack.push(previous);
    if (this.undoStack.length > 60) this.undoStack.shift();
  }
  pickup(key) {
    if (!shelves[this.subject].includes(key)) return;
    return {
      id: this.state.next,
      key,
      x: 0,
      z: 0,
      value: catalog[key].param?.value,
      temp: 22,
      mix: {},
      on: false,
    };
  }
  wire(ends, id) {
    if (this.subject !== 'phys') return;
    const prev = structuredClone(this.state);
    const wire = placeWire(this.state, ends, id);
    if (wire) this.remember(prev);
    return wire;
  }
  add(key, point) {
    if (key === 'wire') {
      const n = this.state.leads.length;
      const { x, z } = bounded(
        point || { x: ((n % 3) - 1) * 2.15, z: 1.6 - (Math.floor(n / 3) % 4) * 1.06 },
      );
      const cx = clamp(x, -2.9, 2.9);
      return this.wire([
        { x: cx - 0.73, z },
        { x: cx + 0.73, z },
      ]);
    }
    if (!shelves[this.subject].includes(key)) return;
    const p =
      this.subject === 'chem' && atOutlet(point) && vesselForTap(key) && !this.docked
        ? outlet
        : this.spot(point);
    if (!p) return;
    this.remember(structuredClone(this.state));
    const a = Object.assign(this.pickup(key), p);
    this.state.next++;
    this.state.items.push(a);
    return a;
  }
  get docked() {
    return this.subject === 'chem' ? this.state.items.find(atOutlet) : undefined;
  }
  dock(id) {
    const a = this.find(id);
    if (this.subject !== 'chem' || !a || !vesselForTap(a.key) || this.docked) return false;
    this.remember(structuredClone(this.state));
    Object.assign(a, outlet);
    return true;
  }
  undock() {
    const a = this.docked;
    if (!a) return false;
    const point = this.spot(undefined, a.id);
    if (!point) return false;
    this.remember(structuredClone(this.state));
    Object.assign(a, point);
    return true;
  }
  openTap() {
    const a = this.docked;
    if (!a) return;
    const capacity = catalog[a.key].capacity;
    if (volume(a) >= capacity - 1e-7) return;
    const previous = structuredClone(this.state);
    let running = true,
      started = false;
    return {
      close() {
        running = false;
      },
      // Keep the entire continuous pour as a single undo operation.
      advance: (ml) => {
        if (!running || this.docked !== a || !Number.isFinite(ml) || ml <= 0) return false;
        const space = capacity - volume(a);
        const value = Math.min(ml, space);
        if (value <= 0 || chemistry({ key: 'water', value }, a).run()) return false;
        if (!started) this.remember(previous);
        started = true;
        running = space - value > 1e-7;
        return running;
      },
    };
  }
  action(a, b) {
    if (!a || !b || a === b) return;
    return this.subject === 'chem'
      ? chemistry(a, b)
      : this.subject === 'phys'
        ? physical(a, b, this.state)
        : bioUse(a, b);
  }
  // Dropping a new instrument straight onto a model is a single gesture.
  putOn(key, target) {
    const a = this.pickup(key);
    const b = this.find(target);
    const op = this.action(a, b);
    if (this.subject === 'chem' || !op || device(a) || key === 'wire')
      return { error: tr('Mos buyumni tanlang.', 'Выберите подходящий предмет.') };
    const pos = this.spot();
    if (!pos) return { error: tr('Stolda joy yetmadi.', 'Освободите место на столе.') };
    const before = structuredClone(this.state);
    Object.assign(a, pos);
    this.state.items.push(a);
    this.state.next++;
    const error = this.apply(op, a, target);
    if (error) {
      this.state = before;
      return { error };
    }
    this.remember(before);
    return { item: a };
  }
  use(id, target) {
    const a = this.find(id),
      b = this.find(target);
    const op = this.action(a, b);
    if (!op) return tr('Bu juftlik ishlamaydi. Mos asbobni tanlang.', 'Эти предметы несовместимы.');
    const before = structuredClone(this.state);
    const error = this.apply(op, a, target);
    if (error) return error;
    this.remember(before);
  }
  apply(op, a, target) {
    const error = op.run();
    if (!error && a.target === target && (group(a) === 'factors' || a.key === 'heater')) {
      for (const other of this.state.items)
        if (other !== a && other.target === target && other.key === a.key) delete other.target;
    }
    return error;
  }
  change(id, command, arg) {
    const a = this.find(id);
    if (!a && command !== 'clear') return;
    if (a?.key === 'wire' && command !== 'clear') {
      if (command === 'remove') this.wire(null, id);
      return;
    }
    const prev = structuredClone(this.state);
    switch (command) {
      case 'clear':
        this.state = blank();
        break;
      case 'move': {
        const p = this.spot(arg, id);
        if (!p) return;
        Object.assign(a, p);
        if (this.subject !== 'chem') delete a.target;
        break;
      }
      case 'set': {
        const p = catalog[a.key].param;
        if (!p || !Number.isFinite(arg)) return;
        a.value = round(clamp(Math.round(arg / p.step) * p.step, p.min, p.max));
        const target = this.find(a.target);
        if (target && (a.key === 'heater' || group(a) === 'factors')) this.action(a, target)?.run();
        break;
      }
      case 'toggle':
        if (a.key !== 'switch') return;
        a.on = !a.on;
        break;
      case 'drain':
      case 'wash':
      case 'waste':
      case 'empty':
        if (command === 'empty') {
          if (a.key !== 'pipette') return;
        } else if (sinkAction(a) !== command || (command !== 'waste' && this.docked !== a)) return;
        if (command === 'waste') {
          this.state.waste ??= {};
          for (const [key, n] of Object.entries(a.mix))
            this.state.waste[key] = (this.state.waste[key] || 0) + n;
        }
        a.care = command === 'wash' ? 'washed' : 'drained';
        a.mix = {};
        a.stirred = false;
        a.temp = 22;
        break;
      case 'disconnect':
      case 'remove':
        if (device(a)) {
          // Fan out unplugged leads so they remain individually reachable.
          const loose = this.state.leads.flatMap((w) => w.ends.filter((p) => p.id == null));
          for (const lead of this.state.leads)
            for (const [i, p] of lead.ends.entries()) {
              if (p.id !== id) continue;
              const near = bounded({ x: a.x + p.side * 0.62, z: a.z + (a.z > 1 ? -0.95 : 0.95) });
              let best = near;
              let score = Infinity;
              for (let x = -3.6; x <= 3.61; x += 0.8)
                for (let z = -2.2; z <= 2.21; z += 0.88) {
                  const gap = Math.min(...loose.map((o) => Math.hypot(o.x - x, o.z - z)));
                  const blocked = this.state.items.some(
                    (item) => Math.hypot(item.x - x, item.z - z) < 0.98,
                  );
                  const loss =
                    Math.hypot(x - near.x, z - near.z) + (gap < 0.75 ? 100 : 0) + (blocked ? 10 : 0);
                  if (loss < score) {
                    score = loss;
                    best = { x, z };
                  }
                }
              loose.push(best);
              lead.ends[i] = best;
            }
          rebuild(this.state);
        }
        for (const item of this.state.items) if (item.target === id || item === a) delete item.target;
        if (command === 'remove') this.state.items = this.state.items.filter((i) => i !== a);
        break;
      case 'unwire': {
        if (!this.state.edges[arg]?.includes(id)) return;
        placeWire(this.state, null, this.state.leads.filter(connected)[arg].id);
        break;
      }
      default:
        return;
    }
    this.remember(prev);
  }
  undo() {
    if (this.undoStack.length) this.state = this.undoStack.pop();
  }
}
