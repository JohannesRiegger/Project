# Copilot instructions for this report project

This project is a standalone **BMG report plug-in** scaffolded from
`reporting/templates/angular-report` by `bmg-report init` (see
`docs/report-plugin-framework-plan.md` in the main BMG match-report
monorepo, if you have access to it). It is designed to be developed,
tested, and packaged **entirely on its own** -- it has no dependency on
`frontend/` or `backend/` and must never import from them.

## What this project is

- An Angular 20 standalone application with exactly one root component
  (`src/app/report.component.ts`) that a host (the production BMG
  frontend, or the local `report-harness` preview app) loads inside a
  sandboxed `<iframe>`.
- All host communication goes through `@bmg/report-sdk`, connected once in
  `src/main.ts` before Angular bootstraps. Never reach outside the SDK for
  context, theme, queries, or Chronicle data -- see
  `docs/report-sdk-how-to.md`.
- All data comes from **named queries** declared in `report-plugin.json`
  and backed by files under `queries/`. A report component never issues
  ad-hoc query text at runtime.
- The host owns the shared report header. `report-plugin.json`'s
  `displayName` and `description` are rendered externally as title and
  subtitle; the Angular plug-in renders body content only and never repeats
  them as an `<h1>`, hero, or title card.
- Loading UI must preserve geometry: use final-shape skeletons for initial
  loads and reserved-size progress rings for refreshes, with visually hidden
  live-region text. Never show visible bare `Loading...` text.
- Visual design follows the shared **BMG Match Report** design system --
  `.github/instructions/borussia-design-system.instructions.md`. See also
  `docs/style-guide.md` for this project's specific conventions.

## Instruction files

| File | Applies to | Purpose |
| --- | --- | --- |
| `.github/instructions/angular-report.instructions.md` | `**/*.ts`, `**/*.html` | Standalone-component conventions, signals, SDK injection pattern. |
| `.github/instructions/report-query.instructions.md` | `queries/**`, `src/queries/**` | Named-query authoring, capture workflow, typed wrappers, fixtures. |
| `.github/instructions/accessibility.instructions.md` | `**/*.html`, `**/*.css` | Contrast, ARIA, keyboard/focus rules layered on top of the Borussia system. |
| `.github/instructions/report-testing.instructions.md` | `tests/**`, `**/*.spec.ts` | Vitest/SDK-conformance test conventions. |
| `.github/instructions/borussia-design-system.instructions.md` | `**` | The shared design-token/component reference (do not hand-edit; see its own header). |
| `.github/instructions/domain-knowledge.instructions.md` | `**` | Football analytics frameworks, formulas, interpretation rules, and metric acquisition. |
| `.github/instructions/football-analytics.instructions.md` | `**` | GQL graph patterns, node/edge references, schema inspection, and common football queries. |
| `.github/instructions/visualization.instructions.md` | `**` | Pitch/statistical chart selection, coordinate conventions, and truthful visualization rules. |
| `.github/instructions/report-information-design.instructions.md` | `**/*.html`, `**/*.css`, `**/*.ts` | Self-contained analytical elements, overview/detail navigation, grouped large collections, and A4 print requirements. |
| `.github/instructions/tensor-data.instructions.md` | `**` | Tracking-data tensors, coordinate orientation, frame-rate, and physical/spatial primitives. |

## Agents

- `.github/agents/report-author.agent.md` -- the primary agent for this
  project: query capture, component authoring, manifest/fixture upkeep,
  running the CLI lifecycle.
- `.github/agents/borussia-designer.agent.md` -- a shared, portable design
  consultant agent; invoke it specifically for visual/styling decisions.
- `.github/agents/report-ux-tester.agent.md` -- independent, read-only
  browser-level acceptance tester. The report author must obtain its explicit
  `PASS` after inspecting the real rendered preview before handoff.
- `.github/agents/bmg-visualizer.agent.md` -- renders sourced report data
  into self-contained, accessible Borussia/Fabric HTML and SVG.
- `.github/agents/matchreport.agent.md` -- assembles a factual live or
  post-match report brief and delegates rendering to the visualizer.
- `.github/agents/player-dossier.agent.md` -- builds a resolved,
  season-level player evidence brief and delegates dossier rendering.
- `.github/agents/prematch-report.agent.md` -- builds fixture, form,
  threat, set-piece, and reproducible Poisson forecast briefs.

## Skills

- `.github/skills/bmg-goal-analysis/SKILL.md` -- reconstructs one goal or
  major chance from event and 25 Hz tracking data into an accessible,
  printable, animated report.

## Prompts

Reusable prompts live in `.github/prompts/` (`create-report-view`,
`add-report-query`, `diagnose-chronicle-stream`, `test-report-context`,
`package-report`) -- each is a self-contained walkthrough for a common
authoring task using the `bmg-report` CLI.

## Claude Code

