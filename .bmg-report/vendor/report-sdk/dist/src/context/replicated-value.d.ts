/**
 * Generic host-pushed replicated value: holds the latest snapshot pushed by
 * the host (context or theme) and notifies subscribers on change. Used by
 * both {@link ContextStore} and the theme store so context/theme share one
 * well-tested implementation.
 */
export declare class ReplicatedValue<T> {
    private value;
    private readonly listeners;
    constructor(value: T);
    get current(): T;
    /** Applies a host-pushed update and notifies subscribers. */
    update(value: T): void;
    onChange(listener: (value: T) => void): () => void;
    dispose(): void;
}
//# sourceMappingURL=replicated-value.d.ts.map