// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // TODO: عند شراء دومين: site = الدومين + base = '/' (أزل '/9.bvj')
  site: 'https://userkxm00.github.io',
  base: '/9.bvj', // استضافة مشروع GitHub Pages: userkxm00.github.io/9.bvj/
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
