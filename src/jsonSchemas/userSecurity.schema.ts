/**
 * ===========================================================
 * 📁 File: src/jsonSchemas/userSecurity.schema.ts
 * -----------------------------------------------------------
 * Official JSON structure & defaults for User Security.
 *
 * Campos armazenados na tabela `user_securities` como JSON.
 *
 * Este arquivo é a referência oficial para:
 *  - Defaults (bootstrap)
 *  - Validation de estrutura (sem validar valores)
 *  - jsonPatch
 *  - Documentação técnica
 * ===========================================================
 */

export const UserSecuritySchema = {
  multi_fa: {
    google_auth: "boolean",
    email: "boolean",
    sms: "boolean",
  },

  recovery_codes: "object",       // Lista cifrada de códigos
  trusted_devices: "object",      // Dispositivos confiáveis
  security_alerts: {
    login: "boolean",
  },

  backup_email: "string|null",    // Email secundário
  auth_verification: {
    login_mfa: "object",
    changes_multifa: "object",
    verification_method: "object",
  }

} as const;


/**
 * ===========================================================
 * 🎯 DEFAULT VALUES FOR USER SECURITY
 * ===========================================================
 */
export const UserSecurityDefaults = {
  multi_fa: {
    google_auth: false,
    email: false,
    sms: false,
  },

  recovery_codes: {},       // inicia vazio
  trusted_devices: {},      // inicia vazio

  security_alerts: {
    login: true,            // por padrão, ativar alertas
  },

  blocked_until: null,
  backup_email: null,

  auth_verification: {
    login_mfa: {},
    changes_multifa: {},
    verification_method: {},
  }

} as const;


/**
 * ===========================================================
 * 🔍 Flatten schema paths
 * ===========================================================
 */
export function getUserSecuritySchemaPaths(
  schema: any = UserSecuritySchema,
  base = ""
): string[] {
  const paths: string[] = [];

  for (const key of Object.keys(schema)) {
    const value = schema[key];
    const current = base ? `${base}.${key}` : key;

    if (typeof value === "object" && value !== null && !Array.isArray(value)) {
      paths.push(current);
      paths.push(...getUserSecuritySchemaPaths(value, current));
      continue;
    }

    paths.push(current);
  }

  return paths;
}

export const UserSecuritySchemaPaths = getUserSecuritySchemaPaths();