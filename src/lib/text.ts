import { EN, LOCALE } from './lang';

export function plural(n: number, one: string, few: string, many: string): string {
  if (EN) return `${n} ${n === 1 ? one : many}`;
  const d = n % 10;
  const h = n % 100;
  return `${n} ${d === 1 && h !== 11 ? one : d > 1 && d < 5 && (h < 12 || h > 14) ? few : many}`;
}

/** Для поиска: без регистра и без разницы между «е» и «ё». */
export const fold = (s: string): string => s.trim().toLowerCase().replace(/ё/g, 'е');

export const yen = (n: number): string => (EN ? `¥${n.toLocaleString(LOCALE)}` : `${n.toLocaleString(LOCALE)}\u00a0¥`);

export const MONTHS = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

export interface Birthday {
  day: number;
  month: number;
  sign: string;
}

export function birthday(value: string | undefined): Birthday | null {
  const m = value && /^(\d+) ([^\s,]+)(?:, (.+))?/.exec(value);
  if (!m) return null;
  const month = MONTHS.indexOf(m[2] ?? '');
  return month < 0 ? null : { day: Number(m[1]), month, sign: m[3] ?? '' };
}

/** Сколько дней до ближайшего такого числа. */
export function daysLeft(b: Pick<Birthday, 'day' | 'month'>, now: Date): number {
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  let next = Date.UTC(now.getFullYear(), b.month, b.day);
  if (next < today) next = Date.UTC(now.getFullYear() + 1, b.month, b.day);
  return Math.round((next - today) / 864e5);
}

/** Описание для поиска: не длиннее 160 знаков, без обрыва слова. */
export function snippet(s: string, max = 160): string {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[\s,.:;—-]+$/, '')}…`;
}

/** Длина песни: 3:28 или 1 ч 27 мин. */
export function length(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h ? (m ? `${h} ч ${m} мин` : `${h} ч`) : `${m}:${String(sec % 60).padStart(2, '0')}`;
}
