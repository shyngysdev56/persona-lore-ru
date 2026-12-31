/** Язык сборки. Русский сайт живёт в корне, английский собирается вторым проходом с base: '/en'. */
export const EN = import.meta.env.BASE_URL.startsWith('/en');
export const LANG = EN ? 'en' : 'ru';
export const LOCALE = EN ? 'en-US' : 'ru-RU';
/** Главный экран этого языка. */
export const HOME = EN ? '/en/' : '/';

/** Адреса одной и той же страницы на двух языках. */
export function twins(path: string): { ru: string; en: string; other: string } {
  const ru = path.replace(/^\/en(?=\/)/, '');
  const en = `/en${ru}`;
  return { ru, en, other: EN ? ru : en };
}
