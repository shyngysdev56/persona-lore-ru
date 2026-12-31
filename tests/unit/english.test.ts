import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dictionary, isRu, links, source, SRC, walk } from '~/i18n/core.mjs';
import * as schema from '~/lib/schema';

const dict = dictionary() as Record<string, string>;
const lost = new Set<string>();
const used = new Set<string>();
const say = (text: string) => {
  used.add(text);
  if (dict[text] === undefined) lost.add(text);
  return dict[text] ?? text;
};
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, 'utf8');
const files = (mask: string) => fs.globSync(mask, { cwd: SRC }).map((f) => f.replaceAll('\\', '/'));

describe('английская версия', () => {
  const code = files('**/*.{astro,svelte,ts}');
  const data = Object.fromEntries(files('content/**/*.json').map((f) => [f.slice(8), walk(JSON.parse(read(f)), say)]));
  for (const f of code) source(read(f), say);

  it('у каждой русской строки сайта есть перевод', () => expect([...lost]).toEqual([]));
  it('в словаре нет строк, которых уже нет на сайте', () => expect(Object.keys(dict).filter((k) => !used.has(k))).toEqual([]));
  it('в переводах не осталось русских букв и пустых строк', () => expect(Object.entries(dict).filter(([, v]) => !v.trim() || isRu(v))).toEqual([]));
  it('одна строка переведена одинаково во всех словарях', () => {
    const seen = new Map<string, string>();
    const clash: string[] = [];
    for (const f of files('i18n/en/*.json')) for (const [k, v] of Object.entries(JSON.parse(read(f)) as Record<string, string>)) {
      if (seen.has(k) && seen.get(k) !== v) clash.push(`${f}: ${k}`);
      seen.set(k, v);
    }
    expect(clash).toEqual([]);
  });
  it('переведённые данные проходят ту же схему', () => {
    for (const [f, v] of Object.entries(data)) {
      const kind = f.includes('/heroes/') ? schema.hero : { cast: schema.cast, story: schema.story, pairs: schema.pairs, shops: schema.shops, music: schema.music, lofi: schema.lofi, quiz: schema.quiz }[f.split('/').pop()!.replace('.json', '')];
      if (!kind) throw new Error(`${f}: нет схемы`);
      expect(kind.safeParse(v).error?.issues ?? [], f).toEqual([]);
    }
  });
  it('внутренние ссылки ведут в /en, картинки остаются общими', () => {
    expect(links(`<a href="/p3/hero/yukari/">`)).toBe(`<a href="/en/p3/hero/yukari/">`);
    expect(links('`/p5x/#${a}`')).toBe('`/en/p5x/#${a}`');
    expect(links(`'/img/p3/face/igor.webp'`)).toBe(`'/img/p3/face/igor.webp'`);
  });
});
