import type { AiAskResultPayload, AiNarrativeResultPayload } from '../protocol/messages.js';
import type { RpcChannel, RequestOptions } from '../client/rpc-channel.js';
import type { JsonValue, ReportCapability } from '../types.js';
export interface GenerateNarrativeRequest {
    narrativeId: string;
    parameters?: Record<string, JsonValue>;
    locale?: string;
}
export interface AskReportQuestionRequest {
    question: string;
    conversationId?: string;
    contextReferences?: string[];
    locale?: string;
}
export declare class AiClient {
    private readonly rpc;
    private readonly grantedCapabilities;
    constructor(rpc: RpcChannel, grantedCapabilities: ReadonlySet<ReportCapability>);
    generateNarrative(request: GenerateNarrativeRequest, options?: RequestOptions): Promise<AiNarrativeResultPayload>;
    ask(request: AskReportQuestionRequest, options?: RequestOptions): Promise<AiAskResultPayload>;
    private run;
    private notifyBestEffortCancel;
}
//# sourceMappingURL=ai-client.d.ts.map