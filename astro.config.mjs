import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://persona-lore-ru.vercel.app',
  trailingSlash: 'always',
  // Пары, чья связь целиком спойлер, закрыты от поиска; в карту сайта они тоже не попадают.
  integrations: [svelte(), sitemap({ filter: (page) => !page.includes('/404') && !globalThis.__noindex?.has(new URL(page).pathname) })],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
  vite: {
    build: { assetsInlineLimit: 0 },
    // Английскую версию при разработке отдаёт `npm run dev:en`.
    server: { proxy: { '/en/': 'http://localhost:4174' } },
    // Собранный сайт содержит обе версии: без этой строки preview взял бы proxy из server.
    preview: { proxy: {} },
  },
});
