/**
 * Framework-neutral shared value types crossing the report SDK protocol boundary.
 * Every value here must remain JSON/structured-clone serializable: no functions,
 * class instances, Angular services, RxJS objects, or bearer tokens.
 */
export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | {
    [key: string]: JsonValue;
};
export type JsonObject = {
    [key: string]: JsonValue;
};
/**
 * Report context dimensions shared between host and plug-in. Additional
 * dimensions may be present; consumers must tolerate unknown keys. This is
 * intentionally not typed as `JsonObject` (an index-signature type):
 * optional named properties are clearer for callers, and this shape is
 * never assigned to/from a bare `JsonObject`/`JsonValue` slot elsewhere in
 * the protocol (message payloads reference `ReportContext` by name).
 */
export interface ReportContext {
    competitionId?: string;
    seasonId?: string;
    teamId?: string;
    matchId?: string;
    playerId?: string;
    locale?: string;
    [dimension: string]: JsonValue | undefined;
}
export type ColorScheme = 'light' | 'dark';
export interface ReportTheme {
    colorScheme: ColorScheme;
    tokens?: Record<string, string>;
    [token: string]: JsonValue | undefined;
}
/**
 * Capabilities a host may grant to a plug-in during handshake. The plug-in
 * SDK refuses to expose the corresponding API surface unless granted.
 */
export type ReportCapability = 'query.adhoc' | 'query.named' | 'chronicle.subscribe' | 'context.read' | 'theme.read' | 'navigation.request' | 'ai.narrate' | 'ai.ask';
export interface NavigationIntent {
    /** Application-defined navigation kind, e.g. "open-player", "open-match". */
    kind: string;
    target?: string;
    params?: Record<string, JsonValue>;
}
export interface NavigationResult {
    approved: boolean;
    reason?: string;
}
/**
 * Builds a value of type `TOut` from `obj` with every key whose value is
 * `undefined` removed before the (explicit, caller-declared) cast. Needed
 * throughout this package and its host-core/Angular consumers to satisfy
 * `exactOptionalPropertyTypes` (as configured by the BMG frontend's
 * `tsconfig.json`) when constructing a protocol payload or shared type from
 * optional inputs: with that flag on, explicitly writing `value: undefined`
 * into an object literal for an optional property (e.g. `title?: string`)
 * is a type error distinct from omitting the property altogether, and
 * merely returning the same input type unchanged (`T -> T`) would not
 * resolve that mismatch since the *static* type of an object literal like
 * `{ title: maybeUndefinedString }` is inferred as a required
 * `string | undefined` property, not the optional `title?: string` most
 * target types declare. Explicitly naming the target type parameter here
 * documents that the cast is intentional and only valid because the keys
 * with `undefined` values have genuinely been removed at runtime, not
 * merely re-typed.
 */
export declare function withoutUndefined<TOut>(obj: Record<string, unknown>): TOut;
//# sourceMappingURL=types.d.ts.map