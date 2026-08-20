import { assertCapability } from '../validation/validate-message.js';
import { MessageType } from '../protocol/messages.js';
/**
 * Sends host-approved navigation intents. The host owns approval/denial;
 * the plug-in never mutates the top-level route directly.
 */
export class NavigationClient {
    rpc;
    grantedCapabilities;
    constructor(rpc, grantedCapabilities) {
        this.rpc = rpc;
        this.grantedCapabilities = grantedCapabilities;
    }
    async request(intent, options) {
        assertCapability(this.grantedCapabilities, 'navigation.request');
        const payload = { intent };
        return this.rpc.request(MessageType.NavigationRequest, payload, options);
    }
}
//# sourceMappingURL=navigation-client.js.map