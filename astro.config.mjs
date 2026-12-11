// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://nixora.co.in',
  integrations: [sitemap()],
  redirects: {
    '/founder': '/about',
    '/early-access/wa': '/early-access?utm_source=whatsapp',
    '/early-access/li': '/early-access?utm_source=linkedin',
    '/early-access/x': '/early-access?utm_source=x',
    '/early-access/r': '/early-access?utm_source=reddit',
    '/early-access/hn': '/early-access?utm_source=hackernews',
    '/early-access/ih': '/early-access?utm_source=indiehackers',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});