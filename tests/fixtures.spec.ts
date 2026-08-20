import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixturesDir = path.join(projectRoot, '.bmg-report', 'fixtures');

interface Manifest {
  queries?: Array<{ id: string; resultSchema?: string }>;
}

interface FixtureDocument {
  fixtureVersion: number;
  queryId: string;
  capturedAt: string;
  redactionProfile: { version: number; columnRoles: Record<string, string>; maxRows: number };
  result: { requestId: string; columns: string[]; rows: unknown[][]; rowCount: number; truncated: boolean; elapsedMilliseconds: number };
}

/**
 * Structural check for every `.bmg-report/fixtures/*.fixture.json` file:
 * valid JSON, references a query actually declared in report-plugin.json,
 * and its row/column shape is internally consistent -- see
 * .github/instructions/report-testing.instructions.md. This is a plain
 * Node/Vitest test with no SDK or Angular involved.
 */
describe('query fixtures', () => {
  const manifest: Manifest = JSON.parse(readFileSync(path.join(projectRoot, 'report-plugin.json'), 'utf8'));
  const declaredQueryIds = new Set((manifest.queries ?? []).map((q) => q.id));

  const fixtureFiles = existsSync(fixturesDir)
    ? readdirSync(fixturesDir).filter((f) => f.endsWith('.fixture.json'))
    : [];

  it('has exactly one fixture for every declared query and no scaffold leftovers', () => {
    expect(fixtureFiles.sort()).toEqual([...declaredQueryIds].sort().map((queryId) => `${queryId}.fixture.json`));
  });

  for (const file of fixtureFiles) {
    it(`${file} is structurally valid and matches a declared query`, () => {
      const doc: FixtureDocument = JSON.parse(readFileSync(path.join(fixturesDir, file), 'utf8'));

      expect(doc.fixtureVersion).toBe(1);
      expect(declaredQueryIds.has(doc.queryId)).toBe(true);
      // FixtureQueryStore.loadNamed() looks fixtures up by the exact
      // filename "<queryId>.fixture.json" (not by this doc.queryId field),
      // so a mismatched filename would silently fall back to a synthetic
      // placeholder result at dev/test time instead of this fixture.
      expect(file).toBe(`${doc.queryId}.fixture.json`);
      expect(doc.result.columns.length).toBeGreaterThan(0);
      expect(doc.result.rowCount).toBe(doc.result.rows.length);
      expect(doc.result.rows.length).toBeLessThanOrEqual(doc.redactionProfile.maxRows);

      for (const row of doc.result.rows) {
        expect(row).toHaveLength(doc.result.columns.length);
      }

      // Every column referenced by the fixture's redaction profile must
      // actually be one of the result's own columns -- a stale/renamed
      // column left in columnRoles after a query edit is a defect.
      for (const columnName of Object.keys(doc.redactionProfile.columnRoles)) {
        expect(doc.result.columns).toContain(columnName);
      }
    });
  }
});
