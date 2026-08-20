/**
 * Framework-neutral shared value types crossing the report SDK protocol boundary.
 * Every value here must remain JSON/structured-clone serializable: no functions,
 * class instances, Angular services, RxJS objects, or bearer tokens.
 */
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
export function withoutUndefined(obj) {
    const result = {};
    for (const key of Object.keys(obj)) {
        const value = obj[key];
        if (value !== undefined) {
            result[key] = value;
        }
    }
    return result;
}
//# sourceMappingURL=types.js.map