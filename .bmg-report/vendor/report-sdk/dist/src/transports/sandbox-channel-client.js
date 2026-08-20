import { MessagePortTransport } from './message-port-transport.js';
import { PROTOCOL_CHANNEL } from '../protocol/version.js';
import { ReportProtocolError } from '../protocol/errors.js';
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
export const SANDBOX_CHANNEL_INIT_KIND = 'bmg.report/sandbox-channel-init';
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
export function connectSandboxChannel(options = {}) {
    const target = options.target ?? (typeof window !== 'undefined' ? window : undefined);
    if (!target) {
        return Promise.reject(new ReportProtocolError('transport_closed', 'No window/target available to receive the sandbox channel bootstrap message.'));
    }
    const timeoutMs = options.timeoutMs ?? 10_000;
    return new Promise((resolve, reject) => {
        let settled = false;
        const cleanup = () => {
            target.removeEventListener('message', onMessage);
            clearTimeout(timeoutHandle);
        };
        const onMessage = (event) => {
            if (settled)
                return;
            const data = event.data;
            if (!data || data.kind !== SANDBOX_CHANNEL_INIT_KIND || data.protocol !== PROTOCOL_CHANNEL) {
                return;
            }
            const port = event.ports?.[0];
            if (!port)
                return;
            settled = true;
            cleanup();
            resolve(new MessagePortTransport(port));
        };
        const timeoutHandle = setTimeout(() => {
            if (settled)
                return;
            settled = true;
            cleanup();
            reject(new ReportProtocolError('handshake_timeout', `No sandbox channel bootstrap message received within ${timeoutMs}ms.`));
        }, timeoutMs);
        target.addEventListener('message', onMessage);
    });
}
//# sourceMappingURL=sandbox-channel-client.js.map