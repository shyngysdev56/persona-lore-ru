import type { Page } from '@playwright/test';
import { expect, test } from './site';

const eq = (page: Page) => page.getByRole('button', { name: 'Пауза' });
const tool = (page: Page, name: string) => page.getByRole('group', { name: 'Инструменты' }).getByRole('button', { name });

test('LOFI открывается из части её героем, музыка включается сама, «Выйти» возвращает назад', async ({ page }) => {
  await page.goto('/p4/heroes/');
  await page.getByRole('link', { name: 'LOFI', exact: true }).click();
  await expect(page).toHaveURL(/\/lofi\/#p4-naoto$/);
  await expect(page.locator('.lofi-who h2')).toHaveText('Наото Сироганэ');
  await expect(page.locator('.tape-what b')).toHaveText('Велосипед у реки');
  await expect(eq(page)).toBeVisible();
  await page.getByRole('link', { name: 'Выйти' }).click();
  await expect(page).toHaveURL('/p4/heroes/');
});

test('LOFI: двенадцать сцен, у каждой картинка, подпись и страница героя @phone', async ({ page, request }) => {
  await page.goto('/lofi/#p3-makoto');
  const strip = page.getByRole('group', { name: 'Сцены' }).getByRole('button');
  await expect(strip).toHaveCount(12);
  const names = new Set<string>();
  for (let i = 0; i < 12; i++) {
    await strip.nth(i).click();
    await expect(strip.nth(i)).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.lofi-stage picture.in')).toHaveCount(1);
    expect(await page.locator('.lofi-stage picture.in img').evaluate((x: HTMLImageElement) => x.naturalWidth)).toBeGreaterThanOrEqual(1900);
    names.add((await page.locator('.lofi-who .act').textContent())!);
    // Ничего не вылезает за экран.
    expect(await page.evaluate(() => [...document.querySelectorAll('.lofi-top *,.lofi-who *,.lofi-tools *,.tape *')].filter((x) => { const r = x.getBoundingClientRect(); return r.width > 1 && (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1); }).map((x) => x.className || x.tagName))).toEqual([]);
    const href = (await page.locator('.lofi-who a').getAttribute('href'))!;
    expect((await request.get(href)).status(), href).toBe(200);
  }
  expect(names.size).toBe(12);
});

test('LOFI: песня идёт за сценой, пока не выбрали свою; клавиши', async ({ page }) => {
  await page.goto('/lofi/#p5-joker');
  await expect(page.locator('.tape-what b')).toHaveText('Чердак над кафе');
  await page.keyboard.press('Space');
  await expect(eq(page)).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.lofi-who h2')).toHaveText('Футаба Сакура');
  await expect(page.locator('.tape-what b')).toHaveText('Кофе и карри');
  await expect(eq(page)).toBeVisible();
  await tool(page, 'Песни').click();
  await page.getByRole('button', { name: 'Persona 3' }).click();
  await page.locator('.mus-song').first().click();
  await page.getByRole('button', { name: 'Закрыть' }).click();
  await page.locator('body').click({ position: { x: 640, y: 200 } });
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('.lofi-who h2')).toHaveText('Рэн Амамия');
  await expect(page.locator('.tape-what b')).toHaveText('Зелёная луна');
  await page.keyboard.press('h');
  await expect(page.locator('.lofi-desk')).toBeHidden();
  await expect(page.locator('.lofi-clock')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lofi-desk')).toBeVisible();
  await page.keyboard.press('f');
  await expect.poll(() => page.evaluate(() => !!document.fullscreenElement)).toBe(true);
});

test('LOFI: таймер звонит и сменяет работу отдыхом, дела и звуки запоминаются', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-05-04T10:00:00') });
  await page.goto('/lofi/#p5x-shun');
  await tool(page, 'Таймер').click();
  await page.getByRole('button', { name: '15 / 3' }).click();
  await page.getByRole('button', { name: 'Начать' }).click();
  await page.clock.runFor(60_000);
  await expect(page.getByRole('timer')).toHaveText('14:00');
  await expect(page).toHaveTitle(/14:00/);
  await page.clock.fastForward(14 * 60_000);
  await page.clock.runFor(500);
  await expect(page.locator('.timer .what')).toHaveText('Отдых');
  await expect(page.locator('.timer')).toContainText('Закончено подходов: 1');
  await tool(page, 'Дела').click();
  await page.getByRole('textbox', { name: 'Новое дело' }).fill('Дочитать главу');
  await page.keyboard.press('Enter');
  await page.getByRole('textbox', { name: 'Новое дело' }).fill('Полить цветы');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: 'Дочитать главу' }).check();
  await tool(page, 'Звуки').click();
  await page.getByRole('slider', { name: 'Дождь' }).fill('70');
  await page.reload();
  await tool(page, 'Звуки').click();
  await expect(page.getByRole('slider', { name: 'Дождь' })).toHaveValue('70');
  await expect(page.locator('.lofi-tools i')).toHaveText('1');
  await tool(page, 'Дела').click();
  await expect(page.getByRole('checkbox', { name: 'Дочитать главу' })).toBeChecked();
  await expect(page.getByRole('checkbox', { name: 'Полить цветы' })).not.toBeChecked();
});

test.describe('с движением', () => {
  test.use({ motion: true });
  test('LOFI: поверх каждой сцены что-то движется', async ({ page }) => {
    await page.goto('/lofi/#p3-makoto');
    const strip = page.getByRole('group', { name: 'Сцены' }).getByRole('button');
    for (let i = 0; i < 12; i++) {
      await strip.nth(i).click();
      await expect.poll(() => page.locator('.lofi-stage canvas').evaluate((c: HTMLCanvasElement) => {
        const copy = document.createElement('canvas'), g = copy.getContext('2d', { willReadFrequently: true })!;
        copy.width = c.width; copy.height = c.height;
        g.drawImage(c, 0, 0);
        return g.getImageData(0, 0, c.width, c.height).data.some((v, k) => k % 4 === 3 && v > 0);
      }), { timeout: 8000 }).toBe(true);
    }
  });
});

test('LOFI по-английски без русских букв @phone', async ({ page }) => {
  await page.goto('/en/lofi/#p5x-shun');
  await expect(page.locator('.lofi-who h2')).toHaveText('Shun Kano');
  await page.getByRole('group', { name: 'Tools' }).getByRole('button', { name: 'Timer' }).click();
  expect(await page.evaluate(() => /[А-Яа-яЁё]/.test(document.body.innerText))).toBe(false);
});

test('фон каждой части — арт её игры @phone', async ({ page }) => {
  for (const p of ['p3', 'p4', 'p5', 'p5x']) {
    await page.goto(`/${p}/heroes/`);
    const art = await page.locator('.wall').evaluate((w) => getComputedStyle(w, '::before').backgroundImage);
    expect(art).toMatch(new RegExp(`/img/bg/${p}(-s)?\\.avif`));
    const file = /\/img\/bg\/[\w-]+\.avif/.exec(art)![0];
    expect((await page.request.get(file)).status()).toBe(200);
  }
});
