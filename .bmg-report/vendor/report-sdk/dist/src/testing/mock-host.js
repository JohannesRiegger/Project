import { MessageType } from '../protocol/messages.js';
import { isLifecycleHeaderPayload } from '../validation/validate-message.js';
import { PROTOCOL_VERSION, satisfiesRange } from '../protocol/version.js';
import { RpcChannel, createMessageId } from '../client/rpc-channel.js';
import { createLoopbackTransportPair } from '../transports/loopback-transport.js';
/**
 * A minimal, framework-neutral host-side protocol responder used for SDK
 * unit/conformance tests and interactive local development. It is not a
 * renderer, harness UI, or production host adapter (those remain out of
 * scope for `@bmg/report-sdk`); it exists purely so the plug-in SDK can be
 * exercised end-to-end without the real Angular host application.
 */
export class MockReportHost {
    rpc;
    options;
    context;
    theme;
    chronicleSequence = 0;
    constructor(transport, options = {}) {
        this.rpc = new RpcChannel(transport);
        this.options = options;
        this.context = options.context ?? {};
        this.theme = options.theme ?? { colorScheme: 'light' };
        this.registerRequestHandlers();
    }
    registerRequestHandlers() {
        this.rpc.onRequest(MessageType.NavigationRequest, async (payload) => {
            if (this.options.onNavigation)
                return this.options.onNavigation(payload);
            return { approved: true };
        });
        this.rpc.onRequest(MessageType.QueryExecute, async (payload) => {
            if (this.options.onQuery)
                return this.options.onQuery(payload);
            return { requestId: payload.requestId, columns: [], rows: [], truncated: false };
        });
        this.rpc.onRequest(MessageType.QueryCancel, async (payload) => {
            this.options.onQueryCancel?.(payload);
            return { requestId: payload.requestId, cancelled: true };
        });
        this.rpc.onRequest(MessageType.AiNarrativeGenerate, async (payload) => {
            if (this.options.onGenerateNarrative)
                return this.options.onGenerateNarrative(payload);
            return {
                requestId: payload.requestId,
                content: '',
                format: 'text',
                citations: [],
                cached: false,
                evaluation: { attempted: false, retryCount: 0 }
            };
        });
        this.rpc.onRequest(MessageType.AiAsk, async (payload) => {
            if (this.options.onAskAi)
                return this.options.onAskAi(payload);
            return {
                requestId: payload.requestId,
                conversationId: payload.conversationId ?? createMessageId('conversation'),
                answer: '',
                format: 'text',
                citations: [],
                blocks: []
            };
        });
        this.rpc.onRequest(MessageType.AiCancel, async (payload) => {
            this.options.onAiCancel?.(payload);
            return { requestId: payload.requestId, cancelled: true };
        });
        this.rpc.onRequest(MessageType.ChronicleSubscribe, async (payload) => {
            if (this.options.onChronicleSubscribe)
                return this.options.onChronicleSubscribe(payload);
            return { subscriptionId: payload.subscriptionId, accepted: true };
        });
        this.rpc.onRequest(MessageType.ChronicleUnsubscribe, async (payload) => {
            if (this.options.onChronicleUnsubscribe)
                return this.options.onChronicleUnsubscribe(payload);
            return { subscriptionId: payload.subscriptionId };
        });
    }
    /** Sends `handshake.init` to the plug-in and awaits `handshake.ack`. Resolves once negotiation completes. */
    async start() {
        const payload = {
            protocolRange: this.options.protocolRange ?? `^${PROTOCOL_VERSION}`,
            hostName: this.options.hostName ?? 'mock-host',
            hostVersion: this.options.hostVersion ?? '0.0.0-test',
            capabilities: this.options.capabilities ?? ['query.adhoc', 'query.named', 'chronicle.subscribe', 'context.read', 'theme.read', 'navigation.request', 'ai.narrate', 'ai.ask'],
            context: this.context,
            theme: this.theme,
            handshakeTimeoutMs: this.options.handshakeTimeoutMs
        };
        const ack = await this.rpc.request(MessageType.HandshakeInit, payload, { timeoutMs: this.options.handshakeTimeoutMs ?? 10_000 });
        if (!ack.accepted) {
            throw new Error(ack.reason ?? 'Plug-in rejected the handshake.');
        }
        if (!satisfiesRange(ack.protocolVersion, `^${PROTOCOL_VERSION}`)) {
            throw new Error(`Plug-in protocol version ${ack.protocolVersion} is incompatible with mock host range.`);
        }
        return ack;
    }
    /** Pushes a partial context update, merged over the current snapshot. */
    updateContext(patch) {
        this.context = { ...this.context, ...patch };
        const payload = { context: this.context };
        this.rpc.emit(MessageType.ContextUpdate, payload);
    }
    /** Pushes a partial theme update, merged over the current snapshot. */
    updateTheme(patch) {
        this.theme = { ...this.theme, ...patch };
        const payload = { theme: this.theme };
        this.rpc.emit(MessageType.ThemeUpdate, payload);
    }
    /** Emits a Chronicle data batch for an active subscription. Sequence numbers auto-increment. */
    emitChronicleData(subscriptionId, items, overflowDropped) {
        this.chronicleSequence += 1;
        const payload = {
            subscriptionId,
            sequence: this.chronicleSequence,
            items,
            overflowDropped
        };
        this.rpc.emit(MessageType.ChronicleData, payload);
    }
    /** Emits a Chronicle connection status event for an active subscription. */
    emitChronicleStatus(subscriptionId, status, message) {
        this.chronicleSequence += 1;
        const payload = { subscriptionId, status, sequence: this.chronicleSequence, message };
        this.rpc.emit(MessageType.ChronicleStatus, payload);
    }
    /** Requests that the plug-in pause (closes its active Chronicle subscriptions but keeps the session alive). */
    requestDeactivate() {
        this.rpc.emit(MessageType.LifecycleDeactivate, {});
    }
    /** Requests that the plug-in tear itself down completely. */
    requestDispose() {
        this.rpc.emit(MessageType.LifecycleDispose, {});
    }
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.ready`. */
    onReady(handler) {
        return this.rpc.on(MessageType.LifecycleReady, handler);
    }
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.loading`. */
    onLoading(handler) {
        return this.rpc.on(MessageType.LifecycleLoading, (payload) => handler(payload.loading));
    }
    /** Registers a handler invoked whenever the plug-in emits `lifecycle.title`. */
    onTitle(handler) {
        return this.rpc.on(MessageType.LifecycleTitle, (payload) => handler(payload.title));
    }
    /** Registers a handler invoked whenever the plug-in atomically updates its external title/subtitle. */
    onHeader(handler) {
        return this.rpc.on(MessageType.LifecycleHeader, (payload) => {
            if (isLifecycleHeaderPayload(payload))
                handler(payload);
        });
    }
    dispose() {
        this.rpc.dispose();
    }
}
/**
 * Convenience helper used in tests: creates a connected loopback transport
 * pair and a {@link MockReportHost} already listening on one side, returning
 * the other side's transport for the code under test (typically passed to
 * `ReportSdkClient.connect`).
 */
export function createMockHostSession(options) {
    const [hostTransport, clientTransport] = createLoopbackTransportPair();
    const host = new MockReportHost(hostTransport, options);
    return { host, clientTransport };
}
export { createMessageId };
//# sourceMappingURL=mock-host.js.map