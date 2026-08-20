import { MessageType } from '../protocol/messages.js';
import { PROTOCOL_VERSION, isProtocolVersionCompatible } from '../protocol/version.js';
import { ReportProtocolError } from '../protocol/errors.js';
import { RpcChannel } from './rpc-channel.js';
import { ReplicatedValue } from '../context/replicated-value.js';
import { NavigationClient } from '../context/navigation-client.js';
import { LifecycleManager } from '../lifecycle/lifecycle-manager.js';
import { QueryClient } from '../query/query-client.js';
import { ChronicleClient } from '../chronicle/chronicle-client.js';
import { AiClient } from '../ai/ai-client.js';
/** SDK package version reported during handshake. Bumped independently of the wire protocol version. */
export const SDK_VERSION = '0.1.0';
/**
 * Plug-in-side entry point for the BMG report SDK. Attaches to a
 * {@link ReportTransport} (a real `MessagePort` in production, or a
 * loopback/mock-host transport in tests), performs the versioned handshake
 * and capability negotiation, and exposes the framework-neutral context,
 * theme, navigation, query, Chronicle, and lifecycle APIs.
 *
 * Framework-neutral by design: no Angular services, RxJS objects, MSAL
 * tokens, or application-private models are used here or cross the wire.
 */
export class ReportSdkClient {
    rpc;
    contextStore;
    themeStore;
    disposed = false;
    capabilities;
    hostName;
    hostVersion;
    navigation;
    lifecycle;
    query;
    chronicle;
    ai;
    constructor(transport, rpc, init) {
        this.rpc = rpc;
        this.hostName = init.hostName;
        this.hostVersion = init.hostVersion;
        this.capabilities = new Set(init.capabilities);
        this.contextStore = new ReplicatedValue(init.context);
        this.themeStore = new ReplicatedValue(init.theme);
        this.rpc.on(MessageType.ContextUpdate, (payload) => {
            this.contextStore.update(payload.context);
        });
        this.rpc.on(MessageType.ThemeUpdate, (payload) => {
            this.themeStore.update(payload.theme);
        });
        this.navigation = new NavigationClient(this.rpc, this.capabilities);
        this.lifecycle = new LifecycleManager(this.rpc);
        this.query = new QueryClient(this.rpc, this.capabilities);
        this.chronicle = new ChronicleClient(this.rpc, this.capabilities);
        this.ai = new AiClient(this.rpc, this.capabilities);
        // Close-on-deactivate/dispose per docs/report-plugin-framework-plan.md
        // ("Chronicle subscription API"). Both are host-initiated signals, so
        // local teardown of active subscriptions must be immediate and must not
        // wait on an unsubscribe round trip to a host that may be slow,
        // unresponsive, or (in the dispose case) already gone. The host is still
        // best-effort notified via `detachAndNotify`, but that notification is
        // fire-and-forget and never blocks/delays local disposal — see
        // `ChronicleClient.detachAll` / `ChronicleSubscriptionImpl.detachAndNotify`.
        this.lifecycle.onDeactivate(() => {
            this.chronicle.detachAll({ notifyHost: true });
        });
        this.lifecycle.onDispose(() => {
            this.dispose();
        });
        void transport; // retained for symmetry with future transport-level lifecycle hooks
    }
    /** Current report context snapshot, updated whenever the host pushes a change. */
    get context() {
        return this.contextStore.current;
    }
    /** Subscribes to context changes. Returns an unsubscribe function. */
    onContextChange(handler) {
        return this.contextStore.onChange(handler);
    }
    /** Current theme snapshot, updated whenever the host pushes a change. */
    get theme() {
        return this.themeStore.current;
    }
    /** Subscribes to theme changes. Returns an unsubscribe function. */
    onThemeChange(handler) {
        return this.themeStore.onChange(handler);
    }
    /** True once the host has sent `lifecycle.dispose` and the client has torn itself down. */
    get isDisposed() {
        return this.disposed;
    }
    /**
     * Attaches to the given transport and completes the versioned handshake
     * with the host. Rejects with a {@link ReportProtocolError} when the host
     * does not initiate a handshake within `handshakeTimeoutMs`, or when the
     * negotiated protocol ranges are incompatible.
     */
    static connect(transport, options = {}) {
        const rpc = new RpcChannel(transport);
        const timeoutMs = options.handshakeTimeoutMs ?? 10_000;
        return new Promise((resolve, reject) => {
            let settled = false;
            const timeoutHandle = setTimeout(() => {
                if (settled)
                    return;
                settled = true;
                unsubscribe();
                rpc.dispose();
                reject(new ReportProtocolError('handshake_timeout', `No handshake.init received within ${timeoutMs}ms.`));
            }, timeoutMs);
            const unsubscribe = rpc.onRequest(MessageType.HandshakeInit, (init) => {
                if (settled) {
                    // Extra handshake attempt after the first; ignore beyond acking as incompatible/duplicate.
                    return { accepted: false, protocolVersion: PROTOCOL_VERSION, sdkVersion: SDK_VERSION, reason: 'duplicate_handshake' };
                }
                const compatible = isProtocolVersionCompatible(init.protocolRange);
                if (!compatible) {
                    settled = true;
                    clearTimeout(timeoutHandle);
                    const ack = {
                        accepted: false,
                        protocolVersion: PROTOCOL_VERSION,
                        sdkVersion: SDK_VERSION,
                        reason: `SDK protocol version ${PROTOCOL_VERSION} does not satisfy host range "${init.protocolRange}".`
                    };
                    // Defer to a macrotask so the handshake.ack response (sent from an
                    // in-flight microtask continuation in RpcChannel.onRequest) is
                    // flushed to the transport before this channel is disposed.
                    setTimeout(() => {
                        rpc.dispose();
                        reject(new ReportProtocolError('protocol_version_incompatible', ack.reason ?? 'Incompatible protocol version.', { protocolVersion: PROTOCOL_VERSION, hostRange: init.protocolRange }));
                    }, 0);
                    return ack;
                }
                settled = true;
                clearTimeout(timeoutHandle);
                const ack = {
                    accepted: true,
                    protocolVersion: PROTOCOL_VERSION,
                    sdkVersion: SDK_VERSION
                };
                queueMicrotask(() => {
                    const client = new ReportSdkClient(transport, rpc, init);
                    resolve(client);
                });
                return ack;
            });
        });
    }
    /**
     * Tears the client down deterministically and synchronously: detaches
     * Chronicle subscriptions locally (best-effort notifying the host without
     * waiting on it — see the constructor's `lifecycle.onDispose` wiring),
     * clears lifecycle/context/theme state, and finally disposes the RPC
     * channel, which rejects any still-pending requests and closes the
     * underlying transport (e.g. the `MessagePort`). Safe to call multiple
     * times and safe to call from within a host-initiated `lifecycle.dispose`
     * handler even if the host never acknowledges the Chronicle unsubscribes.
     */
    dispose() {
        if (this.disposed)
            return;
        this.disposed = true;
        this.chronicle.detachAll({ notifyHost: true });
        this.lifecycle.dispose();
        this.contextStore.dispose();
        this.themeStore.dispose();
        this.rpc.dispose();
    }
}
//# sourceMappingURL=report-sdk-client.js.map