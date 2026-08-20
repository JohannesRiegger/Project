import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import type { JsonValue, QueryResult, ReportSdkClient } from '@bmg/report-sdk';
import { ReportComponent } from '../src/app/report.component';
import { REPORT_SDK_CLIENT } from '../src/app/report-sdk.token';
import {
  groupMetrics,
  toSessionMetricAverages,
  UnexpectedResultShapeError
} from '../src/app/report.models';

/**
 * Component-level tests use a hand-built fake `ReportSdkClient` (not a real
 * connected one -- see tests/sdk-conformance.spec.ts for that) so
 * `ReportComponent`'s signal wiring, named-query consumption and lifecycle
 * calls are exercised in isolation from the real protocol. Only the members
 * `report.component.ts` actually touches are implemented.
 */

const TOTAL_SESSIONS = 2000;

/** Positional rows in `session-metric-averages` column order. */
function row(
  order: number,
  group: string,
  metric: string,
  label: string,
  unit: string,
  sessionsWithValue: number,
  average: number | null,
  minimum: number | null,
  maximum: number | null
): JsonValue[] {
  return [
    order,
    group,
    metric,
    label,
    unit,
    TOTAL_SESSIONS,
    sessionsWithValue,
    average,
    minimum,
    maximum
  ];
}

/** 30 rows across three groups: enough to exercise pagination at PAGE_SIZE 25. */
function sampleRows(): JsonValue[][] {
  const rows: JsonValue[][] = [
    row(104, 'Dauer', 'session_duration', 'Session-Dauer (Firstbeat)', 'min', 2000, 74.132, 5, 128),
    row(201, 'Distanz', 'total_distance', 'Gesamtdistanz', 'm', 0, null, null, null),
    row(1001, 'Interne Last', 'trimp', 'TRIMP', 'AU', 2000, 118.4, 2, 402),
    row(1003, 'Interne Last', 'average_heart_rate', 'Durchschnittliche Herzfrequenz', 'bpm', 1968, 131.07, 74, 189)
  ];
  for (let index = 0; index < 26; index += 1) {
    rows.push(
      row(300 + index, 'Geschwindigkeitszonen', `zone_metric_${index}`, `Zone ${index}`, 'm', 0, null, null, null)
    );
  }
  return rows;
}

const COLUMNS = [
  { name: 'metric_order', type: 'int' },
  { name: 'metric_group', type: 'string' },
  { name: 'metric', type: 'string' },
  { name: 'label', type: 'string' },
  { name: 'unit', type: 'string' },
  { name: 'total_sessions', type: 'int' },
  { name: 'sessions_with_value', type: 'int' },
  { name: 'avg_value', type: 'real' },
  { name: 'min_value', type: 'real' },
  { name: 'max_value', type: 'real' }
];

/** Converts a single positional row, for the row-mapping unit tests. */
function single(row: JsonValue[]) {
  const [metric] = toSessionMetricAverages(COLUMNS, [row]);
  if (!metric) throw new Error('expected exactly one mapped metric');
  return metric;
}

function queryResult(
  rows: JsonValue[][],
  truncated = false,
  columns = COLUMNS
): QueryResult<JsonValue[]> {
  return {
    requestId: 'req-test-1',
    columns,
    rows,
    truncated,
    stats: { rowCount: rows.length }
  };
}

function createFakeSdk(
  executor: () => Promise<QueryResult<JsonValue[]>> = () => Promise.resolve(queryResult(sampleRows()))
) {
  const contextHandlers: Array<(context: { locale?: string }) => void> = [];
  const themeHandlers: Array<(theme: { colorScheme: string }) => void> = [];
  const namedQuery = vi.fn(executor);

  const fake = {
    context: { playerId: 'DFL-OBJ-000001', seasonId: '2025/2026', locale: 'de-DE' },
    onContextChange: vi.fn((handler: (typeof contextHandlers)[number]) => {
      contextHandlers.push(handler);
      return () => {
        const index = contextHandlers.indexOf(handler);
        if (index >= 0) contextHandlers.splice(index, 1);
      };
    }),
    theme: { colorScheme: 'light' as const },
    onThemeChange: vi.fn((handler: (typeof themeHandlers)[number]) => {
      themeHandlers.push(handler);
      return () => {
        const index = themeHandlers.indexOf(handler);
        if (index >= 0) themeHandlers.splice(index, 1);
      };
    }),
    query: { createNamedQuery: vi.fn(() => namedQuery) },
    lifecycle: {
      ready: vi.fn(),
      loading: vi.fn(),
      title: vi.fn(),
      header: vi.fn(),
      error: vi.fn(),
      onDeactivate: vi.fn(() => () => undefined),
      onDispose: vi.fn(() => () => undefined)
    },
    __namedQuery: namedQuery
  };

  return fake as unknown as ReportSdkClient & { __namedQuery: typeof namedQuery };
}

