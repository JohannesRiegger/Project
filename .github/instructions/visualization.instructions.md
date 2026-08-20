---
applyTo: "**"
description: "How to build report visualizations: which chart type answers which question, the pitch/heatmap/shot-map primitives available, sizing and responsiveness, and accessibility of graphical output. Read before adding or changing any chart, pitch plot or other visual."
---

# Building report visualizations

Visualizations must match the production `bmgmatchreport` application and
follow `.github/instructions/borussia-design-system.instructions.md`.

## Workflow

1. Discover the available source/schema and retrieve data through the report
   gateway.
2. Push filters, joins, grouping, aggregation, calculated metrics, ordering,
   and limits to the server.
3. Transfer only chart-ready rows and fields. Never fetch a broad event set
   merely to filter or aggregate it in Angular.
4. Choose the simplest visual that answers the analytical question.
5. Render with semantic HTML and native SVG where practical.
6. Verify labels, units, empty/error states, keyboard behavior, contrast, and
   responsive layout.

For standalone exported HTML, inline the required CSS/SVG/JS and use the same
portable tokens. For an Angular report, render inside the component; do not
write temporary local files or depend on Python/matplotlib.

## Selection guide

- **KPI tile:** one current value with an explicit unit and optional baseline.
- **Bar/dot plot:** categorical ranking or comparison. Sort by analytical
  value; start quantitative bars at zero unless the truncation is explicit.
- **Line/area chart:** ordered time series. Use a real time/minute axis and
  show data gaps rather than interpolating invented values.
- **Direct comparison:** paired bars/dots for home/guest metrics.
- **Timeline:** discrete match events ordered by section-aware match clock.
- **Shot map:** shots with real coordinates; size by xG and distinguish result
  with shape/stroke as well as color.
- **Pass map/network:** only when origin/destination or edge data exists.
  Avoid unreadable all-pass hairballs; aggregate or filter server-side.
- **Heatmap:** only from real spatial bins/densities with a labeled scale.
- **Table:** exact values, many dimensions, or when precision matters more
  than shape.
- **Radar chart:** avoid by default; normalized axes obscure magnitude and
  comparison. Use a dot plot or small multiples unless radar is explicitly
  required.

## Production visual language

- Light-only canvas and surfaces.
- Signika for chart labels and annotations; Bungee only for a short display
  title when needed.
- Primary/secondary text: `--bmg-dark-text` / `--bmg-text-gray`.
- Grid/dividers: `--bmg-medium-gray`.
- Default team series: `--chart-home-*` and `--chart-guest-*`.
- If shirt colors are available, resolve conflicts as the app does: preserve
  distinct primary colors, darken/replace a conflicting guest color, use its
  secondary color when suitable, and fall back to charcoal. Add a dark outline
  to light series.
- Never use an opponent color without a contrast/conflict check.
- Use `--bmg-success`, `--bmg-warning`, `--bmg-error`, and `--bmg-info` only
  for semantic state—not team identity.

## Pitch geometry

- Pitch: 105m x 68m.
- SVG view box: `-52.5 -34 105 68`.
- Origin: center; x in `[-52.5, 52.5]`, y in `[-34, 34]`.
- If normalizing attack toward the right, negate x only. Do not negate y.
- Draw pitch markings with tokenized colors and stroke width <= 0.5.
- Never invent or impute missing coordinates. Choose a non-spatial visual.

Example shell:

```html
<figure class="bmg-chart">
  <figcaption>Shot locations — BMG vs opponent</figcaption>
  <svg viewBox="-52.5 -34 105 68" role="img"
       aria-label="Shot locations for BMG and the opponent">
    <rect x="-52.5" y="-34" width="105" height="68"
          fill="var(--bmg-surface-secondary)"
          stroke="var(--bmg-border-medium)" stroke-width="0.3" />
    <circle cx="0" cy="0" r="9.15" fill="none"
            stroke="var(--bmg-border-medium)" stroke-width="0.3" />
  </svg>
</figure>
```

## Truthfulness and accessibility

- Derive all marks, labels, totals, domains, and annotations from query data.
- State metric definitions, population, time range, and units.
- Do not silently round; format for display while retaining exact source data.
- Provide visible titles and direct labels or a legend.
- Never encode meaning with color alone; pair it with shape, dash, symbol, or
  text.
- SVG uses `role="img"` with an accessible name and concise summary.
- Interactive marks are keyboard reachable; decorative marks are hidden from
  assistive technology.
- Show explicit loading, empty, partial-data, and error states.
- Respect `sdk.context.locale` for numbers, dates, and text direction.
