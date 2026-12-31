import { LANG } from '~/lib/lang';

/** Настройки посетителя. Живут в localStorage; спойлеры у каждой части свои, движение и звук общие. */
export type Voice = 'ru' | 'en' | 'ja';
export const prefs = $state({ spoilers: false, motion: false, sound: false, voice: 'ru' as Voice });

export function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* Хранилище закрыто: настройка проживёт до закрытия вкладки. */
  }
}

const spoilerKey = () => `${document.documentElement.dataset.part}-spoilers`;

export function load(): void {
  const own = read('p5x-motion');
  prefs.motion = own === null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : own === '1';
  prefs.sound = read('p5x-sound') === '1';
  prefs.spoilers = read(spoilerKey()) === '1';
  const v = read('persona-voice');
  /* Пока не выбирали, герои говорят на языке сайта. */
  prefs.voice = v === 'ru' || v === 'en' || v === 'ja' ? v : LANG;
}

export function set(key: 'spoilers' | 'motion' | 'sound', on: boolean): void {
  prefs[key] = on;
  write(key === 'spoilers' ? spoilerKey() : `p5x-${key}`, on ? '1' : '0');
}

/** На каком языке говорят герои у дверей. */
export function setVoice(v: Voice): void {
  prefs.voice = v;
  write('persona-voice', v);
}

/** Переключатель языка: запоминаем выбор и остаёмся на том же месте страницы. */
export function keepLang(a: HTMLAnchorElement): void {
  write('persona-lang', a.hreflang);
  a.hash = location.hash;
}
