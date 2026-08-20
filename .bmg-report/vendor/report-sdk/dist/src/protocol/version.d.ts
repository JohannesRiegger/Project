/**
 * Protocol version negotiation.
 *
 * The wire protocol is versioned independently of the `@bmg/report-sdk` npm
 * package version (see docs/report-plugin-framework-plan.md, "Version
 * manifest schema, bridge protocol, SDK package, and query HTTP API
 * independently"). Hosts declare a supported range; plug-ins declare the
 * single protocol version their SDK build implements.
 */
/** Protocol version implemented by this build of the SDK. */
export declare const PROTOCOL_VERSION = "1.1.0";
/** Fixed envelope discriminator so unrelated postMessage traffic is ignored. */
export declare const PROTOCOL_CHANNEL: "bmg.report/1";
/**
 * Evaluates a minimal semver-range grammar sufficient for protocol/SDK
 * negotiation: a bare version or `=x.y.z` (exact), `^x.y.z` (compatible
 * within major, or within minor for 0.x), `~x.y.z` (compatible within minor),
 * `>x.y.z`/`>=x.y.z`/`<x.y.z`/`<=x.y.z` comparators, space-separated
 * conjunctions (`>=1.0.0 <2.0.0`), `||` disjunctions (`^1.0.0 || ^2.0.0`),
 * and the `*`/empty wildcard. This intentionally does not pull in an external
 * semver dependency for a small, well-defined grammar.
 *
 * IMPORTANT — cross-implementation stability: this grammar MUST stay in
 * lock-step with the backend installer's `ReportPluginSemVer` (C#). Both are
 * pinned to the SHARED conformance vectors in
 * `reporting/conformance/semver-vectors.json`, consumed by
 * `test/semver-vectors.spec.ts` here and `ReportPluginSemVerVectorsTests.cs`
 * on the backend, so the two implementations cannot silently drift.
 * Prerelease precedence is deliberately OUT of the shared surface: the wire
 * protocol negotiates release versions only.
 */
export declare function satisfiesRange(version: string, range: string): boolean;
/** True when this SDK's PROTOCOL_VERSION satisfies the host-declared range. */
export declare function isProtocolVersionCompatible(hostRange: string): boolean;
//# sourceMappingURL=version.d.ts.map