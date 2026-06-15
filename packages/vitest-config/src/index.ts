import type { UserConfig } from 'vitest/config';

export function createConfig(overrides?: Partial<UserConfig>): UserConfig {
  return {
    test: {
      globals: true,
      environment: 'node',
      include: ['src/**/*.spec.ts', 'src/**/*.spec.tsx'],
      exclude: ['node_modules', 'dist', '.next', '.turbo'],
      coverage: {
        provider: 'v8',
        reporter: ['text', 'json', 'html'],
        include: ['src/**/*.ts', 'src/**/*.tsx'],
        exclude: ['src/**/*.spec.ts', 'src/**/*.spec.tsx', 'src/**/*.test.ts', 'src/**/*.test.tsx'],
      },
    },
    ...overrides,
  };
}

export default createConfig;