The same guidance is published for Claude Code as `CLAUDE.md` plus
`.claude/skills/`, `.claude/agents/`, and `.claude/commands/`, and the
analytical MCP server is registered a second time in `.mcp.json` at the
project root. Those files are **generated** from the `.github` artefacts
above by `bmg-report init`/`upgrade` -- always edit the `.github` source and
re-run `bmg-report upgrade`, never the generated copy. Because an instruction
file becomes a skill (Claude Code has no `applyTo` equivalent), every
`.github/instructions/*.instructions.md` must carry a `description` stating
when it should be read. See `docs/report-sdk-how-to.md` for the full mapping.

## Hard rules

1. **Execute explicit BMG tool references first.** When a prompt references
   `#bmgReports.*` or asks to find/inspect a data source, call that BMG tool
   before reading memory, project files, prior chat/session artifacts,
   search results, or terminal output. Source discovery requires
   `listDataSources` followed by `listDataSources(dataSourceId: ...)` for
   the selected registration before workspace inspection or query drafting.
2. **Never** add a dependency on `frontend/`, `backend/`, or any path
   outside this project directory -- a real consumer of this template
   only has this folder, nothing else from the monorepo.
3. **Never** hand-edit a generated/captured file's structure independent
   of the CLI that produced it (`report-plugin.json`'s `queries[]`,
   `.bmg-report/fixtures/*.fixture.json`, `src/queries/*.query.ts`) --
   re-run `bmg-report capture-query`/`validate` instead so the manifest,
   fixture, and typed wrapper never drift out of sync with each other.
4. **Never** commit a real OAuth token, connection string, or other
   secret to this project -- `bmg-report login` caches tokens outside the
   workspace (DPAPI-protected, outside any project directory); real-mode
   `bmg-report dev` never exposes that token to report code, only to the
   local dev-gateway process.
5. Run `npm run build` (via `bmg-report pack`, not directly) before
   assuming a change is packageable -- the flattened `dist/` output shape
   is required by packaging and is easy to break by editing
   `angular.json`'s `outputPath` unintentionally.
   Never run `npm install`, `npm run build`, `npm test`, `ng`, or `tsc`
   directly; `bmg-report dev`, `test`, and `pack` prepare dependencies and
   own those lifecycle operations.
6. **Push data work to the server.** Every report query must perform as
   much filtering, joining, grouping, aggregation, ordering, projection,
   and row limiting as the query language and backend allow. Do not fetch
   raw or broadly scoped rows and reproduce server-capable query work in
   Angular.
7. **Minimize client data transfer.** Return only the rows and columns the
   report actually renders or uses. Prefer compact server-computed
   aggregates and purpose-built named queries over large general-purpose
   result sets that the client filters, reshapes, or summarizes.
8. **Retain the selected data source.** A source inspected in the current
   conversation is active for subsequent report work unless the user
   explicitly changes it. State the choice; ask when ambiguous. Lakehouse/
   Warehouse/SQL endpoint means SQL plus registration `dataSourceId`; never
   substitute guessed GQL nodes.
9. **Inspect before authoring.** Read the selected source's tables, columns,
   types, and relationships (or confirmed graph node schema) before writing
   queries. Never invent data-model names.
10. **Execute before capture.** Every final query draft must succeed through
   `bmgReports.runQuery` with representative values before capture. A report
   is done only after query execution, capture, CLI validation/test/build,
   and a data-rendering preview all succeed.
11. **Replace safely.** Keep existing working queries, wrappers, models, and
    views until the replacement passes every acceptance gate; remove them
    only as the final migration step.
12. **Require independent rendered UX acceptance.** Before any completion
    claim, invoke `report-ux-tester` against the real standalone harness.
    Query results, unit tests, populated signals, and a server-ready message do
    not prove that SVG/chart marks are visible. Fix every `NEEDS WORK` finding
    and repeat the review until it returns `PASS`; `BLOCKED` is not completion.
13. **Make every analytical element self-contained.** Each chart/table/panel
    must visibly explain what it shows, how to read every axis/encoding, the
    active population and selection, and the available drill-down action.
    Derived axes and quadrants must be translated into football meaning.
14. **Separate overview from detail.** Comparison/exploration and a complete
    entity profile are separate report pages with explicit navigation and
    preserved context. Never append a full profile beneath a long overview.
15. **Organize large populations.** Group entities by the report's analytical
    structure, show one selected group at a time, and paginate groups larger
    than 25 rows. Never render hundreds of players as one flat list.
16. **Ship A4 print CSS.** Every report must define `@page` and `@media print`
    rules. Detail pages must print independently on A4 without clipped charts,
    horizontal scrolling, interactive controls, or color-only meaning.
17. **Preserve full diagnostics.** Do not pipe build/test output into grep,
    `Select-String`, or another filter. Diagnose from the complete captured
    output so earlier failures and warnings are not lost.
18. **Do not retry denied shell mutations.** After one confirmed permission
    denial, switch to the provided file tools rather than trying alternate
    PowerShell, cmd, sleep, or delete spellings.
