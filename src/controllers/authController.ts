/**
 * ===========================================================
 * 📁 File: src/controllers/authController.ts
 * -----------------------------------------------------------
 * Controller responsible for handling authentication logic.
 * Includes:
 *  - User login and JWT token generation
 *  - Listing active user sessions
 *  - Logging out the current session
 *  - Logging out all user sessions globally
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../config/db";
import bcrypt from "bcrypt";
import { JwtService } from "../services/jwtService";
import { AccessTokenService } from "../services/accessTokenService";
import { AuditService } from "../services/auditService";
import { VerificationProgressService } from "../services/verificationProgressService";
import { TrustedDeviceService } from "../services/TrustedDeviceService";
import logger from "../utils/logger";
import { UserStatus } from "@prisma/client";
import { checkLoginAttempt } from "../utils/loginAttempts/checkLoginAttempt";
import { checkUserStatus } from "../utils/helpers";

/**
 * Login → user authentication
 */
export const login = async (req: Request, res: Response) => {
  try {
    const { identifier, password } = req.body;

    // Look up identifier (email, sms or username)
    const loginIdentifier = await prisma.loginIdentifier.findUnique({
      where: { value: identifier },
      include: { user: true },
    });
    
    if (!loginIdentifier || !loginIdentifier.user || !loginIdentifier.verified_at) {
      logger.warn(`[Auth] Identifier not found: ${identifier}`);
      return res.status(404).json({ error: "Identifier Not Found." });
    }

    const user = loginIdentifier.user;
    const userAgent = req.headers["user-agent"] || "unknown";

    // Check User Status
    const statusCheck = checkUserStatus(user.status);
    if (statusCheck !== true) {
        return res.status(statusCheck.statusCode).json(statusCheck.body);
    }

    const attemptResult = await checkLoginAttempt(loginIdentifier.type, identifier, userAgent, BigInt(loginIdentifier.user.id));

    // Check account status
    if (user.status !== UserStatus.ACTIVE) {
        logger.info(`[Auth] Inactive account attempted login: user_id=${user.id}`);
        return res.status(403).json({ error: "User account is not active." });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
    
    // 
    if (attemptResult.status === "exceeded") {
      // Block device after exeeded
      await TrustedDeviceService.registerDevice(BigInt(loginIdentifier.user.id), req, "blocked");

      logger.warn(`[Auth] Too many failed attempts. Device blocked for identifier=${identifier}`);
      logger.warn(`[Auth] attemptResult=${attemptResult}`);
      logger.warn(`[Auth] device_id =${TrustedDeviceService.generateDeviceId(req)}`);
      return res.status(423).json({message: "Too many failed attempts. Device blocked."});
    }
    
      logger.warn(`[Auth] Invalid password for user_id=${user.id}`);
      return res.status(401).json({ error: "Invalid credentials." });
    }

    // MFA check before login
    const verificationResult = await VerificationProgressService.handleVerification(
      BigInt(user.id),
      "user:login",
      "login_mfa"
    );

    if (verificationResult !== true) {
        // Otherwise, return the same response from the service
        logger.info(`[Auth] MFA/verification required for user_id=${user.id}`);
        return res.status(verificationResult.statusCode).json(verificationResult.body);
    }

    // If true, continue login flow

    // Trusted-device check after MFA
    const untrustedDevice = await TrustedDeviceService.isRecognized(BigInt(user.id), req);

    if (untrustedDevice !== true) {
        // Otherwise, return the same response from the service
        logger.info(`[Device] Untrusted device detected for user_id=${user.id}`);
        return res.status(untrustedDevice.statusCode).json(untrustedDevice.body);
    }

    // If true, continue login flow

    // Generate JWT token
    const token = await JwtService.sign({ userId: Number(user.id), email: loginIdentifier.value }, req);

    // Audit → Login event
    await AuditService.store(
      "user:login",
      { id: String(user.id), model: "User" },
      {
        new_values: null,
        context: {
          action: "User Login",
          ip: req.ip,
          user_agent: req.headers["user-agent"],
          identifier_type: loginIdentifier.type,
          identifier_value: loginIdentifier.value,
        },
      },
      req
    );
    
    return res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: Number(user.id),
        name: user.name,
        identifiers: [
          {
            type: loginIdentifier.type,
            value: loginIdentifier.value,
            verified_at: loginIdentifier.verified_at,
          },
        ],
      },
    });
  } catch (error: any) {
    logger.error("[Auth] Login error", { error: error });
    return res.status(500).json({ message: "Server Error" });
  }
};

/**
 * List all active sessions
*/
export const listSessions = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: "User not authenticated" });

    const sessions = await prisma.accessToken.findMany({
      where: { user_id: BigInt(userId), revoked: false },
      select: {
        token_id: true,
        ip_address: true,
        user_agent: true,
        created_at: true,
        expires_at: true,
        last_refreshed: true,
      },
      orderBy: { created_at: "desc" },
    });

    return res.status(200).json({
      message: "All Sessions actived found.",
      count: sessions.length,
      sessions,
    });
  } catch (error: any) {
    logger.error("Error listing sessions:", error);
    return res.status(500).json({ message: "Server Error"});
  }
};

/**
 * 🚪 Logout → Logout current session
*/
export const logout = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const tokenJti = (req as any).tokenJti;

    if (!tokenJti || !user?.id) {
      return res.status(403).json({
        message: "Missing token identifier or user context.",
      });
    }

    if (!user?.id) {
      return res.status(403).json({
        message: "Invalid user context. User ID missing.",
      });
    }

    // Revoke current token
    await AccessTokenService.revokeToken(tokenJti);

    // Audit logout event
    await AuditService.store(
      "logout",
      { id: String(user.id), model: "User" },
      {
        old_values: null,
        new_values: null,
        context: {
          action: "Logout",
          token_id: tokenJti,
          ip: req.ip,
          user_agent: req.headers["user-agent"],
        },
      },
      req
    );

    return res.status(200).json({message: "Logout successful. Session terminated."});
  } catch (error: any) {
    logger.error("Logout error:", error);
    return res.status(500).json({message: "Server Error"});
  }
};

/**
 * 🚫 Logout global → end all sessions
*/
export const logoutAll = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    if (!user?.id) {
      return res.status(403).json({
        message: "Invalid user context. User ID missing.",
      });
    }

    // Terminate all user sessions
    await AccessTokenService.endSession(user.id);

    // Log the action in audit trail
    await AuditService.store(
      "logout_all",
      { id: String(user.id), model: "User" },
      {
        old_values: null,
        new_values: null,
        context: {
          action: "Logout All Sessions",
          ip: req.ip,
          user_agent: req.headers["user-agent"],
        },
      },
      req
    );

    return res.status(200).json({
      message: "All sessions have been successfully terminated.",
    });
  } catch (error: any) {
    logger.error("LogoutAll error:", error);
    return res.status(500).json({message: "An unexpected error occurred while logging out all sessions."});
  }
};