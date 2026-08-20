---
applyTo: "**/*.html,**/*.css,**/*.scss,**/*.ts"
description: "The BMG Match Report design system: colour tokens, typography, spacing, layout primitives, component patterns, and print rules. Read before writing or reviewing any report markup, styling, or component template, and whenever a visual decision needs to match the production application."
---

# BMG Match Report design system

This is the portable report-authoring contract for the design system
**actually used by the `bmgmatchreport` application**. Its source of truth is:

- `frontend/src/styles.css` for global brand, semantic, chart, typography,
  radius, shadow, motion, focus, and z-index tokens.
- `frontend/src/app/layouts/main-layout/main-layout.component.css` for
  application surface/text/border aliases.
- `frontend/src/app/shared/styles/bmg-table-system.css` and
  `frontend/src/app/shared/components/data-table/` for data-table styling.
- `frontend/src/app/shared/utils/team-color.util.ts` for team-color conflict
  handling in charts.

A standalone report cannot import those app files, so its scaffold carries
the equivalent tokens locally. Do not use `borussia.de`, a marketing-site
specimen, or an invented dark football aesthetic as a report UI reference.

## Non-negotiable visual direction

- The production application is **light-only** (`color-scheme: light only`).
  Reports use light application surfaces; do not invent dark-mode overrides,
  black hero sections, brush textures, tilted headings, or neon green.
- Report content is compact, data-first application UI. Use white/light-gray
  surfaces, restrained elevation, clear hierarchy, and green as an accent.
- Signika is the body/UI typeface. Bungee is limited to short report titles,
  scores, and other compact display text. Never use Bungee for body copy,
  tables, labels, or long headings.
- Reuse the actual `--bmg-*`, `--fluent-*`, `--chart-*`, and
  `--bmg-table-*` names below. Do not create a parallel token vocabulary.

## Portable production tokens

Copy these values verbatim into a standalone report's `:root`. In an Angular
report scaffold they already live in `src/styles.css`.

```css
:root {
  color-scheme: light only;

  --bmg-primary-green: #00A859;
  --bmg-dark-green: #004225;
  --bmg-forest-green: #002A18;
  --bmg-black: #000000;
  --bmg-white: #FFFFFF;
  --bmg-gold: #FFD700;

  --bmg-light-background: #FAFAFA;
  --bmg-medium-gray: #E5E5E5;
  --bmg-medium-dark: #CCCCCC;
  --bmg-text-gray: #666666;
  --bmg-dark-text: #1A1A1A;

  --bmg-success: #2E7D32;
  --bmg-warning: #E65100;
  --bmg-error: #C62828;
  --bmg-info: #0056B3;

  --fluent-background-primary: var(--bmg-white);
  --fluent-background-secondary: var(--bmg-light-background);
  --fluent-background-accent-light: rgba(0, 168, 89, 0.1);
  --fluent-text-primary: var(--bmg-dark-text);
  --fluent-text-secondary: var(--bmg-text-gray);
  --fluent-text-accent: var(--bmg-primary-green);
  --fluent-border-primary: var(--bmg-medium-gray);
  --fluent-border-accent: var(--bmg-primary-green);
  --fluent-danger: var(--bmg-error);

  --bmg-surface-primary: var(--bmg-white);
  --bmg-surface-secondary: #F5F7FA;
  --bmg-surface-tertiary: #EDF2F7;
  --bmg-text-primary: var(--bmg-dark-text);
  --bmg-text-secondary: #4A5568;
  --bmg-text-muted: #718096;
  --bmg-border-light: #E2E8F0;
  --bmg-border-medium: #CBD5E0;

  --chart-home-area: #004225;
  --chart-home-line: #00A859;
  --chart-guest-area: #4A4A4A;
  --chart-guest-line: #1A1A1A;
  --chart-divider: #FFFFFF;
  --chart-future-area: rgba(0, 0, 0, 0.05);

  --bmg-font-family: 'Signika', Arial, sans-serif;
  --bmg-font-family-primary: 'Signika', Arial, sans-serif;
  --bmg-font-family-heading: 'Bungee', Arial, sans-serif;
  --bmg-font-family-emoji: 'Noto Emoji', 'Apple Color Emoji', 'Segoe UI Emoji',
    'Segoe UI Symbol', 'Noto Color Emoji', sans-serif;
  --bmg-font-fallback: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI",
    "Roboto", sans-serif;
  --bmg-font-weight-light: 300;
  --bmg-font-weight-regular: 400;
  --bmg-font-weight-medium: 500;
  --bmg-font-weight-semibold: 600;
  --bmg-font-weight-bold: 700;
  --bmg-line-height-tight: 1.2;
  --bmg-line-height-normal: 1.5;
  --bmg-line-height-relaxed: 1.6;

  --bmg-transition-fast: 200ms cubic-bezier(0.4, 0, 0.2, 1);
  --bmg-transition-normal: 300ms cubic-bezier(0.4, 0, 0.2, 1);
  --bmg-transition-slow: 500ms cubic-bezier(0.4, 0, 0.2, 1);
  --bmg-border-radius-sm: 0.25rem;
  --bmg-border-radius: 0.5rem;
  --bmg-border-radius-lg: 0.75rem;
  --bmg-shadow-sm: 0 0.0625rem 0.1875rem rgba(0, 0, 0, 0.1);
  --bmg-shadow-subtle: 0 0.125rem 0.25rem rgba(0, 0, 0, 0.1);
  --bmg-shadow-medium: 0 0.25rem 0.5rem rgba(0, 0, 0, 0.15);
  --bmg-shadow-strong: 0 0.5rem 1rem rgba(0, 0, 0, 0.2);

  --bmg-focus-color: #2196F3;
  --bmg-focus-width: 3px;
  --bmg-focus-offset: 2px;

  --bmg-table-primary: var(--bmg-primary-green);
  --bmg-table-dark-green: var(--bmg-dark-green);
  --bmg-table-surface-primary: #FFFFFF;
  --bmg-table-surface-secondary: #F5F7FA;
  --bmg-table-surface-tertiary: #EDF2F7;
  --bmg-table-surface-hover: rgba(0, 168, 89, 0.08);
  --bmg-table-header-bg: linear-gradient(135deg, #F5F7FA 0%, #EDF2F7 100%);
  --bmg-table-text-primary: #333333;
  --bmg-table-text-secondary: #666666;
  --bmg-table-text-muted: #999999;
  --bmg-table-border-light: #E0E6ED;
  --bmg-table-border-medium: #D0D7DE;
  --bmg-table-border-radius: 6px;
  --bmg-table-border-radius-lg: 8px;
  --bmg-table-row-height: 45px;
  --bmg-table-font-family: 'Signika', 'Segoe UI', Tahoma, Geneva, Verdana,
    sans-serif;
}
```

