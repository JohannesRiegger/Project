---
applyTo: "queries/**,src/queries/**,report-plugin.json"
description: "Named-query authoring conventions: where query files live, how they are registered in report-plugin.json, parameter declaration and typing, result schemas, and the generated typed wrappers. Read before adding, renaming or editing a named query."
---

# Named-query authoring conventions

Every query this report executes is a **named query**: declared once in
`report-plugin.json`'s `queries[]`, backed by a `.gql`/`.kql`/`.sql` file under
`queries/`, and consumed through a generated typed wrapper under
`src/queries/`. Nothing else is a supported data path.

## Select and retain the data-source context

Data-source discovery is part of the user's intent. When a source has been
inspected in the current conversation, treat it as the active source for
subsequent report queries unless the user explicitly selects another. State
the choice before drafting: for example, "I'll query the SkillCorner
Lakehouse via SQL because that is the source we inspected." If no single
source is established, ask rather than silently choosing GQL.

Match language to source kind:

- Fabric Lakehouse, Warehouse, mirrored database, or SQL endpoint -> `sql`
  with the inspected registration `id` as `dataSourceId`.
- BMG football graph -> `gql`, using only node types and fields confirmed
  through graph schema/exploration.
- Kusto source explicitly selected for ad-hoc KQL -> `kql`.

Never translate a Lakehouse table request into guessed GQL nodes.

## Server-first query design

For every report, push as much data work to the server as the selected
query language and backend support:

- Apply context and business filters in the query, not after rows reach
  Angular.
- Perform joins, grouping, aggregation, sorting, derived calculations,
  and top-N/row limiting server-side whenever supported.
- Project only the columns the report actually consumes.
- Return only the rows needed for the current report context and visual.
- Prefer several focused named queries over one broad raw-data query when
  that reduces transferred rows or columns.

The client should render an already-purposeful result, not act as a second
query engine. Do not fetch raw events, full tables, unused columns, or
unbounded histories merely to filter, join, group, summarize, or discard
them in TypeScript. When server-side execution is impossible, document the
specific unsupported operation and keep the client-side fallback bounded.

## The capture workflow is the only way to add/change a query

Never hand-edit a query's `.gql`/`.kql`/`.sql` text and its `report-plugin.json`
parameter list independently. Instead:

1. Explore the selected source first. For SQL, inspect the complete cached
   object/column schema and, where useful, execute bounded exploratory
   projections. For GQL, confirm node types and fields exist. Never infer
   tables, nodes, columns, joins, or relationships from their likely names.
2. Execute the exact final draft through `#bmgReports.runQuery` with
   representative parameter values and the active `dataSourceId` when SQL.
   It must return the expected real columns/rows before capture. An
   unexecuted query is unfinished.
3. Run `bmg-report capture-query --id <query-id> --language <sql|gql|kql>
   --query-file <path-to-drafted-query>` (add `--capture-fixture` to also capture
   a redacted offline fixture). The command:
   - detects candidate literal values in the query text and proposes
     typed `@parameter` placeholders, binding any that match a report
     context dimension (`competitionId`, `seasonId`, `teamId`, `matchId`,
     `playerId`) as **context-bound, non-overridable** parameters, and
     leaving the rest as plain caller-supplied parameters;
   - **requires your explicit confirmation** of the proposed
     literal→placeholder mapping before writing anything;
   - writes the language-appropriate query file and synchronizes
     `report-plugin.json`'s `queries[]` entry (`path`, `parameters`,
     `resultSchema`) so the manifest and the query file can never drift
     apart;
   - infers a JSON Schema for the result shape via the gateway and writes it
     next to the query file;
   - regenerates typed parameters, positional row types, a column-index
     helper, and the `create<Id>Query(queryClient)` factory in
     `src/queries/<id>.query.generated.ts`;
   - creates `src/queries/<id>.query.ts` once as the stable user-owned entry
     point. Later captures preserve that file byte-for-byte.

