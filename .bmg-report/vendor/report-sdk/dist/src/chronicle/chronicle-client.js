import { MessageType } from '../protocol/messages.js';
import { ReportProtocolError } from '../protocol/errors.js';
import { assertCapability } from '../validation/validate-message.js';
import { createMessageId } from '../client/rpc-channel.js';
import { withoutUndefined } from '../types.js';
class ChronicleSubscriptionImpl {
    id;
    rpc;
    onClosed;
    dataHandlers = new Set();
    statusHandlers = new Set();
    errorHandlers = new Set();
    closed = false;
    unsubscribeWireHandlers = [];
    constructor(id, rpc, onClosed) {
        this.id = id;
        this.rpc = rpc;
        this.onClosed = onClosed;
        this.unsubscribeWireHandlers.push(rpc.on(MessageType.ChronicleData, (payload) => {
            if (payload.subscriptionId !== this.id || this.closed)
                return;
            const batch = withoutUndefined({
                sequence: payload.sequence,
                items: payload.items,
                overflowDropped: payload.overflowDropped
            });
            for (const handler of Array.from(this.dataHandlers))
                handler(batch);
        }));
        this.unsubscribeWireHandlers.push(rpc.on(MessageType.ChronicleStatus, (payload) => {
            if (payload.subscriptionId !== this.id || this.closed)
                return;
            const status = withoutUndefined({
                status: payload.status,
                sequence: payload.sequence,
                message: payload.message
            });
            for (const handler of Array.from(this.statusHandlers))
                handler(status);
        }));
        this.unsubscribeWireHandlers.push(rpc.on(MessageType.ChronicleError, (payload) => {
            if (payload.subscriptionId !== this.id || this.closed)
                return;
            const error = new ReportProtocolError('chronicle_failed', payload.message, payload.details);
            for (const handler of Array.from(this.errorHandlers))
                handler(error);
        }));
    }
    onData(handler) {
        this.dataHandlers.add(handler);
        return () => this.dataHandlers.delete(handler);
    }
    onStatus(handler) {
        this.statusHandlers.add(handler);
        return () => this.statusHandlers.delete(handler);
    }
    onError(handler) {
        this.errorHandlers.add(handler);
        return () => this.errorHandlers.delete(handler);
    }
    /** Local-only teardown, used when the host has already closed the subscription (deactivate/dispose/error). */
    detach() {
        if (this.closed)
            return;
        this.closed = true;
        for (const unsubscribe of this.unsubscribeWireHandlers)
            unsubscribe();
        this.dataHandlers.clear();
        this.statusHandlers.clear();
        this.errorHandlers.clear();
        this.onClosed(this);
    }
    /**
     * Immediately tears the subscription down locally (synchronous, no
     * awaiting) while best-effort notifying the host to unsubscribe without
     * waiting for its acknowledgement. Used for host-initiated teardown
     * (`lifecycle.deactivate`/`lifecycle.dispose`), where local disposal must
     * never be gated on a round trip to a host that may be slow, unresponsive,
     * or already gone — see `ChronicleClient.detachAll`.
     */
    detachAndNotify() {
        if (this.closed)
            return;
        const payload = { subscriptionId: this.id };
        // Fire-and-forget: any failure (timeout, transport already closed, host
        // never replies) is swallowed here since the caller has already moved on.
        this.rpc
            .request(MessageType.ChronicleUnsubscribe, payload, { timeoutMs: 5000 })
            .catch(() => undefined);
        this.detach();
    }
    async close() {
        if (this.closed)
            return;
        const payload = { subscriptionId: this.id };
        try {
            await this.rpc.request(MessageType.ChronicleUnsubscribe, payload, { timeoutMs: 5000 });
        }
        finally {
            this.detach();
        }
    }
}
/**
 * Requests and manages host-mediated Chronicle subscriptions. The plug-in
 * never receives bearer tokens, the host Chronicle client, or direct
 * `/topics` access; it only receives normalized data/status/error events
 * forwarded by the host for subscriptions it explicitly authorized.
 */
