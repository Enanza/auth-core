// src/middlewares/errorHandler.ts
import { Request, Response, NextFunction } from "express";
import { AppError, ErrorCodes } from "./errorCodes";

/**
 * 🧱 Middleware global de tratamento de erros.
 * Captura exceções não tratadas e formata a resposta de forma consistente.
 *
 * - Se for um AppError → retorna o código e mensagem definidos.
 * - Se for erro inesperado → retorna erro genérico 500.
 * - Em modo development → inclui detalhes técnicos.
 */
export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  console.error("🔥 Unhandled error:", err);

  // Se for um erro conhecido (AppError)
  if (err instanceof AppError) {
    return res.status(err.httpStatus).json({
      error: {
        code: err.code,
        message: err.message,
      },
    });
  }

  // Se for erro não tratado
  const fallback = ErrorCodes.UNKNOWN_ERROR;
  return res.status(500).json({
    error: {
      code: fallback.code,
      message: fallback.message,
      ...(process.env.NODE_ENV === "development" && { details: err.message }),
    },
  });
};