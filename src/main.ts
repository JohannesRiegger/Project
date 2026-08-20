import { bootstrapApplication } from '@angular/platform-browser';
import { mergeApplicationConfig, type ApplicationConfig } from '@angular/core';
import { connectSandboxChannel, ReportSdkClient } from '@bmg/report-sdk';
import { appConfig } from './app/app.config';
import { ReportComponent } from './app/report.component';
import { REPORT_SDK_CLIENT } from './app/report-sdk.token';
import { ensureLifecycleHeaderCompatibility } from './app/report-sdk-compat';

/**
 * Sandbox entry point. Connects the report SDK to the host (real production
 * host-core renderer or the standalone `report-harness` preview app -- both
 * speak the same `MessagePort`-based sandbox protocol, see
 * docs/report-plugin-framework-plan.md, "one TypeScript SDK and one wire
 * protocol for the production host and standalone harness") *before*
 * Angular bootstraps, so every component starts with a real context/theme
 * snapshot already in hand instead of racing an async connection inside
 * template bindings.
 */
async function bootstrap(): Promise<void> {
  const transport = await connectSandboxChannel();
  const sdk = await ReportSdkClient.connect(transport);
  ensureLifecycleHeaderCompatibility(sdk);

  const runtimeConfig: ApplicationConfig = {
    providers: [{ provide: REPORT_SDK_CLIENT, useValue: sdk }]
  };

  await bootstrapApplication(ReportComponent, mergeApplicationConfig(appConfig, runtimeConfig));
}

bootstrap().catch((error: unknown) => {
  // eslint-disable-next-line no-console -- no host UI exists yet to surface a bootstrap failure.
  console.error('[projectsbmg] failed to bootstrap report plug-in:', error);
});
