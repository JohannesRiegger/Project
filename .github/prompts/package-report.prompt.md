---
mode: agent
description: Validate, test, and package this report into an installable .bmgreport file, then inspect it to confirm only the allowed contents were included.
---

Package this report for distribution/installation.

1. Confirm every named query was executed successfully against its selected
   real source with representative parameters and that `bmg-report dev`
   opens and renders data without startup/validation errors. Packaging is
   not a substitute for query or preview acceptance.
2. Run `bmg-report validate` first and resolve every reported error (and
   review warnings) -- `bmg-report pack` will refuse to proceed while
   errors remain, so fixing them here avoids a confusing failure later.
3. Run `bmg-report test` to confirm unit/component tests and SDK
   conformance tests pass.
4. Run `bmg-report pack`. This:
   - re-runs `validate` (do not pass `--skip-validate` unless you have a
     specific, temporary reason and will re-enable it before finishing);
   - runs this project's own `npm run build` (do not pass `--skip-build`
     for a real packaging run);
   - assembles a deterministic `.bmgreport` ZIP under `dist-package/`
     named `<report-id>-<12-character-source-commit>.bmgreport` (the
     semantic report version remains inside `report-plugin.json`);
     containing **only**: the normalized `report-plugin.json` (with
     `digest` set), `integrity.json`, the flattened Angular build output
     under `app/**`, and each manifest-declared query's `path`/
     `resultSchema` file. Nothing else -- no fixtures, no `.github/`
     customizations, no `node_modules`, no source maps.
5. Run `bmg-report inspect <path-to-.bmgreport>` and confirm:
   - the manifest's `id`/`version`/`compatibility`/`capabilities` match
     what you expect to ship;
   - the digest/integrity listing is present and the file list matches
     the "only allowed paths" rule above -- if anything unexpected
     appears, that is a packaging defect to fix before distributing,
     never something to work around by hand-editing the ZIP.
6. If you need to confirm determinism, run `bmg-report pack` a second
   time (same source tree, no edits) and diff the resulting digest --
   it must match exactly.
