import { defineConfig } from 'vitest/config';

/**
 * Separate, plain-Node Vitest config for tests/fixtures.spec.ts only.
 *
 * tests/fixtures.spec.ts reads `.bmg-report/fixtures/*.fixture.json` and
 * report-plugin.json directly off disk with `node:fs`/`node:path`/`node:url`.
 * The Angular `ng test` pipeline (see angular.json's "test" target) bundles
 * every spec through `@angular/build:unit-test`, which runs specs in a
 * jsdom/browser-like esbuild bundle that cannot resolve Node built-ins --
 * see docs/troubleshooting.md. This config runs that one spec file under
 * real Node instead. `npm test` runs both suites; see package.json.
 */
export default defineConfig({
  test: {
    include: ['tests/fixtures.spec.ts'],
    environment: 'node'
  }
});
