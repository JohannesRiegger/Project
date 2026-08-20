import type { ReportTransport } from './transport.js';
/**
 * Wire-level `kind` of the one-time bootstrap `postMessage` a sandboxed
 * report-plug-in host (`@bmg/report-host-core`'s `postSandboxChannelInit`)
 * sends into the framed document to hand over its half of the
 * `MessageChannel`. Must stay byte-identical to that package's
 * `sandbox-channel-bootstrap.ts` `SANDBOX_CHANNEL_INIT_KIND` constant.
 *
 * `report-sdk` deliberately does not import that constant from
 * `@bmg/report-host-core` (the dependency direction is host-core -> sdk,
 * never the reverse — sdk is the framework-neutral package every plug-in
 * bundle depends on, host-core is host-application-only code). The literal
 * string is therefore the wire contract between the two packages, the same
 * way `PROTOCOL_CHANNEL` and the `handshake.init`/`handshake.ack` envelope
 * shapes already are.
 */
export declare const SANDBOX_CHANNEL_INIT_KIND: "bmg.report/sandbox-channel-init";
/** Minimal shape required from the listening target; keeps this testable without a real `Window`. */
export interface ListenableWindow {
    addEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
    removeEventListener(type: 'message', listener: (event: MessageEvent) => void): void;
}
export interface ConnectSandboxChannelOptions {
    /** Milliseconds to wait for the bootstrap message before rejecting. Defaults to 10000. */
    timeoutMs?: number;
    /** Defaults to the global `window` when available. Overridable for tests / non-browser hosts. */
    target?: ListenableWindow;
}
/**
 * Plug-in-side counterpart to `@bmg/report-host-core`'s
 * `postSandboxChannelInit`. This is the first call a sandboxed report-plugin
 * entry document makes: it listens on the global `message` event for the
 * one-time bootstrap envelope carrying the transferred host `MessagePort`,
 * validates its `kind`/`protocol` discriminators, and resolves a
 * ready-to-use {@link ReportTransport} wrapping that port.
 *
 * Any other `message` event (a sandboxed frame's global message channel can
 * in principle carry unrelated traffic) is silently ignored rather than
 * rejecting the returned promise, mirroring `MessagePortTransport`'s own
 * "ignore non-protocol traffic" behavior. Resolves at most once; the
 * listener is removed as soon as either the bootstrap message arrives or
 * the timeout elapses.
 *
 * Typical usage in a report bundle's entry point:
 * ```ts
 * const transport = await connectSandboxChannel();
 * const sdk = await ReportSdkClient.connect(transport);
 * ```
 */
export declare function connectSandboxChannel(options?: ConnectSandboxChannelOptions): Promise<ReportTransport>;
//# sourceMappingURL=sandbox-channel-client.d.ts.map