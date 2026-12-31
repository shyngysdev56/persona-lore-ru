import { expect, test } from './site';

const ready = 'astro-island:not([ssr])';

test('Бархатная комната ведёт в обе части @phone', async ({ page }) => {
  await page.goto('/');
  await page.locator('.door a[data-part=p3], a.door[data-part=p3]').first().click();
  await expect(page).toHaveURL('/p3/');
  await page.locator('a.hub').click();
  await expect(page).toHaveURL('/');
  await page.locator('.door a[data-part=p5x], a.door[data-part=p5x]').first().click();
  await expect(page).toHaveURL('/p5x/');
});

for (const [from, to] of [['/#/hero/motoha', '/p5x/hero/motoha/'], ['/#/map/motoha/riko', '/p5x/#motoha/riko'], ['/#/story/2', '/p5x/story/#ch2']] as const) {
  test(`старая ссылка ${from}`, async ({ page }) => {
    await page.goto(from);
    await expect(page).toHaveURL(to);
  });
}

test.describe('страницы, которых нет', () => {
  test.use({ missing: true });
  test('незнакомая пара открывается на карте, остальное — «Пропала без следа»', async ({ page }) => {
    await page.goto('/p5x/pair/kira-motoha/');
    await expect(page).toHaveURL('/p5x/#kira/motoha');
    await page.goto('/p5x/hero/nobody/');
    await expect(page.locator('h1')).toHaveAccessibleName('Пропала без следа');
  });
});

test('карта: выбор, сравнение, «Назад» без перезагрузки', async ({ page }) => {
  await page.goto('/p5x/');
  await page.waitForSelector('.mapview.live');
  await page.evaluate(() => { (window as { same?: boolean }).same = true; });
  await page.locator('.node[data-id=motoha]').click();
  await expect(page).toHaveURL('/p5x/#motoha');
  await expect(page.locator('.panel h2').first()).toHaveText('Мотоха Араи');
  await page.getByRole('button', { name: 'Сравнить с другим' }).click();
  await page.locator('.node[data-id=riko]').click();
  await expect(page).toHaveURL('/p5x/#motoha/riko');
  await expect(page.locator('.panel h2').first()).toHaveText('Мотоха и Рико');
  await page.goBack();
  await expect(page).toHaveURL('/p5x/#motoha');
  await expect(page.locator('.panel h2').first()).toHaveText('Мотоха Араи');
  await page.goBack();
  await expect(page.locator('.panel h2').first()).toHaveText('Кто здесь кто');
  expect(await page.evaluate(() => (window as { same?: boolean }).same)).toBe(true);
  await page.locator('.node[data-id=shun]').press('Enter');
  await expect(page).toHaveURL('/p5x/#shun');
});

test('карта: с героя на страницу и обратно к тому же выбору', async ({ page }) => {
  await page.goto('/p5x/#motoha');
  await page.waitForSelector('.mapview.live');
  await page.getByRole('link', { name: 'Открыть страницу' }).click();
  await expect(page).toHaveURL('/p5x/hero/motoha/');
  await expect(page.locator('article.hero h1')).toBeVisible();
  await page.goBack();
  await expect(page.locator('.panel h2').first()).toHaveText('Мотоха Араи');
});

test('карта на телефоне: выбор из ленты и поиск @phone', async ({ page }, info) => {
  await page.goto('/p3/');
  await page.waitForSelector('.mapview.live');
  if (info.project.name === 'phone') await page.locator('.strip button', { hasText: 'Юкари' }).click();
  else await page.locator('.node[data-id=yukari]').click();
  await expect(page).toHaveURL('/p3/#yukari');
  await page.getByLabel('Найти героя').fill('айгис');
  await page.locator('#hits button').click();
  await expect(page).toHaveURL('/p3/#aigis');
});