interface ExposedComponent {
  state: () => string;
  errorMessage: () => string | undefined;
  errorCode: () => string | undefined;
  refresh: () => Promise<void>;
  metrics: () => readonly unknown[];
  totalSessions: () => number;
  metricsWithData: () => number;
  metricsWithoutData: () => number;
  groups: () => readonly { name: string }[];
  filteredMetrics: () => readonly { metric: string }[];
  visibleMetrics: () => readonly { metric: string }[];
  pageCount: () => number;
  currentPage: () => number;
  selectGroup: (group: string) => void;
  goToPage: (index: number) => void;
  setSort: (key: 'order' | 'label' | 'coverage') => void;
  ariaSort: (key: 'order' | 'label' | 'coverage') => string;
  coveragePercent: (metric: { sessionsWithValue: number; totalSessions: number }) => number;
  formatValue: (metric: unknown) => string;
  allGroupsValue: string;
}

async function renderWith(sdk: ReportSdkClient) {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    imports: [ReportComponent],
    providers: [{ provide: REPORT_SDK_CLIENT, useValue: sdk }]
  });
  const fixture = TestBed.createComponent(ReportComponent);
  fixture.detectChanges();
  // ngOnInit fires the named query; drain the microtask queue before asserting
  // so `state()` reflects the settled result rather than the initial skeleton.
  await fixture.whenStable();
  await Promise.resolve();
  fixture.detectChanges();
  await fixture.whenStable();
  return { fixture, component: fixture.componentInstance as unknown as ExposedComponent };
}

describe('ReportComponent', () => {
  it('loads the session-metric-averages named query and reports readiness', async () => {
    const sdk = createFakeSdk();
    const { component } = await renderWith(sdk);

    expect(sdk.query.createNamedQuery).toHaveBeenCalledWith('session-metric-averages');
    expect(sdk.__namedQuery).toHaveBeenCalledTimes(1);
    expect(sdk.lifecycle.ready).toHaveBeenCalledTimes(1);
    expect(sdk.lifecycle.loading).toHaveBeenNthCalledWith(1, true);
    expect(sdk.lifecycle.loading).toHaveBeenLastCalledWith(false);
    expect(component.state()).toBe('idle');
    expect(component.metrics()).toHaveLength(30);
  });

  it('derives scope and coverage counts from the rows, not from the row count', async () => {
    const { component } = await renderWith(createFakeSdk());

    expect(component.totalSessions()).toBe(TOTAL_SESSIONS);
    // 3 of 30 sample metrics carry values; the other 27 are empty.
    expect(component.metricsWithData()).toBe(3);
    expect(component.metricsWithoutData()).toBe(27);
    expect(component.coveragePercent({ sessionsWithValue: 1968, totalSessions: 2000 })).toBeCloseTo(98.4);
    expect(component.coveragePercent({ sessionsWithValue: 0, totalSessions: 0 })).toBe(0);
  });

  it('paginates the flat list at 25 rows and resets the page when a group is picked', async () => {
    const { component } = await renderWith(createFakeSdk());

    expect(component.pageCount()).toBe(2);
    expect(component.visibleMetrics()).toHaveLength(25);

    component.goToPage(1);
    expect(component.currentPage()).toBe(1);
    expect(component.visibleMetrics()).toHaveLength(5);

    component.selectGroup('Interne Last');
    expect(component.currentPage()).toBe(0);
    expect(component.pageCount()).toBe(1);
    expect(component.filteredMetrics().map((m) => m.metric)).toEqual(['trimp', 'average_heart_rate']);
  });

  it('clamps the page after a filter shrinks the result below the current offset', async () => {
    const { component } = await renderWith(createFakeSdk());

    component.goToPage(1);
    expect(component.currentPage()).toBe(1);

    // A filter change that leaves a single page must not strand the view on page 2.
    component.selectGroup('Dauer');
    expect(component.currentPage()).toBe(0);
    expect(component.visibleMetrics()).toHaveLength(1);
  });

  it('exposes aria-sort only for the active sort column', async () => {
    const { component } = await renderWith(createFakeSdk());

    expect(component.ariaSort('label')).toBe('none');
    expect(component.ariaSort('coverage')).toBe('none');

    component.setSort('coverage');
    expect(component.ariaSort('coverage')).toBe('descending');
    expect(component.ariaSort('label')).toBe('none');
  });

  it('renders an explicit no-data label instead of a zero average', async () => {
    const { component } = await renderWith(createFakeSdk());

    const empty = component.filteredMetrics().find((m) => m.metric === 'total_distance');
    expect(empty).toBeDefined();
    expect(component.formatValue(empty)).toBe('keine Daten');
  });

  it('keeps a failed query recoverable in-body instead of escalating to the host', async () => {
    const sdk = createFakeSdk(() => Promise.reject(new Error('gateway offline')));
    const { component } = await renderWith(sdk);

    expect(component.state()).toBe('error');
    expect(component.metrics()).toHaveLength(0);
    expect(component.errorMessage()).toContain('gateway offline');
    // lifecycle.error() means "unrecoverable"; a host acting on it could
    // replace the body and hide this report's own retry button.
    expect(sdk.lifecycle.error).not.toHaveBeenCalled();
    // The report still reports readiness so the host stops its own spinner.
    expect(sdk.lifecycle.ready).toHaveBeenCalledTimes(1);
    expect(sdk.lifecycle.loading).toHaveBeenLastCalledWith(false);
  });

  it('reports a mock/placeholder result as a diagnosable shape error, not as NaN rows', async () => {
    // What `bmg-report dev --mode mock` returns for a named query with no
    // captured fixture. Index-based row reading turned this into a page of
    // NaN; it must surface as an error naming the missing columns instead.
    const sdk = createFakeSdk(() =>
      Promise.resolve(
        queryResult([['mock: named:session-metric-averages']], false, [{ name: 'value', type: 'string' }])
      )
    );
    const { component } = await renderWith(sdk);

    expect(component.state()).toBe('error');
    expect(component.errorCode()).toBe('UnexpectedResultShapeError');
    expect(component.errorMessage()).toContain('metric_order');
    expect(component.errorMessage()).toContain('avg_value');
  });

  it('signals readiness only once across repeated refreshes', async () => {
    const sdk = createFakeSdk();
    const { component } = await renderWith(sdk);

    await component.refresh();

    expect(sdk.__namedQuery).toHaveBeenCalledTimes(2);
    expect(sdk.lifecycle.ready).toHaveBeenCalledTimes(1);
  });
});

