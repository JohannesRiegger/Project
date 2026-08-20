/**
 * The canonical, frozen list of public protocol/SDK/host wire error codes.
 *
 * STABILITY CONTRACT: these strings are part of the public wire protocol —
 * host UIs and plug-ins branch on them programmatically. They are pinned by
 * the SHARED catalogue `reporting/conformance/error-codes.json`
 * (`protocolErrorCodes`) and asserted by `test/error-code-stability.spec.ts`
 * here and `ReportPluginErrorCodeStabilityTests.cs` on the backend. Per the
 * protocol compatibility rules (docs/report-plugin-framework-plan.md): NEW
 * codes may be ADDED within a protocol major (update the catalogue in the same
 * change); RENAMING or REMOVING a code is a BREAKING change requiring a new
 * protocol major and a supported overlap period. Keep this array and the
 * catalogue in sync.
 */
export declare const REPORT_PROTOCOL_ERROR_CODES: readonly ["protocol_version_incompatible", "handshake_timeout", "handshake_rejected", "not_connected", "capability_denied", "request_timeout", "request_cancelled", "transport_closed", "invalid_message", "query_failed", "query_cancelled", "ai_failed", "ai_cancelled", "ai_output_invalid", "chronicle_failed", "navigation_denied", "trusted_element_invalid_name", "trusted_import_failed", "trusted_element_not_registered", "trusted_element_collision", "trusted_shadow_dom_required", "trusted_element_invalid_contract", "trusted_zonejs_conflict"];
export type ReportProtocolErrorCode = (typeof REPORT_PROTOCOL_ERROR_CODES)[number];
/**
 * Error raised by the SDK for any protocol, transport, capability, query, or
 * Chronicle failure. Never wraps or exposes raw backend/Kusto exceptions;
 * callers on the host side are responsible for mapping their own errors to
 * a stable `code`/`message`/`details` shape before sending them over the wire.
 */
export declare class ReportProtocolError extends Error {
    readonly code: ReportProtocolErrorCode;
    readonly details?: unknown;
    constructor(code: ReportProtocolErrorCode, message: string, details?: unknown);
    static isReportProtocolError(value: unknown): value is ReportProtocolError;
}
//# sourceMappingURL=errors.d.ts.map