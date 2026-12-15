// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { site } from './src/data/site.ts';

export default defineConfig({
  site: site.domain,
  output: 'static',
  integrations: [sitemap()],
  vite: {
    plugins: [tailwindcss()],
    // Three.js pesa algo más de 500 kB, pero va en un archivo aparte que se carga al final.
    build: { chunkSizeWarningLimit: 800 },
  },
});
