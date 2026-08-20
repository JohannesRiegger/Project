import { MessageType } from '../protocol/messages.js';
import { withoutUndefined } from '../types.js';
import { assertLifecycleHeaderPayload } from '../validation/validate-message.js';
/**
 * Plug-in-initiated lifecycle notifications (ready/loading/title/error) and
 * subscription to host-initiated deactivate/dispose signals. Deactivate and
 * dispose additionally trigger deterministic cleanup of active Chronicle
 * subscriptions (wired by {@link ReportSdkClient}), per the plan's
 * "close-on-report-deactivate/dispose" requirement.
 */
export class LifecycleManager {
    rpc;
    deactivateHandlers = new Set();
    disposeHandlers = new Set();
    constructor(rpc) {
        this.rpc = rpc;
        this.rpc.on(MessageType.LifecycleDeactivate, () => {
            for (const handler of Array.from(this.deactivateHandlers))
                handler();
        });
        this.rpc.on(MessageType.LifecycleDispose, () => {
            for (const handler of Array.from(this.disposeHandlers))
                handler();
        });
    }
    /** Notifies the host that the plug-in has finished initializing and is visible/interactive. */
    ready() {
        this.rpc.emit(MessageType.LifecycleReady, {});
    }
    /** Notifies the host of a plug-in-level loading state change (e.g. for a shared shell spinner). */
    loading(isLoading) {
        const payload = { loading: isLoading };
        this.rpc.emit(MessageType.LifecycleLoading, payload);
    }
    /** Notifies the host of the plug-in's current display title, e.g. for a tab/breadcrumb. */
    title(value) {
        assertLifecycleHeaderPayload({ title: value });
        const payload = { title: value };
        this.rpc.emit(MessageType.LifecycleTitle, payload);
    }
    /** Atomically updates the title/subtitle rendered by the host outside the plug-in body. */
    header(value) {
        assertLifecycleHeaderPayload(value);
        this.rpc.emit(MessageType.LifecycleHeader, value);
    }
    /** Notifies the host of an unrecoverable plug-in-level error. */
    error(code, message, details) {
        const payload = withoutUndefined({ code, message, details });
        this.rpc.emit(MessageType.LifecycleError, payload);
    }
    /** Invoked when the host asks the plug-in to pause (e.g. it is backgrounded but not disposed). */
    onDeactivate(handler) {
        this.deactivateHandlers.add(handler);
        return () => this.deactivateHandlers.delete(handler);
    }
    /** Invoked when the host is tearing the plug-in session down for good. */
    onDispose(handler) {
        this.disposeHandlers.add(handler);
        return () => this.disposeHandlers.delete(handler);
    }
    dispose() {
        this.deactivateHandlers.clear();
        this.disposeHandlers.clear();
    }
}
//# sourceMappingURL=lifecycle-manager.js.map