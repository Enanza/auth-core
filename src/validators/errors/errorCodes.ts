// src/errors/AppError.ts

/**
 * 🎯 Sistema central de erros do Auth Backend
 * --------------------------------------------
 * Este módulo define:
 *  - o catálogo de códigos de erro (ErrorCodes)
 *  - a classe AppError para lançar erros consistentes
 *  - o tipo ErrorCodeKey para tipagem segura
 *
 * Exemplo de uso:
 *   throw new AppError("INVALID_CREDENTIALS");
 *   throw new AppError("EMAIL_SEND_FAILED", "Falha SMTP: timeout");
 */

export const ErrorCodes = {
  // 🧠 Autenticação
  INVALID_CREDENTIALS: { code: "AUTH_1001", message: "Credenciais inválidas.", status: 401 },
  USER_NOT_FOUND: { code: "AUTH_1002", message: "Usuário não encontrado.", status: 404 },
  TOKEN_EXPIRED: { code: "AUTH_1003", message: "Token expirado.", status: 401 },
  TOKEN_REVOKED: { code: "AUTH_1004", message: "Token revogado.", status: 401 },

  // 🔐 MFA / Verificação
  INVALID_2FA_CODE: { code: "MFA_2001", message: "Código 2FA inválido.", status: 400 },
  MFA_REQUIRED: { code: "MFA_2002", message: "Autenticação de dois fatores necessária.", status: 403 },
  VERIFICATION_EXPIRED: { code: "VER_2003", message: "Código de verificação expirado.", status: 400 },
  TOO_MANY_ATTEMPTS: { code: "VER_2004", message: "Muitas tentativas. Tente novamente mais tarde.", status: 429 },

  // 👤 Usuário
  USER_ALREADY_EXISTS: { code: "USR_3001", message: "Usuário já existe.", status: 409 },
  USER_BLOCKED: { code: "USR_3002", message: "Usuário bloqueado temporariamente.", status: 403 },
  USER_SUSPENDED: { code: "USR_3003", message: "Conta suspensa.", status: 403 },

  // 📨 Comunicação
  EMAIL_SEND_FAILED: { code: "SYS_4001", message: "Falha ao enviar e-mail.", status: 500 },
  SMS_SEND_FAILED: { code: "SYS_4002", message: "Falha ao enviar SMS.", status: 500 },

  // ⚙️ Sistema / Infraestrutura
  DATABASE_ERROR: { code: "SYS_5001", message: "Erro interno no banco de dados.", status: 500 },
  UNKNOWN_ERROR: { code: "SYS_5000", message: "Erro interno desconhecido.", status: 500 },
} as const;

export type ErrorCodeKey = keyof typeof ErrorCodes;

/**
 * 🚨 Classe base de erro da aplicação
 * Fornece estrutura uniforme para lidar com erros em serviços e middlewares.
 */
export class AppError extends Error {
  public readonly code: string;
  public readonly httpStatus: number;

  constructor(errorKey: ErrorCodeKey, details?: string) {
    const { message, code, status } = ErrorCodes[errorKey];
    super(details || message);
    this.code = code;
    this.httpStatus = status;
    Object.setPrototypeOf(this, new.target.prototype); // stack trace correto
  }
}