// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://jam.philosozzy.com',
  output: 'static',
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [react()],
});
