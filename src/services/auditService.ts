import prisma from "../config/db";
import { Prisma } from "@prisma/client";
import { Request } from "express";

export class AuditService {
  /**
   * 🧾 Cria uma nova entrada de auditoria.
   */
  static async store(
    event: string,
    auditable?: { id?: number | string; model?: string } | null, // 👈 mudou 'type' → 'model'
    data: {
      old_values?: Record<string, any> | null;
      new_values?: Record<string, any> | null;
      context?: Record<string, any> | null;
    } = {},
    req?: Request
  ) {
    const request = req ?? ({} as Request);
    const user = (request as any).user ?? null;

    const { old_values, new_values, context } = data;

    // ⚠️ Campos sensíveis que nunca devem ser logados
    const sensitiveKeys = [
      "password",
      "current_password",
      "new_password",
      "password_confirmation",
    ];

    const sanitize = (obj?: Record<string, any> | null) => {
      if (!obj || typeof obj !== "object") return obj;
      const clone = { ...obj };
      for (const key of sensitiveKeys) delete clone[key];
      return clone;
    };

    const cleanedOld = sanitize(old_values);
    const cleanedNew = sanitize(new_values);

    try {
      return await prisma.audit.create({
        data: {
          auditable_model: auditable?.model ?? null, // 👈 novo campo
          auditable_id: auditable?.id ? BigInt(auditable.id) : null,
          event,
          old_values: (cleanedOld ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          new_values: (cleanedNew ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          user_id: user?.id ? BigInt(user.id) : null,
          url: request.originalUrl ?? null,
          ip_address: request.ip ?? null,
          user_agent: request.headers["user-agent"] ?? null,
          context: (context ?? Prisma.JsonNull) as Prisma.InputJsonValue,
          batch_uuid: context?.batch_uuid ?? null,
        },
      });
    } catch (error) {
      console.error("[AuditService] Erro ao registrar auditoria:", error);
    }
  }

  /**
   * 🔍 Busca uma auditoria específica do usuário autenticado.
   */
  static async find(id: number, userId: number) {
    return prisma.audit.findFirst({
      where: { id: BigInt(id), user_id: BigInt(userId) },
    });
  }

  /**
   * 📜 Lista todas as auditorias do usuário autenticado.
   */
  static async allForUser(userId: number) {
    return prisma.audit.findMany({
      where: { user_id: BigInt(userId) },
      orderBy: { created_at: "desc" },
    });
  }
}