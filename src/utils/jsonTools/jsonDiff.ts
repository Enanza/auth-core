/**
 * ===========================================================
 * 🔍 getJsonPatchPaths(oldObj, newObj)
 * -----------------------------------------------------------
 * Generates a list of JSON patch operations representing
 * exactly what changed between oldObj and newObj.
 *
 * Returns objects like:
 *   {
 *     path: "a.b.c",
 *     old_value: <old>,
 *     new_value: <new>
 *   }
 *
 * Features:
 * - Traverses nested objects recursively
 * - Returns only fields that changed
 * - Provides both old and new values (perfect for auditing)
 * - Compatible with PostgreSQL jsonb_set operations
 * ===========================================================
 */
export function getJsonPatchPaths(
  oldObj: any,
  newObj: any,
  basePath = ""
): { path: string; old_value: any; new_value: any }[] {
  const patches: { path: string; old_value: any; new_value: any }[] = [];

  for (const key of Object.keys(newObj)) {
    const path = basePath ? `${basePath}.${key}` : key;

    const incoming = newObj[key];
    const existing = oldObj?.[key];

    // 🧩 Nested object — recurse deeper
    if (
      typeof incoming === "object" &&
      incoming !== null &&
      !Array.isArray(incoming)
    ) {
      patches.push(...getJsonPatchPaths(existing || {}, incoming, path));
      continue;
    }

    // 🟦 Primitive or array
    if (incoming !== existing) {
      patches.push({
        path,
        old_value: existing,
        new_value: incoming,
      });
    }
  }

  return patches;
}