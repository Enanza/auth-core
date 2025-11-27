import prisma from "../../../config/db";

/**
 * ================================================================
 * 🔐 checkVerificationEligibility  (VERSÃO FINAL CORRIGIDA)
 * ---------------------------------------------------------------
 * Regras:
 *   1. email/sms → deve existir em user_verification_methods
 *   2. email/sms → deve estar ativo em multi_fa
 *   3. google_auth → depende apenas de multi_fa
 * ================================================================
 */
export async function checkVerificationEligibility(
  userId: bigint,
  method: string
): Promise<
  | { allowed: true }
  | {
      allowed: false;
      statusCode: number;
      error: { message: string; changed: false; data: null };
    }
> {

  // Buscar multi_fa
  const sec = await prisma.userSecurity.findUnique({
    where: { user_id: userId },
    select: { multi_fa: true },
  });

  const mfa = sec?.multi_fa as any;

  /**
   * ======================================================
   * 🔴 1 — EMAIL ou SMS
   * ======================================================
   */
  if (method === "email" || method === "sms") {

    // 1️⃣ Verificar se existe no user_verification_methods
    const methodRow = await prisma.userVerificationMethod.findUnique({
      where: {
        user_id_type: {
          user_id: userId,
          type: method,
        },
      },
      select: { id: true }
    });

    // ❌ 1.1 — método nunca foi adicionado
    if (!methodRow) {
      return {
        allowed: false,
        statusCode: 412,
        error: {
          message: `⚠️ The method '${method}' is not registered in your account. Add it first.`,
          changed: false,
          data: null,
        },
      };
    }

    // 2️⃣ Agora verificar se está ativo no multi_fa
    if (!mfa || mfa[method] !== true) {
      return {
        allowed: false,
        statusCode: 412,
        error: {
          message: `⚠️ The method '${method}' must be enabled.`,
          changed: false,
          data: null,
        },
      };
    }

    return { allowed: true };
  }

  /**
   * ======================================================
   * 🔵 2 — GOOGLE AUTHENTICATOR
   * ======================================================
   */
  if (method === "google_auth") {

    if (!mfa || mfa.google_auth.status !== true) {
      return {
        allowed: false,
        statusCode: 412,
        error: {
          message: `⚠️ The method 'google_auth' must be enabled.`,
          changed: false,
          data: null,
        },
      };
    }

    return { allowed: true };
  }

  /**
   * ======================================================
   * 🟡 3 — Outros métodos (futuro)
   * ======================================================
   */
  return {
    allowed: false,
    statusCode: 400,
    error: {
      message: `⚠️ Unsupported method '${method}'.`,
      changed: false,
      data: null,
    },
  };
}