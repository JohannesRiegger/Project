// ---------------------------------------------------------------------------
// Message type registry (string discriminators used on the wire)
// ---------------------------------------------------------------------------
export const MessageType = {
    HandshakeInit: 'handshake.init',
    HandshakeAck: 'handshake.ack',
    ContextUpdate: 'context.update',
    ThemeUpdate: 'theme.update',
    NavigationRequest: 'navigation.request',
    LifecycleReady: 'lifecycle.ready',
    LifecycleLoading: 'lifecycle.loading',
    LifecycleTitle: 'lifecycle.title',
    LifecycleHeader: 'lifecycle.header',
    LifecycleError: 'lifecycle.error',
    LifecycleDeactivate: 'lifecycle.deactivate',
    LifecycleDispose: 'lifecycle.dispose',
    QueryExecute: 'query.execute',
    QueryCancel: 'query.cancel',
    AiNarrativeGenerate: 'ai.narrative.generate',
    AiAsk: 'ai.ask',
    AiCancel: 'ai.cancel',
    ChronicleSubscribe: 'chronicle.subscribe',
    ChronicleUnsubscribe: 'chronicle.unsubscribe',
    ChronicleStatus: 'chronicle.status',
    ChronicleData: 'chronicle.data',
    ChronicleError: 'chronicle.error'
};
//# sourceMappingURL=messages.js.map