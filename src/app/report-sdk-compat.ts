import type { ReportSdkClient } from '@bmg/report-sdk';

export interface CompatibleLifecycleHeader {
  title: string;
  subtitle?: string;
}

declare module '@bmg/report-sdk' {
  interface LifecycleManager {
    header(value: CompatibleLifecycleHeader): void;
  }
}

/**
 * Keeps upgraded workspaces usable when npm still has an older private SDK
 * file dependency cached in node_modules. Fresh SDKs provide header()
 * natively; older clients degrade to their title-only lifecycle event.
 */
export function ensureLifecycleHeaderCompatibility(sdk: ReportSdkClient): void {
  const lifecycle = sdk.lifecycle as {
    header?: (value: CompatibleLifecycleHeader) => void;
    title: (value: string) => void;
  };
  if (typeof lifecycle.header !== 'function') {
    lifecycle.header = ({ title }) => lifecycle.title(title);
  }
}
