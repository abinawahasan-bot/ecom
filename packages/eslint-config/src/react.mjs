import base from './base.mjs';

export default [
  ...base,
  {
    rules: {
      'react/jsx-uses-react': 'off',
      'react/react-in-jsx-scope': 'off',
      'react/prop-types': 'off',
      'react/no-unknown-property': 'error',
      'react/jsx-key': 'error',
      'react/jsx-no-duplicate-props': 'error',
    },
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
];
