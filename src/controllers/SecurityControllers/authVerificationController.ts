/**
 * ===========================================================
 * 📁 File: src/controllers/SecurityControllers/authVerificationController.ts
 * -----------------------------------------------------------
 * Handles the configuration of auth_verification settings,
 * including enabling/disabling verification requirements
 * for sensitive actions.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import logger from "../../utils/logger";
import {
  UserSecurityDefaults
} from "../../jsonSchemas/userSecurity.schema";
import { AuditService } from "../../services/auditService";
import { checkVerificationEligibility } from "../../utils/security/mfa/checkVerificationEligibility";

export class AuthVerificationController {

  /**
   * ===========================================================
   * ✏️ PATCH /auth-verification
   * Atualiza um campo específico
   * ===========================================================
   */
  static async update(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        logger.warn("🔒 Unauthorized attempt to PATCH /auth-verification");
        return res.status(401).json({ error: "Unauthorized." });
      }

      const { path, key, value } = req.body;

      logger.info(`📝 Update request → user=${userId}, path=${path}, key=${key}, value=${value}`);

      // Validate path exists
      if (!(path in UserSecurityDefaults.auth_verification)) {
        return res.status(400).json({
          message: `❌ The path '${path}' does not exist in auth_verification.`,
          changed: false,
          data: null,
        });
      }

      // Validate value must be boolean
      if (typeof value !== "boolean") {
        return res.status(400).json({
          message: "❌ Field 'value' must be boolean.",
          changed: false,
          data: null,
        });
      }

      // Fetch MFA + auth_verification state
      const userSec = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
        select: { multi_fa: true, auth_verification: true },
      });

      if (!userSec) {
        logger.error("❌ userSecurity record not found");
        return res.status(404).json({
          message: "❌ Security profile not found.",
          changed: false,
          data: null,
        });
      }

      // Normalize multi_fa
      const multiFA: Record<string, boolean> =
        userSec.multi_fa &&
        typeof userSec.multi_fa === "object" &&
        !Array.isArray(userSec.multi_fa)
          ? (userSec.multi_fa as Record<string, boolean>)
          : {};

      // key must exist inside MFA
      if (!(key in multiFA)) {
        logger.warn(`❌ '${key}' does not exist inside multi_fa`);
        return res.status(400).json({
          message: `❌ The method '${key}' does not exist in multi_fa.`,
          changed: false,
          data: null,
        });
      }

      // Prepare current structure
      const current: Record<string, any> =
        (userSec.auth_verification as Record<string, any>) ||
        UserSecurityDefaults.auth_verification;

      const category = current[path] || {};

      const oldValue = category[key];

      // No update needed
      if (oldValue === value) {
        logger.info("No changes detected");
        return res.status(304).json({
          message: "No changes detected.",
          changed: false,
          data: current,
        });
      }

       // Validate eligibility → helper
      const check = await checkVerificationEligibility(BigInt(userId), key);

      if (check.allowed === false) {
        logger.warn(`⚠️ Eligibility failed for method '${key}'`);
        return res.status(check.statusCode).json(check.error);
      }

      // Apply update
      category[key] = value;
      current[path] = category;

      logger.info("🧱 Final structure before database update:");
      logger.info(JSON.stringify(current, null, 2));

      // Save update
      const updated = await prisma.userSecurity.update({
        where: { user_id: userId },
        data: { auth_verification: current },
        select: { auth_verification: true },
      });

      // Audit
      await AuditService.store(
        `auth_verification_updated`,
        { id: String(userId), model: "UserSecurity" },
        {
          old_values: { [`${path}.${key}`]: oldValue },
          new_values: { [`${path}.${key}`]: value },
          context: {
            info: "Auth verification updated via partial JSON patch",
          },
        },
        req
      );

      logger.info("✅ Auth verification updated successfully");
      
      return res.status(200).json({
        message: "✅ Auth verification successfully updated.",
        changed: true,
        data: updated.auth_verification,
      });

    } catch (error) {
      logger.error("❌ Error updating auth_verification:", error);
      return res.status(500).json({ error: "Internal server error." });
    }
  }
}