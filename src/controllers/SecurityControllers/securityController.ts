/**
 * ===========================================================
 * 📁 File: src/controllers/SecurityControllers/securityController.ts
 * -----------------------------------------------------------
 * Handles retrieval of all user security settings.
 *
 * Features:
 *  - GET /api/security                 → returns everything
 *  - GET /api/security?resource=mfa    → returns MFA section
 *  - GET /api/security?resource=mfa&type=sms → specific provider
 *  - GET /api/security?resource=auth_verification
 *
 *  JSON fields are normalized using deepUpdate() and the
 *  official schema defaults in UserSecurityDefaults.
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import logger from "../../utils/logger";
import { deepUpdate } from "../../utils/jsonTools/deepUpdate";
import { UserSecurityDefaults } from "../../jsonSchemas/userSecurity.schema";

export class securityController {

  /* ======================================================
   * RESOURCE METHODS
   * Cada método retorna a resposta completa e formatada
   * ====================================================== */

  static getMfa(security: any, type?: string) {
    const raw =
      typeof security.multi_fa === "string"
        ? JSON.parse(security.multi_fa)
        : security.multi_fa;

    const mfa = deepUpdate(UserSecurityDefaults.multi_fa, raw || {});

    if (mfa?.google_auth?.multi_fa_secret) {
      delete mfa.google_auth.multi_fa_secret;
    }

    if (type) {
      const section = mfa[type];
      if (!section) {
        return { statusCode: 404, body: { message: `MFA provider '${type}' not found.` } };
      }
      return {
        statusCode: 200,
        body: {
          resource: "mfa",
          provider: type,
          data: section
        }
      };
    }

    return {
      statusCode: 200,
      body: {
        resource: "mfa",
        data: mfa
      }
    };
  }

  static getAuthVerification(security: any, type?: string) {
    const raw =
      typeof security.auth_verification === "string"
        ? JSON.parse(security.auth_verification)
        : security.auth_verification;

    const auth = deepUpdate(UserSecurityDefaults.auth_verification, raw || {});

    if (type) {
      const section = auth[type];
      if (!section) {
        return { statusCode: 404, body: { message: `Auth_verification '${type}' not found.` } };
      }
      return {
        statusCode: 200,
        body: {
          resource: "auth_verification",
          section: type,
          data: section
        }
      };
    }

    return {
      statusCode: 200,
      body: {
        resource: "auth_verification",
        data: auth
      }
    };
  }

  static getDevices(security: any, deviceId?: string) {
    const raw =
      typeof security.trusted_devices === "string"
        ? JSON.parse(security.trusted_devices)
        : security.trusted_devices || {};

    if (deviceId) {
      const item = raw[deviceId];

      if (!item) {
        return {
          statusCode: 404,
          body: { message: `Device '${deviceId}' not found.` }
        };
      }

      return {
        statusCode: 200,
        body: {
          resource: "devices",
          device_id: deviceId,
          data: { device_id: deviceId, ...item }
        }
      };
    }

    const devices = Object.keys(raw).map(id => ({ device_id: id, ...raw[id] }));

    return {
      statusCode: 200,
      body: {
        resource: "devices",
        count: devices.length,
        data: devices
      }
    };
  }

  static getAlerts() {
    return {
      statusCode: 200,
      body: {
        resource: "alerts",
        data: []
      }
    };
  }

  static getAll(security: any) {
    return {
      statusCode: 200,
      body: {
        resource: "all",
        data: {
          mfa: this.getMfa(security).body.data,
          auth_verification: this.getAuthVerification(security).body.data,
          devices: this.getDevices(security).body.data,
          alerts: this.getAlerts().body.data
        }
      }
    };
  }

  /* ======================================================
   * INDEX (ENXUTO)
   * ====================================================== */

  static async index(req: Request, res: Response) {
    try {
      const userId = Number((req as any).user?.id);
      if (!userId) return res.status(401).json({ message: "Unauthorized." });

      const { resource, type } = req.query;

      const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId }
      });

      if (!security)
        return res.status(404).json({ message: "User security not found." });

      // Never use "this" → use class reference
      const methods: Record<string, Function> = {
        mfa: securityController.getMfa,
        auth_verification: securityController.getAuthVerification,
        devices: securityController.getDevices,
        alerts: securityController.getAlerts,
      };

      if (resource) {
        const selected = methods[String(resource)];

        if (!selected) {
          return res.status(400).json({
            message: `Unknown security resource '${resource}'.`
          });
        }

        const response = selected(security, type as string);
        return res.status(response.statusCode).json(response.body);
      }

      const response = securityController.getAll(security);
      return res.status(response.statusCode).json(response.body);

    } catch (e) {
      logger.error(e);
      return res.status(500).json({ message: "Server Error." });
    }
  }
}