describe('session-metric-averages row conversion', () => {
  it('maps a positional row onto named fields in the query’s column order', () => {
    const metric = single(row(1003, 'Interne Last', 'average_heart_rate', 'Durchschnittliche Herzfrequenz', 'bpm', 1968, 131.07, 74, 189)
    );

    expect(metric).toEqual({
      order: 1003,
      group: 'Interne Last',
      metric: 'average_heart_rate',
      label: 'Durchschnittliche Herzfrequenz',
      unit: 'bpm',
      totalSessions: TOTAL_SESSIONS,
      sessionsWithValue: 1968,
      average: 131.07,
      minimum: 74,
      maximum: 189
    });
  });

  it('resolves fields by column name, so appended gateway columns cannot shift them', () => {
    // The generated wrapper warns that the gateway may append synthetic
    // navigation/display columns. Reordering plus an extra trailing column
    // must not change a single mapped value.
    const shuffled = [
      { name: 'label', type: 'string' },
      { name: 'avg_value', type: 'real' },
      { name: 'metric', type: 'string' },
      { name: 'unit', type: 'string' },
      { name: 'metric_group', type: 'string' },
      { name: 'metric_order', type: 'int' },
      { name: 'sessions_with_value', type: 'int' },
      { name: 'total_sessions', type: 'int' },
      { name: 'min_value', type: 'real' },
      { name: 'max_value', type: 'real' },
      { name: '__navigationTarget', type: 'string' }
    ];
    // sessions_with_value (1900) is deliberately distinct from total_sessions
    // so a swap between the two adjacent count columns would fail the test.
    const [metric] = toSessionMetricAverages(shuffled, [
      ['TRIMP', 118.4, 'trimp', 'AU', 'Interne Last', 1001, 1900, TOTAL_SESSIONS, 2, 402, 'player/42']
    ]);

    expect(metric).toEqual({
      order: 1001,
      group: 'Interne Last',
      metric: 'trimp',
      label: 'TRIMP',
      unit: 'AU',
      totalSessions: TOTAL_SESSIONS,
      sessionsWithValue: 1900,
      average: 118.4,
      minimum: 2,
      maximum: 402
    });
  });

  it('throws UnexpectedResultShapeError naming every missing column', () => {
    expect(() => toSessionMetricAverages([{ name: 'metric', type: 'string' }], [['trimp']])).toThrow(
      UnexpectedResultShapeError
    );
    try {
      toSessionMetricAverages([{ name: 'metric', type: 'string' }], [['trimp']]);
    } catch (error) {
      const shapeError = error as UnexpectedResultShapeError;
      expect(shapeError.missingColumns).toContain('avg_value');
      expect(shapeError.missingColumns).not.toContain('metric');
      expect(shapeError.receivedColumns).toEqual(['metric']);
    }
  });

  it('keeps an empty metric null rather than coercing it to 0', () => {
    const metric = single(row(201, 'Distanz', 'total_distance', 'Gesamtdistanz', 'm', 0, null, null, null));

    expect(metric.sessionsWithValue).toBe(0);
    expect(metric.average).toBeNull();
    expect(metric.minimum).toBeNull();
    expect(metric.maximum).toBeNull();
  });

  it('groups by metric_group and preserves the server ordering', () => {
    const groups = groupMetrics(toSessionMetricAverages(COLUMNS, sampleRows()));

    expect(groups.map((g) => g.name)).toEqual([
      'Dauer',
      'Distanz',
      'Geschwindigkeitszonen',
      'Interne Last'
    ]);
    expect(groups.find((g) => g.name === 'Interne Last')?.withData).toBe(2);
    expect(groups.find((g) => g.name === 'Geschwindigkeitszonen')?.withData).toBe(0);
    // Within a group, metric_order is ascending.
    const zones = groups.find((g) => g.name === 'Geschwindigkeitszonen')?.metrics ?? [];
    expect(zones.map((m) => m.order)).toEqual([...zones.map((m) => m.order)].sort((a, b) => a - b));
  });
});
