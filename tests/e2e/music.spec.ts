import type { Page } from '@playwright/test';
import { expect, test } from './site';

/** Плеер свой: ни одна страница не обращается к YouTube, что бы ни нажимали. */
const asked: string[] = [];
test.beforeEach(async ({ page }) => {
  asked.length = 0;
  page.on('request', (r) => { if (/youtu|ytimg|googlevideo/.test(r.url())) asked.push(r.url()); });
});
test.afterEach(() => { expect(asked).toEqual([]); });

const player = (page: Page) => page.getByRole('region', { name: 'Плеер' });
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('persona-music') ?? '{}') as { id?: string; t?: number; v?: number });
const place = (page: Page) => player(page).getByRole('slider', { name: 'Место в песне' });
/** Песня звучит: время идёт. */
const sounds = async (page: Page) => {
  await expect(player(page).getByRole('button', { name: 'Пауза' })).toBeVisible();
  const at = Number(await place(page).inputValue());
  await expect.poll(async () => Number(await place(page).inputValue())).toBeGreaterThan(at);
};
/** Две секунды тона: своя запись посетителя. */
const wav = () => {
  const rate = 8000, n = rate * 2, b = Buffer.alloc(44 + n * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(Math.sin(i / 6) * 3000), 44 + i * 2);
  return b;
};

