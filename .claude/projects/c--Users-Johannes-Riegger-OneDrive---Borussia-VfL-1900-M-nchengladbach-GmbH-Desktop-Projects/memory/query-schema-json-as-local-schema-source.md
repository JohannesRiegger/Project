---
name: query-schema-json-as-local-schema-source
description: In BMG report projects, use the captured queries/*.schema.json profiles as the schema source when the bmgMatchReport MCP data plane is unreachable, instead of blocking on it.
metadata:
    pinned: false
---

# Captured query schemas are a usable schema source

When the `bmgMatchReport` MCP server is not connected in a session (no
`listDataSources`/`runQuery` tools, and the endpoint in `.mcp.json` answers
`401 Unauthorized` to an unauthenticated call), do **not** stop and ask the
user how to get at the data model. Johannes' instruction was to build from
the query schema JSON: the `queries/*.schema.json` files that
`bmg-report capture-query` writes are an authoritative local description of
the source and are enough to author queries and report code against.

These files carry more than column names and types. Each column's
`x-bmgProfile` block records how many rows were sampled, how many were null,
whether the column was constant, and the observed value domain — for example
`allNull: true, nulls: 2000, rows: 2000` marks a column that was empty across
the whole captured sample. That profile is the right basis for design
decisions such as showing per-metric data coverage next to an aggregate,
rather than silently averaging columns that may hold no data at all.

The practical consequence: before treating a missing MCP connection as a
blocker, look for a captured schema for the query in question. Watch out for
truncated `Glob` output when doing so — a `queries/*` listing that appears to
lack the schema file may simply have been cut off, so narrow the pattern to
the directory before concluding the file does not exist.

Because a hand-authored query still needs its schema and fixture regenerated
by the CLI, say plainly that `bmg-report capture-query` must be re-run rather
than presenting the work as fully validated.
