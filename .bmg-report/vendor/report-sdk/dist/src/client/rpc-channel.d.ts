import type { ProtocolEnvelope, WireError } from '../protocol/messages.js';
import { ReportProtocolError } from '../protocol/errors.js';
import type { ReportTransport } from '../transports/transport.js';
/** Generates a reasonably unique id without pulling in a uuid dependency. */
export declare function createMessageId(prefix?: string): string;
export interface RequestOptions {
    signal?: AbortSignal;
    timeoutMs?: number;
}
export declare class RpcChannel {
    private readonly transport;
    private readonly pending;
    private readonly eventHandlers;
    private readonly unsubscribeTransport;
    private disposed;
    constructor(transport: ReportTransport);
    private handleMessage;
    /** Sends a request and resolves/rejects when a correlated response arrives. */
    request<TPayload, TResult>(type: string, payload: TPayload, options?: RequestOptions): Promise<TResult>;
    /** Sends a fire-and-forget event message. */
    emit<TPayload>(type: string, payload: TPayload): void;
    /** Sends a success or error response to a previously received request. */
    respond<TResult>(replyToId: string, payload: TResult): void;
    /** Sends an error response to a previously received request. */
    respondError(replyToId: string, error: WireError): void;
    /** Registers a handler for a request or event message type. */
    on<TPayload>(type: string, handler: (payload: TPayload) => void): () => void;
    /**
     * Registers a handler for an inbound `request`-kind message and
     * automatically sends the correlated response (or error response if the
     * handler throws/rejects). Used for messages where this side must reply,
     * e.g. the plug-in responding to the host's `handshake.init` request.
     */
    onRequest<TPayload, TResult>(type: string, handler: (payload: TPayload, envelope: ProtocolEnvelope<string, TPayload>) => TResult | Promise<TResult>): () => void;
    /** Rejects all pending requests immediately, e.g. on dispose/deactivate. */
    rejectAllPending(error: ReportProtocolError): void;
    /**
     * Deterministically tears the channel down: rejects any pending requests,
     * clears local handler state, unsubscribes from the transport, and closes
     * the transport itself (e.g. the underlying `MessagePort`). The transport
     * is owned by this channel for its entire lifetime (passed in once via the
     * constructor and never re-exposed), so `dispose()` is the single place
     * responsible for releasing it — callers must not need to separately close
     * the transport they handed to `RpcChannel`/`ReportSdkClient.connect`.
     */
    dispose(): void;
}
//# sourceMappingURL=rpc-channel.d.ts.map