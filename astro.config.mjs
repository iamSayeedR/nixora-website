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
    '/early-access/ig': '/early-access?utm_source=instagram',
    '/early-access/fb': '/early-access?utm_source=facebook',
    '/early-access/ph': '/early-access?utm_source=producthunt',
    '/early-access/gh': '/early-access?utm_source=github',
    '/early-access/yt': '/early-access?utm_source=youtube',
    '/early-access/tg': '/early-access?utm_source=telegram',
    '/early-access/dc': '/early-access?utm_source=discord',
    '/early-access/nl': '/early-access?utm_source=newsletter&utm_medium=email',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});