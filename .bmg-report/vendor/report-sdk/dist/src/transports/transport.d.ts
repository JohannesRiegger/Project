import type { ProtocolEnvelope } from '../protocol/messages.js';
/**
 * Framework-neutral transport abstraction. Both the real `MessagePort`
 * transport and the in-memory loopback transport used by tests/mock-host
 * implement this interface, so the SDK client never depends on a concrete
 * browser API.
 */
export interface ReportTransport {
    send(message: ProtocolEnvelope): void;
    /** Registers a handler for inbound messages. Returns an unsubscribe function. */
    onMessage(handler: (message: ProtocolEnvelope) => void): () => void;
    close(): void;
}
//# sourceMappingURL=transport.d.ts.map