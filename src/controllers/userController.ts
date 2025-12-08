/**
 * ===========================================================
 * 📁 File: src/controllers/userController.ts
 * -----------------------------------------------------------
 * Handles user registration, verification, initialization, 
 * auditing, and notification dispatch.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../config/db";
import { JwtService } from "../services/jwtService";
import bcrypt from "bcrypt";
import { VerificationService } from "../services/verificationService";
import logger from "../utils/logger";
import { AuditService } from "../services/auditService";
import { UserBootstrapService } from "../services/userBootstrapService";
import { NotificationDispatcher } from "../notifications/notificationDispatcher";
import { OperationVerificationTypes } from "../jsonSchemas/operationVerificationTypes.schema";
import { UserStatus } from "@prisma/client";
import { TrustedDeviceService } from "../services/TrustedDeviceService";
import { publishEvent } from "../events/rabbitmq";

/**
 * Store → Create New User
 */
export const store = async (req: Request, res: Response) => {
  try {
    const { name, type, identifier, password } = req.body;

    // Verify/create verification
    const verified = await VerificationService.handleVerification(
      identifier, 
      OperationVerificationTypes.USER_CREATE, 
      type, 
      req, 
      res
    );
    
    if (!verified.success) {
      const { status, message, code } = verified.response;
      return res.status(status).json({ message, code });
    }

    // If already verified → proceed

    const hashedPassword = await bcrypt.hash(password, 10);

    // Create the user record
    const user = await prisma.user.create({
      data: {
        name,
        password: hashedPassword,
        status: UserStatus.ACTIVE,
      },
    });

    // Create the primary login identifier (email, sms, or username)
    await prisma.loginIdentifier.create({
      data: {
        user_id: user.id,
        type,
        value: identifier,
        verified_at: new Date(),
      },
    });

    logger.info(`[UserController] User created: ${identifier}`);
    
    await publishEvent("user.events", "user.created", {
      auth_user_id: user.id,
      name: user.name,
      identifier,
      type,
      created_at: new Date().toISOString(),
    });

    // Audit log for account creation
    await AuditService.store(
      "account_created",
      { id: String(user.id), model: "User" },
      {
        new_values: {
          name,
          identifier,
          type,
        },
        context: {
          info: "Account created successfully",
          attempted_identifier: identifier,
        },
      },
      req
    );

    // Create JWT token (no internal expiration)
    const token = await JwtService.sign({ userId: Number(user.id), identifier, type }, req);

    // Initialize user security and preferences data
    await UserBootstrapService.initializeAll(BigInt(user.id));

    // Save device automatically
    await TrustedDeviceService.registerDevice(user.id, req);

    // Prepare notification payload for successful account creation
    const notificationPayload = {
            typeName: type,
            operation: OperationVerificationTypes.USER_CREATED,
            value: identifier,
            code: null,
            userName: user.name
    };
    
    // Send actual notification message
    await NotificationDispatcher.sendNotification(notificationPayload);

    // Return success response with token and user info
    return res.status(201).json({
      message: "User created successfully.",
      token,
      user: { 
        id: user.id,
        name: user.name,
        identifier,
        type,
      },
    });

  } catch (error) {
    // Handle unexpected server errors
    logger.error("Error creating account:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

/**
 * Delete → Disabled (for now)
*/
export const destroy = async (req: Request, res: Response) => {
  logger.info("Account can not be deleted");
  return res.status(405).json({
    message: "Delete operation not allowed for users",
  });
};