import { MessageType } from '../protocol/messages.js';
import { ReportProtocolError } from '../protocol/errors.js';
import { createMessageId } from '../client/rpc-channel.js';
import { withoutUndefined } from '../types.js';
import { assertCapability } from '../validation/validate-message.js';
export class AiClient {
    rpc;
    grantedCapabilities;
    constructor(rpc, grantedCapabilities) {
        this.rpc = rpc;
        this.grantedCapabilities = grantedCapabilities;
    }
    generateNarrative(request, options) {
        assertCapability(this.grantedCapabilities, 'ai.narrate');
        const requestId = createMessageId('ai');
        const payload = withoutUndefined({
            requestId,
            narrativeId: request.narrativeId,
            parameters: request.parameters,
            locale: request.locale
        });
        return this.run(requestId, MessageType.AiNarrativeGenerate, payload, options);
    }
    ask(request, options) {
        assertCapability(this.grantedCapabilities, 'ai.ask');
        const requestId = createMessageId('ai');
        const payload = withoutUndefined({
            requestId,
            question: request.question,
            conversationId: request.conversationId,
            contextReferences: request.contextReferences,
            locale: request.locale
        });
        return this.run(requestId, MessageType.AiAsk, payload, options);
    }
    async run(requestId, type, payload, options) {
        const signal = options?.signal;
        const requestWasSent = !(signal?.aborted ?? false);
        let abortListener;
        const resultPromise = this.rpc.request(type, payload, options);
        if (signal) {
            abortListener = () => this.notifyBestEffortCancel(requestId);
            signal.addEventListener('abort', abortListener, { once: true });
        }
        try {
            return await resultPromise;
        }
        catch (error) {
            if (error instanceof ReportProtocolError) {
                if (error.code === 'request_cancelled') {
                    throw new ReportProtocolError('ai_cancelled', `AI request "${requestId}" was cancelled.`, { requestId });
                }
                if (error.code === 'request_timeout' && requestWasSent) {
                    this.notifyBestEffortCancel(requestId);
                }
            }
            throw error;
        }
        finally {
            if (signal && abortListener)
                signal.removeEventListener('abort', abortListener);
        }
    }
    notifyBestEffortCancel(requestId) {
        void this.rpc
            .request(MessageType.AiCancel, { requestId }, { timeoutMs: 5000 })
            .catch(() => undefined);
    }
}
//# sourceMappingURL=ai-client.js.map