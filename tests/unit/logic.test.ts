import { describe, expect, it } from 'vitest';
import { Graph, pairSlug } from '~/lib/graph';
import { circle, few, orbits } from '~/lib/layout';
import { PARTS } from '~/lib/parts';
import { rank } from '~/lib/quiz';
import { fromHash } from '~/lib/redirect';
import { ending, line, maxPoints, trait, verdict } from '~/lib/romance';
import type { Cast, Rank } from '~/lib/schema';
import { birthday, daysLeft, fold, length, plural, snippet } from '~/lib/text';

const person = (id: string, group = 'g') => ({ id, name: id, short: id, en: id, code: '', age: '', group, about: id });
const cast = {
  groups: { g: { name: 'Г' } },
  linkTypes: { friend: { name: 'Друзья', color: '#fff' }, what: { name: 'Другая история', color: '#000' } },
  people: ['a', 'b', 'c', 'd', 'e'].map((x) => person(x)),
  links: [
    { a: 'a', b: 'b', type: 'friend', roleB: 'друг', roleA: 'сосед', text: '1' },
    { a: 'b', b: 'c', type: 'friend', roleB: 'сестра', roleA: 'брат', text: '2' },
    { a: 'a', b: 'c', type: 'friend', roleB: 'тайна', roleA: 'тайна', text: '3', spoiler: true },
    { a: 'a', b: 'd', type: 'what', roleB: 'двойник', roleA: 'двойник', text: '4' },
  ],
  romance: [],
} as unknown as Cast;

describe('связи', () => {
  const g = new Graph(cast);
  it('роли разворачиваются от лица выбранного героя', () => {
    expect(g.ties('a', false)[0]).toMatchObject({ id: 'b', role: 'друг', back: 'сосед' });
    expect(g.ties('b', false)[0]).toMatchObject({ id: 'a', role: 'сосед', back: 'друг' });
  });
  it('спойлер скрыт, но посчитан', () => {
    expect(g.ties('a', false).map((l) => l.id)).toEqual(['b', 'd']);
    expect(g.hidden('a')).toBe(1);
  });
  it('цепочка короче со спойлерами, «другая история» в неё не входит', () => {
    expect(g.path('a', 'c', false)).toEqual(['a', 'b', 'c']);
    expect(g.path('a', 'c', true)).toEqual(['a', 'c']);
    expect(g.path('a', 'd', true)).toBeNull();
    expect(g.path('a', 'e', true)).toBeNull();
  });
  it('адрес пары не зависит от порядка', () => expect(pairSlug('riko', 'motoha')).toBe(pairSlug('motoha', 'riko')));
});

describe('расстановка на карте', () => {
  const inside = (r: ReturnType<typeof few>) => Object.values(r.spots).every((s) => s.x - s.r >= 0 && s.y - s.r >= 0 && s.x + s.r <= r.size && s.y + s.r <= r.size);
  const apart = (r: ReturnType<typeof few>) => {
    const l = Object.values(r.spots);
    return l.every((a, i) => l.slice(i + 1).every((b) => Math.hypot(a.x - b.x, a.y - b.y) >= a.r + b.r));
  };
  it('портреты не вылезают за край и не налезают друг на друга', () => {
    const many = { ...cast, people: Array.from({ length: 41 }, (_, i) => person(`p${i}`, i < 7 ? 'thieves' : i < 30 ? 'x' : 'y')) } as Cast;
    for (const r of [circle(new Graph(many), 'thieves'), orbits(PARTS.p3.orbits!), orbits(PARTS.p4.orbits!), orbits(PARTS.p5.orbits!), ...[1, 5, 14, 15, 28].map((n) => few(Array.from({ length: n }, (_, i) => `x${i}`)))]) {
      expect(inside(r)).toBe(true);
      expect(apart(r)).toBe(true);
    }
  });
});

describe('старые ссылки', () => {
  it.each([
    ['#/hero/motoha', '/p5x/hero/motoha/'],
    ['#/map/motoha/riko', '/p5x/#motoha/riko'],
    ['#/map', '/p5x/'],
    ['#/pair/riko/motoha', '/p5x/pair/motoha-riko/'],
    ['#/story/3', '/p5x/story/#ch3'],
    ['#/romance/runa', '/p5x/romance/runa/'],
    ['#/fun/test', '/p5x/fun/test/'],
    ['#/heroes', '/p5x/heroes/'],
    ['#/что-то', '/p5x/'],
  ])('%s → %s', (from, to) => expect(fromHash(from)).toBe(to));
  it('обычный якорь не трогаем', () => expect(fromHash('#main')).toBeNull());
  it('чужой адрес подставить нельзя', () => expect(fromHash('#/hero/..%2f..//evil.com')).toMatch(/^\/p5x\/hero\/[a-z0-9]+\/$/i));
});

describe('романы и тест', () => {
  const ranks = [
    { rank: 1, title: '1', text: '1', opts: [{ text: 'а', en: 'a', points: 3 }, { text: 'б', en: 'b', points: 5 }] },
    { rank: 15, title: '15', text: '15', route: { q: '?', soul: { text: 'люблю', en: 'love' }, soulText: 'вместе' } },
  ] as unknown as Rank[];
  it('считает лучший результат', () => expect(maxPoints(ranks)).toBe(5));
  it('честно говорит, если точной фразы нет', () => {
    expect(line(ranks[1]!, 'soul')).toEqual({ text: 'люблю', en: 'love' });
    expect(line(ranks[1]!, 'friend').en).toBe('');
    expect(ending(ranks[1]!, 'soul')).toBe('вместе');
  });
  it('итог зависит от доли очков', () => expect(new Set([verdict(5, 5, 'Х'), verdict(9, 10, 'Х'), verdict(1, 10, 'Х')]).size).toBe(3));
  it('черта пишется без английского', () => expect(trait('Доброта (Kindness)')).toBe('доброта'));
  it('при равенстве очков порядок не прыгает', () => expect(rank([{ b: 1, c: 1 }, { c: 0 }], ['a', 'b', 'c'])).toEqual(['b', 'c', 'a']));
});

describe('текст', () => {
  it('склонения', () => expect([1, 2, 5, 11, 21, 112].map((n) => plural(n, 'герой', 'героя', 'героев'))).toEqual(['1 герой', '2 героя', '5 героев', '11 героев', '21 герой', '112 героев']));
  it('поиск не различает «ё» и регистр', () => expect(fold(' Сёки ')).toBe(fold('секи')));
  it('дни рождения', () => {
    expect(birthday('10 апреля, Овен')).toEqual({ day: 10, month: 3, sign: 'Овен' });
    expect(birthday('Неизвестен')).toBeNull();
    expect(daysLeft({ day: 5, month: 0 }, new Date(2026, 11, 31, 23))).toBe(5);
    expect(daysLeft({ day: 31, month: 11 }, new Date(2026, 11, 31))).toBe(0);
  });
  it('описание не рвёт слово', () => {
    const s = snippet('слово '.repeat(60));
    expect(s.length).toBeLessThanOrEqual(160);
    expect(s).toMatch(/слово…$/);
  });
});

describe('песни', () => {
  it('длина читается по-русски', () => {
    expect([length(208), length(3600), length(5250), length(147)]).toEqual(['3:28', '1 ч', '1 ч 27 мин', '2:27']);
  });
});
