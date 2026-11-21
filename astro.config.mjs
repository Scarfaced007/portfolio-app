// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

/**
 * Static portfolio. No SSR, no client framework — Astro ships zero JS
 * except the two islands that need it (hero 3D, progressive enhancement).
 */
export default defineConfig({
  site: 'https://shashankgautam.dev',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
  },
  build: {
    // Inline anything under 4 kB: fewer round-trips on a single-page site.
    inlineStylesheets: 'auto',
  },
});
