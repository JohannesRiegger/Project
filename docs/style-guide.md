# Report style guide

This report is scaffolded from `reporting/templates/angular-report`. Its
visual language is the Borussia production design system -- the same
tokens the BMG match-report frontend uses, made portable so this project
never imports from `frontend/`.

## Source of truth

- **Tokens and component patterns**: `.github/instructions/borussia-design-system.instructions.md`
  (copied into this project by `bmg-report init`/`upgrade` from the shared,
  versioned `reporting/assets/copilot/instructions/` source -- see that
  file's front matter; it `applyTo`s every `.html`/`.css`/`.scss`/`.ts` file
  in this workspace, so Copilot applies it automatically).
- **Applied example**: `src/styles.css` (the `:root` token block +
  `.bmg-kpi-*`/`.bmg-table`/`.bmg-card`/`.bmg-context-bar` component
  classes already used by `src/app/report.component.html`).

## Hard rules

1. The host renders the report title/subtitle from the manifest's
   `displayName`/`description`. The plug-in is body-only: no duplicate
   `<h1>`, subtitle, hero, or title card.
2. Never hardcode a hex/px value where a `--bmg-*`/`--chart-*` token
   already exists. A component review that finds one is a defect.
3. Compute every label and KPI from the query result driving the
   component -- never hand-type a summary number.
4. Cite query results verbatim (player names, team names, seasons, and
   numeric values exactly as returned) -- never round silently; use the
   `number` pipe (or an explicit formatter) for display only.
5. Use accessible resolved shirt colors when available, with the app's
   darken/secondary/charcoal conflict handling. Otherwise use
   `--chart-home-*`/`--chart-guest-*` fallbacks.
6. The production app is light-only. Do not add dark-mode token overrides
   based on `sdk.theme.colorScheme`.
7. Loading uses the scaffold's layout-stable skeleton/progress patterns,
   never visible bare “Loading...” text.
8. See `.github/instructions/accessibility.instructions.md` for the
   accessibility rules (contrast, `aria-live`, SVG `role`/`aria-label`,
   focus indicators) that apply to every component this report adds.
