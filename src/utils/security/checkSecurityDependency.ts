import prisma from "../../config/db";
import logger from "../../utils/logger";

import {
  UserSecurityDefaults,
  UserSecuritySchema
} from "../../jsonSchemas/userSecurity.schema";


/**
 * ===========================================================
 * 🔍 checkAuthVerificationRestrictions
 * -----------------------------------------------------------
 * Reads restrictions (email/sms/google_auth) required for a
 * specific auth_verification key (login_mfa, password_reset…)
 *
 * Now fully based on:
 *   ✔ UserSecuritySchema
 *   ✔ UserSecurityDefaults
 *
 * Returns:
 *   → false  (no restrictions)
 *   → ["email", "sms"] (active restrictions)
 * ===========================================================
 */
export async function checkAuthVerificationRestrictions(
  userId: bigint,
  authVerificationKey: string
): Promise<string[] | false> {

  if (!userId || !authVerificationKey) {
    logger.warn("⚠️ [checkAuthVerificationRestrictions]: invalid parameters.");
    return false;
  }

  // 1️⃣ Validate key against official schema
  const schemaKeys = Object.keys(UserSecuritySchema.auth_verification);
  if (!schemaKeys.includes(authVerificationKey)) {
    logger.warn(
      `⚠️ [checkAuthVerificationRestrictions]: key '${authVerificationKey}' does not exist in UserSecuritySchema.auth_verification.`
    );
    return false;
  }

  // 2️⃣ Load user security JSON
  const security = await prisma.userSecurity.findUnique({
    where: { user_id: userId },
    select: { auth_verification: true }
  });

  if (!security) {
    logger.warn("⚠️ [checkAuthVerificationRestrictions]: user has no security record.");
    return false;
  }

  // 3️⃣ Normalize stored value
  const stored =
    typeof security.auth_verification === "string"
      ? JSON.parse(security.auth_verification)
      : security.auth_verification || {};

  // 4️⃣ Merge with defaults (without using mergeAuthVerificationStructure)
  const merged = {
    ...UserSecurityDefaults.auth_verification,
    ...stored
  };

  const restrictions = merged[authVerificationKey];
  if (!restrictions || typeof restrictions !== "object") {
    return false;
  }

  // 5️⃣ Get only methods where value = true
  const active = Object.entries(restrictions)
    .filter(([_, v]) => v === true)
    .map(([k]) => k);

  if (active.length === 0) {
    logger.debug(
      `✅ [checkAuthVerificationRestrictions]: no active restrictions for '${authVerificationKey}'.`
    );
    return false;
  }

  logger.info(
    `🔐 [checkAuthVerificationRestrictions]: Active restrictions for '${authVerificationKey}': ${active.join(", ")}`
  );

  return active;
}