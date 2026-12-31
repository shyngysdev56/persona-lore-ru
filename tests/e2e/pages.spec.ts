import { readFileSync } from 'node:fs';
import { expect, test } from './site';

/** Каждая страница из карты сайта: открывается, без битых картинок и прокрутки вбок. */
const map = (file: string) => [...readFileSync(file, 'utf8').matchAll(/<loc>https?:\/\/[^/]+([^<]+)<\/loc>/g)].map((m) => m[1]!);
const all = [...map('dist/sitemap-0.xml'), ...map('dist/en/sitemap-0.xml')];
const PER = 14;

for (let i = 0; i < all.length; i += PER) {
  const part = all.slice(i, i + PER);
  test(`страницы ${i + 1}–${i + part.length} @phone`, async ({ page }) => {
    for (const url of part) {
      const r = await page.goto(url);
      expect(r?.status(), url).toBe(200);
      // Оживая, компонент возвращает картинкам loading="lazy", поэтому сначала ждём его.
      await page.waitForFunction(() => !document.querySelector('astro-island[client="load"][ssr]'));
      await page.evaluate(() => { document.querySelectorAll('img').forEach((x) => { x.loading = 'eager'; }); });
      await page.waitForFunction(() => [...document.images].every((x) => x.complete));
      // innerWidth на телефоне растёт вместе со слишком широкой страницей, поэтому сверяем с размером экрана.
      const bad = await page.evaluate((screen) => ({ wide: Math.max(0, document.documentElement.scrollWidth - screen), broken: [...document.images].filter((x) => !x.naturalWidth).map((x) => x.src) }), page.viewportSize()!.width);
      expect(bad, url).toEqual({ wide: 0, broken: [] });
    }
  });
}
