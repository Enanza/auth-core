/**
 * ===========================================================
 * 📁 File: src/jsonSchemas/userPreferences.schema.ts
 * -----------------------------------------------------------
 * Official JSON structure & defaults for User Preferences.
 *
 * This file is the SINGLE SOURCE OF TRUTH for:
 *  - JSON schema (allowed fields)
 *  - Default values
 *  - Consistent validation (structure-only)
 *  - JSON patch path generation
 *  - Bootstrap defaults for new users
 * ===========================================================
 */

export const UserPreferencesSchema = {
  language: "string",          // ex: "pt_AO", "en_US"
  theme: "string",             // ex: "light", "dark", "system"
  session_timeout: "number",   // ex: 30
  timezone: "string",          // ex: "Africa/Luanda"

  notifications: {
    email: "boolean",
    sms: "boolean",
  }
} as const;

/**
 * ===========================================================
 * 🎯 DEFAULT VALUES FOR USER PREFERENCES
 * -----------------------------------------------------------
 * Used when creating a new user.
 * Must ALWAYS follow the structure defined above.
 * ===========================================================
 */
export const UserPreferencesDefaults = {
  language: "pt_AO",
  theme: "light",
  session_timeout: 30,
  timezone: "Africa/Luanda",
  notifications: {
    email: false,
    sms: false,
  }
} as const;


/**
 * ===========================================================
 * 🔍 Utility: Flatten schema paths (FINAL + CORRECTED VERSION)
 * -----------------------------------------------------------
 * Produces a list like:
 *  - language
 *  - theme
 *  - session_timeout
 *  - timezone
 *  - notifications
 *  - notifications.email
 *  - notifications.sms
 *
 * Used by the jsonStructureValidator middleware.
 * ===========================================================
 */
export function getUserPreferencesSchemaPaths(
  schema: any = UserPreferencesSchema,
  base = ""
): string[] {

  const paths: string[] = [];

  for (const key of Object.keys(schema)) {
    const value = schema[key];
    const current = base ? `${base}.${key}` : key;

    // Nested object?
    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      // Add parent object as valid
      paths.push(current);

      // Add child keys
      paths.push(...getUserPreferencesSchemaPaths(value, current));
      continue;
    }

    // Primitive field
    paths.push(current);
  }

  return paths;
}

export const UserPreferencesSchemaPaths = getUserPreferencesSchemaPaths();