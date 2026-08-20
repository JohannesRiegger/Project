import type { LifecycleHeaderPayload } from '../protocol/messages.js';
import type { RpcChannel } from '../client/rpc-channel.js';
import type { JsonValue } from '../types.js';
export type DeactivateHandler = () => void;
export type DisposeHandler = () => void;
/**
 * Plug-in-initiated lifecycle notifications (ready/loading/title/error) and
 * subscription to host-initiated deactivate/dispose signals. Deactivate and
 * dispose additionally trigger deterministic cleanup of active Chronicle
 * subscriptions (wired by {@link ReportSdkClient}), per the plan's
 * "close-on-report-deactivate/dispose" requirement.
 */
export declare class LifecycleManager {
    private readonly rpc;
    private readonly deactivateHandlers;
    private readonly disposeHandlers;
    constructor(rpc: RpcChannel);
    /** Notifies the host that the plug-in has finished initializing and is visible/interactive. */
    ready(): void;
    /** Notifies the host of a plug-in-level loading state change (e.g. for a shared shell spinner). */
    loading(isLoading: boolean): void;
    /** Notifies the host of the plug-in's current display title, e.g. for a tab/breadcrumb. */
    title(value: string): void;
    /** Atomically updates the title/subtitle rendered by the host outside the plug-in body. */
    header(value: LifecycleHeaderPayload): void;
    /** Notifies the host of an unrecoverable plug-in-level error. */
    error(code: string, message: string, details?: JsonValue): void;
    /** Invoked when the host asks the plug-in to pause (e.g. it is backgrounded but not disposed). */
    onDeactivate(handler: DeactivateHandler): () => void;
    /** Invoked when the host is tearing the plug-in session down for good. */
    onDispose(handler: DisposeHandler): () => void;
    dispose(): void;
}
//# sourceMappingURL=lifecycle-manager.d.ts.map