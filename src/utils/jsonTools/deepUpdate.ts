/**
 * Deeply updates an object by merging only the provided fields.
 * - Preserves existing fields in oldObj
 * - Overrides only values that change
 * - Recursively merges nested objects
 * - Arrays are replaced entirely (not merged)
 */
export function deepUpdate(oldObj: any, newObj: any): any {
  const result: any = { ...oldObj };

  for (const key of Object.keys(newObj)) {
    const incoming = newObj[key];
    const existing = oldObj?.[key];

    // ✔ Caso seja um objeto → faz merge recursivo
    if (
      typeof incoming === "object" &&
      incoming !== null &&
      !Array.isArray(incoming)
    ) {
      result[key] = deepUpdate(existing || {}, incoming);
      continue;
    }

    // ✔ Arrays não são mesclados, substitui diretamente
    if (Array.isArray(incoming)) {
      result[key] = incoming;
      continue;
    }

    // ✔ Primitivos → substitui apenas se diferente
    if (incoming !== existing) {
      result[key] = incoming;
    }
  }

  return result;
}