/**
 * ===========================================================
 * 📁 File: src/core/validator/helpers/validationHelpers.ts
 * -----------------------------------------------------------
 * Centralized helper utilities for custom validation rules.
 * Keeps rules.ts minimal, readable and framework-level clean.
 * ===========================================================
 */

/**
 * 🔍 Validates if a given table name follows lowercase + plural convention.
 * Example: ✅ "users", "verifications" | ❌ "User", "verification"
 */
export function validateTableName(rawTable: string): string | true {
  const isLowercase = /^[a-z0-9_]+$/.test(rawTable);
  const isPlural = rawTable.endsWith("s");
  if (!isLowercase || !isPlural) {
    return `Invalid table name '${rawTable}'. Table names must be lowercase and plural.`;
  }
  return true;
}

/**
 * 🧩 Extracts singular model name from table name.
 * Example: "verifications" → "verification"
 */
export function toSingular(tableName: string): string {
  return tableName.endsWith("s") ? tableName.slice(0, -1) : tableName;
}

/**
 * 🧱 Builds a dynamic Prisma WHERE clause from rule parameters.
 * ✅ Supports unlimited conditions (status:PENDING, expiresAt:valid, user_id:5, etc.)
 * ✅ Validates enums automatically for each condition
 * ✅ Handles date-based filters like expiresAt:valid|expired
 * ✅ Ignores malformed conditions safely
 */
export async function buildWhereClause(
  prisma: any,
  modelEntry: any,
  column: string,
  value: any,
  conditions: string[]
): Promise<Record<string, any> | string> {
  const where: Record<string, any> = { [column]: value };

  for (const condition of conditions.filter((c) => c.includes(":"))) {
    const [col, cond] = condition.split(":").map((x) => x.trim());

    // 🧩 Special case: expiresAt:valid | expiresAt:expired
    if (col === "expiresAt") {
      if (cond === "valid") {
        where[col] = { gt: new Date() };
        continue;
      } else if (cond === "expired") {
        where[col] = { lt: new Date() };
        continue;
      }
    }

    // 🔠 Validate ENUM columns dynamically
    const enumCheck = validateEnumForColumn(prisma, modelEntry, col, cond);
    if (enumCheck !== true) return enumCheck;

    // 🧱 Normal column (string, number, enum, etc.)
    where[col] = cond;
  }

  return where;
}

/**
 * 🧠 Validates if a given column exists within a Prisma model metadata entry.
 *
 * @param modelEntry - The Prisma model metadata (from _dmmf or _runtimeDataModel)
 * @param column - The column name to check
 * @returns true if valid, or message string if invalid
 */
export function validateColumn(modelEntry: any, column: string): true | string {
  if (!modelEntry) return `Invalid model reference.`;
  const validColumns = modelEntry?.fields?.map((f: any) => f.name) || [];
  if (!validColumns.includes(column)) {
    return `Invalid column name '${column}' for model '${modelEntry.name || "unknown"}'.`;
  }
  return true;
}

/**
 * 🧩 Retrieves a Prisma model entry dynamically.
 * Supports both Prisma 4.x and 5.x internal structures.
 */
export function getModelEntry(prisma: any, rawTable: string): any {
  const runtime = prisma._runtimeDataModel || prisma._dmmf;
  const models = Object.values(runtime.models || {});
  const singularName = toSingular(rawTable);

  return models.find(
    (m: any) =>
      m.name?.toLowerCase() === singularName ||
      m.dbName?.toLowerCase() === rawTable
  );
}

/**
 * 🔠 Validates if a given value belongs to the ENUM type of a column.
 * Works for Prisma 4.x → 5.15+ (handles all internal enum formats)
 *
 * @param prisma - Prisma client instance
 * @param modelEntry - Prisma model metadata entry
 * @param column - Column name
 * @param value - Value to validate
 * @returns true if valid, or message string if invalid
 */
export function validateEnumForColumn(
  prisma: any,
  modelEntry: any,
  column: string,
  value: string
): true | string {
  if (!modelEntry || !column) {
    return `Invalid ${column ? `column '${column}'` : "model reference"} in '${modelEntry?.name ?? "unknown"}'.`;
  }

  // 🔎 Get column definition
  const colDef = modelEntry.fields.find((f: any) => f.name === column);
  if (!colDef) return `Column '${column}' not found in model '${modelEntry.name}'.`;

  // 🧩 If not an ENUM column → skip
  if (colDef.kind !== "enum") return true;

  const enumTypeName = colDef.type;

  // 🧠 Load all enums (Prisma 4.x → 5.15+)
  const runtimeEnums =
    prisma?._runtimeDataModel?.enums ??
    prisma?._dmmf?.datamodel?.enums ??
    {};

  let enumValues: string[] = [];

  // ✅ Prisma ≥5.10 modern format
  if (typeof runtimeEnums === "object" && runtimeEnums[enumTypeName]) {
    const foundEnum = runtimeEnums[enumTypeName];
    const values = foundEnum.values;

    if (values && typeof values === "object") {
      // New format → { PENDING: { name: "PENDING", dbName: null } }
      enumValues = Object.values(values).map((v: any) => v.name || v);
    } else {
      // Old flat object → { PENDING: "PENDING", VERIFIED: "VERIFIED" }
      enumValues = Object.keys(foundEnum || {});
    }
  }

  // ✅ Prisma ≤5.9 legacy array format
  if (!enumValues.length && Array.isArray(runtimeEnums)) {
    const foundEnum = runtimeEnums.find((e: any) => e.name === enumTypeName);
    if (foundEnum?.values) {
      enumValues = foundEnum.values.map((v: any) => v.name || v);
    }
  }

  if (!enumValues.length) {
    return `Enum '${enumTypeName}' not found in Prisma metadata.`;
  }

  // 🚦 Case-insensitive match (to support lowercase requests)
  const normalized = value.toUpperCase();
  const valid = enumValues.map((v) => v.toUpperCase());
  if (!valid.includes(normalized)) {
    console.warn(
      `⚠️ [validateEnumForColumn] Invalid value '${value}' for enum '${enumTypeName}'. Allowed: ${enumValues.join(", ")}`
    );
    return `Invalid value '${value}' for '${column}'. Allowed: ${enumValues.join(", ")}`;
  }

  console.log(
    `✅ [validateEnumForColumn] '${value}' is valid for '${column}' (${enumTypeName})`
  );
  return true;
}