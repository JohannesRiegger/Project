import type { JsonValue } from '@bmg/report-sdk';

/**
 * Domain types and row converters for the `session-metric-averages` named
 * query. The query returns positional rows (see
 * queries/session-metric-averages.schema.json); everything below turns one
 * positional row into a named, typed record so no component template ever
 * indexes into a raw array.
 */

/** Column order of `session-metric-averages`, mirroring the query's SELECT list. */
export const SESSION_METRIC_AVERAGE_COLUMNS = [
  'metric_order',
  'metric_group',
  'metric',
  'label',
  'unit',
  'total_sessions',
  'sessions_with_value',
  'avg_value',
  'min_value',
  'max_value'
] as const;

export interface SessionMetricAverage {
  /** Stable server-assigned display order. */
  readonly order: number;
  /** German group label, e.g. "Distanz", "Player Load", "Interne Last". */
  readonly group: string;
  /** Technical column name in `athletics.player_session_load`. */
  readonly metric: string;
  /** German display label. */
  readonly label: string;
  /** Physical unit of `average`/`minimum`/`maximum`, e.g. "m", "min", "%", "AU". */
  readonly unit: string;
  /** Sessions in scope overall (identical for every metric). */
  readonly totalSessions: number;
  /** Sessions in which this metric actually carries a numeric value. */
  readonly sessionsWithValue: number;
  /** Mean over `sessionsWithValue` sessions; `null` when the metric is empty. */
  readonly average: number | null;
  readonly minimum: number | null;
  readonly maximum: number | null;
}

/** One metric group as rendered by the report: a heading plus its metrics. */
export interface MetricGroup {
  readonly name: string;
  readonly metrics: readonly SessionMetricAverage[];
  /** Metrics in this group that have at least one recorded value. */
  readonly withData: number;
}

function toNumber(value: JsonValue | undefined): number {
  return typeof value === 'number' ? value : Number(value ?? 0);
}

function toNullableNumber(value: JsonValue | undefined): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function toText(value: JsonValue | undefined): string {
  return typeof value === 'string' ? value : String(value ?? '');
}

/**
 * Thrown when a query result does not carry the columns this report needs.
 * Named separately from a transport failure because the two have different
 * causes and different fixes: this one means the result *shape* is wrong
 * (a stale fixture, a mock placeholder, or an edited SELECT list), not that
 * the query could not be reached.
 */
export class UnexpectedResultShapeError extends Error {
  constructor(
    readonly missingColumns: readonly string[],
    readonly receivedColumns: readonly string[]
  ) {
    super(
      `Das Abfrageergebnis enthält nicht die erwarteten Spalten. Fehlend: ${missingColumns.join(', ')}. Zurückgekommen ist: ${receivedColumns.length > 0 ? receivedColumns.join(', ') : '(keine Spalten)'}.`
    );
    this.name = 'UnexpectedResultShapeError';
  }
}

/**
 * Maps a whole query result onto {@link SessionMetricAverage} records.
 *
 * Resolves every field through the result's own `columns` rather than a
 * hard-coded row index, because the query gateway is documented to append
 * synthetic navigation/display columns to a result (see
 * `src/queries/session-metric-averages.query.generated.ts`). Index-based
 * reads would silently mis-assign every field the moment that happens, or
 * when a dev-mode mock placeholder is returned instead of real data --
 * producing a page full of `NaN` rather than a diagnosable failure.
 */
export function toSessionMetricAverages(
  columns: readonly ({ name: string } | string)[],
  rows: readonly (readonly JsonValue[])[]
): SessionMetricAverage[] {
  const columnNames = columns.map((column) => (typeof column === 'string' ? column : column.name));
  const indexOf = new Map(columnNames.map((name, index) => [name, index]));

  const missing = SESSION_METRIC_AVERAGE_COLUMNS.filter((name) => !indexOf.has(name));
  if (missing.length > 0) {
    throw new UnexpectedResultShapeError(missing, columnNames);
  }

  const at = (row: readonly JsonValue[], name: string): JsonValue | undefined =>
    row[indexOf.get(name) as number];

  return rows.map((row) => ({
    order: toNumber(at(row, 'metric_order')),
    group: toText(at(row, 'metric_group')),
    metric: toText(at(row, 'metric')),
    label: toText(at(row, 'label')),
    unit: toText(at(row, 'unit')),
    totalSessions: toNumber(at(row, 'total_sessions')),
    sessionsWithValue: toNumber(at(row, 'sessions_with_value')),
    average: toNullableNumber(at(row, 'avg_value')),
    minimum: toNullableNumber(at(row, 'min_value')),
    maximum: toNullableNumber(at(row, 'max_value'))
  }));
}

/**
 * Groups metrics by `metric_group`, preserving the server's `metric_order`
 * both between and within groups so the report never re-invents an ordering
 * the query already decided.
 */
export function groupMetrics(metrics: readonly SessionMetricAverage[]): MetricGroup[] {
  const byName = new Map<string, SessionMetricAverage[]>();

  for (const metric of [...metrics].sort((a, b) => a.order - b.order)) {
    const bucket = byName.get(metric.group);
    if (bucket) bucket.push(metric);
    else byName.set(metric.group, [metric]);
  }

  return [...byName.entries()].map(([name, groupMetricList]) => ({
    name,
    metrics: groupMetricList,
    withData: groupMetricList.filter((metric) => metric.sessionsWithValue > 0).length
  }));
}
