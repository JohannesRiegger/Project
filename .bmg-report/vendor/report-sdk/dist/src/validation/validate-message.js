import { PROTOCOL_CHANNEL } from '../protocol/version.js';
import { ReportProtocolError } from '../protocol/errors.js';
export const REPORT_HEADER_TITLE_MAX_LENGTH = 256;
export const REPORT_HEADER_SUBTITLE_MAX_LENGTH = 1024;
/**
 * Runtime type guard for inbound wire messages. Rejects anything that is not
 * a well-formed envelope for this protocol channel, including unrelated
 * postMessage traffic that may share the same MessagePort/window.
 */
export function isProtocolEnvelope(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const candidate = value;
    if (candidate['protocol'] !== PROTOCOL_CHANNEL)
        return false;
    if (typeof candidate['id'] !== 'string' || candidate['id'].length === 0)
        return false;
    if (typeof candidate['type'] !== 'string' || candidate['type'].length === 0)
        return false;
    const kind = candidate['kind'];
    if (kind !== 'request' && kind !== 'response' && kind !== 'event')
        return false;
    if (typeof candidate['timestamp'] !== 'number')
        return false;
    if (kind === 'response') {
        if (typeof candidate['replyTo'] !== 'string')
            return false;
        if (typeof candidate['ok'] !== 'boolean')
            return false;
    }
    return true;
}
/**
 * Throws a `capability_denied` ReportProtocolError when the host did not
 * grant the requested capability during handshake negotiation.
 */
export function assertCapability(granted, capability) {
    if (!granted.has(capability)) {
        throw new ReportProtocolError('capability_denied', `Host did not grant capability "${capability}" during handshake negotiation.`, { capability, granted: Array.from(granted) });
    }
}
/** Defense-in-depth guard for untrusted lifecycle.header event payloads. */
export function isLifecycleHeaderPayload(value) {
    if (typeof value !== 'object' || value === null)
        return false;
    const candidate = value;
    if (typeof candidate['title'] !== 'string')
        return false;
    const title = candidate['title'].trim();
    if (title.length === 0 || title.length > REPORT_HEADER_TITLE_MAX_LENGTH)
        return false;
    const subtitle = candidate['subtitle'];
    if (subtitle !== undefined && (typeof subtitle !== 'string' || subtitle.length > REPORT_HEADER_SUBTITLE_MAX_LENGTH)) {
        return false;
    }
    return true;
}
/** Throws before a trusted SDK caller emits invalid external header metadata. */
export function assertLifecycleHeaderPayload(value) {
    if (!isLifecycleHeaderPayload(value)) {
        throw new ReportProtocolError('invalid_message', `Report header requires a non-empty title up to ${REPORT_HEADER_TITLE_MAX_LENGTH} characters and an optional subtitle up to ${REPORT_HEADER_SUBTITLE_MAX_LENGTH} characters.`);
    }
}
//# sourceMappingURL=validate-message.js.map