For non-interactive CLI use, `--bindings` is a JSON **array**:

```json
[
  {
    "literal": "909",
    "paramName": "competitionEditionId",
    "type": "number"
  }
]
```

`--example-values` is a JSON object. Primitive strings, numbers, and booleans
are accepted and normalized by the CLI. Never guess either file shape from an
error message.

Capture is transactional: bindings, example values, live sample execution,
schema inference, manifest validation, and generated-wrapper consistency are
completed before any project file is replaced. A failed capture must leave
the previous query, manifest, schema, fixture, and wrappers byte-for-byte
unchanged.

When replacing existing functionality, keep the working query, wrapper,
model, and component path until the new query executes, captures, renders,
and opens in preview. Remove the old files only after those acceptance gates
pass.

`report-plugin.json` is the local development gateway's named-query
registry. `bmg-report validate` requires every non-analytics query entry to
have current generated capture metadata; a hand-written query file,
manifest entry, or wrapper alone is not proof that `capture-query` produced
the current declaration. `bmg-report dev` runs this validation before
starting any server and refuses to launch when the query catalogue is
inconsistent.

### Generated and user-owned query modules

`src/queries/<id>.query.generated.ts` is regenerated in full every time that
query is captured; never edit it. `src/queries/<id>.query.ts` is preserved
and may re-export generated symbols or contain query-specific extension
code. Prefer row converters and domain models in `src/app/report.models.ts`
(or another application module) so query recapture and application logic
remain independent.

### Placeholder syntax is unambiguous

Placeholders always represent the **complete typed literal** and must be
bare in GQL, KQL, and SQL query files:

```gql
FILTER g.matchId = @matchId
FILTER g.game_clock < @beforeClock
```

Never write `'@matchId'`, `datetime(@beforeClock)`, or
`datetime('@beforeClock')`. At runtime the server safely renders a string as
`'DFL-MAT-...'`, a date as `datetime('1970-...Z')`, and a number without
quotes. `bmg-report validate` rejects quoted or wrapped placeholders.

## Parameters: context-bound vs. plain

- A parameter is **context-bound** (`"context": "<dimension>"`,
  `"overridable": false`) only when it corresponds 1:1 to a single
  `ReportContext` field the host controls (`playerId`, `seasonId`,
  `teamId`, `matchId`, `competitionId`). The report component must not
  attempt to override its value.
- In DFL-backed reports, those shared DFL dimensions must be selected through
  the host report-context mechanism. Do not downgrade a competition, season,
  team, match, or player parameter to a caller-supplied value merely to
  support a report-local selector.
- Everything else is a **plain parameter** supplied by the calling
  component at query-execution time. Derive bounded presentation parameters
  in application code only when no single host context dimension represents
  them; keep that derivation independent of the generated wrapper.

## Fabric SQL source and schema workflow

These authoring operations require the signed-in user to hold
`ReportManager` (or `ReportAdministrator`). `ReportReader` can execute
installed named queries but cannot list data sources, inspect schemas, or
submit ad-hoc query text.

Before authoring SQL, call `#bmgReports.listDataSources` with no
`dataSourceId`. Choose the returned registration `id` -- **not** its Fabric
`workspaceId`, `itemId`, or `sqlEndpointId`. Then call the tool again with
that `dataSourceId`; it returns the complete cached schema of tables, views,
columns, SQL types, nullability, precision, scale, length, primary keys, and
foreign-key references available to
the report backend identity. `includeSchemas: true` retrieves every enabled
source and schema in one call when cross-source discovery is necessary.

Use only names present in that schema and qualify objects as
`[schema].[object]`. Pass the same registration `id` as `dataSourceId` to
`#bmgReports.runQuery` while exploring and to
`#bmgReports.captureNamedQuery` when capturing the final SQL query. Capture
stores `dataSourceId` in `report-plugin.json`; at runtime the SDK still calls
the generated named-query wrapper, and the host/backend route the query to
that registered endpoint without exposing a server name, database
connection string, or access token to report code.

