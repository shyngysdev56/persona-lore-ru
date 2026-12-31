/**
 * Английская версия собирается из тех же исходников: русские куски текста заменяются по словарю src/i18n/en.
 * Ключ словаря — сама русская строка. Здесь правила, общие для сборки, скриптов и тестов.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const SRC = fileURLToPath(new URL('..', import.meta.url)).replaceAll('\\', '/').replace(/\/$/, '');
const RU = /[А-Яа-яЁё]/;
export const isRu = (s) => RU.test(s);

/** Все словари вместе. Одна и та же строка в двух файлах должна переводиться одинаково. */
export function dictionary() {
  const dir = path.join(SRC, 'i18n/en');
  const all = {};
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) Object.assign(all, JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
  return all;
}

/** Обходит данные. Где рядом уже лежит английский вариант из игры (en), берём его. */
export function walk(value, say, key = '') {
  if (typeof value === 'string') return isRu(value) ? say(value, key) : value;
  if (Array.isArray(value)) return value.map((v) => walk(v, say, key));
  if (!value || typeof value !== 'object') return value;
  const own = typeof value.en === 'string' && value.en && !isRu(value.en) ? value.en : '';
  // Ответ в диалоге узнаём по очкам или по тому, что в записи только перевод и оригинал.
  const answer = 'points' in value || Object.keys(value).length === 2;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, own && (['name', 'title', 'place'].includes(k) || (k === 'text' && answer)) ? own : walk(v, say, k)]));
}

/** Комментарии на страницу не попадают: их не трогаем и не переводим. */
const COMMENT = /\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->|(?<=^|[\s;,{(])\/\/[^\n]*/g;
/** Кусок текста: всё между кавычками, скобками и тегами. */
const PIECE = /[^<>{}'"`\n]+/g;

/** Правила для самих букв, а не текст: [а-я], замена «ё» на «е». */
const SKIP = /\[[^\]]*[а-яё]-[а-яё]|\/ё\/|^е$/i;

/** Меняет русские куски в исходнике .astro, .svelte или .ts. */
export function source(code, say) {
  const swap = (part) =>
    part.replace(PIECE, (piece) => {
      if (!isRu(piece) || SKIP.test(piece)) return piece;
      const [, before, text, after] = /^([\s$]*)([\s\S]*?)([\s$]*)$/.exec(piece);
      return before + say(text) + after;
    });
  let out = '';
  let last = 0;
  for (const m of code.matchAll(COMMENT)) {
    out += swap(code.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + swap(code.slice(last));
}

/** Кавычки и знак номера по-английски. */
export const quotes = (code) => code.replaceAll('«', '“').replaceAll('»', '”').replaceAll('№', '#');
/** Внутренние ссылки английской версии начинаются с /en. Ссылка на главный экран берётся из lang.ts. */
export const links = (code) => code.replace(/(["'`])\/(p3|p4|p5|p5x|lofi)\//g, '$1/en/$2/');
