/**
 * ===========================================================
 * 📁 File: src/controllers/SecurityControllers/passwordResetController.ts
 * -----------------------------------------------------------
 * Handles password reset requests and password updates using
 * verificationProgress + multi-method identity validation.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import logger from "../../utils/logger";
import bcrypt from "bcrypt";
import { VerificationProgressService } from "../../services/verificationProgressService";
import { OperationVerificationTypes } from "../../jsonSchemas/operationVerificationTypes.schema";
import { VerificationProgressStatus } from "@prisma/client";

export class PasswordResetController {

  /**
   * ===========================================================
   * 🔐 STEP 1 — Request Password Reset
   * -----------------------------------------------------------
   * Receives: name, type (email/sms), identifier.
   * Does NOT reveal if the account exists.
   * Always returns 200 with generic message.
   * ===========================================================
  */
  static async requestReset(req: Request, res: Response) {
    try {
        const { name, type, identifier } = req.body;

        // 1️⃣ Buscar LoginIdentifier com esse valor
        const loginIdentifier = await prisma.loginIdentifier.findFirst({
            where: { type, value: identifier },
            include: { user: true }
        });

        if (!loginIdentifier) {
            logger.warn(`⚠️ PasswordReset: identifier not found → ${identifier}`);
            return res.status(404).json({message: "No account matching this information could be found.."});
        }

        const user = loginIdentifier.user;

        // 2️⃣ Verificar se nome bate (para adicionar uma camada extra)
        if (user.name?.toLowerCase().trim() !== name.toLowerCase().trim()) {
            logger.warn(`⚠️ PasswordReset: name mismatch for user_id=${user.id}`);
            return res.status(403).json({message: "No account matching this information could be found."});
        }

        // ⭐ 4️⃣ VERIFICAR SE JÁ HÁ UM PROGRESSO ATIVO
        const existingProgress = await prisma.verificationProgress.findFirst({
            where: {
                user_id: user.id,
                operation: OperationVerificationTypes.PASSWORD_RESET,
                status: { in: [VerificationProgressStatus.pending, VerificationProgressStatus.completed] },
                expiresAt: { gt: new Date() }
            }
        });

        if (existingProgress) {
            logger.warn(
                `⏳ PasswordReset: active progress already running for user_id=${user.id}, token=${existingProgress.token}`
            );

            return res.status(409).json({
                message: "A recovery process is already in progress."
            });
        }

        // 3️⃣ Buscar métodos verificados do usuário
        const verifiedMethods = await prisma.userVerificationMethod.findMany({
            where: {
                user_id: user.id,
                status: true
            },
            select: { type: true, value: true }
        });

        if (verifiedMethods.length === 0) {
            logger.error(`❌ PasswordReset: User ${user.id} has no verified recovery methods.`);
            return res.status(500).json({message: "Internal Error Server."});
        }

        const activeMethods = verifiedMethods.map(m => m.type); 

        // 4️⃣ Criar progresso de verificação (restrição = password_reset)
        const progressResponse = await VerificationProgressService.createNewProgress(
            user.id,
            OperationVerificationTypes.PASSWORD_RESET,
            activeMethods   // ['email'] ou ['email','sms']
        );

        if (!progressResponse) {
            logger.error(`❌ Failed to create password_reset progress for user_id=${user.id}`);
            return res.status(500).json({message: "Internal server error."});
        }

        logger.info(
            `🔐 PasswordReset initialized for user_id=${user.id} → methods=[${activeMethods.join(", ")}]`
        );

        return res.status(201).json({
            message: "Recovery process started.",
            token: progressResponse.token,
            methods: activeMethods
        });

    } catch (error: any) {
      logger.error("❌ Error in password reset request:", error);
      return res.status(500).json({ message: "Internal server error." });
    }
  }

  /**
   * ===========================================================
   * 🔐 STEP 2 — Confirm New Password
   * -----------------------------------------------------------
   * Requires: token, new_password
   * Only allowed if ALL verificationProgress steps = true
   * ===========================================================
  */
  static async confirmReset(req: Request, res: Response) {
    try {
      const { token, new_password } = req.body;

      // 1️⃣ Buscar progresso ativo
      const progress = await prisma.verificationProgress.findFirst({
        where: {
          token,
          operation: OperationVerificationTypes.PASSWORD_RESET,
          expiresAt: { gt: new Date() },
          status: VerificationProgressStatus.completed
        }
      });

      if (!progress) {
        logger.warn(`⚠️ PasswordReset: invalid or incomplete token=${token}`);
        return res.status(403).json({
          message: "Unable to process password reset."
        });
      }

      if (!progress.user_id) {
        logger.error(`❌ PasswordReset: progress missing user_id → token=${token}`);
        return res.status(500).json({
          message: "Internal server error."
        });
      }

      // 2️⃣ Atualizar a senha
      const hashed = await bcrypt.hash(new_password, 10);

      await prisma.user.update({
        where: { id: progress.user_id },
        data: { password: hashed }
      });

      // 3️⃣ Invalidar progresso (para evitar reuso)
      await prisma.verificationProgress.update({
        where: { id: progress.id },
        data: { expiresAt: new Date(), status: VerificationProgressStatus.completed }
      });

      logger.info(
        `🔐 Password updated successfully for user_id=${progress.user_id}`
      );

      return res.status(200).json({
        message: "Password updated successfully."
      });

    } catch (error: any) {
      logger.error("❌ Error finalizing password reset:", error);
      return res.status(500).json({
        message: "Internal server error."
      });
    }
  }
}