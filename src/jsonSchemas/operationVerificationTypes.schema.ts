/**
 * ===========================================================
 * 📁 File: src/jsonSchemas/operationVerificationTypes.schema.ts
 * -----------------------------------------------------------
 * Operations specifically tied to "verifications" table.
 * ===========================================================
 */

export const OperationVerificationTypes = {
  USER_CREATED: "user:created",
  USER_CREATE: "user:create",
  USER_LOGIN: "user:login",
  PASSWORD_RESET: "password:reset",
  TRUSTED_DEVICE: "trusted:device"
} as const;

// Union type: "user:login" | "password:reset" | ...
export type OperationVerificationType = typeof OperationVerificationTypes[keyof typeof OperationVerificationTypes];