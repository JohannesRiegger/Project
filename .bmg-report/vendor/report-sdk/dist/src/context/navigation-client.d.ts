import type { RpcChannel, RequestOptions } from '../client/rpc-channel.js';
import type { NavigationIntent, NavigationResult, ReportCapability } from '../types.js';
/**
 * Sends host-approved navigation intents. The host owns approval/denial;
 * the plug-in never mutates the top-level route directly.
 */
export declare class NavigationClient {
    private readonly rpc;
    private readonly grantedCapabilities;
    constructor(rpc: RpcChannel, grantedCapabilities: ReadonlySet<ReportCapability>);
    request(intent: NavigationIntent, options?: RequestOptions): Promise<NavigationResult>;
}
//# sourceMappingURL=navigation-client.d.ts.map