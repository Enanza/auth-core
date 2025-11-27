/**
 * ===========================================================
 * 📁 File: src/controllers/SecurityControllers/UserVerificationMethodController.ts
 * -----------------------------------------------------------
 * Manages adding and validating user verification methods 
 * (email and sms), including conflict checks, verification 
 * workflow, cleanup of unverified entries, auditing, and logging.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import logger from "../../utils/logger";
import { AuditService } from "../../services/auditService";
import { VerificationService } from "../../services/verificationService";

export class UserVerificationMethodController {
    /**
     * Create a new verification method (email / sms)
    */
    static async store(req: Request, res: Response) {
    try {
        const userId = (req as any).user?.id;
        if (!userId) {
          return res.status(401).json({ message: "User not authenticated"});
        }

        const { type, identifier } = req.body;

        // Check if the user already has the method (email/sms)
        const existing = await prisma.userVerificationMethod.findUnique({
          where: {
            user_id_type: { user_id: BigInt(userId), type },
          },
        });

        // If the method exists and is verified → block updates
        if (existing && existing.status === true) {
          return res.status(423).json({
            message: `Your account has already a method: ${type} registered and verified. Contact support for changes.`,
          });
        }

        // Check if the identifier is already used globally (deduplicated)
        const existIdentifier = await prisma.userVerificationMethod.findFirst({
          where: { type, value: identifier },
        });

        if (existIdentifier) {
          return res.status(409).json({
            message: `The ${type}: '${identifier}' has already been taken, use another one.`,
          });
        }

        // Remove all unverified entries before creating a new method
        await prisma.userVerificationMethod.deleteMany({
          where: {
            user_id: BigInt(userId),
            type,
            status: false,
          },
        });

        // Create verification
        const verified = await VerificationService.handleVerification(identifier, "user:verification_method", type, req, res);
        if (!verified.success) {
          const { status, message, code } = verified.response;
          return res.status(status).json({ message, code });
        }

        // ✅ Successful verification handling

        // Create a new verified method
        const method = await prisma.userVerificationMethod.create({
          data: {
            user_id: BigInt(userId),
            type,
            value: identifier,
            verified_at: new Date(),
            status: true,
          },
        });

        // Audit log
        await AuditService.store(
          "user_verification_method_added",
              { id: String(userId), model: "User" },
              {
                new_values: {
                  type,
                  value:identifier,
                },
                context: {
                  info: "User Verification Method Added successfully",
                  attempted_identifier: identifier,
                },
          },
          req
        );

        logger.info(`✅ New method '${type}' created for user_id=${userId}`);

        return res.status(201).json({message: "Verification method successfully registered.", data: method});
    } catch (error: any) {
        logger.error("Error while creating verification method:", error);
        return res.status(500).json({message: "Internal error server."});
    }
  }

  /**
   * 📋 List authenticated user's verification methods (only verified)
  */
  static async index(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({ error: "User not authenticated." });
      }

      const methods = await prisma.userVerificationMethod.findMany({
        where: { user_id: BigInt(userId), status: true },
        orderBy: { created_at: "desc" },
      });

      return res.status(200).json({
        count: methods.length,
        data: methods,
      });
    } catch (error: any) {
      logger.error("Error while listing verification methods:", error);
      return res.status(500).json({message: "Internal error while listing verification methods."});
    }
  }

  /**
   * 🔍 Check if a user already has an active (verified) method of a specific type.
   * 
   * @param userId - User ID
   * @param type - "email" | "sms"
   * @returns Promise<boolean>
  */
  static async hasVerifiedMethod(userId: number | bigint, type: string): Promise<boolean> {
    try {
      const method = await prisma.userVerificationMethod.findUnique({
        where: {
          user_id_type: {
            user_id: BigInt(userId),
            type,
          },
        },
        select: { status: true },
      });

      return method?.status === true;
    } catch (error: any) {
      logger.error("Error checking verified method:", error);
      return false;
    }
  }

}