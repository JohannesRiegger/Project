import type { AiAskPayload, AiAskResultPayload, AiCancelPayload, AiNarrativeGeneratePayload, AiNarrativeResultPayload, ChronicleStatusPayload, ChronicleSubscribeAckPayload, ChronicleSubscribePayload, ChronicleUnsubscribeAckPayload, ChronicleUnsubscribePayload, HandshakeAckPayload, LifecycleHeaderPayload, NavigationRequestPayload, QueryCancelPayload, QueryExecutePayload, QueryResultPayload } from '../protocol/messages.js';
import { createMessageId } from '../client/rpc-channel.js';
import type { ReportTransport } from '../transports/transport.js';
import type { JsonValue, NavigationResult, ReportCapability, ReportContext, ReportTheme } from '../types.js';
export type MockQueryHandler = (payload: QueryExecutePayload) => QueryResultPayload | Promise<QueryResultPayload>;
export type MockNavigationHandler = (payload: NavigationRequestPayload) => NavigationResult | Promise<NavigationResult>;
export interface MockHostOptions {
    /** Protocol range advertised by the mock host. Defaults to the SDK's own PROTOCOL_VERSION as an exact match. */
    protocolRange?: string;
    hostName?: string;
    hostVersion?: string;
    capabilities?: ReportCapability[];
    context?: ReportContext;
    theme?: ReportTheme;
    handshakeTimeoutMs?: number;
    /** Handles `query.execute` requests (both ad-hoc and named). Defaults to an empty result set. */
    onQuery?: MockQueryHandler;
    /** Handles `navigation.request`. Defaults to approving every intent. */
    onNavigation?: MockNavigationHandler;
    /** Invoked whenever the plug-in sends `query.cancel` for a pending request. Useful for asserting cancellation was requested. */
    onQueryCancel?: (payload: QueryCancelPayload) => void;
    onGenerateNarrative?: (payload: AiNarrativeGeneratePayload) => AiNarrativeResultPayload | Promise<AiNarrativeResultPayload>;
    onAskAi?: (payload: AiAskPayload) => AiAskResultPayload | Promise<AiAskResultPayload>;
    onAiCancel?: (payload: AiCancelPayload) => void;
    /** Handles `chronicle.subscribe`. Defaults to accepting every subscription. */
    onChronicleSubscribe?: (payload: ChronicleSubscribePayload) => ChronicleSubscribeAckPayload | Promise<ChronicleSubscribeAckPayload>;
    /**
     * Handles `chronicle.unsubscribe`. Defaults to acking immediately. Useful
     * for asserting a best-effort unsubscribe was actually received by the
     * host (e.g. after a subscribe timeout/abort), or for simulating an
     * unresponsive host by returning a promise that never resolves.
     */
    onChronicleUnsubscribe?: (payload: ChronicleUnsubscribePayload) => ChronicleUnsubscribeAckPayload | Promise<ChronicleUnsubscribeAckPayload>;
}
/**
 * A minimal, framework-neutral host-side protocol responder used for SDK
 * unit/conformance tests and interactive local development. It is not a
 * renderer, harness UI, or production host adapter (those remain out of
 * scope for `@bmg/report-sdk`); it exists purely so the plug-in SDK can be
 * exercised end-to-end without the real Angular host application.
 */
export declare class MockReportHost {
    private readonly rpc;
    private readonly options;
    private context;
    private theme;
    private chronicleSequence;
    constructor(transport: ReportTransport, options?: MockHostOptions);
    private registerRequestHandlers;
    /** Sends `handshake.init` to the plug-in and awaits `handshake.ack`. Resolves once negotiation completes. */
    start(): Promise<HandshakeAckPayload>;
    /** Pushes a partial context update, merged over the current snapshot. */
    updateContext(patch: Partial<ReportContext>): void;
    /** Pushes a partial theme update, merged over the current snapshot. */
    updateTheme(patch: Partial<ReportTheme>): void;
    /** Emits a Chronicle data batch for an active subscription. Sequence numbers auto-increment. */
    emitChronicleData(subscriptionId: string, items: JsonValue[], overflowDropped?: number): void;
    /** Emits a Chronicle connection status event for an active subscription. */
    emitChronicleStatus(subscriptionId: string, status: ChronicleStatusPayload['status'], message?: string): void;
    /** Requests that the plug-in pause (closes its active Chronicle subscriptions but keeps the session alive). */
    requestDeactivate(): void;
    /** Requests that the plug-in tear itself down completely. */
    requestDispose(): void;
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.ready`. */
    onReady(handler: () => void): () => void;
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.loading`. */
    onLoading(handler: (loading: boolean) => void): () => void;
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.title`. */
    onTitle(handler: (title: string) => void): () => void;
    /** Registers a handler invoked whenever the plug-in atomically updates its external title/subtitle. */
    onHeader(handler: (header: LifecycleHeaderPayload) => void): () => void;
    dispose(): void;
}
/**
 * Convenience helper used in tests: creates a connected loopback transport
 * pair and a {@link MockReportHost} already listening on one side, returning
 * the other side's transport for the code under test (typically passed to
 * `ReportSdkClient.connect`).
 */
export declare function createMockHostSession(options?: MockHostOptions): {
    host: MockReportHost;
    clientTransport: ReportTransport;
};
export { createMessageId };
//# sourceMappingURL=mock-host.d.ts.map