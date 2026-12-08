import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://calculadora-isr.dev',
  integrations: [
    react()
  ],
  output: 'static',
  build: {
    assets: 'assets'
  }
});