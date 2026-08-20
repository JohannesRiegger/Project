import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import type { JsonValue } from '@bmg/report-sdk';
import { ReportProtocolError } from '@bmg/report-sdk';
import { createSessionMetricAveragesQuery } from '../queries/session-metric-averages.query';
import { REPORT_SDK_CLIENT } from './report-sdk.token';
import {
  groupMetrics,
  toSessionMetricAverages,
  type MetricGroup,
  type SessionMetricAverage
} from './report.models';

/** Group filter value meaning "show every group in one list". */
export const ALL_GROUPS = '__all__';

/** Rows per page while the flat "all metrics" list is active. */
export const PAGE_SIZE = 25;

type LoadState = 'initial' | 'refreshing' | 'idle' | 'error';
type SortKey = 'order' | 'label' | 'coverage';

@Component({
  selector: 'app-root',
  standalone: true,
  templateUrl: './report.component.html',
  styleUrl: './report.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ReportComponent implements OnInit {
  private readonly sdk = inject(REPORT_SDK_CLIENT);
  private readonly destroyRef = inject(DestroyRef);

  /**
   * Bound named-query accessor, from the wrapper `bmg-report capture-query`
   * generated for this query. Going through the generated factory rather
   * than a hand-written `createNamedQuery('...')` keeps the query id tied to
   * the captured SHA-256 boundary, so a re-capture that renames the query
   * breaks the build instead of failing at runtime.
   */
  private readonly loadMetricAverages = createSessionMetricAveragesQuery(this.sdk.query);

  protected readonly state = signal<LoadState>('initial');
  protected readonly errorMessage = signal<string | undefined>(undefined);
  /** Protocol/gateway error code, when the failure carried one. */
  protected readonly errorCode = signal<string | undefined>(undefined);
  protected readonly errorDetails = signal<string | undefined>(undefined);
  protected readonly metrics = signal<readonly SessionMetricAverage[]>([]);
  protected readonly truncated = signal(false);

  protected readonly groupFilter = signal<string>(ALL_GROUPS);
  protected readonly sortKey = signal<SortKey>('order');
  protected readonly page = signal(0);

  protected readonly allGroupsValue = ALL_GROUPS;

  /** Skeleton placeholders, so the initial load reserves the final geometry. */
  protected readonly skeletonRows = Array.from({ length: 12 }, (_, index) => index);
  protected readonly skeletonTiles = [0, 1, 2];

  private hasSignalledReady = false;

  private numberFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
  private integerFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });
  private percentFormat = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

  /** Every metric group, in the server's own order -- also the print layout. */
  protected readonly groups = computed<readonly MetricGroup[]>(() => groupMetrics(this.metrics()));

  /** Sessions in scope; identical in every row, so the first row is enough. */
  protected readonly totalSessions = computed(() => this.metrics()[0]?.totalSessions ?? 0);

  protected readonly metricsWithData = computed(
    () => this.metrics().filter((metric) => metric.sessionsWithValue > 0).length
  );

  protected readonly metricsWithoutData = computed(() => this.metrics().length - this.metricsWithData());

  /** Rows matching the active group filter and sort, before pagination. */
  protected readonly filteredMetrics = computed<readonly SessionMetricAverage[]>(() => {
    const group = this.groupFilter();
    const rows =
      group === ALL_GROUPS ? [...this.metrics()] : this.metrics().filter((metric) => metric.group === group);

    switch (this.sortKey()) {
      case 'label':
        return [...rows].sort((a, b) => a.label.localeCompare(b.label, 'de-DE'));
      case 'coverage':
        return [...rows].sort(
          (a, b) => b.sessionsWithValue - a.sessionsWithValue || a.order - b.order
        );
      default:
        return [...rows].sort((a, b) => a.order - b.order);
    }
  });

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.filteredMetrics().length / PAGE_SIZE))
  );

  /** Clamped so a group change can never leave the view on an empty page. */
  protected readonly currentPage = computed(() => Math.min(this.page(), this.pageCount() - 1));

  protected readonly visibleMetrics = computed<readonly SessionMetricAverage[]>(() => {
    const start = this.currentPage() * PAGE_SIZE;
    return this.filteredMetrics().slice(start, start + PAGE_SIZE);
  });

  protected readonly rangeStart = computed(() =>
    this.filteredMetrics().length === 0 ? 0 : this.currentPage() * PAGE_SIZE + 1
  );

  protected readonly rangeEnd = computed(() =>
    Math.min((this.currentPage() + 1) * PAGE_SIZE, this.filteredMetrics().length)
  );

  ngOnInit(): void {
    this.applyColorScheme(this.sdk.theme.colorScheme);
    this.applyLocale(this.sdk.context.locale);

    const offContext = this.sdk.onContextChange((context) => {
      this.applyLocale(context.locale);
    });
    const offTheme = this.sdk.onThemeChange((theme) => this.applyColorScheme(theme.colorScheme));
    this.destroyRef.onDestroy(() => {
      offContext();
      offTheme();
    });

    void this.refresh();
  }

  protected async refresh(): Promise<void> {
    const isInitial = this.metrics().length === 0;
    this.state.set(isInitial ? 'initial' : 'refreshing');
    this.errorMessage.set(undefined);
    this.errorCode.set(undefined);
    this.errorDetails.set(undefined);
    this.sdk.lifecycle.loading(true);

    try {
      const result = await this.loadMetricAverages();
      this.metrics.set(toSessionMetricAverages(result.columns, result.rows));
      this.truncated.set(result.truncated);
      this.state.set('idle');
    } catch (error) {
      // Deliberately not `sdk.lifecycle.error()`: that event means an
      // *unrecoverable* plug-in failure, and a host acting on it may replace
      // this body -- taking the in-report retry affordance with it. A failed
      // query run is retryable, so it stays a body-level error banner.
      //
      // The code/details are surfaced separately because a bare `message`
      // ("Query request failed") is not diagnosable: the protocol code is
      // what distinguishes a denied capability from a gateway timeout, a
      // missing fixture, or a backend SQL rejection.
      this.errorMessage.set(error instanceof Error ? error.message : String(error));
      // `isReportProtocolError` rather than `instanceof`: it still identifies
      // the error if the SDK ever ends up loaded as two module instances.
      if (ReportProtocolError.isReportProtocolError(error)) {
        this.errorCode.set(error.code);
        this.errorDetails.set(
          error.details === undefined ? undefined : JSON.stringify(error.details)
        );
      } else if (error instanceof Error && error.name !== 'Error') {
        this.errorCode.set(error.name);
      }
      this.state.set('error');
    } finally {
      this.sdk.lifecycle.loading(false);
      // Readiness is a one-shot signal: the report is mounted and interactive
      // (banner + retry included) even when the first load failed.
      if (!this.hasSignalledReady) {
        this.hasSignalledReady = true;
        this.sdk.lifecycle.ready();
      }
    }
  }

  protected selectGroup(group: string): void {
    this.groupFilter.set(group);
    this.page.set(0);
  }

  protected setSort(key: SortKey): void {
    this.sortKey.set(key);
    this.page.set(0);
  }

  protected goToPage(index: number): void {
    this.page.set(Math.max(0, Math.min(index, this.pageCount() - 1)));
  }

  /** `aria-sort` value for one sortable column header. */
  protected ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
    if (this.sortKey() !== key) return 'none';
    return key === 'coverage' ? 'descending' : 'ascending';
  }

  protected formatValue(metric: SessionMetricAverage): string {
    if (metric.average === null) return 'keine Daten';
    return `${this.numberFormat.format(metric.average)} ${metric.unit}`.trim();
  }

  protected formatRange(metric: SessionMetricAverage): string {
    if (metric.minimum === null || metric.maximum === null) return '–';
    return `${this.numberFormat.format(metric.minimum)} – ${this.numberFormat.format(metric.maximum)}`;
  }

  protected formatCount(value: number): string {
    return this.integerFormat.format(value);
  }

  /** Share of sessions carrying a value for this metric, 0-100. */
  protected coveragePercent(metric: SessionMetricAverage): number {
    if (metric.totalSessions === 0) return 0;
    return (metric.sessionsWithValue / metric.totalSessions) * 100;
  }

  protected formatCoverage(metric: SessionMetricAverage): string {
    return `${this.formatCount(metric.sessionsWithValue)} von ${this.formatCount(metric.totalSessions)} Sessions (${this.percentFormat.format(this.coveragePercent(metric))} %)`;
  }

  protected printReport(event?: Event): void {
    if (event?.type === 'touchend') {
      event.preventDefault();
      event.stopPropagation();
    }
    window.print();
  }

  private applyColorScheme(colorScheme: string): void {
    document.documentElement.dataset['colorScheme'] = colorScheme;
  }

  private applyLocale(locale: JsonValue | undefined): void {
    const tag = typeof locale === 'string' && locale.length > 0 ? locale : 'de-DE';
    this.numberFormat = new Intl.NumberFormat(tag, { maximumFractionDigits: 2 });
    this.integerFormat = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
    this.percentFormat = new Intl.NumberFormat(tag, { maximumFractionDigits: 0 });
  }
}
