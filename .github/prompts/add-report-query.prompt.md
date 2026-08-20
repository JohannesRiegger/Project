---
mode: agent
description: Capture a new named query end-to-end with bmg-report capture-query -- placeholder parameterization, manifest sync, typed wrapper, and a redacted fixture.
---

Add a new named query to this report using the CLI's capture workflow --
never hand-author a `queries/*.gql` file and a `report-plugin.json` entry
independently (see `.github/instructions/report-query.instructions.md`).

1. Establish the active data source from conversation context. If a source
   was just inspected, retain it and state that choice; if multiple sources
   remain plausible, ask. Never silently default to GQL. Map Lakehouse/
   Warehouse/SQL endpoint to `sql` plus its registration `dataSourceId`;
   use `gql` only for the explicitly selected football graph.
2. Inspect the selected schema before drafting. For SQL, call
   `#bmgReports.listDataSources` with the active `dataSourceId` and use only
   returned tables, columns, types, and relationships. For GQL, confirm the
   target node types and fields exist. Never guess names.
3. Ask me for (or confirm from context) the query's purpose and which
   report-context dimensions (`playerId`, `seasonId`, `teamId`, `matchId`,
   `competitionId`) it should bind to versus accept as caller parameters.
4. Draft the query in the selected language. Push all
   supported filtering, joining, grouping, aggregation, ordering,
   projection, and limiting into the query. Return only the rows and
   columns the report actually consumes; do not fetch broad/raw data for
   Angular to filter, reshape, summarize, or discard.
5. Execute the exact draft with representative values through
   `#bmgReports.runQuery` (including the active `dataSourceId` for SQL).
   Do not capture or proceed until it succeeds and returns the expected real
   columns/rows.
6. Run:
   ```
   bmg-report capture-query --id <kebab-case-query-id> --language <sql|gql|kql> --query-file <path-to-draft> --capture-fixture
   ```
7. **Review the proposed literal→placeholder parameterization carefully
   before confirming** -- verify every context-bound parameter is
   correctly matched to its dimension and marked non-overridable, and
   every plain parameter has a sensible type.
8. After capture, review the generated query/schema,
   `queries/<id>.schema.json`, `report-plugin.json` diff,
   `.bmg-report/fixtures/<id>.fixture.json`, and
   `src/queries/<id>.query.ts` -- confirm the fixture is actually redacted
   (no real personal data) unless you have deliberately marked every
   column `"keep"` for a reason you can justify.
9. Wire the new typed wrapper into a component (see
   `.github/prompts/create-report-view.prompt.md`), and extend
   `tests/fixtures.spec.ts`'s coverage implicitly by re-running
   `bmg-report test` (it iterates every fixture file automatically).
10. Keep any existing working implementation until the replacement renders
    successfully in `bmg-report dev`. Then run `bmg-report validate`,
    `bmg-report test`, and open the preview without startup/validation
    errors before removing old files or declaring completion.
