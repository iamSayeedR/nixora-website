// @ts-check
import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';

import { TRACKING_CHANNELS } from './src/config/trackingChannels';

const channelSuffixPattern = new RegExp(
  `/(?:${TRACKING_CHANNELS.map((c) => c.channel).join('|')})/?$`
);

// https://astro.build/config
export default defineConfig({
  site: 'https://nixora.co.in',
  integrations: [
    sitemap({
      filter: (page) => !channelSuffixPattern.test(page) && !/\/founder\/?$/.test(page),
    }),
  ],
  redirects: {
    '/founder': '/about',
  },
  vite: {
    plugins: [tailwindcss()]
  }
});