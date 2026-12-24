import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://leonardollr.vercel.app',
  build: { inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: true, defaultStrategy: 'viewport' },
});
