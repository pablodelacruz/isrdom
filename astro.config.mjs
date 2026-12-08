import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://isrdom.vercel.app',
  integrations: [
    react()
  ],
  output: 'static',
  build: {
    assets: 'assets'
  }
});