export class ChronicleClient {
    rpc;
    grantedCapabilities;
    subscriptions = new Map();
    constructor(rpc, grantedCapabilities) {
        this.rpc = rpc;
        this.grantedCapabilities = grantedCapabilities;
    }
    async subscribe(request, options) {
        assertCapability(this.grantedCapabilities, 'chronicle.subscribe');
        const subscriptionId = createMessageId('sub');
        const payload = withoutUndefined({
            subscriptionId,
            bundle: request.bundle,
            typePrefix: request.typePrefix,
            subject: request.subject,
            mode: request.mode,
            from: request.from,
            to: request.to,
            maxObservedItems: request.maxObservedItems,
            batching: request.batching
        });
        const subscription = new ChronicleSubscriptionImpl(subscriptionId, this.rpc, (closedSub) => {
            this.subscriptions.delete(closedSub.id);
        });
        this.subscriptions.set(subscriptionId, subscription);
        // Decision: the `chronicle.subscribe` request is only ever *not* put on
        // the wire when the caller's signal was already aborted before we asked
        // (RpcChannel.request rejects synchronously in that case, before
        // touching the transport). In every other failure mode below — the
        // signal aborting after send, a client-side timeout, or a transport-
        // level error — the request bytes already reached (or may have reached)
        // the host, which could have created a live subscription there even
        // though we never received/accepted its ack. To avoid leaving that
        // orphaned on the host, we best-effort notify it to unsubscribe.
        const requestWasSent = !(options?.signal?.aborted ?? false);
        try {
            const ack = await this.rpc.request(MessageType.ChronicleSubscribe, payload, options);
            if (!ack.accepted) {
                // The host explicitly told us no subscription was created — nothing to unsubscribe.
                subscription.detach();
                throw new ReportProtocolError('chronicle_failed', ack.reason ?? `Host rejected Chronicle subscription for bundle "${request.bundle}".`, { bundle: request.bundle, typePrefix: request.typePrefix });
            }
        }
        catch (error) {
            subscription.detach();
            if (requestWasSent &&
                error instanceof ReportProtocolError &&
                error.code !== 'chronicle_failed' &&
                error.code !== 'capability_denied') {
                this.notifyBestEffortUnsubscribe(subscriptionId);
            }
            throw error;
        }
        return subscription;
    }
    notifyBestEffortUnsubscribe(subscriptionId) {
        const payload = { subscriptionId };
        // Fire-and-forget: does not block/delay the caller's already-settled
        // rejection, and swallows any further failure of this notification
        // itself (host unresponsive, transport already closed, etc.).
        this.rpc
            .request(MessageType.ChronicleUnsubscribe, payload, { timeoutMs: 5000 })
            .catch(() => undefined);
    }
    /**
     * Closes all active subscriptions locally, without awaiting a round trip
     * to the host. When `notifyHost` is true (the default for host-initiated
     * `lifecycle.deactivate`/`lifecycle.dispose`), a best-effort unsubscribe is
     * still sent for each subscription, but disposal itself completes
     * synchronously and does not wait on it — the host may be slow,
     * unresponsive, or already gone by the time it tears the plug-in down.
     */
    detachAll(options = {}) {
        const subscriptions = Array.from(this.subscriptions.values());
        for (const subscription of subscriptions) {
            if (options.notifyHost) {
                subscription.detachAndNotify();
            }
            else {
                subscription.detach();
            }
        }
    }
    /**
     * Closes all active subscriptions, awaiting the host's unsubscribe
     * acknowledgement for each (bounded by the usual per-request timeout).
     * Prefer {@link detachAll} for host-initiated teardown paths, where local
     * disposal must not be gated on the host responding.
     */
    async closeAll() {
        const subscriptions = Array.from(this.subscriptions.values());
        await Promise.all(subscriptions.map((subscription) => subscription.close().catch(() => undefined)));
    }
    get activeCount() {
        return this.subscriptions.size;
    }
}
//# sourceMappingURL=chronicle-client.js.map