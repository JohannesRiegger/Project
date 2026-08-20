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
export const PROTOCOL_VERSION = '1.1.0';
/** Fixed envelope discriminator so unrelated postMessage traffic is ignored. */
export const PROTOCOL_CHANNEL = 'bmg.report/1';
function parseVersion(version) {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version.trim());
    if (!match) {
        throw new Error(`Invalid semantic version: "${version}"`);
    }
    return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}
function compareVersions(a, b) {
    if (a.major !== b.major)
        return a.major - b.major;
    if (a.minor !== b.minor)
        return a.minor - b.minor;
    return a.patch - b.patch;
}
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
export function satisfiesRange(version, range) {
    const trimmed = range.trim();
    if (trimmed === '*' || trimmed === '')
        return true;
    // `||` disjunction of ranges: satisfied when ANY alternative is satisfied.
    if (trimmed.includes('||')) {
        return trimmed
            .split('||')
            .map((alternative) => alternative.trim())
            .filter(Boolean)
            .some((alternative) => satisfiesRange(version, alternative));
    }
    // Space-separated conjunction of simple comparator clauses, e.g. ">=1.0.0 <2.0.0"
    const clauses = trimmed.split(/\s+/).filter(Boolean);
    if (clauses.length > 1) {
        return clauses.every((clause) => satisfiesRange(version, clause));
    }
    const clause = clauses[0] ?? trimmed;
    const v = parseVersion(version);
    if (clause.startsWith('^')) {
        const base = parseVersion(clause.slice(1));
        if (compareVersions(v, base) < 0)
            return false;
        if (base.major > 0)
            return v.major === base.major;
        if (base.minor > 0)
            return v.major === 0 && v.minor === base.minor;
        return v.major === 0 && v.minor === 0 && v.patch === base.patch;
    }
    if (clause.startsWith('~')) {
        const base = parseVersion(clause.slice(1));
        return v.major === base.major && v.minor === base.minor && compareVersions(v, base) >= 0;
    }
    if (clause.startsWith('>=')) {
        const base = parseVersion(clause.slice(2));
        return compareVersions(v, base) >= 0;
    }
    if (clause.startsWith('<=')) {
        const base = parseVersion(clause.slice(2));
        return compareVersions(v, base) <= 0;
    }
    if (clause.startsWith('>')) {
        const base = parseVersion(clause.slice(1));
        return compareVersions(v, base) > 0;
    }
    if (clause.startsWith('<')) {
        const base = parseVersion(clause.slice(1));
        return compareVersions(v, base) < 0;
    }
    if (clause.startsWith('=')) {
        const base = parseVersion(clause.slice(1));
        return compareVersions(v, base) === 0;
    }
    // Exact match on major.minor.patch
    const base = parseVersion(clause);
    return compareVersions(v, base) === 0;
}
/** True when this SDK's PROTOCOL_VERSION satisfies the host-declared range. */
export function isProtocolVersionCompatible(hostRange) {
    return satisfiesRange(PROTOCOL_VERSION, hostRange);
}
//# sourceMappingURL=version.js.map