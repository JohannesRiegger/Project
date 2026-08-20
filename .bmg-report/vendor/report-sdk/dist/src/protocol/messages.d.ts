import type { JsonValue, NavigationIntent, NavigationResult, ReportCapability, ReportContext, ReportTheme } from '../types.js';
import { PROTOCOL_CHANNEL } from './version.js';
import type { ReportProtocolErrorCode } from './errors.js';
export type MessageKind = 'request' | 'response' | 'event';
/** Wire envelope for every message exchanged over a report transport. */
export interface ProtocolEnvelope<TType extends string = string, TPayload = unknown> {
    protocol: typeof PROTOCOL_CHANNEL;
    id: string;
    type: TType;
    kind: MessageKind;
    payload: TPayload;
    timestamp: number;
    /** Present only when kind === 'response': id of the request being answered. */
    replyTo?: string;
    /** Present only when kind === 'response': whether payload is a success result or an error description. */
    ok?: boolean;
}
/** Serializable error shape carried inside a failed response payload. */
export interface WireError {
    code: ReportProtocolErrorCode | string;
    message: string;
    details?: JsonValue;
}
export interface HandshakeInitPayload {
    /** Semver range of protocol versions the host accepts, e.g. "^1.0.0". */
    protocolRange: string;
    hostName: string;
    hostVersion: string;
    capabilities: ReportCapability[];
    context: ReportContext;
    theme: ReportTheme;
    /** Milliseconds the host will wait for handshake.ack before treating the plug-in as failed. */
    handshakeTimeoutMs?: number;
}
export interface HandshakeAckPayload {
    accepted: boolean;
    /** Exact protocol version implemented by the plug-in SDK. */
    protocolVersion: string;
    sdkVersion: string;
    /** Reason for rejection when accepted === false. */
    reason?: string;
}
export interface ContextUpdatePayload {
    context: ReportContext;
}
export interface ThemeUpdatePayload {
    theme: ReportTheme;
}
export interface NavigationRequestPayload {
    intent: NavigationIntent;
}
export type NavigationResponsePayload = NavigationResult;
export interface LifecycleLoadingPayload {
    loading: boolean;
}
export interface LifecycleTitlePayload {
    title: string;
}
/** Host-rendered report heading metadata. Both values are plain text. */
export interface LifecycleHeaderPayload {
    title: string;
    subtitle?: string;
}
export interface LifecycleErrorPayload {
    code: string;
    message: string;
    details?: JsonValue;
}
export type QueryLanguage = 'gql' | 'kql';
export interface QueryLimits {
    maxRows?: number;
    timeoutMs?: number;
}
export interface AdHocQueryExecutePayload {
    requestId: string;
    kind: 'adhoc';
    language: QueryLanguage;
    text: string;
    parameters?: Record<string, JsonValue>;
    context?: ReportContext;
    limits?: QueryLimits;
}
export interface NamedQueryExecutePayload {
    requestId: string;
    kind: 'named';
    queryId: string;
    parameters?: Record<string, JsonValue>;
    context?: ReportContext;
    limits?: QueryLimits;
}
export type QueryExecutePayload = AdHocQueryExecutePayload | NamedQueryExecutePayload;
export interface QueryColumn {
    name: string;
    type: string;
}
export interface QueryStats {
    elapsedMs?: number;
    rowCount?: number;
}
export interface QueryResultPayload {
    requestId: string;
    columns: QueryColumn[];
    rows: JsonValue[][];
    truncated: boolean;
    stats?: QueryStats;
}
export interface QueryCancelPayload {
    requestId: string;
}
export interface QueryCancelAckPayload {
    requestId: string;
    cancelled: boolean;
}
export interface AiCitation {
    label: string;
    reference: string;
}
export interface AiUsage {
    inputTokens?: number;
    outputTokens?: number;
    cost?: number;
}
export type AiAnswerBlock = {
    kind: 'paragraph';
    text: string;
} | {
    kind: 'heading';
    level: 2 | 3 | 4;
    text: string;
} | {
    kind: 'bullet-list';
    items: string[];
} | {
    kind: 'metric';
    label: string;
    value: string;
    detail?: string;
} | {
    kind: 'table';
    columns: string[];
    rows: string[][];
} | {
    kind: 'callout';
    tone: 'info' | 'success' | 'warning';
    title?: string;
    text: string;
};
export interface AiNarrativeGeneratePayload {
    requestId: string;
    narrativeId: string;
    parameters?: Record<string, JsonValue>;
    locale?: string;
}
export interface AiNarrativeResultPayload {
    requestId: string;
    content: string;
    format: 'text' | 'markdown' | 'json';
    citations: AiCitation[];
    usage?: AiUsage;
    cached: boolean;
    elapsedMs?: number;
    evaluation: {
        attempted: boolean;
        passed?: boolean;
        reasons?: string[];
        retryCount: number;
    };
}
export interface AiAskPayload {
    requestId: string;
    question: string;
    conversationId?: string;
    /** Opaque, host-issued references to authorized report query results. */
    contextReferences?: string[];
    locale?: string;
}
export interface AiAskResultPayload {
    requestId: string;
    conversationId: string;
    answer: string;
    format: 'text' | 'markdown';
    citations: AiCitation[];
    blocks: AiAnswerBlock[];
    usage?: AiUsage;
    elapsedMs?: number;
}
export interface AiCancelPayload {
    requestId: string;
}
export interface AiCancelAckPayload {
    requestId: string;
    cancelled: boolean;
}
/**
 * Chronicle delivery mode. `observed` uses Chronicle's own vocabulary for
 * already-recorded events (the `FeedObserved`/`feedLatestObserved` hub calls
 * and `{functionPrefix}_observed` KQL functions) rather than a synonym like
 * "historical", so the mode name matches the underlying Chronicle operation.
 */
