/**
 * ===========================================================
 * 📁 File: src/controllers/profileController.ts
 * -----------------------------------------------------------
 * Controller responsible for managing user profile operations.
 * Includes endpoints for:
 *  - Viewing user profile details
 *  - Uploading or updating the profile image
 *  - Deleting the profile image from storage (S3)
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../config/db";
import { S3UploadService } from "../services/s3UploadService";
import { DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3Client } from "../config/s3Client";
import { AuditService } from "../services/auditService"; 
import logger from "../utils/logger";
import { VerificationStatus, UserStatus, IdentifierType, VerificationProgressStatus } from "@prisma/client";

export class ProfileController {

  /**
   * Returns the full profile of the authenticated user
  */
  static async viewProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;

      if (!userId) {
        return res.status(401).json({
          message: "Unauthorized.",
        });
      }

      // 🔍 Fetch user details (excluding password)
      const user = await prisma.user.findUnique({ 
        where: { 
          id: Number(userId) },
        include: {
            loginIdentifiers: {
              select: {
                type: true,
                value: true,
                verified_at: true,
              },
            },
        }
      });

      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Remove sensitive fields
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { 
        password, 
        remember_token,
        user_preferences, 
        ...safeUser 
      } = user;

      // Generate temporary image URL if available
      let temporaryImageUrl: string | null = null;
      if (safeUser.image) {
        const key = `users/${safeUser.id}/profile_image/${safeUser.image}`;
        temporaryImageUrl = await S3UploadService.getTemporaryUrl(key);
        safeUser.image = temporaryImageUrl;
      }else {
        safeUser.image = null;
      }

      const identifiers = user.loginIdentifiers.map((id) => ({
        type: id.type,
        value: id.value,
        verified: !!id.verified_at,
      }));

      // Return only safe fields
      return res.status(200).json({
        user: {
          id: user.id,
          name: user.name,
          image: safeUser.image,
          identifiers,
        },
      });

    } catch (error: any) {
      logger.error("Error loading profile:", error);
      return res.status(500).json({message: "Server Error."});
    }
  }

  /**
   * Upload or update the user’s profile image
  */
  static async updateProfileImage(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }
      const file = req.file;

      if (!file) {
        return res.status(400).json({ message: "No file uploaded." });
      }

      // Fetch old image
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: { image: true },
      });

      const oldImage = user?.image ?? null;

      // Remove old image before uploading new one
      if (user?.image) {
        const oldKey = `users/${userId}/profile_image/${oldImage}`;
        try {
          await s3Client.send(
            new DeleteObjectCommand({
              Bucket: process.env.AWS_S3_BUCKET,
              Key: oldKey,
            })
          );
          logger.info(`🧹 Old image removed: ${oldKey}`);
        } catch (err) {
          logger.warn("⚠️ Failed to remove old image:", err);
        }
      }

      // Upload new image
      const fileName = await S3UploadService.uploadUserFile(file, userId, "profile_image");

      // Update database
      const updatedUser = await prisma.user.update({
        where: { id: Number(userId) },
        data: { image: fileName },
        select: {
          id: true,
          name: true,
          image: true,
          loginIdentifiers: {
            select: { type: true, value: true },
          },
        },
      });

      // Generate temporary URL
      const key = `users/${userId}/profile_image/${fileName}`;
      const temporaryUrl = await getSignedUrl(
        s3Client,
        new GetObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
        }),
        { expiresIn: 300 } // 5 minutos
      );

      // Audit log
      await AuditService.store(
        "profile_image_uploaded",
        { id: String(userId), model: "User" },
        {
          old_values: { image: oldImage },
          new_values: { image: fileName },
          context: {
            action: "Profile image upload",
            file_name: file.originalname,
            file_size: file.size,
            file_type: file.mimetype,
          },
        },
        req
      );

      return res.status(200).json({
        message: "Profile image updated successfully!",
        user: updatedUser,
        temporaryUrl,
      });
    } catch (error: any) {
      logger.error("Error updating profile image:", error);
      return res.status(500).json({message: "Server Error."});
    }
  }

  /**
   * Remove the user’s profile image
   */
  static async deleteProfileImage(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;

      if (!userId) {
        return res.status(401).json({ message: "User not authenticated" });
      }

      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: { image: true },
      });

      if (!user?.image) {
        return res.status(404).json({ message: "No profile image found." });
      }

      // Delete from S3
      const key = `users/${userId}/profile_image/${user.image}`;
      await s3Client.send(
        new DeleteObjectCommand({
          Bucket: process.env.AWS_S3_BUCKET,
          Key: key,
        })
      );

      // Update database
      await prisma.user.update({
        where: { id: Number(userId) },
        data: { image: null },
      });

      logger.info(`🧹 Image removed from S3: ${key}`);

      // Audit log
      await AuditService.store(
        "profile_image_removed",
        { id: String(userId), model: "User" },
        {
          old_values: { image: user.image },
          new_values: null,
          context: {
            action: "Profile image removal"
          },
        },
        req
      );

      return res.status(200).json({ message: "Profile image removed successfully!" });
    } catch (error: any) {
      logger.error("Error removing profile image:", error);
      return res.status(500).json({message: "Server Error."});
    }
  }
}