for (const [part, id, name] of [['p4', 'chie', 'Тиэ'], ['p5', 'makoto', 'Макото']] as const) {
  test(`${part}: дверь, карта, страница героя и роман @phone`, async ({ page }, info) => {
    await page.goto('/');
    await page.locator(`.door a[data-part=${part}], a.door[data-part=${part}]`).first().click();
    await expect(page).toHaveURL(`/${part}/`);
    await page.waitForSelector('.mapview.live');
    if (info.project.name === 'phone') await page.locator('.strip button', { hasText: name }).click();
    else await page.locator(`.node[data-id=${id}]`).click();
    await expect(page).toHaveURL(`/${part}/#${id}`);
    await page.locator('.panel').getByRole('link', { name: 'Открыть страницу' }).click();
    await expect(page).toHaveURL(`/${part}/hero/${id}/`);
    await page.locator(`a[href="/${part}/romance/${id}/"]`).first().click();
    await expect(page).toHaveURL(`/${part}/romance/${id}/`);
    await expect(page.locator('.ranks > li')).toHaveCount(11);
  });

  test(`${part}: спойлеры меняют тему только своей части`, async ({ page }) => {
    await page.goto(`/${part}/story/`);
    await expect(page.locator('.if-spoiled:visible')).toHaveCount(0);
    await page.locator('#spoil').click();
    await expect(page.locator('html')).toHaveClass(/spoiled/);
    expect(await page.locator('.if-spoiled:visible').count()).toBeGreaterThan(5);
    await page.goto('/p3/story/');
    await expect(page.locator('html')).not.toHaveClass(/spoiled/);
  });
}

test('спойлеры скрыты, настройка запоминается и своя у каждой части', async ({ page }) => {
  await page.goto('/p5x/story/');
  await expect(page.locator('.if-spoiled:visible')).toHaveCount(0);
  await expect(page.locator('details.secret[open]')).toHaveCount(0);
  await page.locator('#spoil').click();
  await expect(page.locator('#spoil')).toHaveText('Спойлеры видны');
  expect(await page.locator('.if-spoiled:visible').count()).toBeGreaterThan(5);
  await page.getByRole('link', { name: 'Персонажи', exact: true }).click();
  await expect(page).toHaveURL('/p5x/heroes/');
  await expect(page.locator('html')).toHaveClass(/spoiled/);
  await page.reload();
  await expect(page.locator('#spoil')).toHaveText('Спойлеры видны');
  await page.goto('/p3/');
  await expect(page.locator('#spoil')).toHaveText('Спойлеры скрыты');
});

test('спойлер открывается по одному', async ({ page }) => {
  await page.goto('/p5x/story/');
  const one = page.locator('details.secret:visible').first();
  await one.locator('summary').click();
  await expect(one).toHaveAttribute('open', '');
  await expect(page.locator('details.secret[open]')).toHaveCount(1);
});

test('каталог: поиск и фильтр @phone', async ({ page }) => {
  await page.goto('/p5x/heroes/');
  await page.waitForSelector(ready);
  await expect(page.locator('.card')).toHaveCount(41);
  await page.getByPlaceholder('Имя или кодовое имя').fill('closer');
  await expect(page.locator('.card')).toHaveCount(1);
  await page.getByPlaceholder('Имя или кодовое имя').fill('');
  await page.getByRole('button', { name: 'Возможен роман' }).click();
  await expect(page.locator('.card')).toHaveCount(17);
});

test('облик героя и фотоальбом @phone', async ({ page }) => {
  await page.goto('/p5x/hero/motoha/');
  await page.waitForSelector(ready);
  await page.locator('.swap button').nth(1).click();
  await expect(page.locator('.art img').first()).toHaveAttribute('src', /motoha-thief/);
  await expect(page.locator('.art img')).toHaveCount(1);
  await page.locator('.album').scrollIntoViewIfNeeded();
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await page.locator('.album .pic').first().click();
  const box = page.getByRole('dialog', { name: 'Просмотр картинки' });
  await expect(box.locator('figcaption')).toContainText('1 из');
  await page.keyboard.press('ArrowRight');
  await expect(box.locator('figcaption')).toContainText('2 из');
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
});

test('роман: отметки сохраняются, историю можно пройти до конца', async ({ page }) => {
  await page.goto('/p5x/romance/motoha/');
  await page.waitForSelector(ready);
  await page.locator('.heart').click();
  await page.locator('.tick input').first().check();
  await expect(page.locator('.meter')).toContainText('Пройдено 1 из');
  await page.getByRole('button', { name: 'Пройти историю' }).click();
  for (let i = 0; i < 90 && !(await page.locator('.scene.end').count()); i++) {
    await page.locator('[data-next],[data-ans]:not([disabled]),[data-route]:not([disabled])').last().click();
  }
  await expect(page.locator('.scene.end h2')).toHaveText('Родственные души');
  await page.goto('/p5x/romance/');
  await expect(page.locator('.girl', { hasText: 'Мотоха' })).toContainText('Пройдено 1 из');
  await page.getByRole('button', { name: 'Избранные' }).click();
  await expect(page.locator('.girl')).toHaveCount(1);
});

