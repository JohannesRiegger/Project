---
mode: agent
description: Scaffold a new visualization/section inside this report's single root component (or a new standalone child component), styled with the Borussia design system.
---

Add a new report view to this project.

Ask me (if not already clear from context):

- What data does this view show, and is a named query for it already
  declared in `report-plugin.json`, or does one need to be captured first
  (`bmg-report capture-query`, see `.github/prompts/add-report-query.prompt.md`)?
- Which data source is active? Retain the source most recently inspected in
  this conversation; ask only when no single source is established. A
  Lakehouse/Warehouse requires SQL and its registration `dataSourceId`.
- Should this live directly in `src/app/report.component.html`, or as a
  new standalone child component under `src/app/`?

Then:

1. If a new component is needed, create it as `standalone: true`,
   `changeDetection: ChangeDetectionStrategy.OnPush`, following
   `.github/instructions/angular-report.instructions.md` (signals for
   state, `inject()` for the SDK token, typed row mapping at the query
   boundary).
2. Reuse shared classes from `src/styles.css`
   (`.bmg-kpi-grid`/`.bmg-table`/`.bmg-card`/`.bmg-context-bar`/etc.)
   rather than inventing new CSS for a pattern that already exists; for
   anything genuinely new, consult
   `.github/agents/borussia-designer.agent.md` and
   `.github/instructions/borussia-design-system.instructions.md` for the
   production tokens, component grammar, and visualization rules.
3. Keep the view body-only. The host renders `report-plugin.json`'s
   `displayName` and `description` as the shared title/subtitle; do not add
   another report `<h1>` or subtitle inside the component.
4. Use the scaffold's layout-stable skeleton/progress patterns for async
   data. Never insert visible bare `Loading...` text.
5. Apply `.github/instructions/accessibility.instructions.md` (semantic
   table markup, `aria-live` loading state, `role="alert"` error state,
   labelled KPI tiles, keyboard/focus).
6. Wire the view's data from the appropriate typed query wrapper in
   `src/queries/*.query.ts` -- never inline query text in the component.
7. Add/extend `tests/report.component.spec.ts` to cover the new view's
   rendering with a fake SDK (see the existing tests in that file for the
   fake-SDK pattern).
8. If adding/replacing queries, inspect the selected schema and execute
   every exact draft successfully through `#bmgReports.runQuery` with
   representative values before capture. Keep the old working view/files
   until the replacement is verified.
9. Run `bmg-report validate` and `bmg-report test`, then open
   `bmg-report dev` and confirm the preview starts without validation errors
   and renders real data. Build/tests alone do not complete a report.
