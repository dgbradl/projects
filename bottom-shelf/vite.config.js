import { defineConfig } from 'vite';

// Set BASE_PATH when serving from a sub-path (e.g. /bottom-shelf/ on GitHub Pages).
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  build: {
    outDir: 'dist',
    target: 'es2022',
  },
  test: {
    include: ['tests/unit/**/*.test.js'],
  },
});
