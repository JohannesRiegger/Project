import type { ReportTransport } from '../transports/transport.js';
import { NavigationClient } from '../context/navigation-client.js';
import { LifecycleManager } from '../lifecycle/lifecycle-manager.js';
import { QueryClient } from '../query/query-client.js';
import { ChronicleClient } from '../chronicle/chronicle-client.js';
import { AiClient } from '../ai/ai-client.js';
import type { ReportCapability, ReportContext, ReportTheme } from '../types.js';
/** SDK package version reported during handshake. Bumped independently of the wire protocol version. */
export declare const SDK_VERSION = "0.1.0";
export interface ConnectOptions {
    /** Milliseconds to wait for the host's `handshake.init` request before rejecting. Defaults to 10000. */
    handshakeTimeoutMs?: number;
}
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
export declare class ReportSdkClient {
    private readonly rpc;
    private readonly contextStore;
    private readonly themeStore;
    private disposed;
    readonly capabilities: ReadonlySet<ReportCapability>;
    readonly hostName: string;
    readonly hostVersion: string;
    readonly navigation: NavigationClient;
    readonly lifecycle: LifecycleManager;
    readonly query: QueryClient;
    readonly chronicle: ChronicleClient;
    readonly ai: AiClient;
    private constructor();
    /** Current report context snapshot, updated whenever the host pushes a change. */
    get context(): ReportContext;
    /** Subscribes to context changes. Returns an unsubscribe function. */
    onContextChange(handler: (context: ReportContext) => void): () => void;
    /** Current theme snapshot, updated whenever the host pushes a change. */
    get theme(): ReportTheme;
    /** Subscribes to theme changes. Returns an unsubscribe function. */
    onThemeChange(handler: (theme: ReportTheme) => void): () => void;
    /** True once the host has sent `lifecycle.dispose` and the client has torn itself down. */
    get isDisposed(): boolean;
    /**
     * Attaches to the given transport and completes the versioned handshake
     * with the host. Rejects with a {@link ReportProtocolError} when the host
     * does not initiate a handshake within `handshakeTimeoutMs`, or when the
     * negotiated protocol ranges are incompatible.
     */
    static connect(transport: ReportTransport, options?: ConnectOptions): Promise<ReportSdkClient>;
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
    dispose(): void;
}
//# sourceMappingURL=report-sdk-client.d.ts.map