/** Геометрия карты: где стоят портреты. Чистые функции без браузера. */
import type { Graph } from './graph';
import type { Orbit } from './parts';

export interface Spot { x: number; y: number; deg: number; r: number }
export interface Ring {
  size: number;
  c: number;
  /** Радиус героя в центре. */
  big: number;
  names: boolean;
  /** Подписи под портретами, а не по лучам. */
  flat: boolean;
  spots: Record<string, Spot>;
}

export function polar(r: number, deg: number, c: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [c + r * Math.cos(a), c + r * Math.sin(a)];
}

const spot = (r: number, deg: number, c: number, size: number): Spot => {
  const [x, y] = polar(r, deg, c);
  return { x, y, deg, r: size };
};

/** Все герои по кругу, между группами небольшой просвет; главная команда наверху. */
export function circle(graph: Graph, core: string): Ring {
  const at: Record<string, number> = {};
  let slots = 0;
  let prev = '';
  for (const p of graph.people.values()) {
    if (prev && p.group !== prev) slots++;
    prev = p.group;
    at[p.id] = slots++;
  }
  slots++;
  const first = graph.cast.people.filter((p) => p.group === core).length;
  const start = -90 - (((first - 1) / 2) * 360) / slots;
  return { size: 1000, c: 500, big: 88, names: true, flat: false, spots: Object.fromEntries(graph.ids.map((id) => [id, spot(372, start + (at[id]! * 360) / slots, 500, 25)])) };
}

/** Кольца вокруг луны: внутри команда, снаружи остальные. */
export function orbits(rings: Orbit[]): Ring {
  const spots: Record<string, Spot> = {};
  for (const o of rings) o.ids.forEach((id, i) => { spots[id] = spot(o.r, o.from + (i * 360) / o.ids.length, 500, o.size); });
  return { size: 1000, c: 500, big: 104, names: true, flat: true, spots };
}

/** Телефон: выбранный герой и только те, с кем он связан. */
export function few(ids: string[]): Ring {
  const one = ids.length <= 14;
  const outer = one ? ids.length : Math.ceil(ids.length * 0.62);
  const spots: Record<string, Spot> = {};
  ids.forEach((id, i) => {
    const out = i < outer;
    const n = out ? outer : ids.length - outer;
    const k = out ? i : i - outer;
    spots[id] = spot(one ? 152 : out ? 174 : 116, -90 + ((k + (out ? 0 : 0.5)) * 360) / n, 200, one ? 24 : 18);
  });
  return { size: 400, c: 200, big: one ? 52 : 46, names: one, flat: true, spots };
}

/** Рваная вспышка: длинные и короткие лучи чередуются, рисунок всегда один и тот же. */
export function burst(inner: number, outer: number, rays: number, c: number, turn = 0): string {
  return Array.from({ length: rays * 2 }, (_, i) => {
    const r = i % 2 ? inner : inner + (outer - inner) * [1, 0.35, 0.7, 0.2, 0.85, 0.45][(i / 2) % 6]!;
    return polar(r, turn + (i * 180) / rays, c).map((v) => v.toFixed(0)).join();
  }).join(' ');
}
/** Пятиконечная звезда. */
export const star = (r: number, c: number): string => Array.from({ length: 10 }, (_, i) => polar(i % 2 ? r / 2 : r, -90 + i * 36, c).map((v) => v.toFixed(0)).join()).join(' ');

/** Линия между двумя портретами, слегка притянутая к центру. */
export function chord(a: Spot, b: Spot, c: number): string {
  const pull = (u: number, v: number) => c + ((u + v) / 2 - c) * 0.28;
  const f = (n: number) => n.toFixed(1);
  return `M${f(a.x)} ${f(a.y)}Q${f(pull(a.x, b.x))} ${f(pull(a.y, b.y))} ${f(b.x)} ${f(b.y)}`;
}

/** Рваный край чёрного диска P5X. */
export const tornDisc = (r: number, c: number): string =>
  Array.from({ length: 40 }, (_, j) => polar(r * (1 - [0, 0.035, 0.01, 0.05, 0.02][(j * 3) % 5]!), j * 9, c).map((n) => n.toFixed(1)).join(',')).join(' ');
