---
applyTo: "**/*.html,**/*.css,**/*.ts"
description: "Information design and print rules for reports: page structure, reading order, density, table and chart conventions, and what must survive a PDF/print render. Read when laying out a report, deciding what to show, or fixing print output."
---

# Report information design and print rules

Reports are decision documents, not undifferentiated dashboards. Every page
and visual element must make its purpose, interpretation, and next action
understandable without relying on prose elsewhere on the page.

## Self-contained elements

Every chart, table, KPI group, or analytical panel must include:

1. A specific visible heading that states what is being compared.
2. A short visible "How to read this" explanation.
3. Units, population/filter context, and the meaning of axes, quadrants,
   colors, shapes, lines, and reference values.
4. A legend next to the visual when encoding is not obvious.
5. The currently selected entity rendered inside or immediately beside the
   visual; selection must never be communicated by color alone.
6. A local action or navigation affordance when the element supports
   drill-down.

Do not make users infer what "PC1", "PC2", an unlabeled quadrant, a zero
line, or a color means. For derived axes such as PCA components, show the
strongest positive and negative contributing dimensions and describe each
quadrant in football terms. If an axis cannot be explained, do not publish
the chart.

## Overview and detail navigation

- Separate overview/exploration from a full entity profile. The overview
  page supports comparison and selection; the detail page is a coherent,
  independently understandable document for one entity.
- Use visible page navigation with an active state, a clear return path, and
  host-header updates through `sdk.lifecycle.header(...)`.
- Selecting an entity in a chart may update an in-chart label and local
  summary. Opening its full profile is an explicit action.
- Preserve filters and selected entity when moving between pages.
- Do not place a full profile below a long overview and call that navigation.

## Organizing large collections

- Never render hundreds of heterogeneous entities as one top-to-bottom list.
- Group entities by the analytical structure the report claims to explain
  (cluster, role, team, position, cohort, or period).
- Present group summaries first, then one selected group at a time.
- Paginate or progressively disclose groups larger than 25 rows.
- State the visible range and total count, and provide keyboard-operable
  previous/next controls.

## Printable A4 detail pages

Every report must ship an explicit print stylesheet:

```css
@page {
  size: A4 portrait;
  margin: 12mm;
}

@media print {
  .screen-only,
  .report-page-nav,
  button,
  select,
  input {
    display: none !important;
  }

  .report-shell,
  .report-view,
  .bmg-card {
    width: auto;
    max-width: none;
    margin: 0;
    box-shadow: none;
  }

  .report-print-page {
    break-after: page;
  }

  .report-print-avoid-break {
    break-inside: avoid;
  }
}
```

The detail page must remain legible in print preview at A4 portrait size:

- no horizontal scrolling;
- no clipped chart labels or table columns;
- meaningful headings repeated before continued tables;
- interactive-only controls hidden;
- backgrounds and color are not the sole carriers of meaning;
- links and selected entities remain identifiable in monochrome.

## Acceptance

The independent `report-ux-tester` must inspect:

- whether each visual explains itself;
- whether selection is visible in the visual;
- whether large collections are grouped and bounded;
- whether overview/detail navigation preserves context;
- A4 print preview for clipping, pagination, and hidden controls.

