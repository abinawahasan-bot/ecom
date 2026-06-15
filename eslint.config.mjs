import base from '@ecom/eslint-config/base';

export default [
  ...base,
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/.turbo/**',
      '**/coverage/**',
      '**/migrations/**',
      '**/*.min.js',
      'pnpm-lock.yaml',
      'apps/storefront/.next/**',
      'apps/admin/.next/**',
    ],
  },
];
