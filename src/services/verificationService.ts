// src/services/verificationService.ts

import prisma from "../config/db";
import { addMinutes } from "date-fns";
import crypto from "crypto";
import logger from "../utils/logger";
import { resolveUserName } from "../utils";
import { VerificationStatus, UserStatus, IdentifierType, VerificationProgressStatus } from "@prisma/client";
import { Response, Request } from "express";
import { NotificationDispatcher } from "../notifications/notificationDispatcher";
import { VerificationProgressController } from "../controllers/SecurityControllers/verificationProgressController";
import { publishEvent } from "../events/rabbitmq"; 

/**
 * Serviço responsável por gerar e gerenciar verificações (email, telefone, etc.)
*/
export class VerificationService {

  // Variáveis de configuração
  static MAX_ATTEMPTS = 3;
  static MAX_RESENDS = 2;

  /**
   * Gera um código de verificação aleatório numérico.
   *
   * @param length Número de dígitos do código (padrão: 6)
   * @return string
   */
  static generateCode(length = 6): string {
    const min = Math.pow(10, length - 1);
    const max = Math.pow(10, length) - 1;
    return crypto.randomInt(min, max + 1).toString();
  }
  
  /**
   * Verifica se já existe uma verificação concluída
   * ou cria uma nova e retorna a resposta pronta.
   */
  static async handleVerification(
    identifier: string,
    operation: string,
    typeName: string,
    req: Request,
    res: Response
  ): Promise<{ success: boolean; response: any }> {
    try {
      const verified = await this.ensureVerification(identifier, operation, typeName);
      if (verified) {
        return { success: true, response: null };
      }

      //if (operation === "user:create") {
        const created = await this.createVerification(null, identifier, operation, typeName, req);

        if (created) {

          const lastCode = await prisma.verification.findFirst({
            where: {identifier: identifier, status: "PENDING", expiresAt: { gt: new Date() }}, orderBy: { createdAt: "desc" },
            select: { code: true },
          });

          return {
            success: false,
            response: {
              status: 202,
              message: `Verification code sent to: ${identifier}`,
              code: lastCode?.code
            },
          };
        }
      //}

      return {
        success: false,
        response: {
          status: 500,
          message: "Internal Error Server",
        },
      };
    } catch (error: any) {
      logger.error(`[VerificationService] Erro em handleVerification: ${error.message}`);
      return {
        success: false,
        response: {
          status: 500,
          message: "Erro interno do servidor",
        },
      };
    }
  }

    /**
   * 🔍 Verifica se já existe uma verificação ativa (pendente e não expirada)
   *
   * @param identifier Valor a ser verificado (e-mail, telefone, etc.)
   * @param operation Nome da operação (ex: "user:create", "password:reset")
   * @param typeName Tipo de verificação (ex: "Email", "Sms")
   * @returns boolean → true se existir uma verificação ativa
   */
  static async hasActiveVerification(
    identifier: string,
    operation: string,
    typeName: string
  ): Promise<boolean> {
    try {
      // 🔎 Busca se já existe uma verificação ativa
      const activeVerification = await prisma.verification.findFirst({
        where: {
          identifier,
          operation,
          status: "PENDING",
          expiresAt: { gt: new Date() },
          type: { name: typeName },
        },
        include: {
          type: true,
        },
      });

      if (!activeVerification) {
        logger.info(`[VerificationService] Nenhuma verificação ativa para ${identifier} (${operation}, ${typeName})`);   
        return false;
      } 
       
      logger.info(`[VerificationService] Verificação ativa encontrada para ${identifier} (${operation}, ${typeName})`);
      return true;
    } catch (error: any) {
      logger.error(
        `[VerificationService] Erro ao verificar verificação ativa: ${error.message}`
      );
      return false;
    }
  }

