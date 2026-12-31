import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as schema from '~/lib/schema';
import { Graph } from '~/lib/graph';
import { offer } from '~/lib/gifts';
import { looks } from '~/lib/images';
import { next, start, step } from '~/lib/link';
import { PARTS } from '~/lib/parts';
import { birthday } from '~/lib/text';

const json = (p: string): unknown => JSON.parse(readFileSync(`src/content/${p}`, 'utf8'));
const pic = (src: string) => ['webp', 'avif'].filter((x) => !existsSync(`public${src}.${x}`)).map((x) => `${src}.${x}`);

for (const id of ['p5x', 'p3', 'p4', 'p5'] as const) {
  const part = PARTS[id];
  const graph = new Graph(schema.cast.parse(json(`${id}/cast.json`)));
  const files = readdirSync(`src/content/${id}/heroes`).map((f) => f.replace('.json', ''));
  const story = existsSync(`src/content/${id}/story.json`) ? schema.story.parse(json(`${id}/story.json`)) : null;

  describe(`данные ${id}`, () => {
    it('каждая связь ведёт к известным героям и не повторяется (открытая и спойлерная версии — разные)', () => {
      const seen = new Set<string>();
      for (const l of graph.cast.links) {
        expect(graph.has(l.a) && graph.has(l.b) && l.a !== l.b, `${l.a} — ${l.b}`).toBe(true);
        expect(graph.cast.linkTypes, `${l.a} — ${l.b}`).toHaveProperty(l.type);
        const key = [l.a, l.b].sort().join() + l.type + (l.spoiler ? ' (спойлер)' : '');
        expect(seen.has(key), `повтор ${key}`).toBe(false);
        seen.add(key);
      }
    });
    it('у каждого персонажа есть страница и портреты', () => {
      expect([...files].sort()).toEqual([...graph.ids].sort());
      const missing = graph.ids.flatMap((x) => ['face', 'face-s', ...(part.bust ? ['bust'] : [])].flatMap((d) => pic(`${part.img}${d}/${x}`)));
      expect(missing).toEqual([]);
    });
    it.each(files)('страница %s заполнена верно', (x) => {
      const h = schema.hero.parse(json(`${id}/heroes/${x}.json`));
      const p = graph.person(x);
      expect([...h.album.flatMap((a) => [...pic(`${part.img}album/${a.file}`), ...pic(`${part.img}thumb/${a.file}`)]), ...pic(`${part.img}hero/${x}`), ...(looks(p, h) ? pic(`${part.img}hero/${x}${part.alt}`) : [])]).toEqual([]);
      expect(h.sources.length).toBeGreaterThan(0);
      const born = h.facts.find((f) => f.label === 'День рождения')?.value;
      if (born && !/^(Неизвестен|Не)/.test(born)) expect(birthday(born), born).not.toBeNull();
    });
    it('сюжет ссылается только на известных героев', () => {
      for (const c of story?.chapters ?? []) for (const x of [c.pic, ...c.who, ...c.facts.flatMap((f) => f.people ?? [])]) expect(graph.has(x), `${c.title}: ${x}`).toBe(true);
    });
  });
}

