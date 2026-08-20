import type { QueryLanguage, QueryLimits } from '../protocol/messages.js';
import type { RpcChannel, RequestOptions } from '../client/rpc-channel.js';
import type { JsonValue, ReportCapability, ReportContext } from '../types.js';
export interface AdHocQueryRequest {
    language: QueryLanguage;
    text: string;
    parameters?: Record<string, JsonValue>;
    context?: ReportContext;
    limits?: QueryLimits;
}
export interface NamedQueryRequest<TParams extends Record<string, JsonValue> = Record<string, JsonValue>> {
    queryId: string;
    parameters?: TParams;
    context?: ReportContext;
}
export interface QueryColumn {
    name: string;
    type: string;
}
export interface QueryStats {
    elapsedMs?: number;
    rowCount?: number;
}
/** Normalized query result. `TRow` defaults to a positional JSON value array matching `columns` order. */
export interface QueryResult<TRow = JsonValue[]> {
    requestId: string;
    columns: QueryColumn[];
    rows: TRow[];
    truncated: boolean;
    stats?: QueryStats;
}
/** Bound, typed accessor for a single manifest-declared named query, created via {@link QueryClient.createNamedQuery}. */
export type NamedQueryExecutor<TParams extends Record<string, JsonValue> = Record<string, JsonValue>, TRow = JsonValue[]> = (parameters?: TParams, options?: RequestOptions) => Promise<QueryResult<TRow>>;
/**
 * Executes ad-hoc and named report queries against the host-mediated query
 * gateway. Ad-hoc requests carry query text/language directly; named
 * requests carry only a query ID and typed parameter values, since the
 * backend loads the immutable manifest-declared query asset itself and does
 * not trust query text supplied by the plug-in (see
 * docs/report-plugin-framework-plan.md, "Query API").
 *
 * Cancellation is best-effort from the plug-in's perspective: aborting the
 * signal abandons the local request and asks the host to abandon its
 * server-side work, but does not guarantee true Kusto-side query
 * cancellation (a server/security boundary, not an SDK concern).
 *
 * Explicit decision on request-timeout semantics: `options.timeoutMs`
 * (per-call) or an aborted `signal` are treated identically from the host's
 * point of view. Either one abandons the local promise immediately (the
 * caller never waits on the host), and *also* fires the same best-effort
 * `query.cancel` notification used for manual cancellation — a client-side
 * timeout means the plug-in has given up waiting just as surely as an
 * explicit `abort()`, so the host should be told to stop server-side work in
 * both cases. The two are still distinguishable by error code: a manual
 * abort surfaces as `query_cancelled`, a timeout surfaces as
 * `request_timeout` (see `runQuery`'s catch block and
 * `test/query.spec.ts` for the covering tests).
 */
export declare class QueryClient {
    private readonly rpc;
    private readonly grantedCapabilities;
    constructor(rpc: RpcChannel, grantedCapabilities: ReadonlySet<ReportCapability>);
    execute<TRow = JsonValue[]>(request: AdHocQueryRequest, options?: RequestOptions): Promise<QueryResult<TRow>>;
    executeNamed<TParams extends Record<string, JsonValue> = Record<string, JsonValue>, TRow = JsonValue[]>(queryId: string, parameters?: TParams, options?: RequestOptions): Promise<QueryResult<TRow>>;
    executeNamed<TParams extends Record<string, JsonValue> = Record<string, JsonValue>, TRow = JsonValue[]>(request: NamedQueryRequest<TParams>, options?: RequestOptions): Promise<QueryResult<TRow>>;
    /**
     * Returns a typed, bound function for a single manifest-declared named
     * query, e.g. `const shotMap = query.createNamedQuery<ShotMapParams, ShotMapRow>('shot-map');`
     * so report code never re-embeds a second independent query string.
     */
    createNamedQuery<TParams extends Record<string, JsonValue> = Record<string, JsonValue>, TRow = JsonValue[]>(queryId: string): NamedQueryExecutor<TParams, TRow>;
    private runQuery;
    private notifyBestEffortCancel;
}
//# sourceMappingURL=query-client.d.ts.map