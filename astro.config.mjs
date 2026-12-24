// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // TODO: ضع الدومين النهائي هنا عند شرائه (docs/ARCHITECTURE.md §9)
  site: 'https://userkxm00.github.io',
  i18n: {
    defaultLocale: 'ar',
    locales: ['ar', 'en'],
    routing: {
      prefixDefaultLocale: false, // عربي عند / · إنجليزي عند /en
    },
  },
  vite: {
    plugins: [tailwindcss()],
    server: {
      allowedHosts: true, // معاينة Arena (dominio e2b.app)
    },
  },
});
