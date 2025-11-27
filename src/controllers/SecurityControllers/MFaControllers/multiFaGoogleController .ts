import { Request, Response } from "express";
import prisma from "../../../config/db";
import speakeasy from "speakeasy";
import qrcode from "qrcode";
import { AuditService } from "../../../services/auditService";

export class multiFaGoogleController {
  /**
   * 🚀 Inicia o setup do Google Authenticator
   */
  static async initiate(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized: user not authenticated." });
      }

      const secret = speakeasy.generateSecret({
        name: `Enanza Auth`,
        length: 20,
      });

      const qrCode = await qrcode.toDataURL(secret.otpauth_url!);

      const existing = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
      });

      // 🔍 Verifica se já existe uma configuração Google MFA ativa
      if (
        existing?.multi_fa &&
        typeof existing.multi_fa === "object" &&
        (existing.multi_fa as any).google_auth?.multi_fa_verified
      ) {
        return res.status(400).json({
          error: "Google MFA is already active. Disable it before initiating a new one.",
        });
      }

      const existingTwoFa =
        existing?.multi_fa && typeof existing.multi_fa === "object"
          ? (existing.multi_fa as Record<string, any>)
          : {};

      await prisma.userSecurity.upsert({
        where: { user_id: userId },
        update: {
          multi_fa: {
            ...existingTwoFa,
            google_auth: {
              multi_fa_secret: secret.base32,
              multi_fa_verified: false,
              last_multi_fa_verified: null,
              status: false,
            },
          },
        },
        create: {
          user_id: userId,
          multi_fa: {
            google_auth: {
              multi_fa_secret: secret.base32,
              multi_fa_verified: false,
              last_multi_fa_verified: null,
              status: false,
            },
          },
        },
      });

      await AuditService.store(
        "multi_fa_initiated",
        { id: String(userId), model: "UserSecurity" },
        {
          new_values: { provider: "google_auth" },
          context: { action: "Setup initiated for Google Authenticator" },
        },
        req
      );

      return res.status(200).json({
        message: "MFA setup initiated successfully.",
        qrCode,
        secret: secret.base32,
      });
    } catch (error: any) {
      console.error("Erro ao iniciar MFA:", error);
      return res.status(500).json({
        error: "Erro ao iniciar autenticação MFA.",
        details: error,
      });
    }
  }

  /**
   * ✅ Verifica o código TOTP fornecido pelo usuário
   */
  static async verify(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) return res.status(401).json({ error: "Unauthorized." });

      const token = req.body.code;
      if (!token) {
        return res.status(400).json({ error: "The field 'code' is required." });
      }

      const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
      });

      let multiFaObj: Record<string, any> = {};
      if (security?.multi_fa) {
        if (typeof security.multi_fa === "string") {
          try {
            multiFaObj = JSON.parse(security.multi_fa);
          } catch {
            multiFaObj = {};
          }
        } else if (typeof security.multi_fa === "object") {
          multiFaObj = security.multi_fa as Record<string, any>;
        }
      }

      const googleAuth = multiFaObj?.google_auth || {};
      const secret = googleAuth.multi_fa_secret ?? null;
      const attempts = googleAuth.attempts ?? 0;

      // ⚠️ Novo trecho — valida se o módulo está configurado e ativo
      if (!googleAuth || googleAuth.status !== false) {
        return res.status(403).json({
          error: "Operation not allowed.",
        });
      }

      if (!secret) {
        return res.status(400).json({ error: "MFA not initialized." });
      }

      // 🔐 Verifica o código TOTP
      const verified = speakeasy.totp.verify({
        secret,
        encoding: "base32",
        token,
        window: 1,
      });

      // ❌ Caso falhe
      if (!verified) {
        const newAttempts = attempts + 1;

        if (newAttempts >= 3) {
          // ⚠️ Excedeu limite → reseta configuração
          const updatedTwoFa = { ...multiFaObj, google_auth: null };

          await prisma.userSecurity.update({
            where: { user_id: userId },
            data: { multi_fa: updatedTwoFa },
          });

          await AuditService.store(
            "multi_fa_reset_due_to_failed_attempts",
            { id: String(userId), model: "UserSecurity" },
            {
              old_values: { googleAuth },
              context: { action: "MFA setup reset after 2 failed verifications" },
            },
            req
          );

          return res.status(403).json({
            error:
              "You have entered an invalid code too many times. The MFA setup has been reset. Please initiate it again.",
          });
        }

        // 🧾 Atualiza contador (1ª tentativa errada)
        const updatedTwoFa = {
          ...multiFaObj,
          google_auth: { ...googleAuth, attempts: newAttempts },
        };

        await prisma.userSecurity.update({
          where: { user_id: userId },
          data: { multi_fa: updatedTwoFa },
        });

        await AuditService.store(
          "multi_fa_failed_attempt",
          { id: String(userId), model: "UserSecurity" },
          {
            new_values: { attempts: newAttempts },
            context: { action: "Invalid MFA verification attempt" },
          },
          req
        );

        return res.status(401).json({
          error: "Invalid verification code.",
          attempts_left: 3 - newAttempts,
        });
      }

      // ✅ Caso sucesso → remove campo `attempts` e confirma
      const { attempts: _, ...cleanedGoogleAuth } = googleAuth;

      const updatedMultiFa = {
        ...multiFaObj,
        google_auth: {
          ...cleanedGoogleAuth,
          multi_fa_verified: true,
          last_multi_fa_verified: new Date(),
          status: true,
        },
      };

      await prisma.userSecurity.update({
        where: { user_id: userId },
        data: { multi_fa: updatedMultiFa },
      });

      await AuditService.store(
        "multi_fa_verified",
        { id: String(userId), model: "UserSecurity" },
        {
          new_values: { verified: true },
          context: { action: "Google MFA verification success" },
        },
        req
      );

      return res.status(200).json({
        message: "MFA verified successfully.",
        verified: true,
      });
    } catch (error: any) {
      console.error("Erro ao verificar MFA:", error);
      return res.status(500).json({
        error: "Erro ao verificar autenticação MFA.",
        details: error,
      });
    }
  }

  /**
   * 📴 Desativa o Google MFA
   */
  /**
 * 📴 Desativa completamente o Google MFA (remove a configuração)
 */
  static async disable(req: Request, res: Response) {
    try {
      const userId = (req as any).user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized." });
      }

      const security = await prisma.userSecurity.findUnique({
        where: { user_id: userId },
        select: {
          multi_fa: true,
          auth_verification: true,
        },
      });

      if (!security) {
        return res.status(404).json({
          error: "User security record not found.",
        });
      }

      // ⚠️ 1️⃣ Verifica se o auth_verification.login_mfa.google_auth está ativo
      const authActive = await multiFaGoogleController.isAuthVerificationGoogleAuthActive(
        security.auth_verification as unknown as Record<string, any> | string | null
      );

      if (authActive) {
        return res.status(403).json({
          error:
            "Operation not allowed. Please disable 'Google Authenticator' from your security settings (auth_verification) before removing MFA.",
        });
      }

      // 🔍 Extrai a estrutura atual
      let multiFaObj: Record<string, any> = {};
      if (security.multi_fa) {
        if (typeof security.multi_fa === "string") {
          try {
            multiFaObj = JSON.parse(security.multi_fa);
          } catch {
            multiFaObj = {};
          }
        } else if (typeof security.multi_fa === "object") {
          multiFaObj = security.multi_fa as Record<string, any>;
        }
      }

      // ⚠️ Verifica se há MFA ativo
      const googleAuth = multiFaObj.google_auth;
      if (!googleAuth || !googleAuth.multi_fa_secret || googleAuth.status !== true) {
        return res.status(400).json({
          error: "No active Google Authenticator setup found to disable.",
        });
      }

      // 🔧 Define apenas o valor como false (não remove a chave)
      const updatedMultiFa = {
        ...multiFaObj,
        google_auth: false,
      };

      await prisma.userSecurity.update({
        where: { user_id: userId },
        data: { multi_fa: updatedMultiFa },
      });

      // 🧾 Auditoria
      await AuditService.store(
        "multi_fa_disabled",
        { id: String(userId), model: "UserSecurity" },
        {
          old_values: { google_auth: googleAuth },
          context: { action: "Google Authenticator configuration removed" },
        },
        req
      );

      return res.status(200).json({
        message: "Google Authenticator disabled and configuration removed successfully.",
        disabled: true,
      });
    } catch (error: any) {
      console.error("Erro ao desativar MFA:", error);
      return res.status(500).json({
        error: "Erro ao desativar autenticação MFA.",
        details: error,
      });
    }
  }

   /**
   * 🧠 Verifica se o Google Authenticator está ativo em auth_verification.login_mfa
   * @param authData string | Record<string, any>
   * @returns boolean
   */
  private static async isAuthVerificationGoogleAuthActive(
    authData: string | Record<string, any> | null | undefined
  ): Promise<boolean> {
    if (!authData) return false;

    let authVerification: Record<string, any> = {};

    if (typeof authData === "string") {
      try {
        authVerification = JSON.parse(authData);
      } catch {
        return false;
      }
    } else if (typeof authData === "object") {
      authVerification = authData;
    } else {
      return false;
    }

    const loginMfa = authVerification?.login_mfa || {};
    return loginMfa.google_auth === true;
  }
}