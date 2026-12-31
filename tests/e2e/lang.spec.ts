import { expect, test } from './site';

test('кнопка языка открывает ту же страницу по-английски и обратно @phone', async ({ page }) => {
  await page.goto('/p3/hero/yukari/');
  await page.getByRole('link', { name: 'In English' }).click();
  await expect(page).toHaveURL('/en/p3/hero/yukari/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Yukari\s+Takeba/);
  await expect(page.getByRole('heading', { name: 'Biography' })).toBeVisible();
  // Внутри английской версии остаёмся в ней.
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Characters' }).click();
  await expect(page).toHaveURL('/en/p3/heroes/');
  await page.getByRole('link', { name: 'По-русски' }).click();
  await expect(page).toHaveURL('/p3/heroes/');
});

test('смена языка не сбрасывает выбранного на карте героя', async ({ page }) => {
  await page.goto('/p5x/#motoha/riko');
  await expect(page.locator('.panel')).toContainText('Рико');
  await page.getByRole('link', { name: 'In English' }).click();
  await expect(page).toHaveURL('/en/p5x/#motoha/riko');
  await expect(page.locator('.panel')).toContainText('Riko');
});

test('главный экран помнит язык @phone', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL('/en/');
  await expect(page.getByRole('heading', { name: 'Velvet Room' })).toBeVisible();
  await page.goto('/');
  await expect(page).toHaveURL('/en/');
  await page.getByRole('link', { name: 'Русский' }).click();
  await expect(page).toHaveURL('/');
  await expect(page.getByRole('heading', { name: 'Бархатная комната' })).toBeVisible();
});

test('голоса: русский, английский, оригинал, выключить; выбор запоминается @phone', async ({ page }) => {
  await page.addInitScript(() => {
    const w = window as unknown as { said: string[] };
    w.said = [];
    HTMLMediaElement.prototype.play = function () { w.said.push(this.src.split('/voice/')[1]!); return Promise.resolve(); };
  });
  const last = () => page.evaluate(() => (window as unknown as { said: string[] }).said.at(-1));
  const on = page.locator('[data-voice][aria-pressed=true]');
  await page.goto('/');
  await expect(on).toHaveAttribute('data-voice', 'off');
  for (const [name, id] of [['Русские голоса', 'ru'], ['Английские голоса', 'en'], ['Оригинал, японские голоса', 'ja']] as const) {
    await page.getByRole('button', { name }).click();
    await expect(on).toHaveAttribute('data-voice', id);
    await expect.poll(last).toBe(`${id}/p5.mp3`);
  }
  await page.reload();
  await expect(on).toHaveAttribute('data-voice', 'ja');
  // Выбор общий для обеих версий сайта.
  await page.goto('/en/');
  await expect(on).toHaveAttribute('data-voice', 'ja');
  await page.getByRole('button', { name: 'No voices' }).click();
  await page.waitForTimeout(400);
  expect(await last()).toBeUndefined();
});

test.describe('неверный адрес', () => {
  test.use({ missing: true });
  test('английская страница 404 ведёт на английскую карту', async ({ page }) => {
    await page.goto('/en/404.html');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('main').getByRole('link', { name: /map/i })).toHaveAttribute('href', '/en/p5x/');
  });
});
