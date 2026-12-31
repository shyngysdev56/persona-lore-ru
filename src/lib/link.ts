/** Правила романа по связи арканы: какие сцены увидит игрок с такими ответами. */
import type { LinkTalk, SocialLink } from './schema';

export interface Path {
  /** Был романтический ответ. */
  flag: boolean;
  route: 'soul' | 'friend' | null;
}
export interface Place {
  rank: number;
  /** −1 — в сцене нет выбора. */
  talk: number;
}
type When = LinkTalk['when'];

export const start = (): Path => ({ flag: false, route: null });
export const best = (t: LinkTalk): number => Math.max(...t.opts.map((o) => o.points[0]));

export function fits(when: When, p: Path): boolean {
  switch (when) {
    case 'flag':
      return p.flag;
    case 'noflag':
      return !p.flag;
    case 'soul':
      return p.route === 'soul';
    case 'friend':
      return p.route !== 'soul';
    default:
      return true;
  }
}

/** Следующая сцена или null, если история закончилась. Без аргумента at — первая. */
export function next(link: SocialLink, p: Path, at?: Place): Place | null {
  let rank = at?.rank ?? 0;
  let talk = at ? at.talk + 1 : 0;
  for (; rank < link.ranks.length; rank++, talk = 0) {
    const r = link.ranks[rank]!;
    if (!fits(r.when, p)) continue;
    const talks = r.talks ?? [];
    if (!talks.length && talk === 0 && at?.rank !== rank) return { rank, talk: -1 };
    for (; talk < talks.length; talk++) if (fits(talks[talk]!.when, p)) return { rank, talk };
  }
  return null;
}

export const step = (p: Path, mark: LinkTalk['opts'][number]['mark']): Path =>
  mark === 'flag' ? { ...p, flag: true } : mark === 'soul' || mark === 'friend' ? { ...p, route: mark } : p;

export const steps = (link: SocialLink): number => new Set(link.ranks.map((r) => r.rank)).size;
