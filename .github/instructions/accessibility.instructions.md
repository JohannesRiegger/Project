---
applyTo: "**/*.html,**/*.css"
description: "Accessibility rules for this report: semantic structure, keyboard and screen-reader behaviour, colour contrast, focus handling, and accessible alternatives for charts. Read when writing or reviewing report markup and styling."
---

# Accessibility rules for this report

These rules apply on top of the Borussia design system's own
accessibility guardrails
(`.github/instructions/borussia-design-system.instructions.md`) -- both
apply; this file adds report-specific structural rules.

## Structure and semantics

- Use real table markup (`<table>`/`<thead>`/`<tbody>`/`<th scope="col">`)
  for tabular data -- never a grid of `<div>`s styled to look like a
  table. See `report.component.html`'s results table for the pattern.
- Every KPI tile needs a visible text label (`.bmg-kpi-label`) next to
  the value -- never convey a metric by colour or icon alone.
- Loading state must be announced through visually hidden text inside
  `role="status"`/`aria-live="polite"` while the visible UI uses a
  reserved-size progress ring or layout-stable skeleton. Never use visible
  bare “Loading...” text that shifts content. Skeletons are decorative and
  must be `aria-hidden="true"`; respect `prefers-reduced-motion`.
- Error state must use `role="alert"` on the error banner (see
  `.bmg-error-banner` usage in `report.component.html`) so failures are
  announced immediately, not just visually flagged in red.
- An empty-state message (no rows, not loading) must be real, readable
  text -- never a bare icon or blank area.

## Colour and contrast

- Never rely on the Borussia green accent alone to distinguish state
  (e.g. "improved" vs "declined" season-over-season) -- pair it with a
  text label, icon with `aria-label`, or a `+`/`-` sign.
- Re-verify contrast whenever combining a token from
  `src/styles.css` with report-specific text sizes smaller than the
  verified specimens in the design-system instructions file.

## Keyboard and focus

- Every interactive element (a sortable column header, a season filter,
  a future drill-down link) must be reachable and operable via keyboard
  alone, with the production focus indicator:
  `var(--bmg-focus-width)` solid `var(--bmg-focus-color)`, offset by
  `var(--bmg-focus-offset)`. Do not remove `:focus-visible` styling.
- Never trap focus inside a component that is not a modal dialog.

## Internationalization

- Format every number/date through Angular's `DecimalPipe`/`DatePipe` (or
  `Intl.*`) using `sdk.context.locale`, never a hardcoded locale string --
  see `report-sdk-how-to.md`'s locale guidance.
- Do not bake user-facing English strings into computed logic in a way
  that would block future localization; keep display strings in the
  template, not string-concatenated in TypeScript, wherever practical.