  /**
   * Cria um novo registro de verificação.
   * 
   * @param identifier Valor a ser verificado (e-mail, telefone, etc.)
   * @param operation Tipo de operação (ex: 'user:store', 'user:update')
   * @param typeName Tipo de verificação (ex: 'Email', 'Sms')
   * @param data Dados adicionais em formato JSON (armazenados no campo "data")
   * @returns Promise<boolean>
   */
  static async createVerification(
    user_id: bigint | null,
    identifier: string,
    operation: string,
    typeName: string,
    req: any
  ): Promise<boolean> {
    try {
      // 🔍 Verifica se o tipo de verificação existe
      const type = await prisma.verificationType.findUnique({
        where: { name: typeName },
      });

      if (!type) {
        logger.error(`[VerificationService] Tipo de verificação inválido: ${typeName}`);
        return false;
      }

      // 🧹 Remove verificações pendentes anteriores
      const deleted = await prisma.verification.deleteMany({
        where: {identifier, status: VerificationStatus.PENDING},
      });

      if (deleted.count > 0) {
        logger.info(`[VerificationService] Removidas ${deleted.count} verificações pendentes anteriores para ${identifier}`);
      }

      // 🔢 Gera código e define expiração
      const code = this.generateCode();
      const expiresAt = addMinutes(new Date(), 15); // expira em 15 min

      // 🔧 Prepara dados e payload
      const bodyData =
        req.body && (Array.isArray(req.body) || typeof req.body === "object")
          ? req.body
          : {};

      // 🗃️ Cria o registro de verificação
      const data_verification = await prisma.verification.create({
        data: {
          verificationTypeId: type.id,
          user_id: user_id,
          operation,
          identifier,
          data: bodyData, // 👈 dados de negócio (ex: { name, email, password })
          code,
          expiresAt,
          status: VerificationStatus.PENDING,
        },
        include: { type: true }, 
      });

      const userName = req.body.name || await resolveUserName(identifier);

      const notificationPayload = {
        typeName: data_verification.type.name,
        operation: data_verification.operation,
        identifier: data_verification.identifier,
        code: data_verification.code,
        userName: userName
      };

      // 📨 Envia a notificação real com o código
      //await NotificationDispatcher.sendNotification(notificationPayload);
      await publishEvent("notifications", "send." + typeName.toLowerCase(), notificationPayload);

      logger.info(`[VerificationService] Nova verificação criada para ${identifier} (${typeName})`);
      logger.info(`[VerificationService] Código: ${code}`);

      return true;

    } catch (error: any) {
      logger.error(`[VerificationService] Erro ao criar verificação: ${error.message}`);
      return false;
    }
  }

  /**
   * Verifica se o valor (ex: e-mail) já possui uma verificação válida e confirmada.
   *
   * @param identifier - valor a ser verificado (ex: email)
   * @param operation - operação associada (ex: "user:create", "password:reset")
   * @param typeName - tipo de verificação (ex: "Email", "SMS", etc.)
   * @returns boolean → true se já verificado, false caso contrário
   */
  static async ensureVerification(
    identifier: string,
    operation: string,
    typeName: string
  ): Promise<boolean> {
    try {
      // 🔍 Busca a verificação mais recente para o valor + operação
      const verification = await prisma.verification.findFirst({
        where: {
          identifier,
          operation,
          status: VerificationStatus.VERIFIED, // só conta se estiver VERIFICADO
          expiresAt: { gt: new Date() }, // 👈 garante que ainda não expirou
        },
        orderBy: { updatedAt: "desc" },
        include: {
          type: true, // inclui relação com VerificationType, caso queira validar nome
        },
      });

      // 🚫 Não existe verificação ou tipo não corresponde
      if (!verification || verification.type.name !== typeName) {
        logger.info(
          `[VerificationService] Nenhuma verificação válida encontrada para ${identifier} - (${operation})`
        );
        return false;
      }

      // 🧹 Remove verificações Activas anteriores
      const deleted = await prisma.verification.deleteMany({
        where: {identifier, status: VerificationStatus.VERIFIED},
      });

      // ✅ Verificação confirmada e tipo correto
      logger.info(
        `[VerificationService] Verificação confirmada para ${identifier} (${operation})`
      );
      return true;
    } catch (error) {
      logger.error(`[VerificationService] Erro ao verificar status: ${error}`);
      return false;
    }
  }

