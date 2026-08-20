import type { ProtocolEnvelope } from '../protocol/messages.js';
import type { ReportTransport } from './transport.js';
/**
 * Adapts a browser/Node `MessagePort` (the transport used by both the
 * sandboxed iframe and trusted Web Component runtime modes) to
 * {@link ReportTransport}. Non-protocol messages arriving on the same port
 * are silently ignored rather than throwing, since a shared port may in
 * principle carry other traffic.
 */
export declare class MessagePortTransport implements ReportTransport {
    private readonly port;
    private readonly handlers;
    private closed;
    constructor(port: MessagePort);
    send(message: ProtocolEnvelope): void;
    onMessage(handler: (message: ProtocolEnvelope) => void): () => void;
    close(): void;
}
//# sourceMappingURL=message-port-transport.d.ts.map