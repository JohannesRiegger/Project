import { PROTOCOL_CHANNEL } from '../protocol/version.js';
import { ReportProtocolError } from '../protocol/errors.js';
let messageCounter = 0;
/** Generates a reasonably unique id without pulling in a uuid dependency. */
export function createMessageId(prefix = 'm') {
    messageCounter += 1;
    return `${prefix}_${Date.now().toString(36)}_${messageCounter.toString(36)}_${Math.random()
        .toString(36)
        .slice(2, 8)}`;
}
export class RpcChannel {
    transport;
    pending = new Map();
    eventHandlers = new Map();
    unsubscribeTransport;
    disposed = false;
    constructor(transport) {
        this.transport = transport;
        this.unsubscribeTransport = transport.onMessage((message) => this.handleMessage(message));
    }
    handleMessage(message) {
        if (message.kind === 'response') {
            const replyTo = message.replyTo;
            if (!replyTo)
                return;
            const pending = this.pending.get(replyTo);
            if (!pending)
                return;
            this.pending.delete(replyTo);
            if (pending.timeoutHandle)
                clearTimeout(pending.timeoutHandle);
            if (pending.signal && pending.abortListener) {
                pending.signal.removeEventListener('abort', pending.abortListener);
            }
            if (message.ok) {
                pending.resolve(message.payload);
            }
            else {
                const wireError = message.payload;
                pending.reject(new ReportProtocolError(wireError?.code ?? 'invalid_message', wireError?.message ?? 'Request failed.', wireError?.details));
            }
            return;
        }
        // request or event: dispatch to type-scoped handlers.
        const handlers = this.eventHandlers.get(message.type);
        if (handlers) {
            for (const handler of Array.from(handlers))
                handler(message.payload, message);
        }
    }
    /** Sends a request and resolves/rejects when a correlated response arrives. */
    request(type, payload, options = {}) {
        if (this.disposed) {
            return Promise.reject(new ReportProtocolError('transport_closed', 'RPC channel has been disposed.'));
        }
        const id = createMessageId('req');
        const envelope = {
            protocol: PROTOCOL_CHANNEL,
            id,
            type,
            kind: 'request',
            payload,
            timestamp: Date.now()
        };
        return new Promise((resolve, reject) => {
            const pending = {
                resolve: resolve,
                reject
            };
            if (options.timeoutMs && options.timeoutMs > 0) {
                pending.timeoutHandle = setTimeout(() => {
                    this.pending.delete(id);
                    reject(new ReportProtocolError('request_timeout', `Request "${type}" timed out after ${options.timeoutMs}ms.`));
                }, options.timeoutMs);
            }
            if (options.signal) {
                if (options.signal.aborted) {
                    reject(new ReportProtocolError('request_cancelled', `Request "${type}" was cancelled before it was sent.`));
                    return;
                }
                pending.signal = options.signal;
                pending.abortListener = () => {
                    this.pending.delete(id);
                    if (pending.timeoutHandle)
                        clearTimeout(pending.timeoutHandle);
                    reject(new ReportProtocolError('request_cancelled', `Request "${type}" was cancelled.`));
                };
                options.signal.addEventListener('abort', pending.abortListener, { once: true });
            }
            this.pending.set(id, pending);
            this.transport.send(envelope);
        });
    }
    /** Sends a fire-and-forget event message. */
    emit(type, payload) {
        if (this.disposed)
            return;
        const envelope = {
            protocol: PROTOCOL_CHANNEL,
            id: createMessageId('evt'),
            type,
            kind: 'event',
            payload,
            timestamp: Date.now()
        };
        this.transport.send(envelope);
    }
    /** Sends a success or error response to a previously received request. */
    respond(replyToId, payload) {
        if (this.disposed)
            return;
        const envelope = {
            protocol: PROTOCOL_CHANNEL,
            id: createMessageId('res'),
            type: 'response',
            kind: 'response',
            payload,
            timestamp: Date.now(),
            replyTo: replyToId,
            ok: true
        };
        this.transport.send(envelope);
    }
    /** Sends an error response to a previously received request. */
    respondError(replyToId, error) {
        if (this.disposed)
            return;
        const envelope = {
            protocol: PROTOCOL_CHANNEL,
            id: createMessageId('res'),
            type: 'response',
            kind: 'response',
            payload: error,
            timestamp: Date.now(),
            replyTo: replyToId,
            ok: false
        };
        this.transport.send(envelope);
    }
    /** Registers a handler for a request or event message type. */
    on(type, handler) {
        let set = this.eventHandlers.get(type);
        if (!set) {
            set = new Set();
            this.eventHandlers.set(type, set);
        }
        const wrapped = (payload) => handler(payload);
        set.add(wrapped);
        return () => set?.delete(wrapped);
    }
    /**
     * Registers a handler for an inbound `request`-kind message and
     * automatically sends the correlated response (or error response if the
     * handler throws/rejects). Used for messages where this side must reply,
     * e.g. the plug-in responding to the host's `handshake.init` request.
     */
    onRequest(type, handler) {
        let set = this.eventHandlers.get(type);
        if (!set) {
            set = new Set();
            this.eventHandlers.set(type, set);
        }
        const wrapped = (payload, envelope) => {
            void (async () => {
                try {
                    const result = await handler(payload, envelope);
                    this.respond(envelope.id, result);
                }
                catch (error) {
                    if (error instanceof ReportProtocolError) {
                        this.respondError(envelope.id, { code: error.code, message: error.message, details: error.details });
                    }
                    else {
                        const message = error instanceof Error ? error.message : String(error);
                        this.respondError(envelope.id, { code: 'invalid_message', message });
                    }
                }
            })();
        };
        set.add(wrapped);
        return () => set?.delete(wrapped);
    }
    /** Rejects all pending requests immediately, e.g. on dispose/deactivate. */
    rejectAllPending(error) {
        for (const [id, pending] of this.pending) {
            this.pending.delete(id);
            if (pending.timeoutHandle)
                clearTimeout(pending.timeoutHandle);
            if (pending.signal && pending.abortListener) {
                pending.signal.removeEventListener('abort', pending.abortListener);
            }
            pending.reject(error);
        }
    }
    /**
     * Deterministically tears the channel down: rejects any pending requests,
     * clears local handler state, unsubscribes from the transport, and closes
     * the transport itself (e.g. the underlying `MessagePort`). The transport
     * is owned by this channel for its entire lifetime (passed in once via the
     * constructor and never re-exposed), so `dispose()` is the single place
     * responsible for releasing it — callers must not need to separately close
     * the transport they handed to `RpcChannel`/`ReportSdkClient.connect`.
     */
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.rejectAllPending(new ReportProtocolError('transport_closed', 'RPC channel disposed.'));
        this.eventHandlers.clear();
        this.unsubscribeTransport();
        this.transport.close();
    }
}
//# sourceMappingURL=rpc-channel.js.map