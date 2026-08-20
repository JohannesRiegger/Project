# Troubleshooting

## `bmg-report dev` never shows the report / blank iframe

- Confirm the harness prints its own `Local: http://...` banner (the
  harness is a separate dev server the CLI launches alongside this
  project's own `ng serve`) -- if it did not start, re-run with
  `--verbose` and check that `reporting/apps/report-harness` (or the
  CLI-bundled harness distribution) is reachable.
- Check the browser console for a `handshake_timeout` `ReportProtocolError`
  -- this means the harness's iframe host never sent `handshake.init`
  within 10s, usually a build error in the report project itself surfacing
  as a blank/erroring iframe before the SDK connects.

## `npm run build` doesn't produce a flat `dist/` folder

`bmg-report pack` expects the Angular build's browser output directly at
`dist/` (not the Angular default `dist/<project>/browser/`).
`angular.json`'s `build` architect target must keep
`"outputPath": { "base": "dist", "browser": "" }` -- do not remove this
when customizing the build configuration.

## `bmg-report validate` reports a placeholder/parameter mismatch

Every `@name` placeholder used in a `queries/*.gql`/`*.kql` file must have
a matching entry in that query's `report-plugin.json` `parameters` object,
and vice versa (an unused declared parameter is a warning, not an error).
Re-run `bmg-report capture-query` for the query in question rather than
hand-editing the placeholder/parameter pair independently -- the CLI keeps
both in sync deterministically.

Placeholders must be bare because they stand for the complete typed literal:
use `g.matchId = @matchId` and `g.game_clock < @beforeClock`. Do not use
`'@matchId'`, `datetime(@beforeClock)`, or `datetime('@beforeClock')`; the
runtime adds string quoting and the complete `datetime('...')` expression.
Current `bmg-report validate` reports these invalid forms before runtime.

## `bmg-report validate` appears to report a false positive

Run `bmg-report validate --verbose` to print each named query's expected and
captured SHA-256, canonical parameter names, and first differing generated
wrapper line. `capture-query` also verifies its newly written wrapper against
the persisted manifest before reporting success.

For diagnosis while a validator issue is being investigated, the supported
escape hatches are:

```powershell
bmg-report test --skip-validate
bmg-report pack --skip-validate
```

To isolate the scaffold's underlying scripts without invoking the CLI:

```powershell
npm run test:fixtures
npm run test:app
npm run build
```

These commands bypass only the CLI preflight. They do not establish that the
manifest is installable. Prefer the documented `--skip-validate` switches,
and rerun normal `validate`, `test`, and `pack` after the tooling issue is
resolved. Packaging still enforces non-bypassable path-safety and archive
integrity checks.

## Query returns "mock: named:\<id\>" instead of real data in dev mode

That synthetic message means `bmg-report dev --mode mock` has no captured
fixture for that named query yet (see `.bmg-report/fixtures/`). Either
switch to `--mode real` (requires the OAuth public-client sign-in flow and
a deployed dev environment), or capture a fixture with `bmg-report
capture-query --id <id> ... --capture-fixture`.

## `@bmg/report-sdk` / `@bmg/report-host-core` fails to resolve during `npm install`

The authoring tools vendor the private SDK into
`.bmg-report/vendor/report-sdk`; `package.json` resolves it through a local
`file:` dependency rather than a package feed. Re-run **Open Preview** (or
the CLI upgrade flow) so the current authoring tools refresh that vendor
directory, then reinstall dependencies if npm reports an incomplete link.

## TypeScript only offers `sdk.lifecycle.title(text)`, not `header(...)`

This indicates an older private SDK was left in `node_modules` after an
upgrade refreshed `.bmg-report/vendor/report-sdk`. npm can retain the
already-installed copy of a `file:` dependency, especially when the SDK
package version did not change. Open Preview now fingerprints the installed
and vendored SDK payloads and reinstalls dependencies when they differ,
using `npm ci` whenever a lockfile exists.

Current scaffolds also install a small bootstrap compatibility shim, but it
is a graceful fallback only: it augments the lifecycle type and, only when
the loaded runtime lacks `header`, forwards the title to the legacy
`title(text)` event. The subtitle cannot be represented by an old host; do
not rely on the shim instead of allowing Open Preview to refresh dependencies.

For the native atomic title/subtitle event, update the authoring extension,
run upgrade, and reinstall project dependencies. A current
`node_modules/@bmg/report-sdk/dist/src/lifecycle/lifecycle-manager.d.ts`
contains `header(value: LifecycleHeaderPayload): void`.

## Adding a new `tests/*.spec.ts` file that never runs / TS2307 `node:fs` errors

`npm test` runs two separate suites, not one:

- `npm run test:app` (`ng test`, i.e. `@angular/build:unit-test` with
  `runner: vitest`) bundles specs through esbuild into a jsdom-like
  browser environment. `angular.json`'s `test.options.include` is scoped
  to `../tests/**/*.spec.ts` (the builder's default `include` only globs
  inside `src/`, since it treats the Angular project's `sourceRoot` as its
  glob `cwd` -- a plain `**/*.spec.ts` include silently finds nothing
  outside `src/`). This suite can use Angular `TestBed` and the real
  `@bmg/report-sdk`, but **cannot** import Node built-ins
  (`node:fs`/`node:path`/`node:url`/...) -- esbuild bundles for a
  browser-like target here, so any `node:*` import fails with `TS2307
  Cannot find module` / `Could not resolve "node:fs"` at build time.
- `npm run test:fixtures` (`vitest run --config vitest.fixtures.config.ts`)
  runs `tests/fixtures.spec.ts` under real Node instead, for exactly this
  reason -- it reads `.bmg-report/fixtures/*.fixture.json` and
  `report-plugin.json` straight off disk.

When adding a new spec file: if it touches the DOM, Angular `TestBed`, or
`@bmg/report-sdk`'s client/testing surface, it belongs in the `ng test`
suite (no extra wiring needed, `../tests/**/*.spec.ts` already covers it).
If it needs `node:fs`/`node:path`/child processes/etc., either add it to
`vitest.fixtures.config.ts`'s `include` array (if it is also pure-Node) or
give it its own sibling `vitest.<name>.config.ts` plus a
`test:<name>` script, and add that script to `package.json`'s `test`
composite command so `bmg-report test` still runs it.

## Theme differs from the production application

The production application is light-only. Use the portable production tokens
from `src/styles.css` and do not add a synthetic dark palette based on
`sdk.theme.colorScheme`. If colors drift, compare token names and values
against `.github/instructions/borussia-design-system.instructions.md`.

## Chronicle stream never delivers data locally

In mock mode, `report-harness` uses `@bmg/report-host-core`'s
`FixtureChronicleBridge` with no pre-seeded data by default (a stream that
reports "active" status but never emits). Use the harness's
**Chronicle real/fixture inspect and replay** panel to load a canned
sequence, or run in real mode against a deployed environment to see live
data.