test('роман Persona 3: признание, дружба и перевёрнутая связь', async ({ page }) => {
  await page.goto('/p3/hero/yukari/');
  await page.getByRole('link', { name: /Роман/ }).first().click();
  await expect(page).toHaveURL(/\/p3\/(romance\/yukari\/|romance\/)$/);
  await page.goto('/p3/romance/yukari/');
  await page.waitForSelector(ready);
  await page.getByRole('button', { name: 'Пройти историю' }).click();
  const play = async (say: string[]) => {
    for (let i = 0; i < 60 && !(await page.locator('.scene.end').count()); i++) {
      const next = page.locator('.scene [data-next]');
      if (await next.count()) { await next.click(); continue; }
      const texts = await page.locator('.scene [data-ans] span').allTextContents();
      await page.locator('.scene [data-ans]').nth(Math.max(0, texts.findIndex((t) => say.includes(t)))).click();
    }
  };
  await play(['Её парень', 'Я люблю тебя']);
  await expect(page.locator('.scene.end h2')).toHaveText('Роман');
  await page.getByRole('button', { name: 'Пройти заново' }).click();
  await play(['Её друг', 'Да, неприятно', 'Звучит здорово']);
  await expect(page.locator('.scene.end h2')).toHaveText('Дружба');
  await page.getByRole('button', { name: 'Пройти заново' }).click();
  await play(['Ты же девушка…']);
  await expect(page.locator('.scene.end h2')).toHaveText('Связь перевернулась');
});

test('тест и письмо-вызов @phone', async ({ page }) => {
  await page.goto('/p5x/fun/test/');
  await page.waitForSelector(ready);
  for (let i = 0; i < 8; i++) await page.locator('#quiz .answers button').first().click();
  await expect(page.locator('.verdict h2')).toBeVisible();
  await page.getByRole('link', { name: 'Написать письмо-вызов' }).click();
  await expect(page).toHaveURL('/p5x/fun/letter/');
  await page.waitForSelector(ready);
  await page.getByLabel('Кому').fill('Проверке');
  const saved = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Сохранить картинкой' }).click();
  expect((await saved).suggestedFilename()).toBe('письмо-вызов.png');
});

test('без анимации и звука их файлы не скачиваются', async ({ page }) => {
  const js: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('.js')) js.push(r.url()); });
  await page.goto('/p5x/hero/motoha/', { waitUntil: 'networkidle' });
  expect(js.filter((u) => /motion-lib|sound|intro|MapP|Romance/.test(u))).toEqual([]);
});

test.describe('первый вход', () => {
  test.use({ intro: true });
  test('заставка спрашивает один раз @phone', async ({ page }) => {
    await page.goto('/p5x/');
    const box = page.getByRole('dialog', { name: 'Как войдём?' });
    await expect(box).toBeVisible();
    await box.getByRole('button', { name: 'Тихо' }).click();
    await expect(box).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveClass(/move|await-intro/);
    await page.reload();
    await page.waitForSelector('.mapview.live');
    await expect(page.locator('#intro')).toHaveCount(0);
  });
  test('в Persona 3 заставки нет', async ({ page }) => {
    await page.goto('/p3/');
    await page.waitForSelector('.mapview.live');
    await expect(page.locator('#intro')).toHaveCount(0);
  });
});

test.describe('с анимацией', () => {
  test.use({ motion: true });
  test('переходы между страницами заканчиваются чисто @phone', async ({ page }) => {
    await page.goto('/p5x/');
    await page.waitForSelector('.mapview.live');
    for (const [name, url] of [['Персонажи', '/p5x/heroes/'], ['Сюжет', '/p5x/story/'], ['Романы', '/p5x/romance/'], ['Развлечения', '/p5x/fun/'], ['Карта связей', '/p5x/']] as const) {
      await page.locator('nav.main').getByRole('link', { name, exact: true }).click();
      await expect(page).toHaveURL(url);
      await expect(page.locator('html')).toHaveClass(/move/);
      await expect(page.locator('html')).not.toHaveClass(/cutting/);
      await expect(page.locator('.shard')).toHaveCount(1);
    }
    await page.goBack();
    await expect(page).toHaveURL('/p5x/fun/');
    await expect(page.locator('html')).not.toHaveClass(/cutting/);
  });
});
