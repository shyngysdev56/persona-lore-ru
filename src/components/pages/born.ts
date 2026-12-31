import { GRAPH, heroes } from '~/lib/data';
import { birthday } from '~/lib/text';

/** Дни рождения всех героев P5X по порядку и те, у кого дата неизвестна. */
export function birthdays() {
  const all = heroes('p5x');
  const list = [...all].map(([id, h]) => ({ id, short: GRAPH.p5x.person(id).short, date: birthday(h.facts.find((f) => f.label === 'День рождения')?.value) }));
  return {
    born: list.flatMap(({ id, short, date }) => (date ? [{ id, short, ...date }] : [])).sort((a, b) => a.month - b.month || a.day - b.day),
    unknown: list.filter((x) => !x.date).map((x) => x.short),
  };
}
