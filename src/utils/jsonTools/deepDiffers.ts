/**
 * ===========================================================
 * 🔍 deepDiffers(a, b)
 * -----------------------------------------------------------
 * Deep comparison between two values.
 * Returns TRUE if they are different, FALSE if identical.
 *
 * Features:
 * - Handles nested objects and arrays
 * - Detects primitive differences
 * - Detects structural differences (keys, types, lengths)
 * - Protects against circular references using WeakMap
 * ===========================================================
 */
export function deepDiffers(a: any, b: any): boolean {
  const visitedPairs = new WeakMap<object, object>();

  const compare = (x: any, y: any): boolean => {
    // 💠 Fast check for identical values (primitives or same reference)
    if (Object.is(x, y)) return false;

    // 💠 Type mismatch
    if (typeof x !== typeof y) return true;

    // 💠 null handling
    if (x === null || y === null) return x !== y;

    // 💠 Array comparison
    if (Array.isArray(x) && Array.isArray(y)) {
      if (x.length !== y.length) return true;
      for (let i = 0; i < x.length; i++) {
        if (compare(x[i], y[i])) return true;
      }
      return false;
    }

    // 💠 One is array and the other is not
    if (Array.isArray(x) !== Array.isArray(y)) return true;

    // 💠 Object comparison
    if (typeof x === "object" && typeof y === "object") {
      // Prevent infinite recursion with circular references
      if (visitedPairs.has(x) && visitedPairs.get(x) === y) {
        return false;
      }
      visitedPairs.set(x, y);

      const keysX = Object.keys(x);
      const keysY = Object.keys(y);

      // Different number of keys
      if (keysX.length !== keysY.length) return true;

      // Compare all keys (order doesn't matter)
      const allKeys = new Set([...keysX, ...keysY]);

      for (const key of allKeys) {
        const hasX = Object.prototype.hasOwnProperty.call(x, key);
        const hasY = Object.prototype.hasOwnProperty.call(y, key);

        if (!hasX || !hasY) return true;
        if (compare(x[key], y[key])) return true;
      }

      return false;
    }

    // 💠 Primitive values (string, number, boolean…)
    return x !== y;
  };

  return compare(a, b);
}