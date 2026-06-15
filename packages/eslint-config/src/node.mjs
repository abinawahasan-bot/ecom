import base from './base.mjs';

export default [
  ...base,
  {
    rules: {
      'no-process-exit': 'error',
      'no-sync': 'off',
      'global-require': 'error',
      'handle-callback-err': 'error',
    },
    env: {
      node: true,
    },
  },
];
