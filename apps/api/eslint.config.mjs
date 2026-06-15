import node from '@ecom/eslint-config/node';

export default [...node, { ignores: ['dist/**', '.turbo/**', 'coverage/**'] }];
