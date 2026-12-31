import { test as base, expect } from '@playwright/test';

/** Посетитель без заставки. Любая ошибка в консоли роняет проверку. */
export const test = base.extend<{ motion: boolean; intro: boolean; missing: boolean; guard: void }>({
  motion: [false, { option: true }],
  intro: [false, { option: true }],
  /** Ждём ответ 404: его строка в консоли не ошибка. */
  missing: [false, { option: true }],
  guard: [
    async ({ page, motion, intro, missing }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('console', (m) => { if ((m.type() === 'error' || m.type() === 'warning') && !(missing && m.text().includes('404'))) errors.push(m.text()); });
      await page.addInitScript(([move, ask]) => {
        if (localStorage.getItem('p5x-motion') === null && !ask) localStorage.setItem('p5x-motion', move ? '1' : '0');
        if (!ask) { localStorage.setItem('p5x-intro', '1'); sessionStorage.setItem('p5x-in', '1'); sessionStorage.setItem('velvet-in', '1'); }
      }, [motion, intro]);
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
export { expect };
