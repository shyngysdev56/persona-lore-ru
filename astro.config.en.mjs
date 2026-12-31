/** Английская версия: те же страницы, но в /en/ и с текстом из src/i18n/en. */
import { defineConfig } from 'astro/config';
import ru from './astro.config.mjs';
import english from './src/i18n/vite.mjs';

export default defineConfig({
  ...ru,
  base: '/en',
  outDir: './dist/en',
  /* Картинки, голоса и шрифты общие, вторую копию не кладём. */
  publicDir: './src/i18n/public',
  cacheDir: './node_modules/.astro-en',
  vite: { ...ru.vite, cacheDir: './node_modules/.vite-en', plugins: [english()], server: {} },
});
