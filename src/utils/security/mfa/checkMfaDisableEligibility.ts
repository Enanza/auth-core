import prisma from "../../../config/db";

/**
 * ================================================================
 * 🔐 checkMfaDisableEligibility
 * ---------------------------------------------------------------
 * Impede desativar um método MFA se ele estiver sendo usado em
 * auth_verification dentro de qualquer categoria.
 *
 * Exemplo:
 *   login_mfa.email = true     → não pode desativar email
 *   password_reset.sms = true  → não pode desativar sms
 *
 * Retorna:
 *   { allowed: true }
 *
 * Ou:
 *   {
 *     allowed: false,
 *     statusCode: 403,
 *     error: {
 *       message,
 *       changed: false,
 *       data: null
 *     }
 *   }
 * ================================================================
 */
export async function checkMfaDisableEligibility(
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
  const security = await prisma.userSecurity.findUnique({
    where: { user_id: userId },
    select: { auth_verification: true },
  });

  const av = security?.auth_verification as Record<string, any>;

  if (!av) return { allowed: true };

  // percorre todas as categorias (login_mfa, password_reset, etc.)
  for (const category of Object.keys(av)) {
    const obj = av[category];

    if (obj && typeof obj === "object") {
      if (obj[method] === true) {
        return {
          allowed: false,
          statusCode: 403,
          error: {
            message: `⚠️ The method '${method}' cannot be disabled because it is currently required by '${category}'.`,
            changed: false,
            data: null,
          },
        };
      }
    }
  }

  return { allowed: true };
}