### Known Fabric Lakehouse SQL Endpoint Limitations

- **SQL paging syntax (not a report-gateway constraint):** `OFFSET`/`FETCH`
  requires a deterministic `ORDER BY`. Prefer
  `ORDER BY [stable_key] OFFSET 0 ROWS FETCH NEXT 100 ROWS ONLY`.
- **Observed endpoint/gateway constraint:** project Lakehouse columns reported
  as SQL `real` with `CAST([column] AS float)`. Raw `real` values can fail
  result serialization even though `real` is a valid SQL type.
- **Cached discovery caveat:** `listDataSources` returns cached schema
  metadata. If execution reports an invalid object or column, refresh the
  registration and verify the endpoint's current schema name; do not assume
  `dbo`. This is cache/runtime drift, not a SQL-standard restriction.
- Query parameter types are exactly `"string"`, `"number"`, `"boolean"`,
  and `"date"`. Use `"number"` for integer-valued parameters; `"integer"`
  is not a valid report manifest parameter type. This vocabulary is a BMG
  manifest contract, not the SQL type system.
- Nullable optional-filter predicates such as
  `(@teamId IS NULL OR teamId = @teamId)` are not supported reliably
  through the observed named-query/Fabric endpoint path. Prefer required
  parameters with an explicit sentinel value agreed by the query, or
  separate query ids for filtered and unfiltered variants.
- **Observed endpoint constraint:** `STRING_AGG` is unavailable on the
  Lakehouse SQL endpoint used by report data sources. Return bounded grouped
  rows and perform only the final presentation join in the report.
- **Observed endpoint behavior:** `TOP` has not reliably bounded every
  Lakehouse query shape in this authoring path. For deterministic previews,
  use `ORDER BY ... OFFSET 0 ROWS FETCH NEXT n ROWS ONLY` and retain the
  report gateway's row limit. `TOP` remains valid T-SQL syntax; this guidance
  describes observed endpoint behavior rather than a SQL-standard rule.
- Avoid `DISTINCT` over wide Lakehouse tables. Project only required columns
  and prefer `GROUP BY` over the narrow projected key set.
- Treat a query taking more than five seconds as a preview performance
  warning. Narrow its source, filters, projection, and grouping before
  increasing timeouts.

## GQL grammar

Queries are Cypher-like: `MATCH (var:NodeType) FILTER <conditions> RETURN
<expr, ...> [GROUP BY ...] [ORDER BY ...] [LIMIT n]`. Supported
aggregates: `count, sum, avg, min, max, countif, sumif, avgif, minif,
maxif, median, percentile, stdev, variance, take_any, dcount`. Only use
field names present in the backend's allow-listed schema for the node
type you `MATCH` -- an unlisted field fails server-side translation, not
local validation. There is no confirmed comment syntax in `.gql` files;
document query intent in the paired typed-wrapper file's TSDoc instead of
inline comments.

## Fixtures

- Fixtures back `bmg-report dev --mode mock` and `bmg-report test`'s
  offline runs; they live at `.bmg-report/fixtures/<queryId>.fixture.json`
  (never `queries/<id>.fixture.json` -- `pack.ts` never packages fixtures
  at all, so this is purely a workspace-layout convention, not a
  packaging concern).
- A captured fixture is **redacted by the CLI's default redaction
  profile** unless every column is explicitly marked `"keep"` -- treat
  any fixture value as potentially synthetic/redacted, never as real
  personal data safe to commit assuming otherwise.
- Starter fixtures are entirely synthetic. Replace or extend them with real
  captured-and-redacted fixtures as you add queries, never with un-redacted
  production data. **The fixture filename must always be
  exactly `<queryId>.fixture.json`** -- `FixtureQueryStore.loadNamed()`
  looks fixtures up by that exact filename (not by the `queryId` field
  inside the JSON), so a mismatched filename silently falls back to a
  synthetic placeholder result instead of the intended fixture data.
