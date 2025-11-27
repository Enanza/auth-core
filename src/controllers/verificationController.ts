/**
 * ===========================================================
 * 📁 File: src/controllers/verificationController.ts
 * -----------------------------------------------------------
 * Handles user registration, verification, initialization, 
 * auditing, and notification dispatch.
 * ===========================================================
*/
import { Request, Response } from "express";
import logger from "../utils/logger";
import prisma from "../config/db";
import { VerificationService } from "../services/verificationService";
import { VerificationProgressController } from "../controllers/SecurityControllers/verificationProgressController";
import { VerificationProgressStatus } from "@prisma/client";

export class VerificationController {
  /**
   * ✅ Verify a code sent to email or sms
   * Handles code validation for identity verification flows.
   * 
   * @param req Express request
   * @param res Express response
   * @returns HTTP responses according to verification result
  */
  static async verify(req: Request, res: Response) {
    try {
      const { identifier, code } = req.body;
      const result = await VerificationService.verifyCode(identifier, code);

      logger.info(`[Result]: ${JSON.stringify(result)}`);
      
      switch (result.status) {
        case "verified":
          // 🟢 200 OK – Code successfully verified
          if (result.success) {
            return res.status(200).json({
              message: result.message+". Run the original request again"
            });
          } else {
            logger.info('Server Error.');
            // 🔴 500 Internal Server Error – Unexpected verification failure
            return res.status(500).json({ message: "Internal Server Error." });
          }

        case "expired":
          // ⏰ 410 Gone – The verification code has expired
          return res.status(410).json({ message: "Code has expired." });

        case "attempts_exceeded":
          // 🚫 429 Too Many Requests – Attempts limit exceeded
          return res.status(429).json({ message: "Attempts limit exceeded. Please request a new code." });

        case "invalid":
          // ⚠️ 400 Bad Request – Code is invalid
          return res.status(400).json({ message: "Invalid code." });

        default:
          // 🔴 500 Internal Server Error – Unexpected server behavior
          logger.error('Server Error.', result.status);
          return res.status(500).json({ message: "Internal Server Error." });
      }
    } catch (error) {
      logger.error("Error verifying code:", error);
      // 🔴 500 Internal Server Error – Exception caught
      return res.status(500).json({ error: "Internal Server Error." });
    }
  };

  /**
   * 🔁 Resend verification code
   * Used to resend a verification code to a given email or identifier.
   * 
   * @param req Express request
   * @param res Express response
   * @returns HTTP responses according to resend result
  */
  static async resend(req: Request, res: Response){
    try {
      const { identifier  } = req.body;
      const result = await VerificationService.resendCode(identifier );

      switch (result) {
        case "resent":
          // 🟢 200 OK – New verification code sent
          return res.status(200).json({ message: "New verification code sent successfully!" });

        case "limit_exceeded":
          // 🚫 429 Too Many Requests – Resend limit reached
          return res.status(429).json({ message: "Resend limit reached." });

        case "not_found":
          // ⚠️ 404 Not Found – No pending verification found
          return res.status(404).json({ message: "No pending verification found." });

        default:
          logger.info('Server Error.');
          // 🔴 500 Internal Server Error – Unexpected server error
          return res.status(500).json({ message: "Internal Server Error." });
      }
    } catch (error) {
      logger.error("Error resending code:", error);
      // 🔴 500 Internal Server Error – Exception caught
      return res.status(500).json({ error: "Internal Server Error." });
    }
  };

  /**
   * ===========================================================
   * 🔐 Verify Authenticator App (Google/Authy)
   * -----------------------------------------------------------
   * Validates a TOTP code and updates the verification progress
   * ===========================================================
  */
  static async verifyAuthenticator(req: Request, res: Response) {
    try {
      const { token, type, code } = req.body;

      // Search active progress
      const progress = await prisma.verificationProgress.findFirst({
        where: {
          token,
          status: { in: [VerificationProgressStatus.pending] },
          expiresAt: { gt: new Date() }
        }
      });

      if (!progress) {
        logger.warn(`⚠️ No active verification progress for token=${token} type=${type}`);
        return res.status(404).json({message: "Verification session not found."});
      }

      const progressData = progress.progress as Record<string, boolean>;

      // Ensure that the method exists in the progressive flow.
      if (!(type in progressData)) {
        logger.warn(`⚠️ Method '${type}' not part of verification flow for user_id=${progress.user_id}`);
        logger.warn(`Progress Data: ${progress}`);
        return res.status(400).json({message: "Verification method not allowed for this session."});
      }

      // checks if the method has already been verified
      if (progressData[type] === true) {
        logger.info(`ℹ️ Method '${type}' already verified previously for user_id=${progress.user_id}`);
        return res.status(208).json({message: "This verification method is already completed."});
      }

      // Retrieve the user's secret (stored in multi_fa)
      const userSecurity = await prisma.userSecurity.findUnique({
        where: { user_id: Number(progress.user_id) },
        select: {
          multi_fa: true,
        }
      });

      if (!userSecurity) {
        logger.error(`❌ UserSecurity not found for user_id=${progress.user_id}`);
        return res.status(404).json({message: "Unable to validate authenticator at the moment."});
      }

      const multiFa =
        typeof userSecurity.multi_fa === "string"
          ? JSON.parse(userSecurity.multi_fa)
          : userSecurity.multi_fa;

      const provider = multiFa[type];

      if (!provider || !provider.multi_fa_secret) {
        logger.warn(`⚠️ Missing or invalid MFA provider '${type}' for user_id=${progress.user_id}`);
        return res.status(400).json({message: "Authenticator not available for this action."});
      }

      const secret = provider.multi_fa_secret;

      // Validate TOTP using the method you requested
      const verified = VerificationService.verifyTotpCode(secret, code);

      if (!verified) {
        logger.warn(`❌ Invalid authenticator code for user_id=${progress.user_id}, method=${type}`);
        return res.status(400).json({message: "Invalid verification code."});
      }

      if (!progress.operation) {
          logger.error("❌ Progress found but operation is NULL");
          return res.status(500).json({message: "internal error server."});
      }

      // Update progress
      await VerificationProgressController.updateStepProgress(
        progress.user_id,
        progress.operation,
        type
      );

      logger.info(`✅ Authenticator '${type}' verified successfully for user_id=${progress.user_id}`);

      return res.status(200).json(
      {
        message: `The '${type}' authenticator was successfully verified. Run the original request again.`
      });

    } catch (error: any) {
      logger.error("❌ Error verifying authenticator:", error);
      return res.status(500).json({error: "Internal server error."});
    }
  }
}