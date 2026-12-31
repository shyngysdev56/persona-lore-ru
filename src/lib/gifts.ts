/** Где купить подарок и сколько он стоит. Считается при сборке, в браузер уходят готовые строки. */
import type { Gift, Shops } from './schema';
import { LOCALE } from './lang';
import { yen } from './text';

export interface Offer extends Gift {
  cost: string;
  costNote: string;
  places: string[];
  placeNote: string;
  /** Известно ли, где взять. */
  known: boolean;
}

export function offer(g: Gift, s: Shops): Offer {
  const key = s.alias[g.en.toLowerCase()] ?? g.en.toLowerCase();
  const buy = s.goods[key];
  const craft = s.craft[key];
  if (buy) {
    return {
      ...g,
      known: true,
      cost: yen(buy.price),
      costNote: buy.arcade ? `в игровом зале ${buy.arcade.toLocaleString(LOCALE)} очков` : '',
      places: buy.shops.map((k) => {
        const shop = s.shops[k];
        if (!shop) throw new Error(`${g.en}: нет магазина ${k}`);
        return [shop.city, shop.name].filter(Boolean).join(', ');
      }),
      placeNote: `${buy.weekly === 1 ? 'одна штука' : `до ${buy.weekly} штук`} в неделю`,
    };
  }
  if (craft) return { ...g, known: true, cost: `≈ ${yen(craft.price)}`, costNote: 'за материалы', places: ['Сделать самому'], placeNote: craft.recipe };
  return { ...g, known: false, cost: g.price ? yen(g.price) : 'не указана', costNote: '', places: ['нет данных'], placeNote: '' };
}