export type ChronicleMode = 'live' | 'observed' | 'observed-then-live';
export interface ChronicleBatchingPreference {
    maxBatchSize?: number;
    coalesceMs?: number;
}
export interface ChronicleSubscribePayload {
    subscriptionId: string;
    bundle: string;
    typePrefix: string;
    subject?: string;
    mode: ChronicleMode;
    from?: string;
    to?: string;
    maxObservedItems?: number;
    batching?: ChronicleBatchingPreference;
}
export interface ChronicleSubscribeAckPayload {
    subscriptionId: string;
    accepted: boolean;
    reason?: string;
}
export interface ChronicleUnsubscribePayload {
    subscriptionId: string;
}
export interface ChronicleUnsubscribeAckPayload {
    subscriptionId: string;
}
export type ChronicleConnectionStatus = 'connecting' | 'active' | 'reconnecting' | 'overflow' | 'closed' | 'error';
export interface ChronicleStatusPayload {
    subscriptionId: string;
    status: ChronicleConnectionStatus;
    sequence: number;
    message?: string;
}
export interface ChronicleDataPayload {
    subscriptionId: string;
    sequence: number;
    items: JsonValue[];
    overflowDropped?: number;
}
export interface ChronicleErrorPayload {
    subscriptionId: string;
    code: string;
    message: string;
    details?: JsonValue;
}
export declare const MessageType: {
    readonly HandshakeInit: "handshake.init";
    readonly HandshakeAck: "handshake.ack";
    readonly ContextUpdate: "context.update";
    readonly ThemeUpdate: "theme.update";
    readonly NavigationRequest: "navigation.request";
    readonly LifecycleReady: "lifecycle.ready";
    readonly LifecycleLoading: "lifecycle.loading";
    readonly LifecycleTitle: "lifecycle.title";
    readonly LifecycleHeader: "lifecycle.header";
    readonly LifecycleError: "lifecycle.error";
    readonly LifecycleDeactivate: "lifecycle.deactivate";
    readonly LifecycleDispose: "lifecycle.dispose";
    readonly QueryExecute: "query.execute";
    readonly QueryCancel: "query.cancel";
    readonly AiNarrativeGenerate: "ai.narrative.generate";
    readonly AiAsk: "ai.ask";
    readonly AiCancel: "ai.cancel";
    readonly ChronicleSubscribe: "chronicle.subscribe";
    readonly ChronicleUnsubscribe: "chronicle.unsubscribe";
    readonly ChronicleStatus: "chronicle.status";
    readonly ChronicleData: "chronicle.data";
    readonly ChronicleError: "chronicle.error";
};
export type MessageTypeValue = (typeof MessageType)[keyof typeof MessageType];
/** Maps each request/event message type to its payload shape, for typed helpers. */
export interface MessagePayloadMap {
    [MessageType.HandshakeInit]: HandshakeInitPayload;
    [MessageType.HandshakeAck]: HandshakeAckPayload;
    [MessageType.ContextUpdate]: ContextUpdatePayload;
    [MessageType.ThemeUpdate]: ThemeUpdatePayload;
    [MessageType.NavigationRequest]: NavigationRequestPayload;
    [MessageType.LifecycleReady]: Record<string, never>;
    [MessageType.LifecycleLoading]: LifecycleLoadingPayload;
    [MessageType.LifecycleTitle]: LifecycleTitlePayload;
    [MessageType.LifecycleHeader]: LifecycleHeaderPayload;
    [MessageType.LifecycleError]: LifecycleErrorPayload;
    [MessageType.LifecycleDeactivate]: Record<string, never>;
    [MessageType.LifecycleDispose]: Record<string, never>;
    [MessageType.QueryExecute]: QueryExecutePayload;
    [MessageType.QueryCancel]: QueryCancelPayload;
    [MessageType.AiNarrativeGenerate]: AiNarrativeGeneratePayload;
    [MessageType.AiAsk]: AiAskPayload;
    [MessageType.AiCancel]: AiCancelPayload;
    [MessageType.ChronicleSubscribe]: ChronicleSubscribePayload;
    [MessageType.ChronicleUnsubscribe]: ChronicleUnsubscribePayload;
    [MessageType.ChronicleStatus]: ChronicleStatusPayload;
    [MessageType.ChronicleData]: ChronicleDataPayload;
    [MessageType.ChronicleError]: ChronicleErrorPayload;
}
//# sourceMappingURL=messages.d.ts.map