import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import babel from '@rollup/plugin-babel';
import { terser } from 'rollup-plugin-terser';

export default {
  input: 'src/client/index.tsx',
  output: {
    file: 'dist/client/index.js',
    format: 'umd',
    name: '@nocobase/plugin-oidc',
    // Remove exports option - let rollup decide
    globals: {
      '@nocobase/client': 'NocoBaseClient',
      'react': 'React',
      'react-dom': 'ReactDOM',
      'react-i18next': 'ReactI18next',
      'react-router-dom': 'ReactRouterDOM',
      'antd': 'Antd',
      '@ant-design/icons': 'AntdIcons',
      '@formily/antd-v5': 'FormilyAntdV5',
      '@formily/react': 'FormilyReact',
    },
  },
  plugins: [
    resolve({
      extensions: ['.js', '.jsx', '.ts', '.tsx']
    }),
    commonjs(),
    babel({
      babelHelpers: 'bundled',
      presets: [
        ['@babel/preset-env', { modules: false }],
        '@babel/preset-react',
        '@babel/preset-typescript'
      ],
      extensions: ['.js', '.jsx', '.ts', '.tsx'],
      include: ['src/client/**/*'],
      exclude: 'node_modules/**',
    }),
    // Disable terser for better debugging
    // terser({
    //   compress: {
    //     pure_getters: true,
    //     unsafe: true,
    //     unsafe_comps: true,
    //   },
    //   format: {
    //     comments: false,
    //   }
    // }),
  ],
  external: [
    '@nocobase/client',
    'react',
    'react-dom',
    'react/jsx-runtime',
    'react-i18next',
    'react-router-dom',
    'antd',
    '@ant-design/icons',
    '@formily/antd-v5',
    '@formily/react',
  ],
};