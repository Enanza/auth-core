/**
 * ===========================================================
 * 📁 File: src/services/verificationProgressService.ts
 * -----------------------------------------------------------
 * Service responsible for:
 *  - Reading auth_verification restrictions
 *  - Creating and managing verification progress flows
 *  - Controlling chained verification (email, sms, etc.)
 * -----------------------------------------------------------
 * This service does NOT return HTTP responses directly.
 * It returns:
 *    → true  (flow allowed)
 *    → { statusCode, body } (controller must relay directly)
 * ===========================================================
*/
import prisma from "../config/db";
import logger from "../utils/logger";
import crypto from "crypto";
import { checkAuthVerificationRestrictions } from "../utils/security/checkSecurityDependency";

export class VerificationProgressService {

    /**
     * 🔍 Get auth verification restrictions for a key
     * Example: login_mfa → ["email"]
    */
    static async getRestrictions(
        userId: bigint,
        key: string
    ): Promise<string[] | false> {
        try {
            const restrictions = await checkAuthVerificationRestrictions(userId, key);

            if (restrictions === false) {
                logger.debug(
                    `✅ [VerificationRestrictions] No restrictions found for '${key}'.`
                );
            } else {
                logger.debug(
                    `🔐 [VerificationRestrictions] User ${userId} requires: ${restrictions.join(", ")}`
                );
            }

            return restrictions;

        } catch (error) {
            logger.error("❌ Error retrieving restrictions:", error);
            return false;
        }
    }

    /**
     * 🆕 Create a new verification progress entry (expires in 30 minutes)
     * - Deletes previous pending progress for the same operation
     * - Generates new token and fresh structure
    */
    static async createNewProgress(
        userId: bigint,
        operation: string,
        restrictions: string[]
    ) {
        try {
            // 1️⃣ Remove previous pending progress
            await prisma.verificationProgress.deleteMany({
                where: {
                    user_id: userId,
                    operation,
                    status: "pending",
                },
            });

            logger.info(
                `🧹 [VerificationProgress] Old pending progress removed (${operation}) for User=${userId}.`
            );

            // 2️⃣ Build fresh structure { email: false, sms: false }
            const structure = restrictions.reduce(
                (acc, k) => ({ ...acc, [k]: false }),
                {}
            );

            // 3️⃣ Generate unique token
            let token: string;
            do {
                token = crypto.randomUUID();
            } while (
                await prisma.verificationProgress.findUnique({ where: { token } })
            );

            // 4️⃣ Create new progress
            const newProgress = await prisma.verificationProgress.create({
                data: {
                    user_id: userId,
                    token,
                    operation,
                    status: "pending",
                    progress: structure,
                    expiresAt: new Date(Date.now() + 30 * 60 * 1000),
                },
            });

            logger.info(
                `🆕 [VerificationProgress] New progress created for User=${userId}, operation=${operation}.`
            );
            logger.info(`🔑 Token: ${token}`);

            return newProgress;

        } catch (error) {
            logger.error("❌ Error creating new verification progress:", error);
            return null;
        }
    }

    /**
     * 🚦 Generic verification handler (login, password_reset, etc.)
     * Returns:
     *   → true (flow allowed)
     *   → { statusCode, body } (controller should return it directly)
    */
    static async handleVerification(
        userId: bigint,
        operation: string,
        key: string
    ) {
        try {
            // 1️⃣ Look for active (non-expired) progress
            const existingProgress = await prisma.verificationProgress.findFirst({
                where: {
                    user_id: userId,
                    operation,
                    expiresAt: { gt: new Date() },
                },
            });

            if (existingProgress) {
                const progressData = existingProgress.progress as Record<string, boolean>;
                const allVerified = Object.values(progressData).every(v => v === true);

                // All verified → allow flow
                if (allVerified && existingProgress.status === "completed") {
                    await prisma.verificationProgress.update({
                        where: { id: existingProgress.id },
                        data: { expiresAt: new Date() }, // resets expiration
                    });

                    logger.debug(
                        `✅ [VerificationProgress] All requirements completed for ${operation}/${key}.`
                    );

                    return true;
                }

                // There are still pending steps
                const remaining = Object.keys(progressData).filter(k => !progressData[k]);

                logger.debug(
                    `⏳ [VerificationProgress] Active progress detected (${operation}) - Remaining: ${remaining.join(", ")}`
                );

                return {
                    statusCode: 202,
                    body: {
                        message: "Required verifications are still pending.",
                        required: remaining,
                        expiresAt: existingProgress.expiresAt,
                    },
                };
            }

            // 2️⃣ No active progress → check restrictions
            const restrictions = await this.getRestrictions(userId, key);

            // No restrictions → allow flow
            if (restrictions === false) {
                logger.debug(
                    `✅ [VerificationProgress] No verification required for ${operation}/${key}.`
                );
                return true;
            }

            // 3️⃣ Restrictions exist → create new progress
            const newProgress = await this.createNewProgress(userId, operation, restrictions);

            if (!newProgress) {
                return {
                    statusCode: 500,
                    body: {
                        error: "Failed to initialize verification progress.",
                        message: "Unable to begin the verification process.",
                    },
                };
            }

            logger.info(
                `🆕 [VerificationProgress] New progress initiated (${operation}/${key}).`
            );

            return {
                statusCode: 201,
                body: {
                    message: "Additional verifications are required before proceeding.",
                    required: restrictions,
                    expiresAt: newProgress.expiresAt,
                    token: newProgress.token,
                },
            };

        } catch (error: any) {
            logger.error("❌ Error processing verification:", error);

            return {
                statusCode: 500,
                body: {
                    error: "Error processing verification flow.",
                    message: error.message || "Internal processing failure.",
                },
            };
        }
    }
}