  /**
   * Verifica o código de verificação informado.
   * 
   * @param identifier Valor associado (ex: e-mail)
   * @param code Código informado pelo usuário
   * @returns {Promise<"verified" | "expired" | "invalid" | "failed">}
   */
  static async verifyCode(identifier: string, code: string): Promise<any> {
    try {
      const verification = await prisma.verification.findFirst({
        where: {
          identifier,
          status: { notIn: [VerificationStatus.EXPIRED, VerificationStatus.VERIFIED, VerificationStatus.FAILED] },
        },
        include: {
          type: true, // 👈 inclui a relação com VerificationType
        },
        orderBy: { createdAt: "desc" },
      });

      if (!verification) {
        //return "invalid";
        return { success: false, status: "invalid"};
      }

      // ⏰ Verifica expiração
      if (verification.expiresAt < new Date()) {
        await prisma.verification.update({
          where: { id: verification.id },
          data: { status: VerificationStatus.EXPIRED },
        });
        //return "expired";
        return { success: false, status: "expired"};
      }

      // 🚫 Verifica tentativas
      if (verification.attempts >= this.MAX_ATTEMPTS) {
        await prisma.verification.update({
          where: { id: verification.id },
          data: { status: VerificationStatus.FAILED },
        });
        //return "attempts_exceeded";
        return { success: false, status: "attempts_exceeded"};
      }

      // ✅ Verifica código
      if (verification.code === code) {
        await prisma.verification.update({
          where: { id: verification.id },
          data: { status: VerificationStatus.VERIFIED, verifiedAt: new Date() },
        });

        // Verifica se existe uma verificação Progressiva e actualiza Estado
        await VerificationProgressController.updateStepProgress(
          verification.user_id, verification.operation, verification.type.name
        );

        // ✅ Retorna a resposta da requisição interna (ex: criação do usuário)
        return {
          success: true,
          status: "verified",
          message: verification.type.name+" verified"
        };
      }

      // ❌ Incrementa tentativa se código errado
      await prisma.verification.update({
        where: { id: verification.id },
        data: { attempts: { increment: 1 } },
      });

      return { success: false, status: "invalid"};
    } catch (error: any) {
      logger.error(`[VerificationService] Erro ao verificar código: ${error.message}`, error.stack);
      return { success: false, status: "error_server"};
    }
  }

  /**
   * 
   * @param identifier Valor associado (ex: e-mail)
   * @returns 
   */
  static async resendCode(identifier: string) {
  try {
      if (!identifier) return "not_found";

      const verification = await prisma.verification.findFirst({
        where: {
          identifier: identifier,
          status: VerificationStatus.PENDING,
          expiresAt: { gt: new Date() }, // 👈 ainda válido
        },
        orderBy: { createdAt: "desc" },
        include: { type: true }, 
      });

      if (!verification) return "not_found";

      // 🚫 Verifica limite de reenvios
      if (verification.resendsAsked >= this.MAX_RESENDS) {
        return "limit_exceeded";
      }

      // 🔁 Apenas reenvia o mesmo código e estende validade
      const newExpiresAt = addMinutes(new Date(), 15);

      await prisma.verification.update({
        where: { id: verification.id },
        data: {
          expiresAt: newExpiresAt, // nova validade
          resendsAsked: { increment: 1 }, // registra o reenvio
        },
      });

      logger.info(
        `[VerificationService] Código reenviado (mesmo código) para ${identifier}: ${verification.code}`
      );

      // 🔠 Resolve o nome (se aplicável)
      const userName = await resolveUserName(verification.identifier);

      const notificationPayload = {
        typeName: verification.type.name,
        operation: verification.operation,
        identifier: verification.identifier,
        code: verification.code,
        userName: userName
      };

      // 📨 Envia a notificação real com o código
      //await NotificationDispatcher.sendNotification(notificationPayload);
      await publishEvent("notifications", "send." + verification.type.name.toLowerCase(), notificationPayload);

      return "resent";
    } catch (error: any) {
      logger.error(`[VerificationService] Erro ao reenviar código: ${error.message}`);
      return "error";
    }
  }

  /**
   * 🧠 Verifica um código TOTP (Time-based One-Time Password)
   * 
   * Compatível com Google Authenticator, Microsoft Authenticator, Authy, etc.
   *
   * @param secret - Chave secreta em base32 (ex: armazenada no banco)
   * @param token - Código TOTP informado pelo usuário (6 dígitos)
   * @param window - Margem de tempo aceitável (padrão: 1)
   * @returns boolean → true se válido, false se inválido
   */
    static verifyTotpCode(secret: string, token: string, window: number = 1): boolean {
      try {
        if (!secret || !token) return false;

        // 🔐 Valida o código usando o padrão RFC 6238 (TOTP)
        const speakeasy = require("speakeasy");
        const verified = speakeasy.totp.verify({
          secret,
          encoding: "base32",
          token,
          window,
        });

        return verified;
      } catch (error: any) {
        logger.error(`[VerificationService] Erro ao validar TOTP: ${error.message}`);
        return false;
      }
    }

}