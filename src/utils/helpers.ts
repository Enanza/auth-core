// src/utils/helpers.ts
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

// =============================
// Sanitize string to slug
// =============================
export const toSlug = (text: string): string => {
  return text
    .toString()
    .normalize("NFD") // remove accents
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

/**
 * Retorna o nome do usuário com base no identificador (email ou telefone).
 * Caso o usuário não exista, retorna o próprio valor.
 */
export async function resolveUserName(value: string): Promise<string> {
  const record = await prisma.loginIdentifier.findFirst({
    where: { value },
    include: {
      user: { select: { name: true } },
    },
  });

  return record?.user?.name || "Prezado(a)";
}

/**
 * ===========================================================
 * 📌 MFA Helpers
 * -----------------------------------------------------------
 * Funções para recuperar métodos MFA verificados do usuário.
 * ===========================================================
 */

/**
 * Retorna lista de métodos verificados:
 * ex: ["email", "sms"]
 */
export async function getVerifiedMethods(userId: bigint): Promise<string[]> {
  const methods = await prisma.userVerificationMethod.findMany({
    where: { user_id: userId, status: true },
    select: { type: true }
  });

  return methods.map(m => m.type);
}

/**
 * Retorna métodos verificados com seus valores:
 * ex: [{ type: "email", value: "user@mail.com" }]
 */
export async function getVerifiedMethodsDetailed(userId: bigint) {
  return prisma.userVerificationMethod.findMany({
    where: { user_id: userId, status: true },
    select: { type: true, value: true }
  });
}

/**
 * ===========================================================
 * 📌 User Status Validator
 * -----------------------------------------------------------
 * Recebe o status do usuário e retorna:
 *  - true → quando ACTIVE
 *  - { statusCode, body } → quando não pode acessar
 * ===========================================================
 */
export function checkUserStatus(status: string) {

  switch (status) {

    case "ACTIVE":
      return true;

    case "PENDING":
      return {
        statusCode: 403,
        body: {
          message: "Your account is pending activation. Please verify your email or phone number."
        }
      };

    case "SUSPENDED":
      return {
        statusCode: 403,
        body: {
          message: "Your account has been suspended. Contact support for assistance."
        }
      };

    case "DISABLED":
      return {
        statusCode: 403,
        body: {
          message: "Your account is disabled. Please contact support."
        }
      };

    case "BANNED":
      return {
        statusCode: 403,
        body: {
          message: "Your account has been banned due to policy violations."
        }
      };

    case "DELETED":
      return {
        statusCode: 410, // Gone
        body: {
          message: "This account has been deleted."
        }
      };

    default:
      return {
        statusCode: 400,
        body: {
          message: "Invalid user status."
        }
      };
  }
}