Use the bundled Signika/Bungee font setup when available. If fonts cannot be
loaded, use the declared fallback stack; never substitute an unrelated face.

## Layout and component grammar

- The application shell owns the report title and subtitle. In packaged
  Angular reports, `report-plugin.json`'s `displayName` and `description`
  supply that external header. The plug-in renders only the report body:
  never repeat the report title, subtitle, hero, byline, or top-level `<h1>`
  inside the iframe/component. Section and chart headings remain part of the
  body and start at `<h2>` or the appropriate lower level. If navigation or
  data changes the external metadata, send plain text with
  `sdk.lifecycle.header({ title, subtitle })`; the host remains responsible
  for typography, layout, and escaping.
- Base canvas: `--bmg-light-background`; primary cards/panels:
  `--bmg-surface-primary`.
- Cards and KPI tiles use 8px (`--bmg-border-radius`) corners, a subtle
  shadow, 16px padding, and an optional 4px green inline-start accent.
- Application tables use a **light neutral header gradient**, dark text,
  compact uppercase labels, subtle vertical dividers, and green hover states.
  Do not use a saturated green table-header band; that is legacy styling, not
  the current shared data-table system.
- Use logical properties (`margin-inline-*`, `padding-inline-*`,
  `border-inline-start`) so Arabic/Hebrew layouts remain correct.
- Default spacing follows the app's 4px scale: 4, 8, 12, 16, 20, 24, 32px.
- Numeric table cells use tabular numerals and end alignment.
- Status is semantic: success/warning/error/info tokens. Never use green for
  every positive-looking decoration or color alone to convey state.
- Loading must preserve layout. Use reserved-size progress rings for compact
  refresh states and skeletons that approximate the final KPI/table/chart
  geometry for initial loads. Never insert visible bare “Loading...” text
  that shifts neighboring content or collapses the body while data arrives.
  Announce loading through visually hidden `role="status"`/`aria-live`
  content and honor `prefers-reduced-motion`.

## Visualization rules

- Use the server to filter/aggregate and transfer only chart-ready rows.
- Prefer the app's chart defaults (`--chart-home-*`, `--chart-guest-*`) when
  shirt colors are unavailable.
- When both teams' main/secondary shirt colors are available, the production
  app uses them after conflict handling: keep the home primary if possible;
  if colors are similar, darken or replace the guest color with its secondary
  color, then charcoal (`#374151`) as the final fallback. Light lines require
  a dark outline. Do not blindly use raw team colors.
- Every chart needs a visible title, units, direct labels or a legend, and a
  textual summary. Use shape/dash/label differences in addition to color.
- Pitch SVG: `viewBox="-52.5 -34 105 68"`, origin at center. Normalize the
  attacking direction by negating x only when required; never negate y.
- Use `--bmg-light-background`/`--bmg-surface-primary` around charts,
  `--bmg-medium-gray` for grids, `--bmg-dark-text` for primary labels, and
  `--bmg-text-gray` for secondary labels.
- Do not introduce external chart libraries into Angular reports unless
  needed. Native SVG is preferred for small, deterministic visuals.

## Accessibility and localization

- Meet WCAG 2.1 AA / BITV 2.0. Body text contrast is at least 4.5:1.
- Use `outline: var(--bmg-focus-width) solid var(--bmg-focus-color)` with
  `outline-offset: var(--bmg-focus-offset)` for `:focus-visible`.
- SVG charts use `role="img"` and an `aria-label` or `<title>/<desc>`.
  Decorative SVG is `aria-hidden="true"`.
- Never encode a comparison by color alone.
- Use real tables for tabular data and real controls for interaction.
- Format values with the locale from `sdk.context.locale`.
- Use semantic HTML and logical CSS properties for RTL compatibility.

## Print

Print-capable outputs use the same light tokens, preserve chart colors, repeat
table headers, and avoid breaking cards/charts across pages:

```css
@page { size: A4; margin: 12mm 12mm 14mm; }

@media print {
  html, body {
    background: var(--bmg-white) !important;
    color: var(--bmg-dark-text) !important;
    font-size: 9.5pt;
  }
  .bmg-card, .bmg-kpi-tile, svg, figure {
    break-inside: avoid;
  }
  thead { display: table-header-group; }
  tr { break-inside: avoid; }
  *, *::before, *::after {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }
  .no-print, nav { display: none !important; }
}
```

## Review checklist

1. Every color, font, radius, shadow, and motion value resolves through an
   app-compatible token.
2. The result is light, compact, and data-first—not a marketing page.
3. Tables use the neutral shared table system.
4. Charts use accessible resolved team colors or documented fallbacks.
5. Every rendered KPI and label comes from query results, with no invented
   data or silent rounding.
