/**
 * ===========================================================
 * 📁 File: src/controllers/SecurityControllers/multiFaSimpleController.ts
 * -----------------------------------------------------------
 *  * Controller responsible for enabling and disabling simple MFA
 * (email or sms).
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../../config/db";
import { AuditService } from "../../../services/auditService";
// 📦 Importa tools de JSON
import { jsonPatch } from "../../../utils/jsonTools/index";
import logger from "../../../utils/logger";
import { checkMfaDisableEligibility } from "../../../utils/security/mfa/checkMfaDisableEligibility";

/**
 * ===============================================================
 * 🧩 multiFaSimpleController
 * ---------------------------------------------------------------
 * Controller responsible for enabling and disabling simple MFA
 * methods (email, sms, telegram, whatsapp).
 *
 * Rules:
 *  - User must already have verified the method in
 *    `user_verification_methods`
 *  - Only toggles boolean values in `multi_fa`
 *  - Disabling requires checking dependencies in auth_verification
 * ===============================================================
 */
export class multiFaSimpleController {
  /**
   * 🚀 Ativa MFA para um método simples (email, sms, telegram, whatsapp)
  */
  static async enable(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { type } = req.body;

      logger.info(`🔐 [MFA ENABLE] Request received: ${JSON.stringify({ userId, type })}`);

      if (!userId || !type) {
        logger.warn("⚠️ Missing 'userId' or 'type' in request.");
        return res.status(400).json({ error: "Missing required parameters: userId or type." });
      }

      // Validate the method in user_verification_methods
      const verification = await prisma.userVerificationMethod.findUnique({
        where: { user_id_type: { user_id: userId, type } },
      });

      if (!verification || !verification.verified_at) {
        logger.warn(`⚠️ Verification method '${type}' not found or not verified.`);
        return res.status(404).json({message: `Verification method '${type}' not found`});
      }

      // Load current multi_fa state
      const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
        select: { multi_fa: true },
      });

      const existingMultiFa: Record<string, boolean> =
        security?.multi_fa &&
        typeof security.multi_fa === "object" &&
        !Array.isArray(security.multi_fa)
          ? (security.multi_fa as Record<string, boolean>)
          : {};

      logger.info(`📄 Current multi_fa state: ${JSON.stringify(existingMultiFa)}`);

      // If already enabled → conflict
      if (existingMultiFa[type] === true) {
        logger.warn(`⚠️ MFA '${type}' already enabled.`);
        return res.status(400).json({message: `MFA via '${type}' is already active.`});
      }

      // Apply patch (set true)
      const updated = await jsonPatch("user_securities", userId, "multi_fa", type, true);

      logger.info(`📥 Updated multi_fa: ${JSON.stringify(updated)}`);

      // Audit log
      await AuditService.store(
        `multi_fa_${type}_enabled`,
        { id: String(userId), model: "UserSecurity" },
        {
          old_values: { [`multi_fa.${type}`]: existingMultiFa[type] ?? false },
          new_values: { [`multi_fa.${type}`]: true },
          context: {
            info: "Simple MFA boolean activation",
          },
        },
        req
      );

      logger.info(`✅ MFA '${type}' enabled successfully.`);
      return res.status(200).json({
        message: `MFA via '${type}' enabled successfully.`,
        type,
        active: true,
      });

    } catch (error: any) {
      logger.error(`❌ Error enabling MFA: ${error}`);
      return res.status(500).json({ error: "Internal server error." });
    }
  }

  /**
   * ===========================================================
   * 📴 DISABLE MFA
   * PATCH /mfa/disable
   *
   * Body:
   * {
   *   "type": "email"
   * }
   * ===========================================================
  */
  static async disable(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { type } = req.body;

      logger.info(`🔕 [MFA DISABLE] Request received: ${JSON.stringify({ userId, type })}`);

      if (!userId || !type) {
        return res.status(400).json({ error: "Missing required parameters: userId or type." });
      }

      // Load multi_fa state
      const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
        select: { multi_fa: true },
      });

      const existingMultiFa: Record<string, boolean> =
        security?.multi_fa &&
        typeof security.multi_fa === "object" &&
        !Array.isArray(security.multi_fa)
          ? (security.multi_fa as Record<string, boolean>)
          : {};

      logger.info(`📄 Current multi_fa state: ${JSON.stringify(existingMultiFa)}`);

      // Check if already disabled
      if (existingMultiFa[type] === false || existingMultiFa[type] === undefined) {
        return res.status(400).json({
          message: `MFA via '${type}' is already disabled.`,
        });
      }
      
      // Check if disabling is allowed (auth_verification dependencies)
      const check = await checkMfaDisableEligibility(BigInt(userId), type);

      if (check.allowed === false) {
        return res.status(check.statusCode).json(check.error);
      }


      // Apply patch (set false)
      const updated = await jsonPatch("user_securities", userId, "multi_fa", type, false);

      logger.info(`📥 Updated multi_fa (after disable): ${JSON.stringify(updated)}`);

      // Audit log
      await AuditService.store(
        `multi_fa_${type}_disabled`,
        { id: String(userId), model: "UserSecurity" },
        {
          old_values: { [`multi_fa.${type}`]: existingMultiFa[type] },
          new_values: { [`multi_fa.${type}`]: false },
          context: {
            info: "Simple MFA boolean deactivation",
          },
        },
        req
      );

      logger.info(`✅ MFA '${type}' disabled successfully.`);

      return res.status(200).json({
        message: `MFA via '${type}' disabled successfully.`,
        type,
        active: false,
      });

    } catch (error: any) {
      logger.error(`❌ Error disabling MFA: ${error}`);
      return res.status(500).json({ error: "Internal server error." });
    }
  }
}