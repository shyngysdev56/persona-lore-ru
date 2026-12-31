/** Размеры картинок для сборки. Список обновляет npm run images. */
import sizes from '~/assets/images.json';
import type { Hero, Person } from './schema';
import type { Part } from './parts';

const table = sizes as unknown as Record<string, [number, number]>;

/** Размер по адресу без расширения: /img/hero/motoha. Нет картинки — сборка останавливается. */
export function size(src: string): { width: number; height: number } {
  const s = table[src];
  if (!s) throw new Error(`Нет картинки public${src}.webp. Если она новая, запустите npm run images.`);
  return { width: s[0], height: s[1] };
}

/** Широкие портреты прижимаем к низу рамки, а не подвешиваем сверху. */
export function fit(src: string): string {
  const { width, height } = size(src);
  return [width > height * 0.9 && 'low', width > height * 2 && 'wide'].filter(Boolean).join(' ');
}

/** Подписи обликов героя или false, если облик один. */
export function looks(p: Person, h: Hero): [string, string] | false {
  return h.alt === undefined ? (p.code ? ['В жизни', p.code] : false) : h.alt;
}

/** Парадный портрет: в костюме, если он есть. */
export const portrait = (part: Part, p: Person, h: Hero): string => `${part.img}hero/${p.id}${looks(p, h) ? part.alt : ''}`;
