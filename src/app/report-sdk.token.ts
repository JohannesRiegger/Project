import { InjectionToken } from '@angular/core';
import type { ReportSdkClient } from '@bmg/report-sdk';

/**
 * DI token for the already-connected {@link ReportSdkClient} instance.
 * `main.ts` awaits `connectSandboxChannel()` + `ReportSdkClient.connect()`
 * *before* calling `bootstrapApplication`, then supplies the resolved
 * client here as a value provider -- component code injects this token
 * rather than reaching into a service that would otherwise need to
 * re-implement connection ordering/caching itself. Tests provide a
 * `MockReportHost`-backed client (or any other `ReportSdkClient`) through
 * the same token; see tests/sdk-conformance.spec.ts and
 * tests/report.component.spec.ts.
 */
export const REPORT_SDK_CLIENT = new InjectionToken<ReportSdkClient>('REPORT_SDK_CLIENT');
