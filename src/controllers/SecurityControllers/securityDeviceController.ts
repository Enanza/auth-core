import { Request, Response } from "express";
import prisma from "../../config/db";
import { TrustedDeviceService } from "../../services/TrustedDeviceService";
import logger from "../../utils/logger";

export class SecurityDeviceController {
  static async remove(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      const { deviceId } = req.params;

      if (!userId) {
        return res.status(401).json({ message: "Unauthorized." });
      }

      // Device atual
      const currentDevice = TrustedDeviceService.generateDeviceId(req);

      if (currentDevice === deviceId) {
        return res.status(403).json({
          message: "You cannot remove the device currently in use.",
        });
      }

      const security = await prisma.userSecurity.findUnique({
        where: { user_id: BigInt(userId) },
        select: { trusted_devices: true },
      });

      if (!security) {
        return res.status(404).json({ message: "Security data not found." });
      }

      const devices =
        typeof security.trusted_devices === "string"
          ? JSON.parse(security.trusted_devices)
          : security.trusted_devices || {};

      if (!devices[deviceId]) {
        return res
          .status(404)
          .json({ message: "Device not found or already removed." });
      }

      delete devices[deviceId];

      await prisma.userSecurity.update({
        where: { user_id: BigInt(userId) },
        data: { trusted_devices: devices },
      });

      logger.info(
        `TrustedDevice removed: user_id=${userId}, removed=${deviceId}`
      );

      return res.status(200).json({
        message: "Device removed successfully.",
        removed: deviceId,
      });
    } catch (error) {
      logger.error("Error removing device:", error);
      return res.status(500).json({ message: "Server error." });
    }
  }
}