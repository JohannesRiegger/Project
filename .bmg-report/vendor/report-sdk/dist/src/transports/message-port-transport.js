import { isProtocolEnvelope } from '../validation/validate-message.js';
/**
 * Adapts a browser/Node `MessagePort` (the transport used by both the
 * sandboxed iframe and trusted Web Component runtime modes) to
 * {@link ReportTransport}. Non-protocol messages arriving on the same port
 * are silently ignored rather than throwing, since a shared port may in
 * principle carry other traffic.
 */
export class MessagePortTransport {
    port;
    handlers = new Set();
    closed = false;
    constructor(port) {
        this.port = port;
        this.port.onmessage = (event) => {
            if (this.closed)
                return;
            const data = event.data;
            if (!isProtocolEnvelope(data))
                return;
            for (const handler of this.handlers)
                handler(data);
        };
    }
    send(message) {
        if (this.closed)
            return;
        this.port.postMessage(message);
    }
    onMessage(handler) {
        this.handlers.add(handler);
        return () => this.handlers.delete(handler);
    }
    close() {
        if (this.closed)
            return;
        this.closed = true;
        this.handlers.clear();
        this.port.onmessage = null;
        this.port.close();
    }
}
//# sourceMappingURL=message-port-transport.js.map