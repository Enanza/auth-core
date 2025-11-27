import prisma from "../../config/db";

/**
 * ===========================================================
 * 🔧 jsonPatch()
 * -----------------------------------------------------------
 * Performs a partial update inside a PostgreSQL JSONB field
 * using the native function jsonb_set().
 *
 * Why this exists:
 * - Prisma does NOT support partial JSON updates
 * - jsonb_set() updates only the specific key-path
 * - This is extremely efficient for large JSON documents
 *
 * Example:
 *   path: "notifications.email"
 *   → pgPath: "{notifications,email}"
 *
 * PostgreSQL:
 *   UPDATE users
 *   SET preferences = jsonb_set(preferences, '{notifications,email}', 'true')
 *   WHERE id = 10;
 *
 * Parameters:
 * - table:        table name (e.g., "user")
 * - id:           primary key of the row
 * - jsonField:    column name containing the JSONB (e.g., "user_preferences")
 * - path:         dot-notation path of the field to update
 * - value:        new value to assign at that JSON path
 *
 * Returns:
 * - The updated JSON object for that field
 *
 * ===========================================================
 */
export async function jsonPatch(
  table: string,
  id: number | bigint | string,
  jsonField: string,
  path: string,
  value: any
) {
  // Convert "a.b.c" → "{a,b,c}" for PostgreSQL jsonb_set
  const pgPath = `{${path.replace(/\./g, ",")}}`;

  // Convert new value to JSON string
  const jsonValue = JSON.stringify(value);

  // Build SQL query
  const query = `
    UPDATE ${table}
    SET ${jsonField} = jsonb_set(
          ${jsonField},
          '${pgPath}',
          '${jsonValue}'::jsonb,
          true
        )
    WHERE id = $1
    RETURNING ${jsonField};
  `;

  // Execute raw SQL using Prisma
  // Type returned is unknown → cast for safety
  const result = await prisma.$queryRawUnsafe<any>(query, id);

  // Return updated JSON field or null
  return result?.[0]?.[jsonField] ?? null;
}