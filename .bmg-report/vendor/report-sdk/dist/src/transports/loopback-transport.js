/**
 * In-memory transport pair used by tests and the mock host. Delivery is
 * asynchronous (via microtask) and payloads are passed through
 * `structuredClone` to faithfully emulate the serialization boundary of a
 * real `MessagePort`/`postMessage`, catching accidental non-serializable
 * payloads (functions, class instances, etc.) the same way production would.
 */
class LoopbackTransport {
    handlers = new Set();
    peer = null;
    closed = false;
    linkPeer(peer) {
        this.peer = peer;
    }
    send(message) {
        if (this.closed)
            return;
        const cloned = structuredClone(message);
        // Capture the peer reference now: once the message has been handed off
        // (cloned/queued), closing this side afterward must not un-send it —
        // this matches real MessagePort/postMessage semantics, where a message
        // already posted is still delivered even if the sender closes its end
        // immediately after. Re-reading `this.peer`/`this.closed` inside the
        // queued callback would incorrectly drop the message once `close()` has
        // run (it nulls `this.peer` and sets `this.closed`). Only the *peer's*
        // own closed state (checked inside `deliver`) can still drop it.
        const peer = this.peer;
        queueMicrotask(() => {
            peer?.deliver(cloned);
        });
    }
    deliver(message) {
        if (this.closed)
            return;
        for (const handler of this.handlers)
            handler(message);
    }
    onMessage(handler) {
        this.handlers.add(handler);
        return () => this.handlers.delete(handler);
    }
    close() {
        this.closed = true;
        this.handlers.clear();
        this.peer = null;
    }
}
/** Creates a connected pair of in-memory transports: `[sideA, sideB]`. */
export function createLoopbackTransportPair() {
    const a = new LoopbackTransport();
    const b = new LoopbackTransport();
    a.linkPeer(b);
    b.linkPeer(a);
    return [a, b];
}
//# sourceMappingURL=loopback-transport.js.map