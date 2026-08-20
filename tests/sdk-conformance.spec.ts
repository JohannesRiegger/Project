import { describe, expect, it } from 'vitest';
import { ReportSdkClient } from '@bmg/report-sdk';
import { createMockHostSession } from '@bmg/report-sdk/testing';
import { ensureLifecycleHeaderCompatibility } from '../src/app/report-sdk-compat';

/**
 * Exercises the *real* @bmg/report-sdk (not a fake) against
 * @bmg/report-sdk/testing's MockReportHost over a real loopback transport
 * -- see .github/instructions/report-testing.instructions.md. This is the
 * place to verify this report's actual named-query wrapper sends the
 * queryId/parameters shape a real host expects, independent of any
 * particular UI component.
 */
describe('starter SDK conformance', () => {
  it('surfaces lifecycle ready, legacy title, and atomic header events', async () => {
    const { host, clientTransport } = createMockHostSession({
      capabilities: ['query.named'],
      context: {}
    });
    const [sdk] = await Promise.all([ReportSdkClient.connect(clientTransport), host.start()]);

    const readySpy = new Promise<void>((resolve) => host.onReady(resolve));
    sdk.lifecycle.ready();
    await readySpy;

    const titleSpy = new Promise<string>((resolve) => host.onTitle(resolve));
    sdk.lifecycle.title('Player season totals');
    await expect(titleSpy).resolves.toBe('Player season totals');

    const headerSpy = new Promise<{ title: string; subtitle?: string }>((resolve) => host.onHeader(resolve));
    sdk.lifecycle.header({
      title: 'Jonas Omlin — Goalkeeping',
      subtitle: 'Bundesliga 2025/26 · Last 10 matches'
    });
    await expect(headerSpy).resolves.toEqual({
      title: 'Jonas Omlin — Goalkeeping',
      subtitle: 'Bundesliga 2025/26 · Last 10 matches'
    });

    sdk.dispose();
    host.dispose();
  });

  it('falls back to the legacy title event when an upgraded workspace still resolves an older SDK runtime', () => {
    const titles: string[] = [];
    const legacySdk = {
      lifecycle: {
        title: (value: string) => titles.push(value)
      }
    } as unknown as ReportSdkClient;

    ensureLifecycleHeaderCompatibility(legacySdk);
    legacySdk.lifecycle.header({ title: 'Dynamic report title', subtitle: 'Not supported by the legacy host' });

    expect(titles).toEqual(['Dynamic report title']);
  });
});
