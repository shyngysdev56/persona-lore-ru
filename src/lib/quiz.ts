export type Points = Record<string, number>;

/** Герои по убыванию очков; при равенстве остаётся порядок списка. */
export function rank(log: Points[], ids: string[]): string[] {
  const sum = (id: string) => log.reduce((n, p) => n + (p[id] ?? 0), 0);
  return [...ids].sort((a, b) => sum(b) - sum(a));
}
