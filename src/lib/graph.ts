/** Связи между персонажами. Чистые функции: ими пользуются и сборка, и карта в браузере. */
import type { Cast, Person } from './schema';

export interface Tie {
  id: string;
  type: string;
  /** Кто этот человек для выбранного героя. */
  role: string;
  /** Кто выбранный герой для него. */
  back: string;
  text: string;
  spoiler: boolean;
}

export class Graph {
  readonly ids: string[];
  readonly people: Map<string, Person>;

  constructor(readonly cast: Cast) {
    this.people = new Map(cast.people.map((p) => [p.id, p]));
    this.ids = [...this.people.keys()];
  }

  has(id: string | undefined | null): id is string {
    return !!id && this.people.has(id);
  }

  person(id: string): Person {
    const p = this.people.get(id);
    if (!p) throw new Error(`Нет персонажа ${id}`);
    return p;
  }

  /** Все видимые связи героя, развёрнутые от его лица. */
  ties(id: string, spoilers: boolean): Tie[] {
    return this.cast.links
      .filter((l) => (l.a === id || l.b === id) && (!l.spoiler || spoilers))
      .map((l) => {
        const mine = l.a === id;
        return { id: mine ? l.b : l.a, type: l.type, role: mine ? l.roleB : l.roleA, back: mine ? l.roleA : l.roleB, text: l.text, spoiler: !!l.spoiler };
      });
  }

  between(a: string, b: string, spoilers: boolean): Tie[] {
    return this.ties(a, spoilers).filter((l) => l.id === b);
  }

  hidden(id: string): number {
    return this.cast.links.filter((l) => l.spoiler && (l.a === id || l.b === id)).length;
  }

  /** Кратчайшая цепочка знакомств. «Другая история» (what) к сюжету не относится. */
  path(a: string, b: string, spoilers: boolean): string[] | null {
    const from = new Map<string, string | null>([[a, null]]);
    const queue = [a];
    for (let x = queue.shift(); x !== undefined; x = queue.shift()) {
      if (x === b) {
        const out: string[] = [];
        for (let y: string | null | undefined = x; y; y = from.get(y)) out.unshift(y);
        return out;
      }
      for (const l of this.ties(x, spoilers)) {
        if (l.type === 'what' || from.has(l.id)) continue;
        from.set(l.id, x);
        queue.push(l.id);
      }
    }
    return null;
  }
}

/** Адрес пары не зависит от порядка имён. */
export const pairSlug = (a: string, b: string): string => [a, b].sort().join('-');
