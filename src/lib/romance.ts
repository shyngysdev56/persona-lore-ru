/** Правила «Пройти историю»: очки, развилка, итог. */
import type { Rank } from './schema';

export type Route = 'friend' | 'soul';
export const best = (r: Rank): number => Math.max(0, ...(r.opts ?? []).map((o) => o.points));
export const maxPoints = (ranks: Rank[]): number => ranks.reduce((n, r) => n + best(r), 0);

/** Реплика выбора. Если точной фразы нет в источниках, честно говорим об этом. */
export function line(r: Rank, k: Route): { text: string; en: string } {
  return r.route?.[k] ?? { text: k === 'soul' ? 'Выбрать роман' : 'Остаться друзьями', en: '' };
}
export function ending(r: Rank, k: Route): string {
  const own = k === 'soul' ? r.route?.soulText : r.route?.friendText;
  return own ?? (k === 'soul' ? 'Вы становитесь «родственными душами».' : 'Вы остаётесь близкими друзьями.');
}
export function verdict(points: number, max: number, name: string): string {
  const part = max ? points / max : 1;
  if (part === 1) return `Все ответы лучшие. ${name} точно знает, что вы её понимаете.`;
  return part >= 0.85 ? 'Вы почти всегда находили нужные слова.' : 'Иногда вы говорили невпопад, но до конца дошли вместе.';
}
/** «Доброта (Kindness)» → «доброта». */
export const trait = (stat: string): string => (stat.split(' (')[0] ?? stat).toLowerCase();
