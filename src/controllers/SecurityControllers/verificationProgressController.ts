/**
 * ===========================================================
 * 📁 File: src/controllers/verificationProgressController.ts
 * -----------------------------------------------------------
 * Handles:
 *  - Requesting verification (email, sms, whatsapp, etc.)
 *  - Updating verification step progress dynamically
 * 
 * This controller is part of the multi-method verification
 * system, supporting chained verification flows.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import logger from "../../utils/logger";
import { VerificationService } from "../../services/verificationService";
import { VerificationStatus, UserStatus, IdentifierType, VerificationProgressStatus } from "@prisma/client";

export class VerificationProgressController {
    /**
     * 📤 Request a verification code (email, SMS, etc.)
    */
    static async requestVerification(req: Request, res: Response) {
        try {
            const { token, operation, key } = req.body;

            // Fetch active verification progress
            const progress = await prisma.verificationProgress.findFirst({
                where: {
                token,
                operation,
                status: VerificationProgressStatus.pending,
                expiresAt: { gt: new Date() },
                },
            });

            if (!progress) {
                logger.warn(`⚠️ No active verification progress found for token=${token}`);
                return res.status(404).json({message: "No active verification progress found."});
            }

            const progressData = progress.progress as Record<string, boolean>;

            if (!(key in progressData)) {
                return res.status(400).json({message: `The method '${key}' is not configured in this progress.`});
            }

            if (progressData[key] === true) {
                return res.status(208).json({
                    message: `The method '${key}' has already been verified.`,
                });
            }

            // Fetch user contact data (email, sms, etc.)
            const methodValue = await prisma.userVerificationMethod.findFirst({
                where: {
                    user_id: Number(progress.user_id),
                    type: key
                },
                select: { value: true }
            });

            if (!methodValue) {
                return res.status(400).json({
                    message: `User does not have a valid '${key}' value registered.`,
                });
            }

            // Prevent duplicate active verifications
            const hasActive = await VerificationService.hasActiveVerification(methodValue.value, operation, key);
        
            if (hasActive) {
                return res.status(409).json({ message: "There is already an active verification for this address."});
            }
            
            // Create new verification
            const created = await VerificationService.createVerification(
                progress.user_id,
                methodValue.value,
                operation,
                key,
                req
            );

            if (!created) {
                return res.status(500).json({
                    message: "Failed to create or send verification.",
                });
            }

            logger.info(
                `📨 Verification code sent via ${key} → ${methodValue.value}`
            );

            const lastCode = await prisma.verification.findFirst({
                where: {user_id: progress.user_id, status: VerificationStatus.PENDING, expiresAt: { gt: new Date() }}, orderBy: { createdAt: "desc" },
                select: { code: true },
            });

            return res.status(200).json({
                message: `Verification code sent via ${key}.`,
                method: key,
                code: lastCode?.code,
                expiresAt: new Date(Date.now() + 15 * 60 * 1000),
            });

        }  catch (error: any) {
            logger.error("❌ Error while requesting verification:", error);
            return res.status(500).json({
                error: "Internal error while requesting verification.",
            });
        }
    }

    /**
     * Marks a verification step as completed and checks if all steps were done
    */
    static async updateStepProgress(
        user_id: bigint | null,
        operation: string,
        key: string
    ) {
        try {
            if (!user_id) {
                logger.warn("⚠️ updateStepProgress called without user_id");
                return;
            }

            // Fetch active progress
            const progress = await prisma.verificationProgress.findFirst({
            where: {
                user_id,
                operation,
                status: { in: [VerificationProgressStatus.pending] }, 
                expiresAt: { gt: new Date() },
            },
            });

            if (!progress) {
                logger.warn(
                    `⚠️ No active verification progress found for user_id=${user_id}`
                );
                return;
            }

            const progressData = progress.progress as Record<string, boolean>;

            if (!(key in progressData)) {
                logger.warn(
                    `⚠️ Method '${key}' not found inside verification progress`
                );
                return;
            }

            // Already verified?
            if (progressData[key] === true) {
                logger.info(
                    `ℹ️ Method '${key}' was already verified earlier.`
                );
                return;
            }

            // Mark method as verified
            progressData[key] = true;

            // Check if all methods were verified
            const allVerified = Object.values(progressData).every((v) => v === true);

            // Update progress
            const updatedProgress = await prisma.verificationProgress.update({
            where: { id: progress.id },
                data: {
                    progress: progressData,
                    status: allVerified ? VerificationProgressStatus.completed : VerificationProgressStatus.pending,
                    updatedAt: new Date(),
                },
            });

            if (allVerified) {
                logger.info(
                    `🎉 All verification methods completed. Status updated to COMPLETED.`
                );
            } else {
                logger.info(
                    `✅ Method '${key}' verified. Waiting for remaining methods...`
                );
            }

            return {
                allVerified,
                progress: updatedProgress.progress,
                status: updatedProgress.status,
            };
        } catch (error: any) {
            logger.error("❌ Error updating verification progress:", error);
            return {
                error: "Internal error while updating progress.",
                details: error,
            };
        }
    }
}