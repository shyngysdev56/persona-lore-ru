/** Данные частей для сборки: проверены схемой, в браузер отсюда ничего не уходит. */
import p5xCast from '~/content/p5x/cast.json';
import p3Cast from '~/content/p3/cast.json';
import p4Cast from '~/content/p4/cast.json';
import p5Cast from '~/content/p5/cast.json';
import p5xStory from '~/content/p5x/story.json';
import p3Story from '~/content/p3/story.json';
import p4Story from '~/content/p4/story.json';
import p5Story from '~/content/p5/story.json';
import p5xPairs from '~/content/p5x/pairs.json';
import p5xShops from '~/content/p5x/shops.json';
import * as schema from './schema';
import { Graph } from './graph';
import type { Hero, PartId, Story } from './schema';

export const GRAPH: Record<PartId, Graph> = {
  p5x: new Graph(schema.cast.parse(p5xCast)),
  p3: new Graph(schema.cast.parse(p3Cast)),
  p4: new Graph(schema.cast.parse(p4Cast)),
  p5: new Graph(schema.cast.parse(p5Cast)),
};
export const STORY: Partial<Record<PartId, Story>> = { p5x: schema.story.parse(p5xStory), p3: schema.story.parse(p3Story), p4: schema.story.parse(p4Story), p5: schema.story.parse(p5Story) };
export const PAIRS = schema.pairs.parse(p5xPairs);
export const SHOPS = schema.shops.parse(p5xShops);

/** Страницы героев. Ключ: p5x/motoha, p3/makoto, p4/yu, p5/joker. */
const HEROES = new Map(Object.entries(import.meta.glob<unknown>('../content/*/heroes/*.json', { eager: true, import: 'default' })).map(([file, data]) => {
  const id = file.replace('../content/', '').replace('/heroes/', '/').replace('.json', '');
  const r = schema.hero.safeParse(data);
  if (!r.success) throw new Error(`Ошибка в данных героя ${id}: ${r.error.message}`);
  return [id, r.data];
}));

/** Герои части с готовыми страницами, в порядке списка персонажей. */
export function heroes(part: PartId): Map<string, Hero> {
  const all = new Map([...HEROES].filter(([id]) => id.startsWith(`${part}/`)).map(([id, h]) => [id.slice(part.length + 1), h]));
  for (const id of all.keys()) GRAPH[part].person(id);
  return new Map(GRAPH[part].ids.filter((id) => all.has(id)).map((id) => [id, all.get(id)!]));
}
