import type { ChronicleBatchingPreference, ChronicleConnectionStatus, ChronicleMode } from '../protocol/messages.js';
import { ReportProtocolError } from '../protocol/errors.js';
import type { RpcChannel, RequestOptions } from '../client/rpc-channel.js';
import type { JsonValue, ReportCapability } from '../types.js';
export interface ChronicleSubscribeRequest {
    bundle: string;
    typePrefix: string;
    subject?: string;
    mode: ChronicleMode;
    from?: string;
    to?: string;
    maxObservedItems?: number;
    batching?: ChronicleBatchingPreference;
}
export interface ChronicleDataBatch<TItem = JsonValue> {
    sequence: number;
    items: TItem[];
    overflowDropped?: number;
}
export interface ChronicleStatusEvent {
    status: ChronicleConnectionStatus;
    sequence: number;
    message?: string;
}
export type { ChronicleConnectionStatus, ChronicleMode };
/** A live handle to a host-mediated Chronicle subscription. */
export interface ChronicleSubscription<TItem = JsonValue> {
    readonly id: string;
    onData(handler: (batch: ChronicleDataBatch<TItem>) => void): () => void;
    onStatus(handler: (status: ChronicleStatusEvent) => void): () => void;
    onError(handler: (error: ReportProtocolError) => void): () => void;
    close(): Promise<void>;
}
/**
 * Requests and manages host-mediated Chronicle subscriptions. The plug-in
 * never receives bearer tokens, the host Chronicle client, or direct
 * `/topics` access; it only receives normalized data/status/error events
 * forwarded by the host for subscriptions it explicitly authorized.
 */
export declare class ChronicleClient {
    private readonly rpc;
    private readonly grantedCapabilities;
    private readonly subscriptions;
    constructor(rpc: RpcChannel, grantedCapabilities: ReadonlySet<ReportCapability>);
    subscribe<TItem = JsonValue>(request: ChronicleSubscribeRequest, options?: RequestOptions): Promise<ChronicleSubscription<TItem>>;
    private notifyBestEffortUnsubscribe;
    /**
     * Closes all active subscriptions locally, without awaiting a round trip
     * to the host. When `notifyHost` is true (the default for host-initiated
     * `lifecycle.deactivate`/`lifecycle.dispose`), a best-effort unsubscribe is
     * still sent for each subscription, but disposal itself completes
     * synchronously and does not wait on it — the host may be slow,
     * unresponsive, or already gone by the time it tears the plug-in down.
     */
    detachAll(options?: {
        notifyHost?: boolean;
    }): void;
    /**
     * Closes all active subscriptions, awaiting the host's unsubscribe
     * acknowledgement for each (bounded by the usual per-request timeout).
     * Prefer {@link detachAll} for host-initiated teardown paths, where local
     * disposal must not be gated on the host responding.
     */
    closeAll(): Promise<void>;
    get activeCount(): number;
}
//# sourceMappingURL=chronicle-client.d.ts.map