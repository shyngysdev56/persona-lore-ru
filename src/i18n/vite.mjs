/** Подменяет русский текст английским прямо при чтении файлов. Подключён только в astro.config.en.mjs. */
import fs from 'node:fs';
import { dictionary, links, quotes, source, SRC, walk } from './core.mjs';

/** Переводчик. Если перевода нет, оставляет русский текст и один раз предупреждает: полноту проверяет `npm test`. */
function speaker() {
  const dict = dictionary();
  const lost = new Set();
  return (text) => {
    if (dict[text] !== undefined) return dict[text];
    if (!lost.has(text)) console.warn(`[en] нет перевода: ${text.slice(0, 120)}`);
    lost.add(text);
    return text;
  };
}

export default function english() {
  const say = speaker();
  return {
    name: 'persona-en',
    enforce: 'pre',
    load(id) {
      const file = id.replaceAll('\\', '/');
      if (file.includes('?') || !file.startsWith(`${SRC}/`)) return null;
      if (/\.(astro|svelte|ts)$/.test(file)) return links(quotes(source(fs.readFileSync(file, 'utf8'), say)));
      if (file.startsWith(`${SRC}/content/`) && file.endsWith('.json')) return JSON.stringify(walk(JSON.parse(fs.readFileSync(file, 'utf8')), say));
      return null;
    },
  };
}
