import { defineConfig, minimal2023Preset as preset } from '@vite-pwa/assets-generator/config';

export default defineConfig({
  preset: {
    ...preset,
    maskable: { ...preset.maskable, resizeOptions: { background: '#6f8f72' } },
    apple: { ...preset.apple, resizeOptions: { background: '#6f8f72' } },
  },
  images: ['public/favicon.svg'],
});
