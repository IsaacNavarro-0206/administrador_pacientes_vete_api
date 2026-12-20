import { defineConfig } from 'vitest/config';
import tsconfigPaths from 'vite-tsconfig-paths';

export default defineConfig({
  plugins: [tsconfigPaths()],
  test: {
    globals: true,
    root: './',
    include: ['**/*.e2e-spec.ts'],
    // The files share a database and clean it between tests
    fileParallelism: false,
    // These take precedence over .env: the tests delete data, so they must never
    // point to the development database.
    env: {
      MONGO_URI:
        process.env.MONGO_URI_TEST ?? 'mongodb://localhost:27017/apv_e2e',
      JWT_SECRET: 'e2e-secret',
      FRONTEND_URL: 'http://front.test',
      EMAIL_HOST: 'localhost',
      EMAIL_PORT: '2525',
      EMAIL_USER: 'test',
      EMAIL_PASS: 'test',
    },
  },
});
