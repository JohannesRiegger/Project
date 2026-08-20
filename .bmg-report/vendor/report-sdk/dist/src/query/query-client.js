import { MessageType } from '../protocol/messages.js';
import { ReportProtocolError } from '../protocol/errors.js';
import { assertCapability } from '../validation/validate-message.js';
import { withoutUndefined } from '../types.js';
import { createMessageId } from '../client/rpc-channel.js';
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
export class QueryClient {
    rpc;
    grantedCapabilities;
    constructor(rpc, grantedCapabilities) {
        this.rpc = rpc;
        this.grantedCapabilities = grantedCapabilities;
    }
    async execute(request, options) {
        assertCapability(this.grantedCapabilities, 'query.adhoc');
        const requestId = createMessageId('qry');
        const payload = withoutUndefined({
            requestId,
            kind: 'adhoc',
            language: request.language,
            text: request.text,
            parameters: request.parameters,
            context: request.context,
            limits: request.limits
        });
        return this.runQuery(requestId, MessageType.QueryExecute, payload, options);
    }
    async executeNamed(queryIdOrRequest, parametersOrOptions, maybeOptions) {
        assertCapability(this.grantedCapabilities, 'query.named');
        const requestId = createMessageId('qry');
        let queryId;
        let parameters;
        let context;
        let options;
        if (typeof queryIdOrRequest === 'string') {
            queryId = queryIdOrRequest;
            parameters = parametersOrOptions;
            options = maybeOptions;
        }
        else {
            queryId = queryIdOrRequest.queryId;
            parameters = queryIdOrRequest.parameters;
            context = queryIdOrRequest.context;
            options = parametersOrOptions;
        }
        const payload = withoutUndefined({
            requestId,
            kind: 'named',
            queryId,
            parameters,
            context,
            limits: options?.timeoutMs ? { timeoutMs: options.timeoutMs } : undefined
        });
        return this.runQuery(requestId, MessageType.QueryExecute, payload, options);
    }
    /**
     * Returns a typed, bound function for a single manifest-declared named
     * query, e.g. `const shotMap = query.createNamedQuery<ShotMapParams, ShotMapRow>('shot-map');`
     * so report code never re-embeds a second independent query string.
     */
    createNamedQuery(queryId) {
        return (parameters, options) => this.executeNamed(queryId, parameters, options);
    }
    async runQuery(requestId, type, payload, options) {
        const signal = options?.signal;
        // See the "Explicit decision on request-timeout semantics" note on the
        // class above: the request is only ever *not* sent when the signal was
        // already aborted before we asked (RpcChannel rejects synchronously
        // without touching the transport in that one case).
        const requestWasSent = !(signal?.aborted ?? false);
        let abortListener;
        const resultPromise = this.rpc.request(type, payload, options);
        if (signal) {
            abortListener = () => this.notifyBestEffortCancel(requestId);
            signal.addEventListener('abort', abortListener, { once: true });
        }
        try {
            const result = await resultPromise;
            return result;
        }
        catch (error) {
            if (error instanceof ReportProtocolError) {
                if (error.code === 'request_cancelled') {
                    throw new ReportProtocolError('query_cancelled', `Query request "${requestId}" was cancelled.`, { requestId });
                }
                if (error.code === 'request_timeout' && requestWasSent) {
                    // A client-side timeout is treated the same as a cancellation for
                    // host-notification purposes: best-effort tell the host to abandon
                    // the server-side work, without delaying the timeout rejection
                    // already delivered to the caller above.
                    this.notifyBestEffortCancel(requestId);
                }
            }
            throw error;
        }
        finally {
            if (signal && abortListener)
                signal.removeEventListener('abort', abortListener);
        }
    }
    notifyBestEffortCancel(requestId) {
        const cancelPayload = { requestId };
        // Fire-and-forget: does not block/delay the caller's already-settled
        // rejection, and swallows any further failure of this notification
        // itself (host unresponsive, transport already closed, etc.).
        void this.rpc
            .request(MessageType.QueryCancel, cancelPayload, { timeoutMs: 5000 })
            .catch(() => undefined);
    }
}
//# sourceMappingURL=query-client.js.map