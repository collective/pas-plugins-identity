import { defineConfig } from 'vitest/config';

// Plain vitest, on purpose: nothing in this package may need Volto or Aurora
// to run, and its tests are where that shows first.
export default defineConfig({
  resolve: {
    // Both apps install this package, so its `node_modules` links into
    // whichever installed last, and `@plone/components` may then resolve
    // another copy of React or React Aria than this package's own. A
    // component built from both would find no context around it. Every
    // import of these resolves from this package instead.
    dedupe: ['react', 'react-dom', 'react-aria-components'],
  },
  test: {
    environment: 'jsdom',
    // Testing Library unmounts after each test only when it can find a global
    // `afterEach`; without it, one test's DOM leaks into the next.
    globals: true,
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./vitest.setup.ts'],
  },
});
