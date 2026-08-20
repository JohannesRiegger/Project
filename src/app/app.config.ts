import { ApplicationConfig, provideBrowserGlobalErrorListeners, provideZoneChangeDetection } from '@angular/core';

/**
 * Static (pre-SDK-connect) application providers. The connected
 * {@link ReportSdkClient} instance itself is supplied separately as a
 * runtime value provider in `main.ts` -- see `report-sdk.token.ts` -- since
 * connecting requires an `await` that must complete *before*
 * `bootstrapApplication` runs (the plug-in must finish its SDK handshake
 * before Angular starts rendering against context/theme it doesn't have
 * yet).
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZoneChangeDetection({ eventCoalescing: true })
  ]
};
