/**
 * ===========================================================
 * 📁 File: src/controllers/UserControllers/userPreferencesController.ts
 * -----------------------------------------------------------
 * Controller responsible for managing user preferences.
 * Controlador responsável por gerenciar as preferências do usuário.
 * Includes:
 *  - Updating user preference data
 *    (Atualização das preferências do usuário)
 *  - Retrieving current preferences
 *    (Consulta das preferências atuais)
 * ===========================================================
*/
import { Request, Response } from "express";
import prisma from "../../config/db";
import { AuditService } from "../../services/auditService";
import logger from "../../utils/logger";
import { jsonPatch, getJsonPatchPaths } from "../../utils/jsonTools";

export class UserPreferencesController {
  
  /**
   * Updates user preferences
  */
  static async update(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated." });
      }

      const data = req.body;

      // Fetch current preferences
      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: { user_preferences: true },
      });

      const oldValues = typeof user?.user_preferences === "object" && user?.user_preferences !== null
                        ? user.user_preferences
                        : {};

      // 🔍 Compute PATCH operations (field-level updates)
      const patches = getJsonPatchPaths(oldValues, data);

      // 🚫 Nothing changed
      if (patches.length === 0) {
        logger.info(
          `No changes detected in user preferences (user_id=${userId}).`
        );
        return res.status(304).json();
      }

      // Aqui vais consultar se notifications.type já está verificado, se não estiver, retorna erro, se estiver, segue o fluxo
      // Esta verificação só deve acontecer se type vier para mudar para true
      // 🔍 Validar notificações (apenas se ativar)
      const notifCheck = await UserPreferencesController.validateNotificationActivation(
        Number(userId),
        patches
      );

      if (notifCheck && notifCheck.allowed === false) {
        return res.json({ error: notifCheck.error });
      }

      // 🛠 Apply each JSON patch using jsonb_set()
      for (const p of patches) {
        await jsonPatch(
          "users",                // table name
          Number(userId),         // user id
          "user_preferences",     // JSONB column
          p.path,                 // ex: "notifications.sms"
          p.new_value             // new value
        );
      }

      // Fetch updated preferences
      const updated = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: { user_preferences: true },
      });

      // 📝 Audit Log (only changed fields)
      await AuditService.store(
        "user_preferences_updated",
        { id: userId, model: "User" },
        {
          old_values: Object.fromEntries(patches.map(p => [p.path, p.old_value])),
          new_values: Object.fromEntries(patches.map(p => [p.path, p.new_value])),
          context: {
            info: "User preferences updated via partial JSON patch"
          }
        },
        req
      );

      return res.status(200).json({
        message: "User preferences successfully updated.",
        preferences: updated?.user_preferences ?? {}
      });
    } catch (error: any) {
      logger.error("Error updating user preferences:", error);
      return res.status(500).json({message: "Server Error."});
    }
  }

  /**
   * Returns current user preferences
   */
  static async show(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({ message: "User not authenticated." });
      }

      const user = await prisma.user.findUnique({
        where: { id: Number(userId) },
        select: { user_preferences: true },
      });

      return res.status(200).json({
        preferences: user?.user_preferences ?? {},
      });
    } catch (error: any) {
      logger.error("Error updating preferences:", error);
      return res.status(500).json({message: "Server Error."});
    }
  }

  /**
   * ===========================================================
   * 🔐 validateNotificationActivation (Método interno)
   * -----------------------------------------------------------
   * Verifica se o usuário pode ativar:
   *   • notifications.email → requer email verificado
   *   • notifications.sms   → requer sms verificado
   *
   * Só verifica quando new_value = true.
   * ===========================================================
   */
  static async validateNotificationActivation(
    userId: number | bigint,
    patches: Array<{ path: string; new_value: any; old_value: any }>
  ) {
    for (const p of patches) {
      if (!p.path.startsWith("notifications.")) continue;

      // Só validar ativação
      if (p.new_value !== true) continue;

      const notifType = p.path.split(".")[1]; // email | sms
      const requiredMethod = notifType === "email" ? "email" : "sms";

      const method = await prisma.userVerificationMethod.findUnique({
        where: {
          user_id_type: {
            user_id: BigInt(userId),
            type: requiredMethod,
          },
        },
        select: { status: true },
      });

      if (!method || method.status !== true) {
        return {
          allowed: false,
          error: {
            field: `notifications.${notifType}`,
            key: "method_verification_required",
            message: `You must add and verify your ${requiredMethod} before enabling ${notifType} notifications.`,
          },
        };
      }
    }

    return { allowed: true };
  }
}