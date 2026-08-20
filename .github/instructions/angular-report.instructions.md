---
applyTo: "**/*.ts,**/*.html"
description: "Angular component conventions for this report: standalone components, signals, change detection, the report context and lifecycle, and how components consume query results. Read before adding or restructuring any component in this project."
---

# Angular report component conventions

This project has exactly one root component
(`src/app/report.component.ts`, selector `app-root`) bootstrapped by
`src/main.ts` after the SDK connects. Follow these conventions for any
component this report adds.

## Standalone, signals-first

- Every component is `standalone: true` (the default in Angular 20 -- do
  not add `standalone: false` or an `NgModule`).
- Use `changeDetection: ChangeDetectionStrategy.OnPush` on every component.
- Prefer signals (`signal()`, `computed()`) over `BehaviorSubject`/manual
  `ChangeDetectorRef.markForCheck()` for component state driven by SDK
  events or query results. Keep loading, errors, context selections, rows,
  and derived presentation state in narrowly scoped signals.
- Inject dependencies with `inject()` at field-initializer position, not
  constructor parameters (`private readonly sdk = inject(REPORT_SDK_CLIENT);`).

## SDK access

- The connected `ReportSdkClient` is provided at the app root via the
  `REPORT_SDK_CLIENT` injection token (`src/app/report-sdk.token.ts`) --
  inject that token, never re-call `ReportSdkClient.connect()` from a
  child component.
- Subscribe to `sdk.onContextChange`/`sdk.onThemeChange` in `ngOnInit`
  (or a constructor `effect`), and always store and call the returned
  unsubscribe function via `inject(DestroyRef).onDestroy(...)` -- never
  leave a dangling subscription.
- **DFL context is host-owned.** For DFL-backed reports, competition,
  season, team, match, and player selection must come from `sdk.context`
  and `sdk.onContextChange`. Declare the dimensions the report needs in
  `report-plugin.json`'s `context.accepted`/`context.required`; do not render
  a competing report-local selector for those dimensions or silently fall
  back to a hard-coded club, season, match, or player. A report may still
  offer analytical controls that are not context dimensions.
- Call `sdk.lifecycle.ready()` once the component's first meaningful
  paint is safe (after the initial query settles, success or error), and
  wrap every async query call with `sdk.lifecycle.loading(true/false)`.
  Use `try`/`catch`/`finally` so loading is always cleared and errors are
  surfaced without coupling instructions to one scaffold method name.

## Queries

- Only call generated typed-wrapper functions from `src/queries/*.query.ts`
  by passing `sdk.query` to the generated factory; never inline a second
  copy of query text or call `sdk.query.createNamedQuery` directly outside
  a wrapper file -- see `report-query.instructions.md`.
- Map raw `QueryResult<TRow>.rows` (positional `JsonValue[]` tuples) into
  a report-domain typed interface immediately at the query boundary. Add a
  named mapper in `report.models.ts`; never pass positional arrays into
  template bindings.
- Use the generated `indexXxxColumns(result.columns)` helper and read cells
  by column name. Never hard-code numeric indexes: the gateway may append
  synthetic navigation/display columns after the query's projected columns.

## Angular control flow in lists

- VS Code's plain HTML content-model validator can incorrectly treat an
  Angular `@for`/`@if` block header as a text child of `<ul>` or `<ol>`.
  When this produces a false diagnostic, use `<div role="list">` with
  `role="listitem"` children. Preserve equivalent list semantics; do not
  suppress the diagnostic or remove accessibility roles.

## Styling

- The host application owns the report title and subtitle from
  `report-plugin.json` (`displayName` and `description`). Components render
  body content only: do not add a duplicate report `<h1>`, subtitle, hero,
  or title card. Use `<h2>` and lower levels for body sections. For
  navigation- or data-driven metadata, call
  `sdk.lifecycle.header({ title, subtitle })`; pass plain text only and let
  the host render it outside the sandbox.
- Global design tokens and shared component-pattern classes
  (`.bmg-kpi-grid`, `.bmg-table`, `.bmg-card`, `.bmg-context-bar`,
  `.bmg-error-banner`, ...) live in `src/styles.css` and are already
  loaded globally via `angular.json`'s top-level `styles` array -- reuse
  them; do not redeclare a shape/behavior a shared class already
  provides in a component's own `styleUrl` file.
- A component's own `.css` file should only ever add component-local
  layout (flex/grid placement, spacing) -- see `report.component.css`.
- Follow `.github/instructions/borussia-design-system.instructions.md`
  and `docs/style-guide.md` for every colour/spacing/typography decision.
- Never expose a bare visible `Loading...` string. Initial loading uses
  layout-stable skeletons shaped like the final content; refresh loading uses
  a reserved-size `.bmg-progress-ring` without moving adjacent controls.
  Keep a visually hidden live-region announcement for assistive technology.

## Theme behavior

- The production BMG application is light-only. Keep the portable production
  tokens in `src/styles.css`; do not create dark-mode overrides from
  `sdk.theme.colorScheme`.
- `sdk.theme.tokens` may carry host metadata, but a report must not invent
  undocumented token names or a second theme vocabulary.