test('музыка: в части P3 её песни первые, видео нет, песня звучит @phone', async ({ page }) => {
  await page.goto('/p3/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await expect(page.locator('.mus-name')).toHaveText('Persona 3');
  await expect(page.locator('.mus-list li')).toHaveCount(3);
  await page.locator('.mus-song').first().click();
  await sounds(page);
  await expect(page.locator('iframe,video')).toHaveCount(0);
  const box = (await player(page).boundingBox())!, view = page.viewportSize()!;
  expect(box.y).toBeGreaterThanOrEqual(0);
  expect(box.y + box.height).toBeLessThanOrEqual(view.height);
  expect(box.x + box.width).toBeLessThanOrEqual(view.width);
});

test('музыка не прерывается внутри части, а в другой продолжается с того же места', async ({ page }) => {
  await page.goto('/p3/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await page.locator('.mus-song').nth(1).click();
  await sounds(page);
  await place(page).fill('60');
  await page.evaluate(() => { (window as unknown as { same: boolean }).same = true; });
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Романы' }).click();
  await expect(page).toHaveURL('/p3/romance/');
  await sounds(page);
  expect(await page.evaluate(() => (window as unknown as { same?: boolean }).same)).toBe(true);
  expect(Number(await place(page).inputValue())).toBeGreaterThanOrEqual(60);
  await page.goto('/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await sounds(page);
  const at = Number(await place(page).inputValue());
  expect(at).toBeGreaterThanOrEqual(60);
  expect(at).toBeLessThan(80);
  expect((await saved(page)).id).toBe('p3-train');
});

test('браузер не дал звук после перехода: музыка продолжается с первого нажатия где угодно', async ({ page }) => {
  await page.goto('/p4/heroes/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await page.locator('.mus-song').first().click();
  await sounds(page);
  await page.goto('/p4/about/');
  await page.waitForFunction(() => !document.querySelector('astro-island[client="load"][ssr]'));
  await page.waitForTimeout(500);
  await page.getByRole('heading', { level: 1 }).click();
  await expect(page.locator('.mus-eq')).toBeVisible();
  // Пауза после этого — настоящая пауза: следующее нажатие музыку не включает.
  await page.getByRole('button', { name: 'Музыка' }).click();
  await player(page).getByRole('button', { name: 'Пауза' }).click();
  await page.getByRole('heading', { level: 1 }).click();
  await page.waitForTimeout(500);
  await expect(page.locator('.mus-eq')).toHaveCount(0);
});

test('музыка: по кругу, пауза, закрытая панель не глушит, после паузы страница молчит', async ({ page }) => {
  await page.goto('/p5x/heroes/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await page.getByRole('button', { name: 'Persona 5', exact: true }).click();
  await page.locator('.mus-song').last().click();
  await player(page).getByRole('button', { name: 'Следующая' }).click();
  await expect(page.locator('.mus-song.on b')).toHaveText('Чердак над кафе');
  await sounds(page);
  await player(page).getByRole('button', { name: 'Закрыть плеер' }).click();
  await expect(player(page)).toBeHidden();
  await expect(page.locator('.mus-eq')).toBeVisible();
  await page.getByRole('button', { name: 'Музыка' }).click();
  await player(page).getByRole('button', { name: 'Пауза' }).click();
  await page.keyboard.press('Escape');
  await expect(player(page)).toBeHidden();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Музыка' })).toBeVisible();
  await expect(page.locator('.mus-eq')).toHaveCount(0);
});

test('свои песни: файл играет, переживает перезагрузку и удаляется', async ({ page }) => {
  await page.goto('/p4/heroes/');
  await page.getByRole('button', { name: 'Музыка' }).click();
  await page.getByRole('button', { name: 'Мои' }).click();
  await page.locator('.mus-add input').setInputFiles([{ name: 'Моя песня.wav', mimeType: 'audio/wav', buffer: wav() }, { name: 'заметка.txt', mimeType: 'text/plain', buffer: Buffer.from('нет') }]);
  await expect(page.locator('.mus-list').getByRole('alert')).toContainText('Не добавлено файлов: 1');
  await expect(page.locator('.mus-song.on b')).toHaveText('Моя песня');
  await expect(player(page).getByRole('button', { name: 'Пауза' })).toBeVisible();
  await player(page).getByRole('button', { name: 'Пауза' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Музыка' }).click();
  await expect(page.locator('.tape-what b')).toHaveText('Моя песня');
  await page.getByRole('button', { name: 'Убрать: Моя песня' }).click();
  await expect(page.locator('.mus-song')).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: 'Музыка' }).click();
  await page.getByRole('button', { name: 'Мои' }).click();
  await expect(page.locator('.mus-song')).toHaveCount(0);
});

test.describe('вход с занавесом', () => {
  test.use({ intro: true });
  test('ключ, коридор, Ключник, потом первая песня; второй раз не спрашиваем @phone', async ({ page }) => {
    await page.goto('/');
    const hall = page.getByRole('dialog', { name: 'Вас уже ждут' });
    const key = hall.getByRole('button', { name: 'Вставить ключ и открыть дверь' });
    await expect(key).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('button', { name: 'Пропустить' })).toBeFocused();
    await page.keyboard.down('ArrowUp');
    await expect(page.locator('.talk')).toBeVisible({ timeout: 15000 });
    await page.keyboard.up('ArrowUp');
    for (const text of ['Я Ключник', 'Их шесть', 'решаете вы']) {
      await expect(page.locator('#w-say')).toHaveAttribute('aria-label', new RegExp(text));
      await page.locator('.talk button').click();
    }
    await expect(page.locator('#welcome')).toBeHidden();
    await expect(page.locator('.mus-eq')).toBeVisible();
    expect((await saved(page)).id).toBe('velvet-curtain');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Бархатная комната' })).toBeVisible();
    await expect(page.locator('#welcome')).toBeHidden();
  });
  test('на медленном компьютере коридор не растягивается', async ({ page }) => {
    await page.addInitScript(() => { window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 250); });
    await page.goto('/');
    await page.locator('#key').press('Enter');
    await expect(page.getByRole('button', { name: 'Пропустить' })).toBeFocused();
    await page.keyboard.down('ArrowUp');
    await expect(page.locator('.talk')).toBeVisible({ timeout: 9000 });
  });
  test('ключ можно дотащить мышью, мимо замка он возвращается', async ({ page }) => {
    await page.goto('/');
    const mid = async (s: string) => { const b = (await page.locator(s).boundingBox())!; return [b.x + b.width / 2, b.y + b.height / 2] as const; };
    const drag = async (dx: number, dy: number) => {
      const [x, y] = await mid('#key');
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y + dy, { steps: 5 });
      await page.mouse.up();
    };
    const [x, y] = await mid('#key'), [lx, ly] = await mid('.lock');
    await drag(120, -60);
    await expect(page.locator('html')).not.toHaveClass(/opening/);
    await drag(lx - x, ly - y);
    await expect(page.locator('html')).toHaveClass(/opening/);
    await expect(page.locator('.walk')).toBeVisible();
    await page.getByRole('button', { name: 'Пропустить' }).click();
    await expect(page.locator('#welcome')).toBeHidden();
  });
  test('тихий вход без музыки, Escape тоже пускает', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Сразу к дверям, тихо' }).click();
    await expect(page.locator('#welcome')).toBeHidden();
    await page.getByRole('button', { name: 'Пройти вход ещё раз' }).click();
    await expect(page.locator('#welcome')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.locator('#welcome')).toBeHidden();
    await page.locator('.door a[data-part=p4]').click();
    await expect(page).toHaveURL('/p4/');
    await expect(page.locator('.mus-open')).toBeVisible();
    await expect(page.locator('.mus-eq')).toHaveCount(0);
  });
  test('дверь раскрывается в целую картинку без надписи, герой говорит, экран без прокрутки', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { said: string[] };
      w.said = [];
      HTMLMediaElement.prototype.play = function () { w.said.push(this.src.split('/voice/')[1]!); return Promise.resolve(); };
    });
    const said = () => page.evaluate(() => (window as unknown as { said: string[] }).said);
    await page.goto('/');
    await page.getByRole('button', { name: 'Сразу к дверям, тихо' }).click();
    await expect(page.locator('#welcome')).toBeHidden();
    const still = () => page.evaluate(() => { const d = document.documentElement; return [d.scrollHeight - innerHeight, d.scrollWidth - innerWidth]; });
    expect(await still()).toEqual([0, 0]);
    const tall = (await page.locator('.door.p3 .frame').boundingBox())!.height;
    // Тихо вошли: наведение молчит, пока голоса не включат.
    await page.locator('.door.p3 .frame').hover();
    await page.waitForTimeout(400);
    expect(await said()).toEqual([]);
    await page.getByRole('button', { name: 'Русские голоса' }).click();
    // На выбор голоса сразу отвечает последняя раскрытая дверь.
    await expect.poll(said).toEqual(['ru/p3.mp3']);
    await page.mouse.move(5, 5);
    const tour = ['p3', 'p4', 'p5', 'p5x', 'p5', 'p4', 'p3', 'p2', 'p1'];
    for (const [i, id] of tour.entries()) {
      const frame = page.locator(`.door.${id} .frame`);
      await frame.hover();
      // Раскрылась именно она, а не соседняя, и голос её.
      await expect(page.locator('.door.on')).toHaveAttribute('data-door', id);
      await expect.poll(async () => (await said())[i + 1]).toBe(`ru/${id}.mp3`);
      // Картинка видна целиком: её края не выходят за раму.
      await expect.poll(() => frame.evaluate((f) => { const a = f.querySelector('.art')!.getBoundingClientRect(), b = f.getBoundingClientRect(); return Math.max(b.left - a.left, a.right - b.right, b.top - a.top, a.bottom - b.bottom); })).toBeLessThan(1);
      await expect(page.locator('.door.on')).toHaveAttribute('data-door', id);
      expect((await frame.boundingBox())!.height).toBeCloseTo(tall, 0);
      expect(await still()).toEqual([0, 0]);
    }
  });
  test('у каждой двери есть запись на трёх языках, у Ключника на двух @phone', async ({ request }) => {
    const doors = ['p1', 'p2', 'p3', 'p4', 'p5', 'p5x'], keeper = ['keeper-1', 'keeper-2', 'keeper-3'];
    for (const name of [...['ru', 'en', 'ja'].flatMap((l) => doors.map((d) => `${l}/${d}`)), ...['ru', 'en'].flatMap((l) => keeper.map((k) => `${l}/${k}`))]) {
      const r = await request.get(`/voice/${name}.mp3`);
      expect(r.status(), name).toBe(200);
      expect((await r.body()).length, name).toBeGreaterThan(4000);
    }
  });
  test('плеер не сдвигает двери, кнопки не закрывают их', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Сразу к дверям, тихо' }).click();
    await expect(page.locator('#welcome')).toBeHidden();
    const row = page.locator('.doors');
    const before = await row.boundingBox();
    const pair = (await page.locator('.mus-pair').boundingBox())!;
    expect(pair.y + pair.height).toBeLessThanOrEqual(before!.y + 1);
    await page.getByRole('button', { name: 'Музыка' }).click();
    await page.locator('.mus-song').first().click();
    expect(await row.boundingBox()).toEqual(before);
  });
});
test.describe('двери на телефоне', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  test('первое касание раскрывает дверь, второе впускает', async ({ page }) => {
    await page.goto('/');
    const door = page.locator('.door.p4 .frame');
    await door.tap();
    await expect(page.locator('.door.on')).toHaveAttribute('data-door', 'p4');
    await expect(page).toHaveURL('/');
    expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
    await door.tap();
    await expect(page).toHaveURL('/p4/');
  });
});