describe.each(['p3', 'p4', 'p5'] as const)('романы %s', (id) => {
  const cast = schema.cast.parse(json(`${id}/cast.json`));
  const girls = readdirSync(`src/content/${id}/heroes`).map((f) => f.replace('.json', '')).flatMap((x) => {
    const { link } = schema.hero.parse(json(`${id}/heroes/${x}.json`));
    return link ? [{ x, link }] : [];
  });
  it('список героинь совпадает с описанными романами', () => {
    expect(cast.romance.map((r) => r.id).sort()).toEqual(girls.map((g) => g.x).sort());
  });
  it.each(girls)('$x: все ранги на месте, оба финала достижимы', ({ link }) => {
    if (!link.ranks.length) { expect(link.outings).toHaveLength(5); return; }
    expect([...new Set(link.ranks.map((r) => r.rank))]).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const walk = (love: boolean) => {
      let path = start();
      const seen: number[] = [];
      for (let at = next(link, path); at; at = next(link, path, at)) {
        const r = link.ranks[at.rank]!;
        if (seen.at(-1) !== r.rank) seen.push(r.rank);
        const opts = r.talks?.[at.talk]?.opts ?? [];
        path = step(path, (opts.find((o) => (love ? o.mark === 'flag' || o.mark === 'soul' : !o.mark || o.mark === 'friend')) ?? opts[0])?.mark);
      }
      return { route: path.route, seen };
    };
    const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(walk(true)).toEqual({ route: 'soul', seen: ten });
    expect(walk(false).route).not.toBe('soul');
    expect(walk(false).seen).toEqual(ten);
    for (const r of link.ranks) for (const t of r.talks ?? []) for (const o of t.opts) expect(o.points[0], o.en).toBeGreaterThanOrEqual(o.points[1]);
  });
});

describe('музыка и LOFI', () => {
  const songs = schema.music.parse(json('music.json')).parts.flatMap((p) => p.tracks);
  it('у каждой песни есть свой файл, лишних файлов нет', () => {
    expect(new Set(songs.map((t) => t.id)).size).toBe(songs.length);
    expect(readdirSync('public/music').sort()).toEqual(songs.map((t) => `${t.id}.mp3`).sort());
  });
  it('по три сцены на часть; герой, песня и картинка на месте, подпись та же, что на карте', () => {
    const { scenes } = schema.lofi.parse(json('lofi.json'));
    expect(scenes.map((s) => s.part)).toEqual(['p3', 'p4', 'p5', 'p5x'].flatMap((p) => [p, p, p]));
    for (const s of scenes) {
      const who = schema.cast.parse(json(`${s.part}/cast.json`)).people.find((p) => p.id === s.hero);
      expect([s.id, s.name, s.en]).toEqual([`${s.part}-${s.hero}`, who?.name, who?.en]);
      expect(songs.some((t) => t.id === s.song), s.song).toBe(true);
      for (const f of ['.avif', '.webp', '-t.webp']) expect(existsSync(`public/img/lofi/${s.id}${f}`), s.id + f).toBe(true);
    }
  });
});

describe('пары, подарки, тест P5X', () => {
  const graph = new Graph(schema.cast.parse(json('p5x/cast.json')));
  const story = schema.story.parse(json('p5x/story.json'));
  const shops = schema.shops.parse(json('p5x/shops.json'));

  it('у каждой описанной пары есть связь и верные главы', () => {
    for (const p of schema.pairs.parse(json('p5x/pairs.json'))) {
      expect(graph.between(p.a, p.b, true).length, `${p.a} — ${p.b}`).toBeGreaterThan(0);
      for (const w of p.when) expect(w.chapter === undefined ? !!w.place : !!story.chapters[w.chapter], `${p.a} — ${p.b}`).toBe(true);
    }
  });
  it('у каждой героини из списка романов есть роман, и наоборот', () => {
    const have = graph.ids.filter((x) => schema.hero.parse(json(`p5x/heroes/${x}.json`)).synergy);
    expect(graph.cast.romance.map((r) => r.id).sort()).toEqual(have.sort());
  });
  it('цена и магазин подарка собираются без ошибок', () => {
    for (const x of graph.ids) {
      const h = schema.hero.parse(json(`p5x/heroes/${x}.json`));
      for (const g of [...(h.synergy?.gifts ?? []), ...(h.bond?.gifts ?? [])]) expect(offer(g, shops).places.length).toBeGreaterThan(0);
    }
  });
  it('в тесте можно получить каждого из воров', () => {
    const q = schema.quiz.parse(json('p5x/quiz.json'));
    const got = new Set(q.questions.flatMap((x) => x.answers.flatMap((a) => Object.keys(a.points))));
    expect([...got].sort()).toEqual(Object.keys(q.who).sort());
  });
});
