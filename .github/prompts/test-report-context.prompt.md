---
mode: agent
description: Verify this report's behavior across context, locale, and viewport combinations using the harness's simulation controls, then add/extend a regression test.
---

Test this report's reactivity to context/locale/viewport changes.

1. Start `bmg-report dev` and open the report inside
   `reporting/apps/report-harness`.
2. Use the harness's **context panel** to drive
   `playerId`/`seasonId`/`teamId`/`matchId`/`competitionId` combinations
   relevant to this report's `report-plugin.json` `context.required`/
   `context.accepted` declarations -- confirm the report re-runs its
   named quer(y/ies) and updates its displayed values whenever a bound
   context field changes, and does **not** re-run when an unrelated
   context field changes.
3. Use the harness's **viewport panel** to simulate common viewport widths.
   The production application is light-only; do not treat the harness's dark
   option as a production requirement. Confirm:
   - the portable production tokens stay visually consistent;
   - layout remains usable (no horizontal scroll/clipped content) at
     narrow widths;
   - contrast still meets the guardrails in
     `.github/instructions/accessibility.instructions.md`.
4. Slow or pause the fixture query once and confirm the external harness
   title/subtitle remain fixed while the report body shows its reserved
   progress/skeleton UI. There must be no duplicate report title, visible
   bare `Loading...` text, or layout jump.
5. Change the simulated locale and confirm every number/date rendering
   goes through `DecimalPipe`/`DatePipe`/`Intl.*` with that locale, not a
   hardcoded one.
6. Exercise `sdk.lifecycle.onDeactivate`/`onDispose` via the harness (if
   it exposes a deactivate/dispose control) and confirm subscriptions are
   torn down without errors.
7. For every behavior you confirm manually, add or strengthen the
   corresponding case in `tests/report.component.spec.ts` (context
   re-run) and/or `tests/sdk-conformance.spec.ts` (SDK-level context/
   locale push) so it is covered by `bmg-report test` going forward, not
   only by manual harness exploration.
