export { withoutUndefined } from './types.js';
// Protocol: version negotiation, envelope, message catalogue, errors
export { PROTOCOL_VERSION, PROTOCOL_CHANNEL, satisfiesRange, isProtocolVersionCompatible } from './protocol/version.js';
export { ReportProtocolError, REPORT_PROTOCOL_ERROR_CODES } from './protocol/errors.js';
export { MessageType } from './protocol/messages.js';
// Validation
export { isProtocolEnvelope, assertCapability, isLifecycleHeaderPayload, assertLifecycleHeaderPayload, REPORT_HEADER_TITLE_MAX_LENGTH, REPORT_HEADER_SUBTITLE_MAX_LENGTH } from './validation/validate-message.js';
export { MessagePortTransport } from './transports/message-port-transport.js';
export { createLoopbackTransportPair } from './transports/loopback-transport.js';
export { SANDBOX_CHANNEL_INIT_KIND, connectSandboxChannel } from './transports/sandbox-channel-client.js';
// RPC primitives (useful for a future framework-neutral host-core adapter)
export { RpcChannel, createMessageId } from './client/rpc-channel.js';
// Context/theme replication
export { ReplicatedValue } from './context/replicated-value.js';
export { NavigationClient } from './context/navigation-client.js';
// Lifecycle
export { LifecycleManager } from './lifecycle/lifecycle-manager.js';
// Query
export { QueryClient } from './query/query-client.js';
// Chronicle
export { ChronicleClient } from './chronicle/chronicle-client.js';
// AI
export { AiClient } from './ai/ai-client.js';
// Main SDK client
export { ReportSdkClient, SDK_VERSION } from './client/report-sdk-client.js';
//# sourceMappingURL=index.js.map