/** Пройденные ранги и избранные героини. Живут только в этом браузере. */
import { read, write } from './prefs.svelte';

const KEY = 'p5x-romance';
export const love = $state<{ fav: string[]; done: Record<string, number[]> }>({ fav: [], done: {} });

export function load(): void {
  try {
    const m: unknown = JSON.parse(read(KEY) ?? '{}');
    if (!m || typeof m !== 'object') return;
    const { fav, done } = m as { fav?: unknown; done?: unknown };
    love.fav = Array.isArray(fav) ? fav.filter((x) => typeof x === 'string') : [];
    love.done = done && typeof done === 'object' ? Object.fromEntries(Object.entries(done).filter(([, v]) => Array.isArray(v))) : {};
  } catch {
    /* Запись испорчена: начинаем с чистой. */
  }
}
const save = () => write(KEY, JSON.stringify(love));

export function toggleFav(id: string): void {
  love.fav = love.fav.includes(id) ? love.fav.filter((x) => x !== id) : [...love.fav, id];
  save();
}
export function toggleRank(id: string, rank: number): void {
  const now = love.done[id] ?? [];
  const next = now.includes(rank) ? now.filter((r) => r !== rank) : [...now, rank].sort((a, b) => a - b);
  if (next.length) love.done[id] = next;
  else delete love.done[id];
  save();
}
export function reset(id: string): void {
  delete love.done[id];
  save();
}
