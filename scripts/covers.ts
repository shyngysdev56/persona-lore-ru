/**
 * Обложки для соцсетей: снимает готовые страницы сайта в размере 1200×630.
 * Сначала `npm run build`, потом `npm run covers`. Нужен установленный Chrome.
 * Готовые обложки не переснимаются; `npm run covers -- --force` обновит все.
 */
import { access, mkdir, readdir } from 'node:fs/promises';
import { chromium, type Browser } from '@playwright/test';
import { preview } from 'astro';

const OUT = 'public/img/og';
const PORT = 4391;
const force = process.argv.includes('--force');
const CSS = `
  header.top,footer,#music,.swap,.intro .facts,.intro .acts,.eyes,.panel,.find,.hero .page{display:none!important}
  *{animation:none!important;transition:none!important}
  .hero .slab{min-height:630px!important;height:630px!important;padding-top:20px!important;overflow:hidden}
  .mapview{display:block!important;height:630px!important}.stage{height:630px!important}
  .hero .intro{align-self:center!important}.hero .intro .lead{font-size:27px!important;line-height:1.35!important}
  html{overflow:hidden!important}`;

const jobs: { name: string; url: string }[] = [
  { name: 'series', url: '/' },
  { name: 'p3', url: '/p3/heroes/' },
  { name: 'p4', url: '/p4/heroes/' },
  { name: 'p5', url: '/p5/heroes/' },
];
for (const part of ['p5x', 'p3', 'p4', 'p5']) {
  for (const f of await readdir(`src/content/${part}/heroes`)) {
    const id = f.replace('.json', '');
    jobs.push({ name: `${part}-${id}`, url: `/${part}/hero/${id}/` });
  }
}
const exists = (p: string) => access(p).then(() => true, () => false);
const todo: typeof jobs = [];
for (const j of jobs) if (force || !(await exists(`${OUT}/${j.name}.jpg`))) todo.push(j);

async function worker(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
  await context.addInitScript(() => {
    localStorage.setItem('p5x-intro', '1');
    sessionStorage.setItem('velvet-in', '1');
    localStorage.setItem('p5x-motion', '0');
  });
  const page = await context.newPage();
  for (let j = todo.shift(); j; j = todo.shift()) {
    await page.goto(`http://localhost:${PORT}${j.url}`, { waitUntil: 'networkidle' });
    await page.addStyleTag({ content: CSS });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${j.name}.jpg`, type: 'jpeg', quality: 82 });
  }
  await context.close();
}

if (todo.length) {
  await mkdir(OUT, { recursive: true });
  const total = todo.length;
  const server = await preview({ server: { port: PORT }, logLevel: 'error' });
  const browser = await chromium.launch({ channel: 'chrome' });
  await Promise.all([1, 2, 3, 4].map(() => worker(browser)));
  await browser.close();
  await server.stop();
  console.log(`Обложек снято: ${total}`);
} else console.log('Все обложки на месте');
process.exit(0);
