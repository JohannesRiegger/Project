/**
 * Generic host-pushed replicated value: holds the latest snapshot pushed by
 * the host (context or theme) and notifies subscribers on change. Used by
 * both {@link ContextStore} and the theme store so context/theme share one
 * well-tested implementation.
 */
export class ReplicatedValue {
    value;
    listeners = new Set();
    constructor(value) {
        this.value = value;
    }
    get current() {
        return this.value;
    }
    /** Applies a host-pushed update and notifies subscribers. */
    update(value) {
        this.value = value;
        for (const listener of Array.from(this.listeners))
            listener(value);
    }
    onChange(listener) {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    }
    dispose() {
        this.listeners.clear();
    }
}
//# sourceMappingURL=replicated-value.js.map