---
applyTo: "tests/**,**/*.spec.ts"
description: "Test conventions for this report: where specs live, how to use fixtures instead of live data, what must be asserted for queries and components, and how to run the suite. Read before writing, moving or debugging a test."
---

# Test conventions

This project's `npm test` runs **two** separate Vitest suites in
sequence (`npm run test:app && npm run test:fixtures`) -- see
`package.json` and `docs/troubleshooting.md`, "Adding a new
`tests/*.spec.ts` file". `test:app` is Angular's
`@angular/build:unit-test` builder configured with the `vitest` runner
(`angular.json`'s `test` target), which bundles specs through esbuild
into a jsdom-like environment -- real DOM/Angular `TestBed` tests only,
**no Node built-ins** (`node:fs` etc. fail to resolve there). `test:fixtures`
is a plain `vitest run --config vitest.fixtures.config.ts` invocation
that runs under real Node instead, for specs that need disk access. All
specs are plain Vitest (`describe`/`it`/`expect`/`vi`), not Jasmine/Karma,
regardless of which suite runs them.

## Three kinds of tests, three files

- **`tests/report.component.spec.ts`** (`test:app`) -- Angular `TestBed`
  component tests. Provide a hand-built fake `ReportSdkClient` (not a
  real connected one) via the `REPORT_SDK_CLIENT` token so component logic
  (signal updates, template bindings, lifecycle calls) is tested in
  isolation from the real protocol.
- **`tests/sdk-conformance.spec.ts`** (`test:app`) -- exercises the *real*
  `@bmg/report-sdk` against `@bmg/report-sdk/testing`'s
  `createMockHostSession()`/`MockReportHost`, over a real (loopback, not
  network) transport. This is the place to verify each generated
  named-query wrapper sends the stable `queryId` and parameter shape the
  mock host expects, and that context/
  theme/lifecycle calls round-trip correctly. Always connect with:
  ```ts
  const { host, clientTransport } = createMockHostSession({ onQuery });
  const [sdk] = await Promise.all([ReportSdkClient.connect(clientTransport), host.start()]);
  ```
  (both sides must be started concurrently via `Promise.all` -- calling
  `host.start()` after already `await`-ing `connect()` will deadlock).
- **`tests/fixtures.spec.ts`** (`test:fixtures`, plain Node -- not part of
  the `ng test` bundle) -- a plain structural test (no SDK/Angular
  involved) asserting every `.bmg-report/fixtures/*.fixture.json` file
  parses as valid JSON, its `queryId` matches a query declared in
  `report-plugin.json`, and its row shape matches that query's
  `resultSchema` column count. Run this after every `capture-query
  --capture-fixture` call and whenever a query's schema changes.

## Rules

- Never open a real network/iframe transport in a test -- always
  `createMockHostSession()`'s loopback transport, or a hand-built fake
  object for component-level tests.
- Never assert against wall-clock time or real Chronicle/SignalR
  connections; the mock host's `emitChronicleData`/`emitChronicleStatus`
  helpers are for exercising Chronicle handling deterministically.
- Keep component tests decoupled from the query wrapper's internals --
  provide a fake `sdk.query` whose `createNamedQuery` returns a
  pre-baked async function, rather than re-deriving a concrete named-query
  payload shape in every component test.
- Assert that the report body does not render the manifest title/subtitle or
  a duplicate top-level `<h1>`; those belong to the host shell.
- Exercise a pending query: the reserved progress indicator and initial
  skeleton must be present without visible bare `Loading...` text, then
  disappear when the query settles without displacing surrounding controls.
- Render every chart in a component test. For each data-bearing SVG
  `path`, `polyline`, `polygon`, `circle`, or `use`, assert that geometry
  attributes are present, finite, and non-empty. Assert that line marks have
  an explicit non-`none` stroke through an attribute, inline style, or tested
  computed style; a DOM node whose only color rule sets `fill` is not a
  visible line.
- Assert one rendered mark per legend series and verify selection text is
  rendered inside or immediately beside the visual, not only in a remote
  details panel.
- Component tests are necessary but not sufficient. jsdom cannot prove
  bounding boxes, clipping, zoom, print layout, or final computed browser
  presentation; the independent `report-ux-tester` browser pass remains
  mandatory.
