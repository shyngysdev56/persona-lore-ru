/** Старые ссылки вида /#/hero/motoha ведут на новые страницы. */
import { pairSlug } from './graph';

export function fromHash(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  const [page = '', a = '', b = ''] = hash.slice(2).split('/').map((x) => x.replace(/[^a-z0-9]/gi, ''));
  const base = '/p5x/';
  switch (page) {
    case 'map':
      return a ? `${base}#${a}${b ? `/${b}` : ''}` : base;
    case 'hero':
      return a ? `${base}hero/${a}/` : `${base}heroes/`;
    case 'story':
      return a ? `${base}story/#ch${a}` : `${base}story/`;
    case 'pair':
      return a && b ? `${base}pair/${pairSlug(a, b)}/` : `${base}pair/`;
    case 'romance':
      return a ? `${base}romance/${a}/` : `${base}romance/`;
    case 'fun':
      return a ? `${base}fun/${a}/` : `${base}fun/`;
    case 'heroes':
    case 'about':
      return `${base}${page}/`;
    default:
      return base;
  }
}
