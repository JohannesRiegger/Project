# Report SDK how-to

Everything a report needs to talk to its host (production BMG frontend, or
the local `report-harness` preview app) goes through `@bmg/report-sdk`.
This document is the practical companion to the SDK's own TSDoc; read
`node_modules/@bmg/report-sdk/dist/*.d.ts` for exhaustive API detail.

## Connecting

`src/main.ts` connects once, before Angular bootstraps:

```ts
const transport = await connectSandboxChannel();
const sdk = await ReportSdkClient.connect(transport);
```

`connectSandboxChannel()` auto-detects whether it is running inside a real
sandboxed `<iframe>` (production host or the harness's preview frame) and
attaches to the `MessageChannel` port the host already posted in; it never
needs a URL or token itself -- the host mediates everything.

The connected `sdk` instance is supplied to the rest of the app as a value
provider on the `REPORT_SDK_CLIENT` injection token (see
`src/app/report-sdk.token.ts`). Inject it like any other Angular
dependency: `private readonly sdk = inject(REPORT_SDK_CLIENT);`.

## Context, theme, locale, viewport

- `sdk.context` is a snapshot (`{ competitionId?, seasonId?, teamId?,
  matchId?, playerId?, locale? }`); `sdk.onContextChange(handler)`
  subscribes to host-pushed updates and returns an unsubscribe function.
- For DFL-backed reports, the host context mechanism is the only selection
  surface for competition, season, team, match, and player. Declare the
  required/accepted dimensions in `report-plugin.json`, initialize from
  `sdk.context`, reload from `sdk.onContextChange`, and show a clear
  selection-needed state when required context is absent. Do not add
  report-local dropdowns for those dimensions or use a hard-coded default.
  Controls for report-specific analytical choices that are not shared
  context dimensions remain local to the report. If a backend uses a
  different representation (for example, canonical `DFL-SEA-*` context IDs
  versus graph season labels), translate the selected context value through
  an explicit, fail-closed mapping; do not replace host selection with a
  default.
- `sdk.theme` is `{ colorScheme: 'light' | 'dark', tokens?: {...} }`;
  `sdk.onThemeChange(handler)` subscribes the same way.
- The SDK type permits multiple host themes, but the production
  `bmgmatchreport` application is currently light-only. Report visuals use
  the portable production tokens in `src/styles.css`; do not synthesize a
  dark palette merely because the protocol can describe one.
- Locale is carried as `context.locale`; format all dates/numbers through
  Angular's `DatePipe`/`DecimalPipe` (or `Intl.*` directly) using that
  locale -- never hardcode `en-US`/`de-DE`.
- Viewport/device simulation is a **harness-only** concern (see
  `reporting/apps/report-harness`'s `theme-viewport-panel`); a report
  component itself should simply be responsive CSS, not read a
  viewport-size context field.

## Queries

Every query this report executes must be a **named query** declared in
`report-plugin.json`'s `queries[]` and backed by a file under `queries/`
(`.gql` translated server-side to KQL, or `.kql` authored directly) -- the
host never trusts ad-hoc query text from a plug-in frame for anything
beyond local exploration during authoring.

1. Explore data with the analytical MCP server (`.vscode/mcp.json` for
   Copilot / VS Code, `.mcp.json` for Claude Code -- both generated from
   `.bmg-report/project.json`) and/or the harness's query
   console.
2. Once a query is right, capture it: `bmg-report capture-query --id
   <query-id> --language gql --query-file <path>` (see the CLI's own
   `--help`). Capture detects literal id candidates, proposes typed
   `@parameter` placeholders bound to report context where applicable,
   requires your confirmation, writes `queries/<id>.gql`, synchronizes
   `report-plugin.json`, regenerates typed code at
   `src/queries/<id>.query.generated.ts`, and creates the stable
   user-owned `src/queries/<id>.query.ts` entry point once.
   Query-file placeholders are always bare complete literals:
   `g.matchId = @matchId` and `g.game_clock < @beforeClock`. The runtime
   supplies string quotes or the complete `datetime('...')` expression.
3. Import the generated factory through the stable `<query-id>.query.ts`
   entry point, bind it to `sdk.query`, and execute it with the generated
   parameter type. Never re-embed a second copy of the query text.
4. Optionally capture a redacted fixture (`--capture-fixture`) so `bmg-report dev
   --mode mock` has deterministic offline data; fixtures live in
   `.bmg-report/fixtures/<id>.fixture.json`. The starter is intentionally
   query-free and has no fixture; create fixtures only for queries you have
   explored live and captured transactionally.

## Chronicle (live/replay streams)

Only relevant once `report-plugin.json`'s `capabilities` includes
`"chronicle:subscribe"` and a `chronicle` block declares allow-listed
streams. `subscribe(request, options?)` resolves to a subscription handle;
attach handlers to it rather than passing them in:

```ts
const sub = await sdk.chronicle.subscribe({
  bundle: 'events',
  typePrefix: 'de.dfl.gamedata.plays',
  subject: matchId,            // optional
  mode: 'observed-then-live',  // required: 'live' | 'observed' | 'observed-then-live'
  maxObservedItems: 500        // optional, applies to the observed modes
});
sub.onData((batch) => append(batch.items));
sub.onStatus((s) => setState(s.status));
sub.onError((e) => showError(e.message));
// later: await sub.close();
```

`observed` is Chronicle's own term for already-recorded events (it maps to
the `feedObserved`/`feedLatestObserved` hub calls), so prefer it over
"historical" when naming things in report code. The host mediates the
underlying Chronicle/SignalR connection -- a report never receives a
SignalR token or client directly. Subscriptions are closed for you on
`deactivate`/`dispose`. Use the harness's `protocol-log` panel plus
**Chronicle real/fixture inspect and replay** to debug subscriptions
locally.

## Lifecycle

Call `sdk.lifecycle.ready()` once initial render is safe and `.loading(bool)`
around async work the host might want to reflect in its shared shell. The
manifest's `displayName` and `description` are the external title and
subtitle; do not render them inside the report body. When navigation, selected
entities, or query results change that metadata, update the host-owned header
with plain text:

```ts
sdk.lifecycle.header({
  title: `${playerName} — Goalkeeping`,
  subtitle: `${seasonLabel} · Last ${matchCount} matches`
});
```

The same event works in the sandboxed production iframe and the standalone
harness because it crosses the existing `MessagePort`; the host owns all
rendering. Omit `subtitle` to hide it. The older `.title(text)` API remains
available for title-only compatibility, but new dynamic metadata should use
the atomic `.header(...)` call so title and subtitle cannot become mismatched.
Handle `sdk.lifecycle.onDeactivate(...)`/`onDispose(...)` for any resource
this report opens beyond what the SDK already tears down automatically
(Chronicle subscriptions are already closed for you on both signals).

## Testing

- `tests/sdk-conformance.spec.ts` uses `@bmg/report-sdk/testing`'s
  `createMockHostSession()` to drive the SDK against an in-memory host
  double -- no real transport/iframe needed.
- `tests/report.component.spec.ts` provides a fake/mock `ReportSdkClient`
  through the `REPORT_SDK_CLIENT` token directly in `TestBed`.
- `tests/fixtures.spec.ts` asserts `.bmg-report/fixtures/*.fixture.json`
  stays structurally valid and in sync with `report-plugin.json`'s
  declared queries.
- Run everything with `npm test`, which chains two suites: `test:app`
  (Angular's `@angular/build:unit-test` builder with the `vitest` runner,
  covering the first two files above) and `test:fixtures` (a plain
  `vitest run` invocation under real Node, covering `fixtures.spec.ts` --
  see `docs/troubleshooting.md` for why that file can't run inside
  `test:app`'s jsdom/esbuild bundle).

## AI authoring tools (Copilot and Claude Code)

This project carries authoring guidance for both tool-chains. GitHub Copilot
and Claude Code use different, non-overlapping discovery conventions, so the
same content is published twice -- but it is only *written* once.

`.github/` is the source of truth. Everything under `.claude/`, plus
`CLAUDE.md` and `.mcp.json`, is **generated** from it by `bmg-report init`
and refreshed by `bmg-report upgrade`:

| Source (edit this)                          | Generated for Claude Code       |
| ------------------------------------------- | ------------------------------- |
| `.github/copilot-instructions.md`           | imported by `CLAUDE.md`         |
| `.github/instructions/*.instructions.md`    | `.claude/skills/<name>/SKILL.md`|
| `.github/skills/<name>/SKILL.md`            | `.claude/skills/<name>/SKILL.md`|
| `.github/agents/*.agent.md`                 | `.claude/agents/<name>.md`      |
| `.github/prompts/*.prompt.md`               | `.claude/commands/<name>.md`    |
| `.bmg-report/project.json`                  | `.mcp.json` (and `.vscode/mcp.json`) |

Two of those are transformations rather than copies:

- An **instruction file becomes a skill**. Copilot attaches instruction
  files automatically via their `applyTo` globs; Claude Code has no such
  mechanism, so the derived skill is selected on its `description` alone.
  Every instruction file must therefore carry a `description` that says
  *when* to read it -- `applyTo` alone is not enough.
- **Copilot-only front-matter keys are dropped.** Agent `tools:`/`toolsets:`
  name Copilot tool ids that do not resolve in Claude Code (keeping them
  would restrict the subagent to names that mean nothing), and prompt
  `mode: agent` is not a Claude command key.

Practical consequences:

- **Edit the `.github` file, not the generated one.** Every generated file
  says so in a banner at the top. If you edit a generated file anyway,
  `bmg-report upgrade` will not overwrite it -- it writes a
  `*.upgrade.proposed` copy and a `*.upgrade.patch` beside it and leaves
  your version in place, exactly as for any other customization file.
- **Run `bmg-report upgrade` to pick up SDK guidance updates.** An existing
  project created before Claude Code support gets the whole `.claude` tree,
  `CLAUDE.md`, and `.mcp.json` added on the next upgrade.
- **`.mcp.json` is created but never rewritten**, so servers you add by hand
  survive. If its URL drifts from `.bmg-report/project.json`,
  `bmg-report validate` warns and `bmg-report configure-mcp` resyncs both
  MCP files.
- Both `.claude/` and `.github/` are committed to source control; neither is
  included in the packaged `.bmgreport` artifact.
