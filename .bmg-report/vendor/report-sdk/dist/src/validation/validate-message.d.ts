import type { ProtocolEnvelope } from '../protocol/messages.js';
import type { ReportCapability } from '../types.js';
import type { LifecycleHeaderPayload } from '../protocol/messages.js';
export declare const REPORT_HEADER_TITLE_MAX_LENGTH = 256;
export declare const REPORT_HEADER_SUBTITLE_MAX_LENGTH = 1024;
/**
 * Runtime type guard for inbound wire messages. Rejects anything that is not
 * a well-formed envelope for this protocol channel, including unrelated
 * postMessage traffic that may share the same MessagePort/window.
 */
export declare function isProtocolEnvelope(value: unknown): value is ProtocolEnvelope;
/**
 * Throws a `capability_denied` ReportProtocolError when the host did not
 * grant the requested capability during handshake negotiation.
 */
export declare function assertCapability(granted: ReadonlySet<ReportCapability>, capability: ReportCapability): void;
/** Defense-in-depth guard for untrusted lifecycle.header event payloads. */
export declare function isLifecycleHeaderPayload(value: unknown): value is LifecycleHeaderPayload;
/** Throws before a trusted SDK caller emits invalid external header metadata. */
export declare function assertLifecycleHeaderPayload(value: unknown): asserts value is LifecycleHeaderPayload;
//# sourceMappingURL=validate-message.d.ts.map