export const SetOperations = {
  intersectTwo<T>(a: ReadonlySet<T>, b: ReadonlySet<T>): Set<T> {
    const [smaller, larger] = a.size <= b.size ? [a, b] : [b, a];
    const result = new Set<T>();
    for (const item of smaller) {
      if (larger.has(item)) {
        result.add(item);
      }
    }
    return result;
  },

  intersectAll<T>(sets: readonly ReadonlySet<T>[]): Set<T> {
    if (sets.length === 0) return new Set<T>();
    if (sets.length === 1) return new Set<T>(sets[0]);

    const sorted = [...sets].sort((a, b) => a.size - b.size);
    if (sorted[0].size === 0) return new Set<T>();

    const result = new Set<T>();
    const smallest = sorted[0];

    outer: for (const candidate of smallest) {
      for (let i = 1; i < sorted.length; i += 1) {
        if (!sorted[i].has(candidate)) {
          continue outer;
        }
      }
      result.add(candidate);
    }

    return result;
  },

  unionAll<T>(sets: readonly ReadonlySet<T>[]): Set<T> {
    const result = new Set<T>();
    for (const current of sets) {
      for (const item of current) {
        result.add(item);
      }
    }
    return result;
  },

  difference<T>(base: ReadonlySet<T>, excluded: ReadonlySet<T>): Set<T> {
    const result = new Set<T>();
    for (const item of base) {
      if (!excluded.has(item)) {
        result.add(item);
      }
    }
    return result;
  },
};
