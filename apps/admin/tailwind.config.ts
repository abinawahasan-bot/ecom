import type { Config } from 'tailwindcss';

import preset from '@ecom/design-tokens/tailwind';

export default {
  presets: [preset],
  content: ['./src/**/*.{ts,tsx}'],
  darkMode: ['class', '[data-theme="dark"]'],
} satisfies Config;
