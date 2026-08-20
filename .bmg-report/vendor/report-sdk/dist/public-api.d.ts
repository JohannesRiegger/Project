/**
 * Public API surface for `@bmg/report-sdk`.
 *
 * This is the only module host, harness, and report-plug-in code should
 * import from; internal module paths under `src/` are not a stable contract.
 * Testing utilities (mock host, loopback transport) are published under the
 * `@bmg/report-sdk/testing` subpath instead of here so production report
 * bundles do not need to include them.
 */
export * from './src/index.js';
//# sourceMappingURL=public-api.d.ts.map