import commonjs from '@rollup/plugin-commonjs';
import json from '@rollup/plugin-json';
import resolve from '@rollup/plugin-node-resolve';
import babel from '@rollup/plugin-babel';

export default {
  input: 'dist/client/index.js',
  output: {
    file: 'dist/client/index.js',
    format: 'umd',
    name: '@nocobase/plugin-data-source-postgres',
    globals: {
      '@nocobase/client': 'NocoBaseClient',
      '@ant-design/icons': 'AntdIcons',
      'react': 'React',
      '@formily/antd-v5': 'FormilyAntdV5',
      '@formily/react': 'FormilyReact',
      'antd': 'Antd',
    },
  },
  external: [
    '@nocobase/client',
    '@ant-design/icons',
    'react',
    '@formily/antd-v5',
    '@formily/react',
    'antd',
  ],
  plugins: [
    resolve(),
    commonjs(),
    json(),
    babel({
      babelHelpers: 'bundled',
      presets: [
        ['@babel/preset-env', { targets: { node: 'current' } }],
        '@babel/preset-react',
        '@babel/preset-typescript',
      ],
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
    }),
  ],
};
